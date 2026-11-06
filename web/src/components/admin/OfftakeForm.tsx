'use client'
import { useActionState, useState } from 'react'
import { saveOfftake } from '@/actions/offtake'
import { initialState } from '@/lib/form'
import { Field, TextArea, Select, Checkbox, SubmitButton, FormAlert } from '@/components/forms'

type Prefill = { hotel?: string; partnerHotel?: string; roomsPerDay?: number; days?: number; roomRate?: number; guaranteeType?: string; guaranteeReference?: string }
const ngn = (n: number) => '₦' + Math.round(n || 0).toLocaleString('en-NG')

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:p-7 lg:grid-cols-[220px_1fr] lg:gap-10">
      <div><h2 className="font-sans text-[1.05rem] font-semibold tracking-normal">{title}</h2>{hint && <p className="mt-1 text-sm text-muted">{hint}</p>}</div>
      <div className="grid content-start gap-5">{children}</div>
    </section>
  )
}

export function OfftakeForm({ hotels, prefill = {} }: { hotels: [string, string][]; prefill?: Prefill }) {
  const [state, action, pending] = useActionState(saveOfftake, initialState)
  const v = state.values || {}
  const e = state.fieldErrors || {}
  const init = (k: string, d: unknown) => Number(v[k] ?? d) || 0
  const [f, setF] = useState({
    rooms: init('roomsPerDay', prefill.roomsPerDay), days: init('days', prefill.days), rate: init('roomRate', prefill.roomRate),
    pct: init('offtakePercent', 40), share: init('partnerProfitShare', 20), lots: init('totalLots', 10),
  })
  const set = (k: keyof typeof f) => (ev: React.ChangeEvent<HTMLInputElement>) => { const n = Number(ev.currentTarget.value); setF((x) => ({ ...x, [k]: n })) }
  const advance = f.rooms * f.days * f.rate * (f.pct / 100)
  const perRoomProfit = f.rate * (1 - f.pct / 100)

  return (
    <form action={action} className="grid gap-5">
      {prefill.partnerHotel && <input type="hidden" name="partnerHotel" value={prefill.partnerHotel} />}
      <FormAlert error={state.error} />
      <Section title="Hotel and rooms" hint="From the hotel’s Offer Letter.">
        <Select label="Hotel" name="hotel" required options={hotels} defaultValue={v.hotel ?? prefill.hotel} error={e.hotel} placeholder="Choose a hotel" />
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Rooms a day" name="roomsPerDay" type="number" min={1} required defaultValue={v.roomsPerDay ?? prefill.roomsPerDay} error={e.roomsPerDay} onChange={set('rooms')} />
          <Field label="Number of days" name="days" type="number" min={1} required defaultValue={v.days ?? prefill.days} error={e.days} onChange={set('days')} />
          <Field label="Daily room rate (₦)" name="roomRate" type="number" min={1} step="any" required defaultValue={v.roomRate ?? prefill.roomRate} error={e.roomRate} onChange={set('rate')} />
        </div>
      </Section>

      <Section title="Terms" hint="The scheme’s standard terms are 40% upfront and 20% of the profit to partners.">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Off-take price (% of rate)" name="offtakePercent" type="number" min={1} max={100} step="0.5" defaultValue={v.offtakePercent ?? 40} error={e.offtakePercent} onChange={set('pct')} />
          <Field label="Partners’ profit share (%)" name="partnerProfitShare" type="number" min={0} max={100} step="0.5" defaultValue={v.partnerProfitShare ?? 20} error={e.partnerProfitShare} onChange={set('share')} />
          <Field label="Number of lots" name="totalLots" type="number" min={1} required defaultValue={v.totalLots ?? 10} error={e.totalLots} onChange={set('lots')} />
        </div>
        {advance > 0 && (
          <dl className="grid gap-x-6 gap-y-2 rounded-[var(--radius-md)] bg-mist p-5 text-[0.95rem] sm:grid-cols-[1fr_auto]">
            <dt className="text-ink-2">Total advance paid to the hotel</dt><dd className="font-display text-xl font-semibold">{ngn(advance)}</dd>
            <dt className="text-ink-2">One lot</dt><dd className="font-semibold">{f.lots > 0 ? ngn(Math.ceil(advance / f.lots)) : '—'}</dd>
            <dt className="text-ink-2">Profit per room sold at the full rate</dt><dd className="font-semibold">{ngn(perRoomProfit)}</dd>
            <dt className="text-ink-2">Hotel / partners per room</dt><dd className="font-semibold">{ngn(perRoomProfit * (1 - f.share / 100))} / {ngn(perRoomProfit * (f.share / 100))}</dd>
            <dt className="text-ink-2">Partners’ profit if every room sells</dt><dd className="font-semibold text-ok">{ngn(perRoomProfit * (f.share / 100) * f.rooms * f.days)}</dd>
          </dl>
        )}
      </Section>

      <Section title="Dates">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Funding closes" name="fundingDeadline" type="date" optional defaultValue={v.fundingDeadline} />
          <Field label="Off-take starts" name="startDate" type="date" optional defaultValue={v.startDate} />
          <Field label="Off-take ends" name="endDate" type="date" optional defaultValue={v.endDate} />
        </div>
      </Section>

      <Section title="Payment guarantee" hint="Required for off-takes above ₦1,000,000 when the hotel hasn’t paid a caution deposit.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Select label="Guarantee" name="guaranteeType" defaultValue={v.guaranteeType ?? prefill.guaranteeType ?? 'deposit'}
            options={[['deposit', '₦250,000 caution deposit'], ['bank_guarantee', 'Bank guarantee'], ['payment_instruction', 'Irrevocable payment instruction'], ['none', 'None (under ₦1,000,000)']]} />
          <Field label="Reference" name="guaranteeReference" optional defaultValue={v.guaranteeReference ?? prefill.guaranteeReference} />
        </div>
        <TextArea label="Notes for partners" name="notes" optional rows={3} defaultValue={v.notes} />
        <Checkbox name="emailPartners" defaultChecked={v.emailPartners ? v.emailPartners === 'on' : true}>Email every promoter and business partner about this off-take</Checkbox>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-[var(--radius-lg)] sm:border sm:bg-white sm:px-6">
        <p className="text-sm text-muted">Partners can fund lots as soon as it’s published.</p>
        <SubmitButton className="btn btn-primary" pending={pending} pendingText="Publishing…">Publish off-take</SubmitButton>
      </div>
    </form>
  )
}
