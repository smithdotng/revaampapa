'use server'
import { revalidatePath } from 'next/cache'
import { Models, mongoose } from '@/lib/legacy'
import { requireAdmin } from '@/lib/admin'
import { setNotice } from '@/lib/notice'
import { str } from '@/lib/form'
import { CONFIG_KEY } from '@/lib/listing-invoices'
import type { AdminResult } from './admin'

/** Rate and bill-to details used on every listing invoice. */
export async function saveInvoiceSettings(fd: FormData): Promise<void> {
  await requireAdmin()
  const n = (k: string) => {
    const v = parseFloat(str(fd, k).replace(/[₦$,\s]/g, ''))
    return Number.isFinite(v) && v >= 0 ? v : null
  }
  const currency = str(fd, 'currency') === 'USD' ? 'USD' : 'NGN'
  const unitPrice = n('unitPrice')
  const fxRate = n('fxRate')
  const transactionFee = n('transactionFee') ?? 0
  if (unitPrice === null) return setNotice('error', 'Enter the amount charged per listing.')
  if (currency === 'USD' && !fxRate) return setNotice('error', 'Enter the naira-per-dollar rate.')
  await Models.InvoiceConfig.updateOne(
    { key: CONFIG_KEY },
    {
      $set: {
        currency,
        unitPrice,
        fxRate: fxRate || 1400,
        transactionFee,
        billToName: str(fd, 'billToName'),
        billToCompany: str(fd, 'billToCompany') || 'Revacom Nigeria Limited',
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  )
  revalidatePath('/superadmin/invoices')
  await setNotice('success', 'Invoice settings saved.')
}

/** Leave a listing event off the invoices (e.g. a duplicate or a test listing). */
export async function voidListingInvoice(fd: FormData): Promise<AdminResult> {
  await requireAdmin()
  const id = str(fd, 'id')
  if (!mongoose.isValidObjectId(id)) return { error: 'That invoice wasn’t found.' }
  const e = await Models.ListingEvent.findByIdAndUpdate(id, { $set: { voided: true, voidedAt: new Date(), voidReason: str(fd, 'reason') } })
  if (!e) return { error: 'That invoice wasn’t found.' }
  revalidatePath('/superadmin/invoices')
  return { ok: true, message: `${e.invoiceNumber} voided. It won’t be included in downloads.` }
}

export async function restoreListingInvoice(fd: FormData): Promise<AdminResult> {
  await requireAdmin()
  const id = str(fd, 'id')
  if (!mongoose.isValidObjectId(id)) return { error: 'That invoice wasn’t found.' }
  const e = await Models.ListingEvent.findByIdAndUpdate(id, { $set: { voided: false }, $unset: { voidedAt: 1, voidReason: 1 } })
  if (!e) return { error: 'That invoice wasn’t found.' }
  revalidatePath('/superadmin/invoices')
  return { ok: true, message: `${e.invoiceNumber} restored.` }
}
