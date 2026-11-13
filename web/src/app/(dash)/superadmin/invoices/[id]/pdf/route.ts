import { Models, mongoose } from '@/lib/legacy'
import { requireAdmin } from '@/lib/admin'
import { getInvoiceConfig } from '@/lib/listing-invoices'
import { renderInvoices } from '@/lib/invoice-pdf'

/* eslint-disable @typescript-eslint/no-explicit-any */

// One listing invoice as a PDF
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await ctx.params
  const e: any = mongoose.isValidObjectId(id) ? await Models.ListingEvent.findById(id).lean() : null
  if (!e) return new Response('Invoice not found', { status: 404 })
  const pdf = await renderInvoices([e], await getInvoiceConfig())
  const inline = new URL(req.url).searchParams.get('view') === '1'
  return new Response(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="Shedfactory_Invoice_${e.invoiceNumber}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
