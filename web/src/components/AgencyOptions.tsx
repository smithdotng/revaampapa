import Link from 'next/link'
import { AGENCY_OPTIONS, AGENCY_NOTE } from '@/lib/site'

/**
 * The Revaamp Agency Scheme's two listing options, as cards.
 * `listHref` adds a "List under Option X" button to each card (`?option=A|B` is appended).
 */
export function AgencyOptions({ listHref, compact = false }: { listHref?: string; compact?: boolean }) {
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {AGENCY_OPTIONS.map((o) => (
          <article key={o.key} className={`flex flex-col gap-4 rounded-[var(--radius-lg)] border border-line bg-white ${compact ? 'p-5' : 'p-6 sm:p-7'}`}>
            <div>
              <h3 className={`font-display font-semibold tracking-tight text-lagoon ${compact ? 'text-2xl' : 'text-3xl'}`}>{o.name}</h3>
              <p className="mt-0.5 text-sm font-semibold text-[#a3500f]">{o.forWhom}</p>
            </div>
            <ul className="grid gap-2.5 text-ink-2">
              {o.terms.map((t) => (
                <li key={t.text} className="flex gap-3">
                  <span aria-hidden className="mt-[0.7em] h-[2px] w-3 shrink-0 bg-roof" />
                  <span>{t.text}{t.strong && <strong className="text-ink">{t.strong}</strong>}{t.after}</span>
                </li>
              ))}
            </ul>
            {listHref && (
              <Link href={`${listHref}?option=${o.key}`} className="btn btn-ghost mt-auto justify-self-start self-start">List under {o.name}</Link>
            )}
          </article>
        ))}
      </div>
      <p className="text-sm text-muted">{AGENCY_NOTE}</p>
    </div>
  )
}
