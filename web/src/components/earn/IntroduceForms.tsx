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
  return (
    <form action={action} onSubmit={(ev) => { ev.preventDefault(); submitWithUploads(new FormData(ev.currentTarget), action, setBusy) }} className={card}>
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
                <span className="mt-1 block text-sm text-ink-2">{o.key === 'A' ? 'Listing fee from ₦20,000. Seller pays at least 5% agency fee. Shared 5 times a month; Revaamp handles enquiries.' : 'Listing fee from ₦10,000 for up to 5 properties, plus ₦10,000 a month. Shared once a week.'}</span>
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
          <Field label="Agency fee payable by the owner" name="agencyFeeOwner" optional defaultValue={v.agencyFeeOwner} placeholder="e.g. 5% or ₦500,000" />
          <Field label="Agency fee payable to you" name="agencyFeePromoter" optional defaultValue={v.agencyFeePromoter} placeholder="e.g. 2%" />
          <Select label="How often it’s shared" name="shareFrequency" required options={[['weekly', 'Once a week (included)'], ['twice_weekly', 'Twice a week (₦10,000 extra weekly)']]} defaultValue={v.shareFrequency || 'weekly'} error={e.shareFrequency} />
        </div>
      )}
      {option === 'A' && (
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Agency fee (% of price)" name="agencyFeePercent" type="number" min={5} step="0.5" required defaultValue={v.agencyFeePercent || '5'} error={e.agencyFeePercent} hint="At least 5%, paid by the seller" />
          <Field label="Inspection agent" name="inspectionAgentName" optional defaultValue={v.inspectionAgentName} />
          <Field label="Inspection agent’s phone" name="inspectionAgentPhone" type="tel" optional defaultValue={v.inspectionAgentPhone} error={e.inspectionAgentPhone} />
        </div>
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
