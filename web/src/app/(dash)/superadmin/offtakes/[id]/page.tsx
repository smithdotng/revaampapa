import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Models, mongoose } from '@/lib/legacy'
import { requireAdmin } from '@/lib/admin'
import { plain } from '@/lib/guard'
import { naira, formatDate } from '@/lib/format'
import { DashHeader, Panel, EmptyState, StatusPill, Table, Stat, StatGrid, KeyValue } from '@/components/dash/ui'
import { Who, Actions, DocLink } from '@/components/admin/ui'
import { Act } from '@/components/admin/Act'
import { setCommitmentStatus, setOfftakeStatus, settleOfftake } from '@/actions/offtake'

export const metadata: Metadata = { title: 'Room off-take' }

/* eslint-disable @typescript-eslint/no-explicit-any */
const LABEL: Record<string, string> = { open: 'Open for funding', funded: 'Funded', running: 'Running', settled: 'Settled', cancelled: 'Cancelled' }
const TONE: Record<string, string> = { open: 'pending', funded: 'confirmed', running: 'in_progress', settled: 'completed', cancelled: 'cancelled' }

export default async function OfftakeDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  if (!mongoose.isValidObjectId(id)) notFound()
  const [doc, rows] = await Promise.all([
    Models.Offtake.findById(id).populate('hotel', 'name slug').populate('partnerHotel', 'name email phone hotelName discountScheme').lean(),
    Models.OfftakeCommitment.find({ offtake: id }).populate('partner', 'name email phone userType').sort('createdAt').lean(),
  ])
  if (!doc) notFound()
  const o = plain<any>(doc)
  const cs = plain<any[]>(rows)
  const confirmed = cs.filter((c) => c.status === 'confirmed' || (o.status === 'settled' && c.payout))
  const lotsConfirmed = cs.filter((c) => c.status === 'confirmed').reduce((t, c) => t + c.lots, 0)
  const lotsPending = cs.filter((c) => c.status === 'pending').reduce((t, c) => t + c.lots, 0)
  const raised = cs.filter((c) => c.status === 'confirmed').reduce((t, c) => t + c.amount, 0)
  const offtakePrice = o.roomRate * (o.offtakePercent / 100)
  const nights = o.roomsPerDay * o.days
  // Partners only share in the rooms their confirmed lots paid for
  const fundedNights = Math.round(nights * (lotsConfirmed / o.totalLots))
  const live = !['settled', 'cancelled'].includes(o.status)
  const st = o.settlement || {}

  return (
    <>
      <DashHeader back={{ label: '← Room off-takes', href: '/superadmin/offtakes' }} title={o.hotelName} intro={`${o.reference} · ${o.roomsPerDay} rooms a day for ${o.days} days at ${naira(o.roomRate)}`}
        actions={live ? <Actions>
          {o.status === 'open' && <Act action={setOfftakeStatus} id={o._id} extra={{ status: 'funded' }} label="Close funding" confirm="Stop taking new lots? Partners won’t be able to fund this off-take any more." submitLabel="Close funding" />}
          {o.status === 'funded' && <Act action={setOfftakeStatus} id={o._id} extra={{ status: 'open' }} label="Reopen funding" />}
          {['open', 'funded'].includes(o.status) && <Act action={setOfftakeStatus} id={o._id} extra={{ status: 'running' }} variant="primary" label="Start off-take" confirm="Mark the advance as paid to the hotel and the rooms as taken up?" submitLabel="Start" />}
          <Act action={setOfftakeStatus} id={o._id} extra={{ status: 'cancelled' }} variant="danger" label="Cancel" confirm="Cancel this off-take? Confirmed payments go back to each partner’s wallet." submitLabel="Cancel and refund partners" />
        </Actions> : undefined} />

      <StatGrid>
        <Stat label="Lots funded" value={`${lotsConfirmed} / ${o.totalLots}`} hint={lotsPending ? `${lotsPending} waiting for payment check` : `${naira(o.lotAmount)} per lot`} accent />
        <Stat label="Raised" value={naira(raised)} hint={`of ${naira(o.totalAdvance)} advance`} />
        <Stat label="Status" value={<StatusPill status={TONE[o.status]} label={LABEL[o.status]} />} hint={o.startDate ? `${formatDate(o.startDate)} – ${formatDate(o.endDate)}` : undefined} />
        <Stat label="Partners’ share" value={`${o.partnerProfitShare}%`} hint="of gross profit" />
      </StatGrid>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="grid content-start gap-6">
          <Panel pad={false} title="Partner payments" intro="Check each transfer reached the account, then confirm it.">
            {cs.length === 0 ? <EmptyState title="No lots funded yet" body="Promoters and business partners fund lots from the Room off-takes page of their dashboard." /> : (
              <Table head={['Partner', 'Lots', 'Amount', 'Reference', 'Status', '']}>
                {cs.map((c) => (
                  <tr key={c._id}>
                    <td><Who name={c.partner?.name || 'Deleted account'} sub={c.partner?.phone || c.partner?.email} href={c.partner ? `/superadmin/${c.partner.userType === 'business_partner' ? 'business-partners' : 'promoters'}/${c.partner._id}` : undefined} /></td>
                    <td>{c.lots}</td>
                    <td className="whitespace-nowrap font-semibold">{naira(c.amount)}</td>
                    <td className="text-sm">{c.paymentReference || '—'}{c.paymentProof && <div className="mt-1"><DocLink url={c.paymentProof} label="Receipt" /></div>}</td>
                    <td>
                      <StatusPill status={c.status} label={c.status === 'refunded' ? 'Returned' : undefined} />
                      {c.payout?.total ? <p className="mt-1 text-xs text-muted">Paid out {naira(c.payout.total)}</p> : null}
                      {c.adminNote && <p className="mt-1 max-w-[200px] text-xs text-muted">{c.adminNote}</p>}
                    </td>
                    <td>
                      {c.status === 'pending' && live && (
                        <Actions>
                          <Act action={setCommitmentStatus} id={c._id} extra={{ status: 'confirmed' }} variant="ok" label="Confirm" />
                          <Act action={setCommitmentStatus} id={c._id} extra={{ status: 'rejected' }} variant="danger" label="Decline" ask={[{ name: 'note', label: 'Reason (emailed)', type: 'textarea', required: true }]} submitLabel="Decline" />
                        </Actions>
                      )}
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Panel>

          {o.status === 'settled' ? (
            <Panel title="Settlement" intro={`Settled ${formatDate(st.settledAt)}`}>
              <KeyValue items={[
                ['Room-nights sold', st.roomNightsSold],
                ['Gross profit', naira(st.grossProfit)],
                [`Partners’ ${o.partnerProfitShare}%`, naira(st.partnerProfit)],
                ['Advance returned', naira(st.advanceReturned)],
                ['Credited to partners', naira((st.partnerProfit || 0) + (st.advanceReturned || 0))],
              ]} />
              {st.note && <p className="mt-4 text-sm text-ink-2">{st.note}</p>}
            </Panel>
          ) : o.status === 'running' || o.status === 'funded' ? (
            <Panel title="Settle the off-take" intro={`When the period ends, enter what the hotel reports. Each partner’s advance and their part of the ${o.partnerProfitShare}% profit share is credited to their wallet in proportion to their lots.`}>
              <p className="mb-4 text-sm text-ink-2">
                Partners funded {lotsConfirmed} of {o.totalLots} lots, covering {fundedNights.toLocaleString('en-NG')} of {nights.toLocaleString('en-NG')} room-nights.
                If every funded room sells at {naira(o.roomRate)}: gross profit {naira(fundedNights * (o.roomRate - offtakePrice))}, advance returned {naira(fundedNights * offtakePrice)}.
              </p>
              <Act action={settleOfftake} id={o._id} variant="primary" label="Settle and pay partners" submitLabel="Settle and credit wallets"
                confirm={`${confirmed.length} partner${confirmed.length === 1 ? '' : 's'} with ${lotsConfirmed} confirmed lot${lotsConfirmed === 1 ? '' : 's'} will be credited. This can’t be undone.`}
                ask={[
                  { name: 'roomNightsSold', label: `Funded room-nights sold (of ${fundedNights})`, type: 'number', required: true, defaultValue: String(fundedNights) },
                  { name: 'grossProfit', label: 'Gross profit on those rooms (₦)', type: 'number', required: true, defaultValue: String(Math.round(fundedNights * (o.roomRate - offtakePrice))) },
                  { name: 'advanceReturned', label: 'Advance returned to partners (₦)', type: 'number', required: true, defaultValue: String(Math.round(Math.min(raised, fundedNights * offtakePrice))) },
                  { name: 'note', label: 'Note', type: 'textarea' },
                ]} />
            </Panel>
          ) : null}
        </div>

        <div className="grid content-start gap-6">
          <Panel title="Terms">
            <KeyValue items={[
              ['Rooms', `${o.roomsPerDay} a day × ${o.days} days`],
              ['Room rate', naira(o.roomRate)],
              ['Off-take price', `${naira(offtakePrice)} (${o.offtakePercent}%)`],
              ['Advance', naira(o.totalAdvance)],
              ['Lots', `${o.totalLots} × ${naira(o.lotAmount)}`],
              ['Profit split', `${100 - o.partnerProfitShare}% hotel / ${o.partnerProfitShare}% partners`],
              ['Funding closes', o.fundingDeadline ? formatDate(o.fundingDeadline) : '—'],
              ['Guarantee', o.guarantee?.type === 'deposit' ? 'Caution deposit' : o.guarantee?.type === 'bank_guarantee' ? 'Bank guarantee' : o.guarantee?.type === 'payment_instruction' ? 'Payment instruction' : 'None'],
              ...(o.guarantee?.reference ? [['Guarantee ref', o.guarantee.reference] as [string, string]] : []),
            ]} />
            {o.notes && <p className="mt-4 whitespace-pre-wrap text-sm text-ink-2">{o.notes}</p>}
          </Panel>
          <Panel title="Hotel">
            {o.hotel ? <Link href={`/hotels/${o.hotel.slug}`} target="_blank" className="font-semibold text-ink hover:text-teal-ink">{o.hotel.name}</Link> : <p className="text-muted">{o.hotelName}</p>}
            {o.partnerHotel && <p className="mt-2 text-sm text-ink-2">{o.partnerHotel.name} · {o.partnerHotel.phone}<br />{o.partnerHotel.email}</p>}
            {o.partnerHotel?.discountScheme?.guarantee === 'deposit' && <p className="mt-2 text-sm">Caution deposit: <StatusPill status={o.partnerHotel.discountScheme.depositStatus === 'confirmed' ? 'confirmed' : 'pending'} label={o.partnerHotel.discountScheme.depositStatus === 'confirmed' ? 'Received' : 'Not received'} /></p>}
          </Panel>
        </div>
      </div>
    </>
  )
}
