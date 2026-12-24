import type { Metadata } from 'next'
import Link from 'next/link'
import { Faq } from '@/components/Faq'
import { FAQ } from '@/lib/site'

export const metadata: Metadata = { title: 'How it works', description: 'How buyers, owners, promoters, business partners and hotels use RevaampAPA.' }

type Track = { id: string; label: string; title: string; steps: [string, string][]; note?: React.ReactNode; cta: [string, string] }

const TRACKS: Track[] = [
  {
    id: 'buyers', label: 'Buyers & tenants', title: 'Find and secure a verified property',
    steps: [
      ['Search', 'Filter verified land, buildings, shops, shortlets and business complexes by type, state and price.'],
      ['Ask the owner', 'Send a question from any listing. The owner replies to your email; your details go nowhere else.'],
      ['Inspect and close', 'Arrange an inspection, check the documents and complete the deal with the owner.'],
    ],
    cta: ['Browse properties', '/properties'],
  },
  {
    id: 'owners', label: 'Property owners', title: 'List once, reach the whole network',
    steps: [
      ['Register free', 'Create an owner account in a couple of minutes.'],
      ['List and verify', 'Add photos, price and documents. Pay the ₦20,000 verification fee and our team checks the listing.'],
      ['Get enquiries', 'Your listing goes live to buyers and to promoters who share it. Track enquiries in your dashboard.'],
    ],
    cta: ['List your property', '/register'],
  },
  {
    id: 'promoters', label: 'Promoters', title: 'Share listings, earn on every introduction',
    steps: [
      ['Join free', 'Promoter accounts are approved instantly — no fee.'],
      ['Share your links', 'Your dashboard gives you referral links to share on WhatsApp and social media.'],
      ['Earn', 'Option A listing: 40% of the agency fee. Buyer for an Option A property: 90% of the fee from the buyer plus 50% from the seller. Option B listing: the agency fee you agree with the owner. Introduce a promoter: 70% of the administrative fee they pay on every agency fee they earn.'],
    ],
    note: 'Agency Scheme income carries a 10% administrative fee; other programme income carries 3.5%.',
    cta: ['Become a promoter — free', '/promoter/register'],
  },
  {
    id: 'hotels', label: 'Partner hotels', title: 'The Premium Discount Scheme: working capital for your hotel',
    steps: [
      ['Apply', 'Tell us the number of rooms for daily off-take, your daily room rate and the off-take period you want. Revacom sends a formal Offer Letter.'],
      ['Get paid upfront', 'Revaamp Business Partners and Promoters take up those rooms for the agreed days, paying you 40% of the daily rate in advance. They share your advert with their networks through referral links and QR codes.'],
      ['Share the profit', 'You rent the rooms to your regular guests and guests from our marketing. Gross profit is shared, usually 80% to the hotel and 20% to the partners. On a ₦100,000 room you receive ₦40,000 upfront plus ₦48,000 of the ₦60,000 profit.'],
    ],
    note: 'Hotels pay a refundable ₦250,000 caution deposit, or give an irrevocable payment instruction or bank guarantee for each off-take worth more than ₦1,000,000.',
    cta: ['Join the Premium Discount Scheme', '/partner-hotel/register'],
  },
  {
    id: 'offtakes', label: 'Room off-takes', title: 'Fund hotel room off-takes and share the profit',
    steps: [
      ['Pick an off-take', 'Each off-take is split into lots. Your dashboard shows the hotel, the rooms, the days and what one lot costs.'],
      ['Fund your lots', 'Pay for the lots you want by bank transfer and add the reference. Your share of the advance goes to the hotel at 40% of its room rate.'],
      ['Market and earn', 'Share the hotel with your referral links. When the off-take period ends, your advance comes back with your share of the partners’ 20% of the profit, credited to your wallet.'],
    ],
    note: 'Open to Revaamp promoters and business partners.',
    cta: ['Become a promoter — free', '/promoter/register'],
  },
]

export default function HowItWorks() {
  return (
    <>
      <section className="wrap pb-8 pt-12 md:pt-16">
        <h1 className="t-1 max-w-3xl">How Revaamp works</h1>
        <p className="lede mt-4">Pick the part that applies to you.</p>
        <nav aria-label="Sections" className="mt-8 flex flex-wrap gap-2">
          {TRACKS.map((t) => (
            <a key={t.id} href={`#${t.id}`} className="rounded-full border border-line-2 bg-white px-4 py-2 text-[0.95rem] font-medium text-ink-2 hover:border-ink hover:text-ink">{t.label}</a>
          ))}
        </nav>
      </section>
      {TRACKS.map((t, idx) => (
        <section key={t.id} id={t.id} className={`scroll-mt-20 border-t border-line ${idx % 2 ? 'bg-white' : ''}`} aria-labelledby={`${t.id}-t`}>
          <div className="wrap grid grid-cols-1 gap-10 py-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
            <div>
              <p className="text-sm font-semibold text-teal-ink">{t.label}</p>
              <h2 id={`${t.id}-t`} className="t-2 mt-2">{t.title}</h2>
              <Link href={t.cta[1]} className="btn btn-primary mt-6">{t.cta[0]}</Link>
            </div>
            <div>
              <ol className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-line bg-line md:grid-cols-3">
                {t.steps.map(([s, d], i) => (
                  <li key={s} className={`${idx % 2 ? 'bg-white' : 'bg-paper'} p-6`}>
                    <span className="font-display text-sm font-semibold text-roof">Step {i + 1}</span>
                    <h3 className="t-3 mt-2">{s}</h3>
                    <p className="mt-2 text-[0.95rem] text-ink-2">{d}</p>
                  </li>
                ))}
              </ol>
              {t.note && <p className="mt-5 text-sm text-muted">{t.note}</p>}
            </div>
          </div>
        </section>
      ))}
      <section id="faq" className="border-t border-line">
        <div className="wrap grid grid-cols-1 gap-10 py-20 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <h2 className="t-1">Common questions</h2>
          <Faq items={FAQ} />
        </div>
      </section>
    </>
  )
}
