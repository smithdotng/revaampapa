'use client'
import { useActionState, useState } from 'react'
import { introduceProperty, introduceBuyer, introduceHotel } from '@/actions/earn'
import { initialState } from '@/lib/form'
import { PROPERTY_TYPES } from '@/lib/format'
import { Field, TextArea, Select, FileField, SubmitButton, FormAlert, Checkbox } from '@/components/forms'
import { AGENCY_OPTIONS, AGENCY_NOTE } from '@/lib/site'
import { submitWithUploads } from '@/lib/upload-client'

const card = 'grid gap-5 rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:p-7'

export function IntroducePropertyForm({ defaultOption }: { defaultOption?: 'A' | 'B' }) {
  const [s, action, pending] = useActionState(introduceProperty, initialState)
  const [busy, setBusy] = useState(false)
  const v = s.values || {}; const e = s.fieldErrors || {}
  const [option, setOption] = useState<'A' | 'B' | ''>((v.listingOption as 'A' | 'B') || defaultOption || '')
  // live agency fee estimate, read from the form as the promoter types
  const [fee, setFee] = useState({ price: Number(v.propertyValue) || 0, type: v.agencyFeeType || 'percent', percent: Number(v.agencyFeePercent) || 5, amount: Number(v.agencyFeeAmount) || 0 })
  const readFee = (f: HTMLFormElement) => {
    const val = (n: string) => (f.elements.namedItem(n) as HTMLInputElement | null)?.value ?? ''
    setFee({ price: Number(val('propertyValue')) || 0, type: val('agencyFeeType') || 'percent', percent: Number(val('agencyFeePercent')) || 0, amount: Number(val('agencyFeeAmount')) || 0 })
  }
  const feeType = fee.type
  const feeNaira = feeType === 'percent' ? (fee.price && fee.percent ? Math.round((fee.price * fee.percent) / 100) : 0) : fee.amount
  const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`
  return (
    <form action={action} onChange={(ev) => readFee(ev.currentTarget)} onSubmit={(ev) => { ev.preventDefault(); submitWithUploads(new FormData(ev.currentTarget), action, setBusy) }} className={card}>
      <FormAlert error={s.error} />
      <fieldset className="grid gap-3">
        <legend className="t-3">Listing option</legend>
        <p className="-mt-1 text-sm text-muted">The Revaamp Agency Scheme lists every property through a promoter, under one of two options.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {AGENCY_OPTIONS.map((o) => (
            <label key={o.key} className={`flex cursor-pointer gap-3 rounded-[var(--radius-md)] border p-4 transition-colors ${option === o.key ? 'border-lagoon bg-mist' : 'border-line-2 hover:border-ink'}`}>
              <input type="radio" name="listingOption" value={o.key} required checked={option === o.key} onChange={() => setOption(o.key)} className="mt-1 size-4 accent-[var(--color-lagoon)]" />
              <span>
                <span className="block font-semibold">{o.name}: {o.forWhom}</span>
                <span className="mt-1 block text-sm text-ink-2">{o.key === 'A' ? 'For sale only. Listing fee from ₦20,000. Revaamp sets the agency fee, at least 5%, paid by the seller, and handles every enquiry.' : 'For sale or lease. Listing fee from ₦10,000 for up to 5 properties, plus ₦10,000 a month. You set the agency fee and handle every enquiry.'}</span>
              </span>
            </label>
          ))}
        </div>
        {e.listingOption && <p className="field-hint !mt-0 !text-danger">{e.listingOption}</p>}
      </fieldset>

      <h2 className="t-3 mt-2">{option === 'A' ? 'The project' : 'The property'}</h2>
      <Field label={option === 'A' ? 'Project name and description' : 'What is it?'} name="propertyTitle" required defaultValue={v.propertyTitle} error={e.propertyTitle} placeholder={option === 'A' ? 'e.g. Sunrise Estate, 40 units of 3-bed terraces' : 'e.g. 2 plots of land with C of O, Lugbe'} />
      <div className="grid gap-5 sm:grid-cols-3">
        <Select label="Type" name="propertyType" required options={Object.entries(PROPERTY_TYPES)} defaultValue={v.propertyType} error={e.propertyType} />
        <Field label="Location" name="propertyLocation" required defaultValue={v.propertyLocation} error={e.propertyLocation} placeholder="City, state" />
        <Field label={option === 'A' ? 'Prices from (₦)' : 'Asking price (₦)'} name="propertyValue" type="number" min={0} optional defaultValue={v.propertyValue} />
      </div>
      {option === 'B' && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Select label="For sale or lease" name="listingPurpose" required options={[['sale', 'For sale'], ['lease', 'For lease']]} defaultValue={v.listingPurpose} error={e.listingPurpose} />
          <Field label="Number of properties" name="propertyCount" type="number" min={1} max={5} required defaultValue={v.propertyCount || '1'} error={e.propertyCount} hint="Up to 5 under one listing fee" />
          <Select label="How often it’s shared" name="shareFrequency" required options={[['weekly', 'Once a week (included)'], ['twice_weekly', 'Twice a week (₦10,000 extra weekly)']]} defaultValue={v.shareFrequency || 'weekly'} error={e.shareFrequency} />
        </div>
      )}
      {option === 'A' && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Inspection agent" name="inspectionAgentName" optional defaultValue={v.inspectionAgentName} />
          <Field label="Inspection agent’s phone" name="inspectionAgentPhone" type="tel" optional defaultValue={v.inspectionAgentPhone} error={e.inspectionAgentPhone} />
        </div>
      )}
      {option === 'A' && (
        <p className="rounded-[var(--radius-md)] bg-mist px-4 py-3 text-sm text-lagoon">
          <strong>Agency fee:</strong> Revaamp sets the agency fee for Option A listings, at least 5% of the price, paid by the seller. You’ll see it on this listing once it’s set.
        </p>
      )}
      {option === 'B' && (
        <fieldset className="grid gap-4 rounded-[var(--radius-md)] border border-line-2 bg-white p-5">
          <legend className="px-1 font-semibold">Agency fee for this listing</legend>
          <p className="-mt-1 text-sm text-ink-2">Set the fee for this listing. You handle every enquiry, so agree it with the owner first.</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <Select label="Charge it as" name="agencyFeeType" required options={[['percent', 'A percentage of the price'], ['fixed', 'A fixed amount']]} defaultValue={v.agencyFeeType || 'percent'} error={e.agencyFeeType} />
            {fee.type === 'percent' ? (
              <Field key="pct" label="Agency fee (% of the price)" name="agencyFeePercent" type="number" min={0.5} max={100} step="0.5" required defaultValue={v.agencyFeePercent || '5'} error={e.agencyFeePercent} />
            ) : (
              <Field key="amt" label="Agency fee (₦)" name="agencyFeeAmount" type="number" min={1} step="1" required defaultValue={v.agencyFeeAmount} error={e.agencyFeeAmount} placeholder="e.g. 500000" />
            )}
          </div>
          <p className="text-sm" aria-live="polite">
            {feeNaira > 0
              ? <>Agency fee: <strong>{naira(feeNaira)}</strong>{feeType === 'percent' && <> ({fee.percent}% of {naira(fee.price)})</>}{fee.price > 0 && feeType === 'fixed' && <> ({((feeNaira / fee.price) * 100).toFixed(1)}% of the price)</>}</>
              : feeType === 'percent' ? <span className="text-muted">Enter the price above to see the fee in naira.</span> : null}
          </p>
        </fieldset>
      )}
      <TextArea label="Anything else we should know" name="propertyDescription" optional rows={3} defaultValue={v.propertyDescription} />

      <h2 className="t-3 mt-2">{option === 'A' ? 'The owner, developer or attorney' : 'The owner'}</h2>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Name" name="ownerName" required defaultValue={v.ownerName} error={e.ownerName} />
        <Field label="Phone" name="ownerPhone" type="tel" required defaultValue={v.ownerPhone} error={e.ownerPhone} />
        <Field label="Email" name="ownerEmail" type="email" optional defaultValue={v.ownerEmail} error={e.ownerEmail} />
      </div>
      <FileField label="Photos or documents" name="documents" accept="image/*,.pdf,.doc,.docx" multiple optional hint="Up to 6 files, 10MB each" />
      {e.documents && <p className="field-hint !mt-0 !text-danger">{e.documents}</p>}
      {option === 'A' && (
        <>
          <Checkbox name="ownerConsent" required defaultChecked={v.ownerConsent === 'on'}>
            The owner appoints Revacom Limited as agent to find buyers through the Revaamp Agency App. Where Revacom collects payment, it pays the owner after deducting its agency fee; where the buyer pays the owner directly, the owner pays Revacom the agreed fee within 3 working days.
          </Checkbox>
          {e.ownerConsent && <p className="field-hint !mt-0 !text-danger">{e.ownerConsent}</p>}
        </>
      )}
      <p className="text-sm text-muted">Revaamp confirms the listing fee and how to pay when we contact the owner. {AGENCY_NOTE}</p>
      <SubmitButton className="btn btn-primary justify-self-start" pending={pending || busy} pendingText="Submitting…">{option ? `List under Option ${option}` : 'Introduce this property'}</SubmitButton>
    </form>
  )
}

export function IntroduceBuyerForm({ properties }: { properties: [string, string][] }) {
  const [s, action] = useActionState(introduceBuyer, initialState)
  const v = s.values || {}; const e = s.fieldErrors || {}
  return (
    <form action={action} className={card}>
      <FormAlert error={s.error} />
      <h2 className="t-3">The buyer</h2>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Name" name="buyerName" required defaultValue={v.buyerName} error={e.buyerName} />
        <Field label="Phone" name="buyerPhone" type="tel" required defaultValue={v.buyerPhone} error={e.buyerPhone} />
        <Field label="Email" name="buyerEmail" type="email" optional defaultValue={v.buyerEmail} error={e.buyerEmail} />
      </div>
      <h2 className="t-3 mt-2">What they want</h2>
      <Select label="A listing they’re interested in" name="propertyInterested" optional options={properties} defaultValue={v.propertyInterested} placeholder="None in particular" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Budget (₦)" name="budget" type="number" min={0} optional defaultValue={v.budget} />
        <Field label="Preferred location" name="locationPreference" optional defaultValue={v.locationPreference} error={e.locationPreference} placeholder="e.g. Gwarinpa or Lugbe" />
      </div>
      <TextArea label="Notes" name="message" optional rows={3} defaultValue={v.message} placeholder="Type of property, timeline, how they’ll pay" />
      <SubmitButton className="btn btn-primary justify-self-start" pendingText="Submitting…">Introduce this buyer</SubmitButton>
    </form>
  )
}

export function IntroduceHotelForm() {
  const [s, action] = useActionState(introduceHotel, initialState)
  const v = s.values || {}; const e = s.fieldErrors || {}
  return (
    <form action={action} className={card}>
      <FormAlert error={s.error} />
      <h2 className="t-3">The hotel</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Hotel name" name="hotelName" required defaultValue={v.hotelName} error={e.hotelName} />
        <Field label="City and state" name="hotelLocation" required defaultValue={v.hotelLocation} error={e.hotelLocation} />
      </div>
      <Field label="Address" name="hotelAddress" optional defaultValue={v.hotelAddress} />
      <h2 className="t-3 mt-2">Who to speak to</h2>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Contact person" name="contactPerson" required defaultValue={v.contactPerson} error={e.contactPerson} />
        <Field label="Phone" name="contactPhone" type="tel" required defaultValue={v.contactPhone} error={e.contactPhone} />
        <Field label="Email" name="contactEmail" type="email" optional defaultValue={v.contactEmail} error={e.contactEmail} />
      </div>
      <SubmitButton className="btn btn-primary justify-self-start" pendingText="Submitting…">Introduce this hotel</SubmitButton>
    </form>
  )
}
