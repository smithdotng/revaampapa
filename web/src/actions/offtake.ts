'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { Models, mongoose } from '@/lib/legacy'
import { requireAdmin } from '@/lib/admin'
import { requireRole } from '@/lib/guard'
import { setNotice } from '@/lib/notice'
import { sendMail, emailShell, esc } from '@/lib/mail'
import { SITE } from '@/lib/site'
import { type FormState, formValues, str } from '@/lib/form'
import { hasFile, validateFile, saveUpload, UploadError } from '@/lib/uploads'
import type { AdminResult } from './admin'

/* eslint-disable @typescript-eslint/no-explicit-any */

const isId = (v: string) => mongoose.isValidObjectId(v)
const ngn = (n: number) => '₦' + Math.round(n || 0).toLocaleString('en-NG')
const num = (fd: FormData, k: string) => {
  const n = Number(str(fd, k))
  return str(fd, k) === '' || !Number.isFinite(n) ? undefined : n
}
const day = (s: string) => (s ? new Date(s) : undefined)

async function mail(to: string | undefined, subject: string, title: string, body: string) {
  if (!to) return
  try {
    await sendMail(to, subject, emailShell(title, body))
  } catch (err) {
    console.error('[offtake mail]', subject, (err as Error).message)
  }
}

function refresh(id?: string) {
  revalidatePath('/superadmin', 'layout')
  revalidatePath('/promoter/offtakes')
  revalidatePath('/business-partner/offtakes')
  if (id) revalidatePath(`/superadmin/offtakes/${id}`)
}

/** Lots already taken: confirmed, plus pending ones still waiting on a payment check. */
async function lotsTaken(offtakeId: unknown) {
  const rows = (await Models.OfftakeCommitment.find({ offtake: offtakeId, status: { $in: ['pending', 'confirmed'] } }).select('lots status').lean()) as any[]
  return {
    confirmed: rows.filter((r) => r.status === 'confirmed').reduce((t, r) => t + r.lots, 0),
    pending: rows.filter((r) => r.status === 'pending').reduce((t, r) => t + r.lots, 0),
  }
}

/* ───────────── Superadmin: create an off-take ───────────── */

export async function saveOfftake(_p: FormState, fd: FormData): Promise<FormState> {
  const v = await requireAdmin()
  const values = formValues(fd)
  const e: Record<string, string> = {}
  const hotelId = str(fd, 'hotel')
  const roomsPerDay = num(fd, 'roomsPerDay') ?? 0
  const days = num(fd, 'days') ?? 0
  const roomRate = num(fd, 'roomRate') ?? 0
  const offtakePercent = num(fd, 'offtakePercent') ?? 40
  const partnerProfitShare = num(fd, 'partnerProfitShare') ?? 20
  const totalLots = Math.floor(num(fd, 'totalLots') ?? 0)
  if (!isId(hotelId)) e.hotel = 'Choose the hotel.'
  if (!(roomsPerDay >= 1)) e.roomsPerDay = 'At least one room a day.'
  if (!(days >= 1)) e.days = 'At least one day.'
  if (!(roomRate > 0)) e.roomRate = 'Enter the hotel’s daily room rate.'
  if (!(offtakePercent > 0 && offtakePercent <= 100)) e.offtakePercent = 'Use a percentage between 1 and 100.'
  if (!(partnerProfitShare >= 0 && partnerProfitShare <= 100)) e.partnerProfitShare = 'Use a percentage between 0 and 100.'
  if (!(totalLots >= 1)) e.totalLots = 'Split the off-take into at least one lot.'
  const hotel = isId(hotelId) ? await Models.Hotel.findById(hotelId).select('name') : null
  if (isId(hotelId) && !hotel) e.hotel = 'That hotel wasn’t found.'
  if (Object.keys(e).length) return { fieldErrors: e, values, error: 'Check the highlighted fields.' }

  const totalAdvance = Math.round(roomsPerDay * days * roomRate * (offtakePercent / 100))
  const partnerId = str(fd, 'partnerHotel')
  let o: any
  try {
    o = await new Models.Offtake({
      hotel: hotel._id,
      partnerHotel: isId(partnerId) ? partnerId : undefined,
      hotelName: hotel.name,
      roomsPerDay, days, roomRate, offtakePercent, partnerProfitShare,
      totalAdvance,
      totalLots,
      lotAmount: Math.ceil(totalAdvance / totalLots),
      startDate: day(str(fd, 'startDate')),
      endDate: day(str(fd, 'endDate')),
      fundingDeadline: day(str(fd, 'fundingDeadline')),
      notes: str(fd, 'notes'),
      guarantee: {
        type: ['deposit', 'bank_guarantee', 'payment_instruction', 'none'].includes(str(fd, 'guaranteeType')) ? str(fd, 'guaranteeType') : 'deposit',
        reference: str(fd, 'guaranteeReference'),
      },
      status: 'open',
      createdBy: v.id,
    }).save()
  } catch (err) {
    console.error('[offtake]', err)
    return { error: 'The off-take wasn’t created. Please try again.', values }
  }

  if (fd.get('emailPartners') === 'on') {
    const id = String(o._id)
    after(async () => {
      const doc = await Models.Offtake.findById(id).lean()
      if (!doc) return
      const people = (await Models.User.find({ userType: { $in: ['promoter', 'business_partner'] }, isSuspended: { $ne: true }, email: { $exists: true, $ne: '' } }).select('name email userType').lean()) as any[]
      for (const p of people) {
        const base = p.userType === 'business_partner' ? '/business-partner' : '/promoter'
        await mail(p.email, `New room off-take: ${doc.hotelName}`, 'A new hotel room off-take is open',
          `<p>Hello ${esc(p.name)},</p><p>${esc(doc.hotelName)} is open for funding under the Premium Discount Scheme: ${doc.roomsPerDay} rooms a day for ${doc.days} days, in ${doc.totalLots} lots of ${ngn(doc.lotAmount)}.</p><p>Fund lots, share the hotel with your referral links, and receive your advance back plus your share of ${doc.partnerProfitShare}% of the profit.</p><p><a href="${SITE.url}${base}/offtakes">See the off-take</a></p>`)
      }
    })
  }
  refresh()
  await setNotice('success', `Off-take ${o.reference} for ${o.hotelName} is open for funding.`)
  redirect(`/superadmin/offtakes/${o._id}`)
}

/* ───────────── Superadmin: payments, status, settlement ───────────── */

export async function setCommitmentStatus(fd: FormData): Promise<AdminResult> {
  await requireAdmin()
  const id = str(fd, 'id')
  const status = str(fd, 'status')
  if (!isId(id)) return { error: 'That commitment wasn’t found.' }
  if (!['confirmed', 'rejected'].includes(status)) return { error: 'Unknown status.' }
  const c = await Models.OfftakeCommitment.findById(id).populate('partner', 'name email userType')
  if (!c) return { error: 'That commitment wasn’t found.' }
  if (c.status !== 'pending') return { error: 'This payment has already been handled.' }
  const o = await Models.Offtake.findById(c.offtake)
  if (!o) return { error: 'The off-take wasn’t found.' }
  if (status === 'confirmed') {
    const taken = await lotsTaken(o._id)
    if (taken.confirmed + c.lots > o.totalLots) return { error: `Only ${o.totalLots - taken.confirmed} lots are left to confirm.` }
  }
  c.status = status
  c.adminNote = str(fd, 'note') || c.adminNote
  if (status === 'confirmed') c.confirmedAt = new Date()
  await c.save()
  if (status === 'confirmed') {
    const taken = await lotsTaken(o._id)
    if (taken.confirmed >= o.totalLots && o.status === 'open') {
      o.status = 'funded'
      await o.save()
    }
  }
  const p: any = c.partner
  await mail(p?.email, `${o.hotelName} off-take: payment ${status === 'confirmed' ? 'confirmed' : 'not confirmed'}`,
    status === 'confirmed' ? 'Your lots are confirmed' : 'We couldn’t confirm your payment',
    status === 'confirmed'
      ? `<p>Hello ${esc(p?.name || '')},</p><p>Your payment of ${ngn(c.amount)} for ${c.lots} lot${c.lots > 1 ? 's' : ''} in the ${esc(o.hotelName)} room off-take (${esc(o.reference)}) is confirmed. Share the hotel with your referral links; we’ll credit your advance and profit share to your wallet when the off-take settles.</p>`
      : `<p>Hello ${esc(p?.name || '')},</p><p>We couldn’t confirm your payment for the ${esc(o.hotelName)} room off-take (${esc(o.reference)}).</p>${c.adminNote ? `<p style="padding:12px 16px;background:#f6f8f7;border-radius:8px">${esc(c.adminNote)}</p>` : ''}<p>Reply to this email if you believe this is a mistake.</p>`)
  refresh(String(o._id))
  return { ok: true, message: status === 'confirmed' ? `${c.lots} lot${c.lots > 1 ? 's' : ''} confirmed.` : 'Payment declined and the partner emailed.' }
}

export async function setOfftakeStatus(fd: FormData): Promise<AdminResult> {
  await requireAdmin()
  const id = str(fd, 'id')
  const status = str(fd, 'status')
  if (!isId(id)) return { error: 'That off-take wasn’t found.' }
  if (!['open', 'funded', 'running', 'cancelled'].includes(status)) return { error: 'Unknown status.' }
  const o = await Models.Offtake.findById(id)
  if (!o) return { error: 'That off-take wasn’t found.' }
  if (['settled', 'cancelled'].includes(o.status)) return { error: `This off-take is already ${o.status}.` }

  if (status === 'cancelled') {
    // Return every confirmed payment to the partner's wallet
    const paid = (await Models.OfftakeCommitment.find({ offtake: o._id, status: 'confirmed' }).populate('partner', 'name email')) as any[]
    for (const c of paid) {
      await Models.User.updateOne({ _id: c.partner._id }, { $inc: { 'promoterProfile.pendingWithdrawal': c.amount } })
      c.status = 'refunded'
      c.payout = { advance: c.amount, profit: 0, total: c.amount, creditedAt: new Date() }
      await c.save()
      await mail(c.partner.email, `${o.hotelName} off-take cancelled`, 'Off-take cancelled',
        `<p>Hello ${esc(c.partner.name)},</p><p>The ${esc(o.hotelName)} room off-take (${esc(o.reference)}) has been cancelled. Your ${ngn(c.amount)} has been returned to your Revaamp wallet, and you can withdraw it from your dashboard.</p>`)
    }
    await Models.OfftakeCommitment.updateMany({ offtake: o._id, status: 'pending' }, { status: 'rejected', adminNote: 'Off-take cancelled' })
  }
  o.status = status
  await o.save()
  refresh(String(o._id))
  const label: Record<string, string> = { open: 'Reopened for funding.', funded: 'Marked as fully funded.', running: 'Marked as running — rooms are being taken up.', cancelled: 'Off-take cancelled. Confirmed payments were returned to partners’ wallets.' }
  return { ok: true, message: label[status] }
}

export async function settleOfftake(fd: FormData): Promise<AdminResult> {
  const v = await requireAdmin()
  const id = str(fd, 'id')
  if (!isId(id)) return { error: 'That off-take wasn’t found.' }
  const o = await Models.Offtake.findById(id)
  if (!o) return { error: 'That off-take wasn’t found.' }
  if (o.status === 'settled') return { error: 'This off-take has already been settled.' }
  if (o.status === 'cancelled') return { error: 'A cancelled off-take can’t be settled.' }
  const nights = num(fd, 'roomNightsSold')
  const grossProfit = num(fd, 'grossProfit')
  const advanceReturned = num(fd, 'advanceReturned')
  if (nights === undefined || nights < 0) return { error: 'Enter the room-nights sold.' }
  if (grossProfit === undefined || grossProfit < 0) return { error: 'Enter the gross profit.' }
  if (advanceReturned === undefined || advanceReturned < 0) return { error: 'Enter the advance returned to partners.' }

  const paid = (await Models.OfftakeCommitment.find({ offtake: o._id, status: 'confirmed' }).populate('partner', 'name email')) as any[]
  const lots = paid.reduce((t, c) => t + c.lots, 0)
  if (!lots) return { error: 'No confirmed lots to pay out. Confirm partners’ payments first, or cancel the off-take.' }

  const partnerProfit = Math.round(grossProfit * (o.partnerProfitShare / 100))
  for (const c of paid) {
    const share = c.lots / lots
    const advance = Math.round(advanceReturned * share)
    const profit = Math.round(partnerProfit * share)
    await Models.User.updateOne(
      { _id: c.partner._id },
      { $inc: { 'promoterProfile.pendingWithdrawal': advance + profit, 'promoterProfile.totalEarnings': profit } },
    )
    c.payout = { advance, profit, total: advance + profit, creditedAt: new Date() }
    await c.save()
    await mail(c.partner.email, `${o.hotelName} off-take settled: ${ngn(advance + profit)} credited`, 'Your off-take payout',
      `<p>Hello ${esc(c.partner.name)},</p><p>The ${esc(o.hotelName)} room off-take (${esc(o.reference)}) has settled. For your ${c.lots} lot${c.lots > 1 ? 's' : ''} we’ve credited your Revaamp wallet with:</p><p>Advance returned: <strong>${ngn(advance)}</strong><br>Your profit share: <strong>${ngn(profit)}</strong><br>Total: <strong>${ngn(advance + profit)}</strong></p><p>You can withdraw it from the Earnings page of your dashboard.</p>`)
  }
  o.status = 'settled'
  o.settlement = { roomNightsSold: nights, grossProfit, advanceReturned, partnerProfit, settledAt: new Date(), settledBy: v.id, note: str(fd, 'note') }
  await o.save()
  refresh(String(o._id))
  revalidatePath('/promoter/earnings')
  revalidatePath('/business-partner/earnings')
  return { ok: true, message: `Settled. ${ngn(advanceReturned + partnerProfit)} credited to ${paid.length} partner${paid.length === 1 ? '' : 's'}.` }
}

/* ───────────── Promoters and business partners: fund lots ───────────── */

export async function commitToOfftake(_p: FormState, fd: FormData): Promise<FormState> {
  const v = await requireRole('promoter', 'business_partner')
  const values = formValues(fd)
  const id = str(fd, 'offtakeId')
  const lots = Math.floor(Number(str(fd, 'lots')))
  const reference = str(fd, 'paymentReference')
  const proof = fd.get('paymentProof')
  if (!isId(id)) return { error: 'Choose an off-take.' }
  const o = await Models.Offtake.findById(id)
  if (!o || o.status !== 'open') return { error: 'This off-take is no longer open for funding.' }
  if (o.fundingDeadline && new Date(o.fundingDeadline).getTime() + 86400000 < Date.now()) return { error: 'Funding for this off-take has closed.' }
  const taken = await lotsTaken(o._id)
  const left = o.totalLots - taken.confirmed - taken.pending
  const e: Record<string, string> = {}
  if (!(lots >= 1)) e.lots = 'Fund at least one lot.'
  else if (lots > left) e.lots = left > 0 ? `Only ${left} lot${left === 1 ? ' is' : 's are'} left.` : 'Every lot has been taken.'
  if (!reference) e.paymentReference = 'Enter the reference from your transfer.'
  if (Object.keys(e).length) return { fieldErrors: e, values }
  try {
    let proofUrl = ''
    if (hasFile(proof)) {
      validateFile(proof, 'document', 10, 'Receipt')
      proofUrl = (await saveUpload(proof, 'payments', 'offtake')).url
    }
    await new Models.OfftakeCommitment({ offtake: o._id, partner: v.id, lots, amount: lots * o.lotAmount, paymentReference: reference, paymentProof: proofUrl, status: 'pending' }).save()
  } catch (err) {
    if (err instanceof UploadError) return { error: err.message, values }
    console.error('[offtake commit]', err)
    return { error: 'Your lots weren’t saved. Please try again.', values }
  }
  refresh(String(o._id))
  return { ok: true, message: `${lots} lot${lots > 1 ? 's' : ''} (${ngn(lots * o.lotAmount)}) recorded for ${o.hotelName}. We’ll confirm once the transfer arrives.` }
}
