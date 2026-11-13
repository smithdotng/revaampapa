import 'server-only'
import fs from 'node:fs/promises'
import path from 'node:path'
import { PDFDocument, rgb, degrees, type PDFFont, type PDFPage, type PDFImage } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { PAYEE, invoiceAmounts, type InvoiceConfig } from './listing-invoices'
import { PROPERTY_TYPES, TRANSACTION_TYPES } from './format'

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Shed Factory invoice PDFs, laid out like the hand-made invoices
 * (INV-2026-1004): branded header, bill-to block, service table, amount in
 * words, Sterling Bank payment details, signature and contact footer.
 * One page per listing event.
 */

const ASSETS = path.join(process.cwd(), 'assets', 'invoice')

const W = 595.28
const H = 841.89
const LEFT = 75
const RIGHT = W - 75
const INK = rgb(0.1, 0.1, 0.12)
const MUTED = rgb(0.35, 0.35, 0.38)
const RULE = rgb(0.8, 0.8, 0.82)
const FOOTER = rgb(0.996, 0.722, 0.071) // Shedfactory yellow

type Assets = { regular: PDFFont; bold: PDFFont; logo: PDFImage; band: PDFImage; sign: PDFImage; phone: PDFImage; mail: PDFImage }

async function loadAssets(doc: PDFDocument): Promise<Assets> {
  doc.registerFontkit(fontkit)
  const read = (f: string) => fs.readFile(path.join(ASSETS, f))
  const [r, b, logo, band, sign, phone, mail] = await Promise.all([
    read('texgyreadventor-regular.ttf'), read('texgyreadventor-bold.ttf'),
    read('logo.jpg'), read('band.png'), read('signature.png'), read('phone.png'), read('mail.png'),
  ])
  return {
    regular: await doc.embedFont(r),
    bold: await doc.embedFont(b),
    logo: await doc.embedJpg(logo),
    band: await doc.embedPng(band),
    sign: await doc.embedPng(sign),
    phone: await doc.embedPng(phone),
    mail: await doc.embedPng(mail),
  }
}

/* ───────── Formatting ───────── */

export function longDate(d: Date | string) {
  return new Date(d).toLocaleDateString('en-US', { timeZone: 'Africa/Lagos', year: 'numeric', month: 'long', day: 'numeric' })
}

const money = (n: number, cur: 'NGN' | 'USD') =>
  (cur === 'USD' ? '$' : '₦') + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

function under1000(n: number) {
  const h = Math.floor(n / 100)
  const r = n % 100
  const parts: string[] = []
  if (h) parts.push(`${ONES[h]} Hundred`)
  if (r) {
    const t = r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? `-${ONES[r % 10]}` : '')
    parts.push(h ? `and ${t}` : t)
  }
  return parts.join(' ')
}

export function words(n: number): string {
  n = Math.floor(n)
  if (n === 0) return 'Zero'
  const scales = ['', 'Thousand', 'Million', 'Billion', 'Trillion']
  const groups: string[] = []
  let i = 0
  while (n > 0 && i < scales.length) {
    const g = n % 1000
    if (g) groups.unshift(`${under1000(g)}${scales[i] ? ' ' + scales[i] : ''}`)
    n = Math.floor(n / 1000)
    i++
  }
  return groups.join(', ')
}

/** "Two Hundred and Fifty Thousand, Six Hundred Naira Only" */
export function nairaInWords(amount: number) {
  const naira = Math.floor(amount + 1e-9)
  const kobo = Math.round((amount - naira) * 100)
  return `${words(naira)} Naira${kobo ? ` and ${words(kobo)} Kobo` : ''} Only`
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word
      if (font.widthOfTextAtSize(next, size) <= width) line = next
      else {
        if (line) out.push(line)
        // A single word wider than the cell is cut to fit
        let w = word
        while (font.widthOfTextAtSize(w, size) > width && w.length > 1) {
          let cut = w.length - 1
          while (cut > 1 && font.widthOfTextAtSize(w.slice(0, cut), size) > width) cut--
          out.push(w.slice(0, cut))
          w = w.slice(cut)
        }
        line = w
      }
    }
    out.push(line)
  }
  return out
}

/* ───────── Page ───────── */

export type InvoiceEvent = {
  invoiceNumber: string
  kind: 'listing' | 'edit'
  at: Date | string
  voided?: boolean
  snapshot?: { title?: string; propertyType?: string; transactionType?: string; city?: string; state?: string }
}

function describe(e: InvoiceEvent) {
  const s = e.snapshot || {}
  const head = e.kind === 'edit' ? 'Property listing update' : 'Property listing'
  const deal = s.transactionType ? (TRANSACTION_TYPES[s.transactionType] || `for ${s.transactionType}`).toLowerCase() : ''
  const type = [PROPERTY_TYPES[s.propertyType || ''] || s.propertyType, deal].filter(Boolean).join(' ')
  const where = [s.city, s.state].filter(Boolean).join(', ')
  return `${head}: ${s.title || 'Untitled property'}${type || where ? `\n(${[type, where].filter(Boolean).join(' · ')})` : ''}`
}

function drawPage(doc: PDFDocument, a: Assets, e: InvoiceEvent, c: InvoiceConfig) {
  const page = doc.addPage([W, H])
  const text = (p: PDFPage, s: string, x: number, y: number, size = 10.5, font = a.regular, color = INK) => p.drawText(s, { x, y, size, font, color })
  const underline = (s: string, x: number, y: number, size: number, font = a.regular) => {
    text(page, s, x, y, size, font)
    page.drawLine({ start: { x, y: y - 2 }, end: { x: x + font.widthOfTextAtSize(s, size), y: y - 2 }, thickness: 0.6, color: INK })
  }

  // Header: pattern band with the orange edge, logo on its dark tile
  const bandH = (W * a.band.height) / a.band.width
  page.drawImage(a.band, { x: 0, y: H - bandH, width: W, height: bandH })
  const logoH = 44
  const logoW = (a.logo.width / a.logo.height) * logoH
  page.drawImage(a.logo, { x: 32, y: H - 8 - logoH, width: logoW, height: logoH })

  // Invoice details (left) and bill-to (right)
  let y = H - 125
  text(page, 'INVOICE', LEFT, y, 22)
  const billX = 288
  text(page, 'Bill To:', billX, H - 105, 10.5)
  let by = H - 128
  for (const line of [c.billToName, c.billToCompany].filter(Boolean)) {
    for (const l of wrap(line, a.regular, 10.5, RIGHT - billX)) {
      text(page, l, billX, by)
      by -= 17
    }
    by -= 4
  }

  y -= 30
  text(page, `Date: ${longDate(e.at)}`, LEFT, y)
  y -= 25
  text(page, `Invoice Number: ${e.invoiceNumber}`, LEFT, y)
  y -= 25
  text(page, '(REVAAMP AGENCY APPLICATION)', LEFT, y, 10.5, a.bold)
  y -= 25
  text(page, 'Due Date: Upon Receipt', LEFT, y)

  // Service summary
  y -= 48
  underline('Service Summary', LEFT, y, 10.5)
  y -= 24
  text(page, `Service Date: ${longDate(e.at)}`, LEFT, y)
  y -= 20

  const usd = c.currency === 'USD'
  const amt = invoiceAmounts(c)
  const cols = usd
    ? [{ h: 'Description', w: 136 }, { h: 'Unit Price\n(USD)', w: 62 }, { h: 'Quantity', w: 48 }, { h: 'Total\n(USD)', w: 54 }, { h: 'Total (NGN)', w: RIGHT - LEFT - 300 }]
    : [{ h: 'Description', w: 200 }, { h: 'Unit Price\n(NGN)', w: 75 }, { h: 'Quantity', w: 55 }, { h: 'Total (NGN)', w: RIGHT - LEFT - 330 }]
  const ngn = (n: number) => money(Math.round(n * amt.rate * 100) / 100, 'NGN')
  const cur = c.currency
  const rows: string[][] = [
    usd
      ? [describe(e), money(c.unitPrice, cur), '1', money(amt.lineTotal, cur), ngn(amt.lineTotal)]
      : [describe(e), money(c.unitPrice, cur), '1', money(amt.lineTotal, cur)],
  ]
  if (c.transactionFee > 0) {
    rows.push(usd ? ['Transaction Fee', money(c.transactionFee, cur), '1', money(c.transactionFee, cur), ngn(c.transactionFee)] : ['Transaction Fee', money(c.transactionFee, cur), '1', money(c.transactionFee, cur)])
  }
  rows.push(cols.map(() => '')) // spacer row, as on the paper invoices
  rows.push(usd ? ['Total', '', '', money(amt.total, cur), money(amt.totalNgn, 'NGN')] : ['Total', '', '', money(amt.totalNgn, 'NGN')])

  const size = 9.5
  const lead = 12
  const pad = 3
  const drawRow = (cells: string[], top: number, font: PDFFont) => {
    const lines = cells.map((cell, i) => (cell ? wrap(cell, font, size, cols[i].w - pad * 2) : ['']))
    const h = Math.max(...lines.map((l) => l.length)) * lead + pad * 2
    let x = LEFT
    cells.forEach((_, i) => {
      page.drawRectangle({ x, y: top - h, width: cols[i].w, height: h, borderColor: INK, borderWidth: 0.7 })
      lines[i].forEach((l, j) => text(page, l, x + pad, top - pad - size - j * lead + 1, size, font))
      x += cols[i].w
    })
    return top - h
  }
  y = drawRow(cols.map((col) => col.h), y, a.regular)
  rows.forEach((r, i) => { y = drawRow(r, y, i === rows.length - 1 ? a.bold : a.regular) })

  // Amount due
  y -= 26
  page.drawLine({ start: { x: LEFT, y }, end: { x: RIGHT, y }, thickness: 1.2, color: RULE })
  y -= 22
  for (const l of wrap(`Total Amount Due: ${money(amt.totalNgn, 'NGN')} (${nairaInWords(amt.totalNgn)})`, a.regular, 10.5, RIGHT - LEFT)) {
    text(page, l, LEFT, y)
    y -= 14
  }
  if (usd) {
    y -= 8
    const note = `Note: The total amount is calculated based on a fixed exchange rate of ₦${c.fxRate.toLocaleString('en-US')} per $1 USD. The total USD equivalent for this transaction is ${money(amt.total, 'USD')}${c.transactionFee > 0 ? ` (including a ${money(c.transactionFee, 'USD')} transaction fee)` : ''}.`
    for (const l of wrap(note, a.regular, 10.5, RIGHT - LEFT)) {
      text(page, l, LEFT, y)
      y -= 14
    }
  }

  // Payment instructions
  y -= 14
  underline('Payment Instructions', LEFT, y, 10.5)
  y -= 22
  for (const l of [`Bank: ${PAYEE.bank}`, `Account Name: ${PAYEE.accountName}`, `Account Number: ${PAYEE.accountNumber}`]) {
    text(page, l, LEFT, y)
    y -= 14
  }

  // Signature
  const sigH = 40
  const sigW = (a.sign.width / a.sign.height) * sigH
  y -= sigH - 6
  page.drawImage(a.sign, { x: LEFT + 6, y, width: sigW, height: sigH })
  y -= 14
  text(page, PAYEE.signatory, LEFT, y, 12)
  y -= 11
  text(page, PAYEE.signatoryTitle, LEFT, y, 7.5, a.regular, MUTED)
  y -= 14
  page.drawLine({ start: { x: LEFT, y }, end: { x: RIGHT, y }, thickness: 1.2, color: RULE })

  // Footer bar
  const fh = 50
  page.drawRectangle({ x: 0, y: 0, width: W, height: fh, color: FOOTER })
  const fy = fh / 2 - 3.5
  const icon = 14
  page.drawImage(a.phone, { x: 52, y: fh / 2 - icon / 2, width: icon, height: icon })
  text(page, PAYEE.phone, 76, fy, 9.5, a.bold)
  const webW = a.bold.widthOfTextAtSize(PAYEE.web, 10.5)
  text(page, PAYEE.web, W / 2 - webW / 2 + 10, fy, 10.5, a.bold)
  const mailW = a.bold.widthOfTextAtSize(PAYEE.email, 9.5)
  text(page, PAYEE.email, W - 50 - mailW, fy, 9.5, a.bold)
  page.drawImage(a.mail, { x: W - 50 - mailW - icon - 10, y: fh / 2 - icon / 2, width: icon, height: icon })

  if (e.voided) {
    const s = 110
    const vw = a.bold.widthOfTextAtSize('VOID', s)
    page.drawText('VOID', { x: W / 2 - (vw * 0.7) / 2, y: H / 2 - 120, size: s, font: a.bold, color: rgb(0.85, 0.1, 0.1), opacity: 0.18, rotate: degrees(35) })
  }
}

/** One invoice per event, in the order given, as a single PDF. */
export async function renderInvoices(events: InvoiceEvent[], config: InvoiceConfig): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(events.length === 1 ? `Invoice ${events[0].invoiceNumber}` : `Shed Factory listing invoices (${events.length})`)
  doc.setAuthor(PAYEE.company)
  doc.setCreator('RevaampAPA superadmin')
  const a = await loadAssets(doc)
  for (const e of events) drawPage(doc, a, e, config)
  return doc.save()
}
