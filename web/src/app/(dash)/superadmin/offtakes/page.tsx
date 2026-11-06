import type { Metadata } from 'next'
import Link from 'next/link'
import { Models } from '@/lib/legacy'
import { requireAdmin, qs } from '@/lib/admin'
import { plain } from '@/lib/guard'
import { naira, formatDate } from '@/lib/format'
import { DashHeader, Panel, EmptyState, StatusPill, Table, Tabs, Stat, StatGrid } from '@/components/dash/ui'
import { Who } from '@/components/admin/ui'

export const metadata: Metadata = { title: 'Room off-takes' }

/* eslint-disable @typescript-eslint/no-explicit-any */
const STATUSES = ['open', 'funded', 'running', 'settled', 'cancelled'] as const
const LABEL: Record<string, string> = { open: 'Open for funding', funded: 'Funded', running: 'Running', settled: 'Settled', cancelled: 'Cancelled' }

export default async function Offtakes({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin()
  const status = (await searchParams).status || ''
  const [items, commitments] = await Promise.all([
    Models.Offtake.find(status ? { status } : {}).sort('-createdAt').limit(200).lean(),
    Models.OfftakeCommitment.find({ status: { $in: ['pending', 'confirmed'] } }).select('offtake lots status amount').lean(),
  ])
  const all = (await Models.Offtake.find().select('status totalAdvance').lean()) as any[]
  const list = plain<any[]>(items)
  const by = new Map<string, { confirmed: number; pending: number; raised: number }>()
  for (const c of commitments as any[]) {
    const k = String(c.offtake)
    const s = by.get(k) || { confirmed: 0, pending: 0, raised: 0 }
    if (c.status === 'confirmed') { s.confirmed += c.lots; s.raised += c.amount } else s.pending += c.lots
    by.set(k, s)
  }
  const pendingPayments = (commitments as any[]).filter((c) => c.status === 'pending').length
  const raised = (commitments as any[]).filter((c) => c.status === 'confirmed').reduce((t, c) => t + c.amount, 0)
  const tab = (s: string) => `/superadmin/offtakes${qs({ status: s })}`

  return (
    <>
      <DashHeader title="Room off-takes" intro="Premium Discount Scheme off-takes. Partners fund rooms in lots at 40% of the hotel’s rate; you confirm their payments, then settle the profit share when the period ends."
        actions={<Link href="/superadmin/offtakes/new" className="btn btn-primary">New off-take</Link>} />
      <StatGrid>
        <Stat label="Payments to confirm" value={pendingPayments} accent />
        <Stat label="Raised from partners" value={naira(raised, { compact: true })} hint="Confirmed payments" />
        <Stat label="Under way" value={all.filter((o) => ['open', 'funded', 'running'].includes(o.status)).length} />
        <Stat label="Settled" value={all.filter((o) => o.status === 'settled').length} />
      </StatGrid>
      <div className="mt-6" />
      <Tabs items={[
        { label: 'All', href: tab(''), active: !status, count: all.length },
        ...STATUSES.map((s) => ({ label: LABEL[s], href: tab(s), active: status === s, count: all.filter((o) => o.status === s).length })),
      ]} />
      <Panel pad={false}>
        {list.length === 0 ? (
          <EmptyState title="No off-takes here" body="Approve a Premium Discount Scheme hotel under Partner hotels, then set up its off-take." action={<Link href="/superadmin/offtakes/new" className="btn btn-primary">New off-take</Link>} />
        ) : (
          <Table head={['Off-take', 'Rooms', 'Advance', 'Lots funded', 'Period', 'Status']}>
            {list.map((o) => {
              const s = by.get(String(o._id)) || { confirmed: 0, pending: 0, raised: 0 }
              return (
                <tr key={o._id}>
                  <td className="max-w-[300px]"><Who name={o.hotelName} sub={o.reference} href={`/superadmin/offtakes/${o._id}`} /></td>
                  <td className="whitespace-nowrap">{o.roomsPerDay} × {o.days} days</td>
                  <td className="whitespace-nowrap">{naira(o.totalAdvance)}</td>
                  <td className="whitespace-nowrap">{s.confirmed}/{o.totalLots}{s.pending > 0 && <span className="ml-1 text-xs font-semibold text-[#a24d0e]">+{s.pending} to confirm</span>}</td>
                  <td className="whitespace-nowrap text-muted">{o.startDate ? `${formatDate(o.startDate)} – ${formatDate(o.endDate)}` : '—'}</td>
                  <td><StatusPill status={o.status === 'open' ? 'pending' : o.status === 'funded' ? 'confirmed' : o.status === 'running' ? 'in_progress' : o.status === 'settled' ? 'completed' : 'cancelled'} label={LABEL[o.status]} /></td>
                </tr>
              )
            })}
          </Table>
        )}
      </Panel>
    </>
  )
}
