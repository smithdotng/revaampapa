import type { Metadata } from 'next'
import Link from 'next/link'
import { Models } from '@/lib/legacy'
import { requireAdmin, pageOf, PAGE, qs } from '@/lib/admin'
import { plain } from '@/lib/guard'
import { naira, formatDate, PROPERTY_TYPES } from '@/lib/format'
import { DashHeader, Panel, EmptyState, StatusPill, Tabs, Stat, StatGrid } from '@/components/dash/ui'
import { Pager, Actions, QueueItem, DocLink } from '@/components/admin/ui'
import { Act } from '@/components/admin/Act'
import { setIntroductionStatus, setIntroductionFee } from '@/actions/admin'

export const metadata: Metadata = { title: 'Agency listings' }

/* eslint-disable @typescript-eslint/no-explicit-any */
type SP = { status?: string; option?: string; page?: string }

/** "5% (₦2,500,000)" or "₦500,000", from what the promoter set */
function feeText(it: any) {
  if (it.agencyFeeType === 'fixed' && it.agencyFeeAmount) return naira(it.agencyFeeAmount)
  if (it.agencyFeePercent) return `${it.agencyFeePercent}%${it.value ? ` (${naira(Math.round((it.value * it.agencyFeePercent) / 100))})` : ''}`
  return 'Not set'
}

export default async function AgencyListings({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = sp.status ?? 'pending'
  const option = sp.option === 'A' || sp.option === 'B' ? sp.option : undefined
  const page = pageOf(sp.page)
  const query: any = { ...(status === 'all' ? {} : { status }), ...(option ? { listingOption: option } : {}) }
  const [items, total, all] = await Promise.all([
    Models.PropertyIntroduction.find(query).populate('promoter', 'name email phone userType').sort('-createdAt').skip((page - 1) * PAGE).limit(PAGE).lean(),
    Models.PropertyIntroduction.countDocuments(query),
    Models.PropertyIntroduction.find().select('status listingOption').lean(),
  ])
  const rows = all as any[]
  const n = (s: string) => rows.filter((r) => r.status === s).length
  const opt = (o: string) => rows.filter((r) => r.listingOption === o).length
  const list = plain<any[]>(items)
  const tab = (s: string) => `/superadmin/agency-listings${qs({ status: s, option })}`

  return (
    <>
      <DashHeader title="Agency listings" intro="Properties promoters have signed up under the Revaamp Agency Scheme. Contact the owner, confirm the fee, then approve and list the property." />
      <StatGrid>
        <Stat label="To review" value={n('pending')} accent />
        <Stat label="Option A" value={opt('A')} hint="Estates and special projects" />
        <Stat label="Option B" value={opt('B')} hint="Sale or lease" />
        <Stat label="Sold" value={n('sold')} />
      </StatGrid>
      <div className="mt-6" />
      <Tabs items={[
        { label: 'To review', href: tab('pending'), active: status === 'pending', count: n('pending') },
        { label: 'Approved', href: tab('approved'), active: status === 'approved', count: n('approved') },
        { label: 'Sold', href: tab('sold'), active: status === 'sold', count: n('sold') },
        { label: 'Declined', href: tab('rejected'), active: status === 'rejected', count: n('rejected') },
        { label: 'All', href: tab('all'), active: status === 'all', count: rows.length },
      ]} />
      <p className="mb-4 flex flex-wrap gap-2 text-sm">
        {[['', 'Both options'], ['A', 'Option A'], ['B', 'Option B']].map(([k, l]) => (
          <Link key={k} href={`/superadmin/agency-listings${qs({ status, option: k || undefined })}`} className={`rounded-full border px-3 py-1.5 ${(option || '') === k ? 'border-lagoon bg-lagoon text-white' : 'border-line-2 text-ink-2 hover:border-ink'}`}>{l}</Link>
        ))}
      </p>
      <Panel pad={false}>
        {list.length === 0 ? <EmptyState title={status === 'pending' ? 'Nothing to review' : 'Nothing here'} body="Listings promoters submit from their dashboard show here." /> : (
          <ul className="divide-y divide-line">
            {list.map((it) => {
              const u = it.promoter
              const href = u ? `/superadmin/${u.userType === 'business_partner' ? 'business-partners' : 'promoters'}/${u._id}` : ''
              return (
                <QueueItem
                  key={it._id}
                  title={it.title}
                  meta={<>{it.listingOption ? `Option ${it.listingOption}` : 'No option chosen'} · {PROPERTY_TYPES[it.propertyType] || it.propertyType} · {it.location} · {formatDate(it.createdAt)}</>}
                  aside={<StatusPill status={it.status} />}
                  actions={
                    <Actions>
                      {it.listingOption === 'A' && it.status !== 'sold' && <Act action={setIntroductionFee} id={it._id} label={it.agencyFeePercent ? 'Change fee' : 'Set agency fee'} variant={it.agencyFeePercent ? undefined : 'primary'} ask={[{ name: 'percent', label: 'Agency fee (% of the price, at least 5)', type: 'number', required: true, defaultValue: String(it.agencyFeePercent || 5) }]} submitLabel="Save fee" />}
                      {it.status !== 'approved' && it.status !== 'sold' && (it.listingOption !== 'A' || it.agencyFeePercent) && <Act action={setIntroductionStatus} id={it._id} extra={{ status: 'approved' }} label="Approve" variant="primary" />}
                      {it.status === 'approved' && <Act action={setIntroductionStatus} id={it._id} extra={{ status: 'sold' }} label="Mark sold" confirm="Mark this listing as sold?" />}
                      {it.status === 'pending' && <Act action={setIntroductionStatus} id={it._id} extra={{ status: 'rejected' }} label="Decline" variant="danger" ask={[{ name: 'note', label: 'Reason (sent to the promoter)', required: true }]} submitLabel="Decline" />}
                      {it.status !== 'pending' && <Act action={setIntroductionStatus} id={it._id} extra={{ status: 'pending' }} label="Back to review" />}
                    </Actions>
                  }
                >
                  <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    <div><dt className="text-muted">Promoter</dt><dd>{u ? <Link href={href} className="font-medium text-ink hover:text-teal-ink">{u.name}</Link> : 'Deleted account'}{u?.phone && ` · ${u.phone}`}</dd></div>
                    <div><dt className="text-muted">Owner</dt><dd>{it.owner?.name} · {it.owner?.phone}{it.owner?.email && ` · ${it.owner.email}`}</dd></div>
                    <div><dt className="text-muted">{it.listingOption === 'A' ? 'Prices from' : 'Asking price'}</dt><dd>{it.value ? naira(it.value) : 'Not given'}{it.listingPurpose && ` · for ${it.listingPurpose}`}{it.propertyCount > 1 && ` · ${it.propertyCount} properties`}</dd></div>
                    {it.listingOption && <div><dt className="text-muted">Agency fee ({it.listingOption === 'A' ? 'set by Revaamp' : 'set by promoter'})</dt><dd>{feeText(it)}{it.listingOption === 'A' && it.agencyFeePercent && ' paid by the seller'}{it.ownerConsent?.accepted && ' · owner appointed Revacom'}</dd></div>}
                    {it.listingOption === 'A' && it.inspectionAgent?.name && <div><dt className="text-muted">Inspection agent</dt><dd>{it.inspectionAgent.name}{it.inspectionAgent.phone && ` · ${it.inspectionAgent.phone}`}</dd></div>}
                    {it.listingOption === 'B' && !it.agencyFeeType && (it.agencyFeeOwner || it.agencyFeePromoter) && <div><dt className="text-muted">Agency fees (older listing)</dt><dd>Owner pays {it.agencyFeeOwner || 'not stated'} · promoter gets {it.agencyFeePromoter || 'not stated'}</dd></div>}
                    {it.listingOption === 'B' && <div><dt className="text-muted">Enquiries</dt><dd>Handled by the promoter</dd></div>}
                    {it.listingOption === 'B' && <div><dt className="text-muted">Sharing</dt><dd>{it.shareFrequency === 'twice_weekly' ? 'Twice a week (₦10,000 extra weekly)' : 'Once a week'}</dd></div>}
                    {it.description && <div className="sm:col-span-2"><dt className="text-muted">Notes</dt><dd className="text-ink-2">{it.description}</dd></div>}
                    {it.adminNote && <div className="sm:col-span-2"><dt className="text-muted">Admin note</dt><dd className="text-ink-2">{it.adminNote}</dd></div>}
                    {it.documents?.length > 0 && <div className="flex flex-wrap gap-3 sm:col-span-2">{it.documents.map((d: string, i: number) => <DocLink key={d} url={d} label={`File ${i + 1}`} />)}</div>}
                  </dl>
                </QueueItem>
              )
            })}
          </ul>
        )}
        <Pager page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} base="/superadmin/agency-listings" params={{ status, option }} />
      </Panel>
    </>
  )
}
