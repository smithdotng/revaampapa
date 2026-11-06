'use client'
import { useActionState, useState } from 'react'
import { commitToOfftake } from '@/actions/offtake'
import { initialState } from '@/lib/form'
import { Field, FileField, SubmitButton, FormAlert } from '@/components/forms'
import { submitWithUploads } from '@/lib/upload-client'

const ngn = (n: number) => '₦' + Math.round(n || 0).toLocaleString('en-NG')

export function OfftakeCommitForm({ offtakeId, lotsLeft, lotAmount, profitPerLot, bank }: {
  offtakeId: string; lotsLeft: number; lotAmount: number; profitPerLot: number; bank: { bank: string; name: string; number: string }
}) {
  const [s, action, pending] = useActionState(commitToOfftake, initialState)
  const [busy, setBusy] = useState(false)
  const [lots, setLots] = useState(1)
  if (s.ok) return <FormAlert message={s.message} />
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); submitWithUploads(new FormData(ev.currentTarget), action, setBusy) }} className="grid gap-4">
      <input type="hidden" name="offtakeId" value={offtakeId} />
      <FormAlert error={s.error} />
      <Field label="Lots to fund" name="lots" type="number" min={1} max={lotsLeft} required value={lots}
        onChange={(e) => { const n = Math.max(1, Math.min(lotsLeft, parseInt(e.currentTarget.value) || 1)); setLots(n) }} error={s.fieldErrors?.lots} hint={`${lotsLeft} left`} />
      <dl className="grid grid-cols-[1fr_auto] gap-2 text-sm">
        <dt className="text-muted">You pay now</dt><dd className="text-right font-semibold">{ngn(lots * lotAmount)}</dd>
        <dt className="text-muted">Profit share if every room sells</dt><dd className="text-right font-semibold text-ok">{ngn(lots * profitPerLot)}</dd>
      </dl>
      <div className="rounded-[var(--radius-sm)] bg-mist p-3 text-sm">
        <p className="text-muted">Transfer to</p>
        <p className="font-semibold">{bank.name} · {bank.bank}</p>
        <p className="font-display text-lg font-semibold tracking-wide">{bank.number}</p>
      </div>
      <Field label="Transfer reference" name="paymentReference" required defaultValue={s.values?.paymentReference} error={s.fieldErrors?.paymentReference} />
      <FileField label="Receipt" name="paymentProof" accept=".pdf,.jpg,.jpeg,.png,.webp" optional hint="PDF or image, up to 10MB" />
      <SubmitButton className="btn btn-primary" pending={pending || busy} pendingText="Saving…">Fund {lots} lot{lots > 1 ? 's' : ''}</SubmitButton>
    </form>
  )
}
