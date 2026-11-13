import 'server-only'
import { db, Models } from './legacy'

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Listing invoices.
 *
 * Every time a property is listed, and every time it is edited afterwards,
 * one ListingEvent is written. Each event is billed as its own invoice from
 * Shed Factory Limited to Revacom Nigeria Limited, dated on the day it happened.
 */

/** Escape user text before using it in a $regex. */
const rx = (s: string) => ({ $regex: s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' })

export const CONFIG_KEY = 'listing-invoices'

export const PAYEE = {
  company: 'Shed Factory Limited',
  bank: 'Sterling Bank',
  accountName: 'Shed Factory Limited',
  accountNumber: '0501730843',
  signatory: 'Stanley Ebosie',
  signatoryTitle: 'CEO/ Shedfactory Limited',
  phone: '+234 (0) 806 300 6890',
  web: 'Shedfactory.co',
  email: 'stanley@shedfactory.co',
}

export type InvoiceConfig = {
  currency: 'NGN' | 'USD'
  unitPrice: number
  fxRate: number
  transactionFee: number
  billToName: string
  billToCompany: string
}

type Actor = { id?: string; name?: string; type: 'property_owner' | 'superadmin' }

/** An edit within this long of the listing being created counts as part of creating it. */
const SAME_ACTION_MS = 2 * 60 * 1000
/** A backfill that started this long ago without finishing is assumed to have crashed. */
const STALE_LOCK_MS = 10 * 60 * 1000

export function invoiceNumber(seq: number, at: Date) {
  return `INV-RVL-${new Date(at).getFullYear()}-${String(seq).padStart(4, '0')}`
}

async function configDoc() {
  await db()
  return Models.InvoiceConfig.findOneAndUpdate(
    { key: CONFIG_KEY },
    { $setOnInsert: { key: CONFIG_KEY } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )
}

export async function getInvoiceConfig(): Promise<InvoiceConfig & { backfilledAt?: Date; backfillCount?: number }> {
  const c: any = await configDoc()
  return {
    currency: c.currency === 'USD' ? 'USD' : 'NGN',
    unitPrice: Number.isFinite(Number(c.unitPrice)) ? Number(c.unitPrice) : 5000,
    fxRate: Number(c.fxRate) || 1400,
    transactionFee: Number(c.transactionFee) || 0,
    billToName: c.billToName || '',
    billToCompany: c.billToCompany || 'Revacom Nigeria Limited',
    backfilledAt: c.backfilledAt,
    backfillCount: c.backfillCount,
  }
}

/** Reserve `n` consecutive invoice numbers; returns the first. */
async function reserveSeq(n: number): Promise<number> {
  const c: any = await Models.InvoiceConfig.findOneAndUpdate(
    { key: CONFIG_KEY },
    { $inc: { seq: n }, $setOnInsert: { key: CONFIG_KEY } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )
  return c.seq - n + 1
}

function snapshotOf(p: any) {
  return {
    title: p.title,
    slug: p.slug,
    propertyType: p.propertyType,
    transactionType: p.transactionType,
    price: p.price,
    city: p.location?.city,
    state: p.location?.state,
  }
}

/**
 * One-off: rebuild the listing history that existed before this log was
 * switched on. Every property gets a "listing" event on its createdAt and,
 * if it was changed later, one "edit" event on its updatedAt (the only past
 * edit the database still knows about). Events are numbered in date order.
 *
 * `current` is the property being saved right now, with its updatedAt from
 * before this save, so its last earlier edit isn't lost.
 */
export async function ensureBackfill(current?: { id: string; previousUpdatedAt?: Date | null; isNew?: boolean }) {
  await configDoc()
  const now = new Date()
  const claimed: any = await Models.InvoiceConfig.findOneAndUpdate(
    {
      key: CONFIG_KEY,
      backfilledAt: null,
      $or: [{ backfillStartedAt: null }, { backfillStartedAt: { $lt: new Date(now.getTime() - STALE_LOCK_MS) } }],
    },
    { $set: { backfillStartedAt: now } },
    { new: true },
  )
  if (!claimed) return // already done, or running in another request

  try {
    const props: any[] = await Models.Property.find()
      .select('title slug propertyType transactionType price location createdAt updatedAt owner ownerType')
      .lean()
    // Anything already logged (e.g. a crashed earlier run) is skipped
    const logged = new Set(
      ((await Models.ListingEvent.find().select('property kind at').lean()) as any[]).map((e) => `${e.property}|${e.kind}|${new Date(e.at).getTime()}`),
    )
    const events: any[] = []
    for (const p of props) {
      const id = String(p._id)
      const isCurrent = current?.id === id
      // A property created in this very request is logged by the caller
      if (isCurrent && current?.isNew) continue
      const created = new Date(p.createdAt || p._id.getTimestamp())
      const updated = isCurrent ? (current?.previousUpdatedAt ? new Date(current.previousUpdatedAt) : null) : p.updatedAt ? new Date(p.updatedAt) : null
      const base = { property: p._id, snapshot: snapshotOf(p), actor: p.owner, source: 'backfill' as const }
      events.push({ ...base, kind: 'listing', at: created })
      if (updated && updated.getTime() - created.getTime() > SAME_ACTION_MS) events.push({ ...base, kind: 'edit', at: updated })
    }
    const fresh = events
      .filter((e) => !logged.has(`${e.property}|${e.kind}|${e.at.getTime()}`))
      .sort((a, b) => a.at.getTime() - b.at.getTime())
    if (fresh.length) {
      const first = await reserveSeq(fresh.length)
      fresh.forEach((e, i) => {
        e.seq = first + i
        e.invoiceNumber = invoiceNumber(e.seq, e.at)
      })
      await Models.ListingEvent.insertMany(fresh, { ordered: false }).catch((err: any) => {
        // Duplicate keys only mean a row already exists; anything else is real
        if (!(err?.writeErrors || []).every((w: any) => (w.code ?? w.err?.code) === 11000)) throw err
      })
    }
    await Models.InvoiceConfig.updateOne({ key: CONFIG_KEY }, { $set: { backfilledAt: new Date(), backfillCount: fresh.length } })
  } catch (err) {
    await Models.InvoiceConfig.updateOne({ key: CONFIG_KEY }, { $unset: { backfillStartedAt: 1 } }).catch(() => {})
    throw err
  }
}

/**
 * Log a listing or an edit. Call after the property has been saved.
 * Never throws: a logging problem must not lose the owner's changes.
 *
 * `previousUpdatedAt` is the property's updatedAt from before this save; it
 * lets the first-ever run keep the property's last earlier edit.
 */
export async function recordListingEvent(property: any, kind: 'listing' | 'edit', actor: Actor, previousUpdatedAt?: Date | null) {
  try {
    await db()
    await ensureBackfill({ id: String(property._id), previousUpdatedAt, isNew: kind === 'listing' })
    const at = new Date()
    const seq = await reserveSeq(1)
    await Models.ListingEvent.create({
      property: property._id,
      kind,
      at,
      seq,
      invoiceNumber: invoiceNumber(seq, at),
      snapshot: snapshotOf(property),
      actor: actor.id,
      actorName: actor.name,
      source: actor.type,
    })
  } catch (err) {
    console.error('[listing invoice] could not log', kind, String(property?._id), err)
  }
}

/* ───────── Reading ───────── */

export type InvoiceFilters = { from?: string; to?: string; kind?: string; q?: string; status?: string }

/** Dates are whole days in Lagos time (UTC+1, no daylight saving). */
const dayStart = (d: string) => new Date(`${d}T00:00:00+01:00`)

export function eventQuery(sp: InvoiceFilters) {
  const query: any = {}
  if (sp.kind === 'listing' || sp.kind === 'edit') query.kind = sp.kind
  query.voided = sp.status === 'void' ? true : { $ne: true }
  if (sp.q) query.$or = [{ 'snapshot.title': rx(sp.q) }, { invoiceNumber: rx(sp.q) }]
  const valid = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d)
  if (valid(sp.from) || valid(sp.to)) {
    query.at = {}
    if (valid(sp.from)) query.at.$gte = dayStart(sp.from!)
    if (valid(sp.to)) query.at.$lt = new Date(dayStart(sp.to!).getTime() + 86400000)
  }
  return query
}

/** Amounts on one invoice. */
export function invoiceAmounts(c: InvoiceConfig) {
  const lineTotal = c.unitPrice
  const total = lineTotal + c.transactionFee
  const rate = c.currency === 'USD' ? c.fxRate : 1
  return { lineTotal, total, totalNgn: Math.round(total * rate * 100) / 100, rate }
}
