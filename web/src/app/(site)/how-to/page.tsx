import type { Metadata } from 'next'
import Link from 'next/link'
import { HOW_TO_VIDEOS } from '@/lib/site'

export const metadata: Metadata = {
  title: 'How-to videos',
  description: 'Short videos showing how to use Revaamp: listing a property, the Agency Scheme options and more.',
}

export default function HowToPage() {
  return (
    <>
      <section className="bg-lagoon text-white">
        <div className="wrap py-14 md:py-16">
          <h1 className="t-1 text-white">How-to videos</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/75">Short videos that show you how to get things done on Revaamp, step by step. Each one has the steps written out underneath too.</p>
        </div>
      </section>

      <section className="wrap py-14 md:py-16">
        <p className="text-sm font-medium text-muted" aria-live="polite">{HOW_TO_VIDEOS.length} {HOW_TO_VIDEOS.length === 1 ? 'video' : 'videos'}</p>
        <ul className="mt-6 grid grid-cols-1 gap-12">
          {HOW_TO_VIDEOS.map((v) => (
            <li key={v.slug} id={v.slug} className="scroll-mt-28">
              <article className="grid grid-cols-1 gap-8 rounded-[var(--radius-xl)] border border-line bg-white p-5 sm:p-8 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)] md:gap-12">
                <video
                  className="mx-auto aspect-[9/16] w-full max-w-[340px] rounded-[var(--radius-lg)] bg-lagoon object-cover"
                  src={v.src}
                  poster={v.poster}
                  controls
                  playsInline
                  preload="none"
                  aria-label={v.title}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#a3500f]">{v.audience} · {v.duration}</p>
                  <h2 className="t-2 mt-2">{v.title}</h2>
                  <p className="mt-3 text-ink-2">{v.summary}</p>
                  <h3 className="mt-8 font-semibold">What the video shows</h3>
                  <ol className="mt-4 grid gap-4">
                    {v.steps.map((s, i) => (
                      <li key={i} className="flex gap-4">
                        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-roof text-sm font-bold text-ink">{i + 1}</span>
                        <span className="pt-1 text-ink-2">{s}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-8 flex flex-wrap gap-3">
                    {v.cta && <Link href={v.cta.href} className="btn btn-primary">{v.cta.label}</Link>}
                    <a href={v.src} download className="btn btn-ghost">Download the video</a>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
