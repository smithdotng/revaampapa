import type { Metadata } from 'next'
import Link from 'next/link'
import { Star } from 'lucide-react'
import { Models } from '@/lib/legacy'
import { requireAdmin, qs, PENDING } from '@/lib/admin'
import { plain } from '@/lib/guard'
import { formatDate, place, mediaUrl, naira, AMENITIES } from '@/lib/format'
import { DashHeader, Panel, EmptyState, StatusPill, Tabs } from '@/components/dash/ui'
import { Actions, QueueItem, Facts, DocLink } from '@/components/admin/ui'
import { Act } from '@/components/admin/Act'
import { approvePartnerHotel, rejectPartnerHotel, togglePartnerHotelFeatured, setPartnerDeposit } from '@/actions/admin'

export const metadata: Metadata = { title: 'Partner hotels' }

/* eslint-disable @typescript-eslint/no-explicit-any */
type SP = { status?: string }

const STATUS: Record<string, object> = {
  pending: PENDING.partnerHotel,
  active: { 'partnerProfile.isActive': true },
  declined: { isSuspended: true },
}

export default async function PartnerHotels({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin()
  const sp = await searchParams
  const status = sp.status ?? 'pending'
  const [items, all, pending, active, declined] = await Promise.all([
    Models.PartnerHotel.find(STATUS[status] || {}).select('-password').populate('partnerProfile.onboardedByPromoter', 'name email userType').populate('partnerProfile.listing', '_id slug name').sort('-createdAt').limit(100).lean(),
    Models.PartnerHotel.countDocuments(),
    ...['pending', 'active', 'declined'].map((s) => Models.PartnerHotel.countDocuments(STATUS[s])),
  ])
  const list = plain<any[]>(items)
  const tab = (s: string) => `/superadmin/partner-hotels${qs({ status: s })}`

  return (
    <>
      <DashHeader title="Partner hotels" intro="Premium Discount Scheme applications. Approve a hotel to publish its listing, send the Offer Letter, confirm its caution deposit, then set up the room off-take." />
      <Tabs items={[
        { label: 'To review', href: tab('pending'), active: status === 'pending', count: pending },
        { label: 'Live', href: tab('active'), active: status === 'active', count: active },
        { label: 'Declined', href: tab('declined'), active: status === 'declined', count: declined },
        { label: 'All', href: tab('all'), active: status === 'all', count: all },
      ]} />
      <Panel pad={false}>
        {list.length === 0 ? <EmptyState title={status === 'pending' ? 'No applications to review' : 'No hotels here'} /> : (
          <ul className="divide-y divide-line">
            {list.map((h) => {
              const pp = h.partnerProfile || {}
              const s = pp.isActive ? 'active' : h.isSuspended ? 'rejected' : 'pending'
              const cover = (h.images || []).find((i: any) => i.isPrimary) || h.images?.[0]
              const d = h.discountScheme || {}
              const hasScheme = d.roomsPerDay > 0 && d.dailyRate > 0
              const guarantee = d.guarantee === 'bank_guarantee' ? 'Bank guarantee per off-take above ₦1m' : d.guarantee === 'payment_instruction' ? 'Payment instruction per off-take above ₦1m' : `Caution deposit ${naira(d.depositAmount || 250000)}`
              return (
                <QueueItem key={h._id} title={h.hotelName}
                  aside={<><StatusPill status={s} label={s === 'rejected' ? 'Declined' : s === 'active' ? 'Live' : undefined} />{pp.placementTier === 'featured' && <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#a24d0e]"><Star className="size-3.5 fill-roof text-roof" /> Featured</span>}</>}
                  meta={`${place(h.location)} · ${h.starRating ? `${h.starRating}★ · ` : ''}${h.numberOfRooms ? `${h.numberOfRooms} rooms · ` : ''}applied ${formatDate(h.createdAt)}`}
                  actions={
                    <Actions>
                      {s !== 'active' && <Act action={approvePartnerHotel} id={h._id} variant="ok" label="Approve and publish" />}
                      {s !== 'rejected' && <Act action={rejectPartnerHotel} id={h._id} variant="danger" label={s === 'active' ? 'Take down' : 'Decline'} ask={[{ name: 'reason', label: 'Reason', type: 'textarea' }]} submitLabel={s === 'active' ? 'Take down' : 'Decline'} />}
                      {s === 'active' && <Act action={togglePartnerHotelFeatured} id={h._id} label={pp.placementTier === 'featured' ? 'Make standard' : 'Make featured'} />}
                      {s === 'active' && pp.listing && <Link href={`/superadmin/offtakes/new?hotel=${pp.listing._id}&partner=${h._id}`} className="btn btn-primary min-h-10 px-4 text-sm">Set up off-take</Link>}
                      {hasScheme && d.guarantee === 'deposit' && d.depositStatus !== 'confirmed' && <Act action={setPartnerDeposit} id={h._id} extra={{ status: 'confirmed' }} label="Deposit received" ask={[{ name: 'reference', label: 'Transfer reference', defaultValue: d.depositReference || '' }]} submitLabel="Mark received" />}
                      {d.depositStatus === 'confirmed' && <Act action={setPartnerDeposit} id={h._id} extra={{ status: 'refunded' }} label="Deposit refunded" confirm="Mark the ₦250,000 caution deposit as refunded to the hotel?" submitLabel="Mark refunded" />}
                      {pp.listing?.slug && <Link href={`/hotels/${pp.listing.slug}`} target="_blank" className="btn btn-ghost min-h-10 px-4 text-sm">View listing</Link>}
                    </Actions>
                  }>
                  <div className="flex gap-4">
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={mediaUrl(cover.url)} alt="" className="hidden h-20 w-28 shrink-0 rounded-[var(--radius-sm)] object-cover sm:block" loading="lazy" />
                    )}
                    <div className="min-w-0 flex-1">
                      <Facts items={[
                        ['Contact', `${h.name}${h.position ? `, ${h.position}` : ''}`],
                        ['Email', h.email],
                        ['Phone', h.phone],
                        ['Commission', pp.commissionRate ? `${pp.commissionRate}%` : undefined],
                        ['Onboarded by', pp.onboardedByPromoter ? `${pp.onboardedByPromoter.name} (${pp.onboardedByPromoter.userType?.replace('_', ' ')})` : undefined],
                        ['Amenities', (h.amenities || []).map((a: string) => AMENITIES[a] || a).join(', ')],
                      ]} />
                      {hasScheme && (
                        <div className="mt-3 rounded-[var(--radius-sm)] bg-paper p-3">
                          <p className="mb-1.5 text-xs font-semibold text-muted">Premium Discount Scheme proposal</p>
                          <Facts items={[
                            ['Rooms a day', d.roomsPerDay],
                            ['Daily rate', naira(d.dailyRate)],
                            ['Period', `${d.offtakeDays} days`],
                            ['Advance at 40%', naira(d.roomsPerDay * d.dailyRate * 0.4 * d.offtakeDays)],
                            ['Guarantee', guarantee],
                            ['Deposit', d.guarantee === 'deposit' ? <StatusPill status={d.depositStatus === 'confirmed' ? 'confirmed' : d.depositStatus === 'refunded' ? 'closed' : 'pending'} label={d.depositStatus === 'confirmed' ? 'Received' : d.depositStatus === 'refunded' ? 'Refunded' : d.depositReference ? `Ref ${d.depositReference}` : 'Not paid'} /> : undefined],
                          ]} />
                          {d.depositProof && <div className="mt-2"><DocLink url={d.depositProof} label="Deposit receipt" /></div>}
                        </div>
                      )}
                      <div className="mt-2 flex flex-wrap gap-4">
                        {h.cacCertificate?.url && <DocLink url={h.cacCertificate.url} label="CAC certificate" />}
                        {h.hotelLicence?.url && <DocLink url={h.hotelLicence.url} label="Hotel licence" />}
                        {h.ratePolicy?.url && <DocLink url={h.ratePolicy.url} label="Rate policy" />}
                      </div>
                    </div>
                  </div>
                </QueueItem>
              )
            })}
          </ul>
        )}
      </Panel>
    </>
  )
}
