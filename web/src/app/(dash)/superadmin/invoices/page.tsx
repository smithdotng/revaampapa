import type { Metadata } from 'next'
import Link from 'next/link'
import { Download, FileText } from 'lucide-react'
import { Models } from '@/lib/legacy'
import { requireAdmin, pageOf, PAGE, qs } from '@/lib/admin'
import { plain } from '@/lib/guard'
import { ensureBackfill, eventQuery, getInvoiceConfig, invoiceAmounts, PAYEE } from '@/lib/listing-invoices'
import { formatDate } from '@/lib/format'
import { DashHeader, Panel, EmptyState, Tabs, Table, Stat, StatGrid, StatusPill } from '@/components/dash/ui'
import { Filters } from '@/components/admin/Filters'
import { Pager, Who } from '@/components/admin/ui'
import { Act } from '@/components/admin/Act'
import { Field, Select, SubmitButton } from '@/components/forms'
import { saveInvoiceSettings, voidListingInvoice, restoreListingInvoice } from '@/actions/invoices'

export const metadata: Metadata = { title: 'Listing invoices' }

/* eslint-disable @typescript-eslint/no-explicit-any */
type SP = { status?: string; kind?: string; q?: string; page?: string; from?: string; to?: string }

const SOURCE: Record<string, string> = { property_owner: 'Owner', superadmin: 'Superadmin', backfill: 'From records' }

/** Invoice dates are Lagos days, matching the PDFs. */
const lagosDate = (d: string | Date) => new Date(d).toLocaleDateString('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', year: 'numeric' })

const fmt = (n: number, cur: 'NGN' | 'USD') =>
  (cur === 'USD' ? '$' : '₦') + n.toLocaleString('en-US', { minimumFractionDigits: cur === 'USD' ? 2 : 0, maximumFractionDigits: 2 })

export default async function ListingInvoices({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin()
  let backfillError = false
  try {
    await ensureBackfill()
  } catch (err) {
    console.error('[listing invoice] backfill failed', err)
    backfillError = true
  }
  const sp = await searchParams
  const page = pageOf(sp.page)
  const query = eventQuery(sp)
  const [items, total, active, voided, config] = await Promise.all([
    Models.ListingEvent.find(query).sort({ at: -1, seq: -1 }).skip((page - 1) * PAGE).limit(PAGE).lean(),
    Models.ListingEvent.countDocuments(query),
    Models.ListingEvent.countDocuments({ voided: { $ne: true } }),
    Models.ListingEvent.countDocuments({ voided: true }),
    getInvoiceConfig(),
  ])
  const rows = plain<any[]>(items)
  const amt = invoiceAmounts(config)
  const isVoid = sp.status === 'void'
  const filters = { kind: sp.kind, q: sp.q, from: sp.from, to: sp.to }
  const tab = (status: string) => `/superadmin/invoices${qs({ status, ...filters })}`
  const unpriced = config.unitPrice <= 0

  return (
    <>
      <DashHeader
        title="Listing invoices"
        intro={<>Every property listing, and every later edit, is billed as its own invoice from {PAYEE.company} to {config.billToCompany}, dated on the day it happened. Payable to {PAYEE.bank} {PAYEE.accountNumber}.</>}
        actions={!isVoid && total > 0 && (
          <a href={`/superadmin/invoices/download${qs(filters)}`} className="btn btn-primary"><Download className="size-4" aria-hidden /> Download {total === 1 ? 'invoice' : `all ${total.toLocaleString('en-NG')}`} (PDF)</a>
        )}
      />

      {backfillError && <p role="alert" className="mb-5 rounded-[var(--radius-sm)] bg-danger-soft p-4 text-danger">Past listings couldn’t be loaded into the invoice log. Refresh the page to try again.</p>}
      {unpriced && <p role="status" className="mb-5 rounded-[var(--radius-sm)] bg-roof-soft p-4 text-[#a24d0e]">Set the amount charged per listing below before downloading. Until then every invoice shows ₦0.00.</p>}

      <div className="mb-6">
        <StatGrid cols={3}>
          <Stat label={isVoid ? 'Voided invoices shown' : 'Invoices in this view'} value={total.toLocaleString('en-NG')} hint={`${active.toLocaleString('en-NG')} billable in all`} />
          <Stat label="Per invoice" value={fmt(amt.totalNgn, 'NGN')} hint={config.currency === 'USD' ? `${fmt(amt.total, 'USD')} at ₦${config.fxRate.toLocaleString('en-US')}/$` : config.transactionFee ? 'Includes transaction fee' : 'One listing or edit'} />
          <Stat accent label={isVoid ? 'Not billed' : 'Total for this view'} value={fmt(isVoid ? 0 : amt.totalNgn * total, 'NGN')} hint={sp.from || sp.to ? `${sp.from ? formatDate(sp.from) : 'Start'} – ${sp.to ? formatDate(sp.to) : 'today'}` : 'All dates'} />
        </StatGrid>
      </div>

      <Tabs items={[
        { label: 'Billable', href: tab(''), active: !isVoid, count: active },
        { label: 'Voided', href: tab('void'), active: isVoid, count: voided },
      ]} />
      <Filters search="Search property title or invoice number" dates selects={[{ name: 'kind', label: 'Type', options: [['', 'Listings and edits'], ['listing', 'New listings'], ['edit', 'Edits']] }]} />

      <Panel pad={false}>
        {rows.length === 0 ? (
          <EmptyState title="No invoices match" body="Try a different date range or filter. New invoices appear here as soon as a property is listed or edited." />
        ) : (
          <Table head={['Property', 'Invoice', 'Date', 'Type', 'Amount', '']}>
            {rows.map((e) => (
              <tr key={e._id}>
                <td><Who name={e.snapshot?.title || 'Untitled property'} sub={[e.snapshot?.city, e.snapshot?.state].filter(Boolean).join(', ') || undefined} href={`/superadmin/properties/${e.property}`} /></td>
                <td className="whitespace-nowrap font-medium text-ink">{e.invoiceNumber}<p className="text-xs font-normal text-muted">{SOURCE[e.source] || e.source}{e.actorName ? ` · ${e.actorName}` : ''}</p></td>
                <td className="whitespace-nowrap">{lagosDate(e.at)}</td>
                <td><StatusPill status={e.voided ? 'void' : e.kind === 'edit' ? 'in_progress' : 'active'} label={e.voided ? 'Void' : e.kind === 'edit' ? 'Edit' : 'New listing'} /></td>
                <td className="whitespace-nowrap">{e.voided ? '—' : fmt(amt.totalNgn, 'NGN')}</td>
                <td>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <a href={`/superadmin/invoices/${e._id}/pdf?view=1`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-teal-ink hover:text-ink"><FileText className="size-4" aria-hidden /> View</a>
                    <a href={`/superadmin/invoices/${e._id}/pdf`} className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-teal-ink hover:text-ink"><Download className="size-4" aria-hidden /> PDF</a>
                    {e.voided
                      ? <Act action={restoreListingInvoice} id={e._id} label="Restore" variant="link" />
                      : <Act action={voidListingInvoice} id={e._id} label="Void" variant="link" ask={[{ name: 'reason', label: 'Reason (optional)', placeholder: 'e.g. duplicate, test listing' }]} submitLabel="Void invoice" />}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} pages={Math.ceil(total / PAGE)} total={total} base="/superadmin/invoices" params={sp as Record<string, string>} />
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Invoice settings" intro="Applies to every invoice you download, including past ones.">
          <form action={saveInvoiceSettings} className="grid gap-4 sm:grid-cols-2">
            <Select label="Currency" name="currency" defaultValue={config.currency} required options={[['NGN', 'Naira (₦)'], ['USD', 'US dollars, converted to naira']]} />
            <Field label="Amount per listing or edit" name="unitPrice" type="number" min="0" step="0.01" required defaultValue={config.unitPrice || ''} placeholder="e.g. 5000" />
            <Field label="Naira per US dollar" name="fxRate" type="number" min="1" step="0.01" defaultValue={config.fxRate} hint="Only used when the currency is US dollars." />
            <Field label="Transaction fee per invoice" name="transactionFee" type="number" min="0" step="0.01" defaultValue={config.transactionFee || ''} optional hint="Added as its own line, in the same currency." />
            <Field label="Bill to (name)" name="billToName" defaultValue={config.billToName} optional />
            <Field label="Bill to (company)" name="billToCompany" defaultValue={config.billToCompany} required />
            <div className="sm:col-span-2"><SubmitButton className="btn btn-primary" pendingText="Saving…">Save settings</SubmitButton></div>
          </form>
        </Panel>
        <Panel title="How invoices are counted">
          <ul className="grid gap-3 text-[0.95rem] text-ink-2">
            <li><span className="font-semibold text-ink">New listing:</span> one invoice on the day the property is added, by the owner or by you.</li>
            <li><span className="font-semibold text-ink">Every edit:</span> one more invoice each time the listing is saved with changes, dated that day.</li>
            <li><span className="font-semibold text-ink">Listings from before this log:</span> rebuilt from each property’s records: one invoice for when it was listed, plus one for its last change if it was changed later. Earlier edits weren’t recorded, and the last change may have been a status update rather than an edit. Void any that shouldn’t be billed.</li>
            <li><span className="font-semibold text-ink">Deleted properties</span> keep their invoices; the details are copied at the time.</li>
          </ul>
          {config.backfilledAt && <p className="mt-4 text-sm text-muted">Past listings loaded {formatDate(config.backfilledAt)} ({(config.backfillCount ?? 0).toLocaleString('en-NG')} invoices).</p>}
          <p className="mt-2 text-sm text-muted"><Link href="/superadmin/properties" className="font-semibold text-teal-ink hover:text-ink">Go to properties</Link></p>
        </Panel>
      </div>
    </>
  )
}
