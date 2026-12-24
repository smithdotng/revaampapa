import type { Metadata } from 'next'
import { AuthShell } from '@/components/AuthShell'
import { RoleAside } from '@/components/RoleAside'
import { PromoterForm } from '@/components/RegisterForms'
import { PROMOTER_WHATSAPP, waHref } from '@/lib/site'

export const metadata: Metadata = { title: 'Become a Revaamp promoter — free' }

export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams
  return (
    <AuthShell title="Become a promoter" intro="Free to join, approved instantly. Get your referral links as soon as you sign in." aside={<RoleAside slug="promoter" />}
      help={
        <p>
          <span className="font-semibold text-white">Need help?</span> Send a message to{' '}
          {PROMOTER_WHATSAPP.map((p, i) => <span key={p}>{i > 0 && ' or '}<a href={waHref(p)} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap font-semibold text-white underline underline-offset-2">{p}</a></span>)}
          {' '}(WhatsApp only).
        </p>
      }
    >
      <PromoterForm referralCode={ref} />
    </AuthShell>
  )
}
