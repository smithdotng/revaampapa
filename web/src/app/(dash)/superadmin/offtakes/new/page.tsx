import type { Metadata } from 'next'
import { Models, mongoose } from '@/lib/legacy'
import { requireAdmin } from '@/lib/admin'
import { DashHeader } from '@/components/dash/ui'
import { OfftakeForm } from '@/components/admin/OfftakeForm'

export const metadata: Metadata = { title: 'New off-take' }

/* eslint-disable @typescript-eslint/no-explicit-any */

export default async function NewOfftake({ searchParams }: { searchParams: Promise<{ hotel?: string; partner?: string }> }) {
  await requireAdmin()
  const sp = await searchParams
  const hotels = ((await Models.Hotel.find({ isActive: true }).select('name location').sort('name').lean()) as any[])
    .map((h) => [String(h._id), [h.name, h.location?.city].filter(Boolean).join(' — ')] as [string, string])
  const partner: any = sp.partner && mongoose.isValidObjectId(sp.partner) ? await Models.PartnerHotel.findById(sp.partner).select('discountScheme partnerProfile.listing').lean() : null
  const d = partner?.discountScheme || {}
  const hotel = sp.hotel && mongoose.isValidObjectId(sp.hotel) ? sp.hotel : partner?.partnerProfile?.listing ? String(partner.partnerProfile.listing) : undefined
  return (
    <>
      <DashHeader back={{ label: '← Room off-takes', href: '/superadmin/offtakes' }} title="New room off-take"
        intro={partner ? 'Filled in from the hotel’s Premium Discount Scheme application. Adjust to match the Offer Letter.' : 'Set out the rooms, days and rate agreed with the hotel, then split the advance into lots for partners to fund.'} />
      <OfftakeForm hotels={hotels} prefill={{
        hotel,
        partnerHotel: partner ? String(partner._id) : undefined,
        roomsPerDay: d.roomsPerDay || undefined,
        days: d.offtakeDays || undefined,
        roomRate: d.dailyRate || undefined,
        guaranteeType: d.guarantee,
        guaranteeReference: d.depositReference,
      }} />
    </>
  )
}
