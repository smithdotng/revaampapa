import type { Metadata } from 'next'
import { Fragment } from 'react'
import { SITE, telHref } from '@/lib/site'
import { ContactForm } from './ContactForm'

export const metadata: Metadata = { title: 'Contact us', description: 'Talk to the RevaampAPA team in Utako, Abuja.' }

// ?subject=vendor preselects the topic for links from the roles list
const PRESET: Record<string, string> = { vendor: 'Building materials Partner Vendor', hotel: 'Partner hotels & Premium Discount Scheme' }

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const { subject } = await searchParams
  return (
    <div className="wrap grid grid-cols-1 gap-14 py-12 md:py-16 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div>
        <h1 className="t-1">Talk to us</h1>
        <p className="lede mt-3">Questions about a listing, a partnership or your account. We reply within one working day.</p>
        <div className="mt-10 rounded-[var(--radius-lg)] border border-line bg-white p-6 md:p-8"><ContactForm subject={subject ? PRESET[subject] : undefined} /></div>
      </div>
      <aside className="grid content-start gap-10 lg:pt-24">
        <section>
          <h2 className="t-3">Visit</h2>
          <address className="mt-2 not-italic leading-relaxed text-ink-2">{SITE.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
          <a className="link mt-2 inline-block text-sm" href="https://www.google.com/maps/search/?api=1&query=2+Ahmadu+Ali+Crescent+Utako+Abuja" target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
        </section>
        <section>
          <h2 className="t-3">Email</h2>
          <p className="mt-2 grid gap-1"><a href={`mailto:${SITE.email}`} className="link">{SITE.email}</a><a href={`mailto:${SITE.supportEmail}`} className="link">{SITE.supportEmail}</a></p>
        </section>
        <section>
          <h2 className="t-3">Call</h2>
          <p className="mt-2 grid gap-1">{SITE.phones.map((p) => <a key={p} href={telHref(p)} className="link">{p}</a>)}</p>
        </section>
        <section>
          <h2 className="t-3">Office hours</h2>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-ink-2">
            {SITE.hours.map(([d, h]) => (<Fragment key={d}><dt>{d}</dt><dd>{h}</dd></Fragment>))}
          </dl>
        </section>
      </aside>
    </div>
  )
}
