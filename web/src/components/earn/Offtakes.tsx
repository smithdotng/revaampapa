import Link from 'next/link'
import { requireRole, plain } from '@/lib/guard'
import { Models } from '@/lib/legacy'
import { earnBase, type EarnRole } from '@/lib/earn'
import { naira, formatDate } from '@/lib/format'
import { SITE } from '@/lib/site'
import { DashHeader, Panel, EmptyState, Table, StatusPill, Stat, StatGrid } from '@/components/dash/ui'
import { OfftakeCommitForm } from './OfftakeCommitForm'

/* eslint-disable @typescript-eslint/no-explicit-any */
const LABEL: Record<string, string> = { open: 'Funding', funded: 'Funded', running: 'Running', settled: 'Settled', cancelled: 'Cancelled' }

export async function EarnOfftakes({ role }: { role: EarnRole }) {
  const v = await requireRole(role)
  const [open, taken, mine] = await Promise.all([
    Models.Offtake.find({ status: 'open' }).populate('hotel', 'name slug location images').sort('-createdAt').lean(),
    Models.OfftakeCommitment.find({ status: { $in: ['pending', 'confirmed'] } }).select('offtake lots').lean(),
    Models.OfftakeCommitment.find({ partner: v.id }).populate('offtake', 'hotelName reference status roomRate offtakePercent partnerProfitShare totalLots lotAmount roomsPerDay days').sort('-createdAt').lean(),
  ])
  const used = new Map<string, number>()
  for (const t of taken as any[]) used.set(String(t.offtake), (used.get(String(t.offtake)) || 0) + t.lots)
  const offers = plain<any[]>(open).filter((o) => !o.fundingDeadline || new Date(o.fundingDeadline).getTime() + 86400000 > Date.now())
  const my = plain<any[]>(mine)
  const funded = my.filter((c) => c.status === 'confirmed' || c.status === 'pending')
  const active = funded.filter((c) => c.offtake && !['settled', 'cancelled'].includes(c.offtake.status)).reduce((t, c) => t + c.amount, 0)
  const paidBack = my.reduce((t, c) => t + (c.payout?.total || 0), 0)
  const profit = my.reduce((t, c) => t + (c.payout?.profit || 0), 0)

  return (
    <>
      <DashHeader title="Room off-takes" intro="Premium Discount Scheme. Fund hotel rooms in lots at 40% of the room rate, share the hotel with your links, and receive your advance back plus your share of the partners’ profit." />
      <StatGrid>
        <Stat label="In open off-takes" value={naira(active)} accent />
        <Stat label="Profit earned" value={naira(profit)} />
        <Stat label="Paid back to your wallet" value={naira(paidBack)} hint={<Link href={`${earnBase(role)}/earnings`} className="underline underline-offset-2">Withdraw</Link>} />
        <Stat label="Lots held" value={funded.reduce((t, c) => t + c.lots, 0)} />
      </StatGrid>

      <h2 className="t-3 mb-4 mt-8">Open for funding</h2>
      {offers.length === 0 ? (
        <Panel><EmptyState title="No off-takes are open right now" body="We’ll email you when a new hotel off-take opens." /></Panel>
      ) : (
        <div className="grid gap-5">
          {offers.map((o) => {
            const left = Math.max(0, o.totalLots - (used.get(String(o._id)) || 0))
            const price = o.roomRate * (o.offtakePercent / 100)
            const profitPerRoom = (o.roomRate - price) * (o.partnerProfitShare / 100)
            const profitPerLot = (profitPerRoom * o.roomsPerDay * o.days) / o.totalLots
            return (
              <Panel key={o._id} title={o.hotelName} intro={`${o.reference}${o.fundingDeadline ? ` · funding closes ${formatDate(o.fundingDeadline)}` : ''}`}
                action={o.hotel?.slug ? <Link href={`${earnBase(role)}/hotels/${o.hotel._id}`} className="text-sm font-semibold text-teal-ink hover:text-ink">Get my hotel link</Link> : undefined}>
                <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                  <div className="grid content-start gap-4">
                    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[['Rooms', `${o.roomsPerDay} × ${o.days} days`], ['Room rate', naira(o.roomRate)], ['Off-take price', naira(price)], ['One lot', naira(o.lotAmount)]].map(([k, val]) => (
                        <div key={k} className="rounded-[var(--radius-sm)] bg-paper p-3"><dt className="text-xs text-muted">{k}</dt><dd className="font-display text-lg font-semibold">{val}</dd></div>
                      ))}
                    </dl>
                    <p className="text-ink-2">On each room the hotel sells at {naira(o.roomRate)}, the profit is {naira(o.roomRate - price)}. Partners share {o.partnerProfitShare}% of it ({naira(profitPerRoom)} a room); the hotel keeps {100 - o.partnerProfitShare}%. When the off-take settles, your advance comes back with your share, in proportion to your lots.</p>
                    {o.notes && <p className="whitespace-pre-wrap text-sm text-ink-2">{o.notes}</p>}
                    <p className="text-sm text-muted">{left} of {o.totalLots} lots left. Figures assume every room sells; unsold rooms reduce the profit.</p>
                  </div>
                  <div className="rounded-[var(--radius-md)] border border-line p-5">
                    {left > 0 ? <OfftakeCommitForm offtakeId={o._id} lotsLeft={left} lotAmount={o.lotAmount} profitPerLot={Math.round(profitPerLot)} bank={SITE.bank} /> : <EmptyState title="Fully subscribed" body="Every lot has been taken." />}
                  </div>
                </div>
              </Panel>
            )
          })}
        </div>
      )}

      <Panel className="mt-6" title="Your lots" pad={false}>
        {my.length ? (
          <Table head={['Off-take', 'Lots', 'Paid', 'Status', 'Paid back']}>
            {my.map((c) => (
              <tr key={c._id}>
                <td className="font-medium">{c.offtake?.hotelName || '—'} <span className="text-muted">{c.offtake?.reference}</span></td>
                <td>{c.lots}</td>
                <td className="whitespace-nowrap">{naira(c.amount)}<p className="text-xs text-muted">{formatDate(c.createdAt)}</p></td>
                <td>
                  <StatusPill status={c.status === 'pending' ? 'pending' : c.status === 'rejected' ? 'rejected' : c.status === 'refunded' ? 'closed' : c.offtake?.status === 'settled' ? 'completed' : 'confirmed'}
                    label={c.status === 'pending' ? 'Payment being checked' : c.status === 'rejected' ? 'Not confirmed' : c.status === 'refunded' ? 'Returned to wallet' : LABEL[c.offtake?.status] || 'Confirmed'} />
                  {c.adminNote && c.status === 'rejected' && <p className="mt-1 max-w-[220px] text-xs text-muted">{c.adminNote}</p>}
                </td>
                <td className="whitespace-nowrap">{c.payout?.total ? <><span className="font-semibold">{naira(c.payout.total)}</span><p className="text-xs text-muted">incl. {naira(c.payout.profit)} profit</p></> : '—'}</td>
              </tr>
            ))}
          </Table>
        ) : <EmptyState title="You haven’t funded an off-take yet" />}
      </Panel>
    </>
  )
}
