import { Models } from '@/lib/legacy'
import { requireAdmin } from '@/lib/admin'
import { ensureBackfill, eventQuery, getInvoiceConfig } from '@/lib/listing-invoices'
import { renderInvoices } from '@/lib/invoice-pdf'

/* eslint-disable @typescript-eslint/no-explicit-any */

const MAX = 1000

// A thousand pages takes several seconds to draw
export const maxDuration = 60

// Every invoice matching the page's filters, one per page, oldest first
export async function GET(req: Request) {
  await requireAdmin()
  await ensureBackfill()
  const p = new URL(req.url).searchParams
  const sp = { from: p.get('from') || '', to: p.get('to') || '', kind: p.get('kind') || '', q: p.get('q') || '' }
  // Voided invoices are never part of a bulk download
  const query = eventQuery({ ...sp, status: '' })
  const total = await Models.ListingEvent.countDocuments(query)
  if (!total) return new Response('No invoices match these filters.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  if (total > MAX) {
    return new Response(`${total} invoices match. Narrow the date range to ${MAX} or fewer and download again.`, { status: 413, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }
  const events = (await Models.ListingEvent.find(query).sort({ at: 1, seq: 1 }).lean()) as any[]
  const pdf = await renderInvoices(events, await getInvoiceConfig())
  const range = [sp.from, sp.to].filter(Boolean).join('_to_') || new Date().toISOString().slice(0, 10)
  return new Response(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Shedfactory_Listing_Invoices_${range}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
