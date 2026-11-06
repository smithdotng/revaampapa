import type { Metadata } from 'next'
import { AuthShell } from '@/components/AuthShell'
import { RoleAside } from '@/components/RoleAside'
import { PartnerHotelForm } from '@/components/RegisterForms'

export const metadata: Metadata = { title: 'Premium Discount Scheme for hotels', description: 'Get rooms taken up in advance at 40% of your daily rate, immediate working capital, and marketing by Revaamp partners across Africa.' }

export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams
  return (
    <AuthShell wide title="Join the Premium Discount Scheme" intro="Revaamp Business Partners and Promoters take up an agreed number of your rooms for an agreed number of days, paying 40% of your daily rate upfront, and market your hotel across their networks. Gross profit is shared 80% to you and 20% to them." aside={<RoleAside slug="partner-hotel" footer="Partner hotels don’t have a sign-in area. Revacom emails you the Offer Letter and keeps you updated on each off-take." />}>
      <PartnerHotelForm referralCode={ref} />
    </AuthShell>
  )
}
