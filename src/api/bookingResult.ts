import { parse, type HTMLElement } from 'node-html-parser'
import { env } from '@/config/env'
import { ApiError } from './errors'

/**
 * Where a booking ends: the cinema's own "confirmed" and "payment / booking failed" pages, read and shown natively (website:
 * api/mvc/confirmation.ts and paymentResult.ts). The server decides. The app never says a booking is confirmed unless the server's
 * confirmation page came back with a confirmation block, and it never says money was refunded or taken beyond what that page prints.
 */
export type ResultKind = 'confirmed' | 'payment_failed' | 'booking_failed'

const clean = (value: string | null | undefined) => (value ?? '').replace(/\s+/g, ' ').trim()

/** The page's encrypted id: Base64 plus URL escapes. Anything else is not sent. */
export const isResultId = (id: string | null | undefined): id is string => Boolean(id) && /^[A-Za-z0-9+/=_%-]{4,200}$/.test(id as string)

/** The raw `id` of a result address (a plus sign stays a plus sign), or null. */
export function resultIdOf(url: string): string | null {
  const id = /[?&]id=([^&#]*)/.exec(url)?.[1] ?? null
  return isResultId(id) ? id : null
}

/** Which result page an address is, from its path. Null for any other page. */
export function resultKindOf(url: string): ResultKind | null {
  let path = ''
  try {
    path = new URL(url).pathname.toLowerCase().replace(/\/$/, '')
  } catch {
    return null
  }
  if (path === '/confirmation') return 'confirmed'
  if (path === '/booknow/paymentfailure') return 'payment_failed'
  if (path === '/booknow/bookingfailure') return 'booking_failed'
  return null
}

const absolute = (src: string) => {
  const value = clean(src)
  if (!value || /^(https?:)?\/\//i.test(value) || value.startsWith('data:')) return value
  return `${env.siteOrigin}/${value.replace(/^~?\/+/, '')}`.replace(/([^:]\/)\/+/g, '$1')
}

export interface ConfirmedBooking {
  bookingId: string
  qrUrl: string
  posterUrl: string
  title: string
  info: string[]
  facts: { label: string; value: string }[]
  ticketType: string
  quantity: string
  cost: string
  food: { name: string; price: string }[]
  grandTotal: string
  payment: { label: string; value: string }[]
  contactNote: string
}

const ownText = (heading: HTMLElement | null) => {
  if (!heading) return { text: '', label: '' }
  const label = clean(heading.querySelector('span')?.text)
  heading.querySelectorAll('span').forEach((n) => n.remove())
  return { text: clean(heading.text), label }
}

export function parseConfirmationHtml(html: string): ConfirmedBooking | null {
  const doc = parse(html)
  if (!doc.querySelector('.confirmation-block')) return null
  const heading = doc.querySelector('.confirmation-info-block .right-block h2')
  const bookingId = /booking id\s*([A-Za-z0-9-]+)/i.exec(clean(heading?.text))?.[1] ?? ''
  if (!bookingId) return null
  const facts = doc
    .querySelectorAll('.confr-details-list li h3')
    .map((h3) => {
      const { text, label } = ownText(h3)
      return { label: label.replace(/^./, (c) => c.toUpperCase()), value: text }
    })
    .filter((row) => row.label && row.value)
  const ticket = doc.querySelectorAll('.ticket-info-block ul li h3').map(ownText)
  const byLabel = (label: string) => ticket.find((row) => row.label.toLowerCase() === label)?.text ?? ''
  return {
    bookingId,
    qrUrl: absolute(heading?.querySelector('img')?.getAttribute('src') ?? ''),
    posterUrl: absolute(doc.querySelector('.confirmation-info-block .left-block img')?.getAttribute('src') ?? ''),
    title: clean(doc.querySelector('.confirmation-info-block .right-block h3')?.text),
    info: doc.querySelectorAll('.movie-info li').map((li) => clean(li.text)).filter(Boolean),
    facts,
    ticketType: byLabel('type of ticket'),
    quantity: byLabel('qty'),
    cost: byLabel('cost'),
    food: doc.querySelectorAll('.fab-details ul li').map((item) => ({ name: clean(item.querySelector('.left-block h3')?.text), price: clean(item.querySelector('.right-block h3 span')?.text) })),
    grandTotal: clean(doc.querySelector('.confr-total-block h2 span')?.text),
    payment: doc
      .querySelectorAll('.payment-list li h3')
      .map((h3) => ({ label: clean(h3.querySelector('.left-cont')?.text), value: clean(h3.querySelector('.right-cont')?.text) }))
      .filter((row) => row.label && row.value && row.value !== '0'),
    contactNote: clean(doc.querySelector('.payment-block h4')?.text),
  }
}

export interface FailureDetails {
  amount: string
  result: string
  trackId: string
  paymentId: string
  transactionId: string
  referenceId: string
  notice: string
}

export function parseFailureHtml(html: string): FailureDetails | null {
  const doc = parse(html)
  const rows = doc.querySelectorAll('.booking-icons li')
  if (rows.length === 0) return null
  const value = (label: string) => clean(rows.find((row) => clean(row.querySelector('.bc-detail')?.text).toLowerCase() === label)?.querySelector('.colontxt')?.text).replace(/\s*KWD$/i, '')
  const notice = doc.querySelectorAll('.content-area h2').map((n) => clean(n.text)).find((line) => /^please wait/i.test(line)) ?? ''
  return { notice, amount: value('amount'), result: value('payment result'), trackId: value('payment track id'), paymentId: value('payment id'), transactionId: value('transaction id'), referenceId: value('reference id') }
}

async function getPage(path: string): Promise<string | null> {
  try {
    const response = await fetch(`${env.siteOrigin}${path}`, { credentials: 'include' })
    return response.ok ? await response.text() : null
  } catch {
    throw new ApiError('We could not reach SKY Cinemas. Check your connection.', null, 'network')
  }
}

/** Null when the server does not confirm this booking (it then redirects to its home page). */
export async function loadConfirmation(id: string): Promise<ConfirmedBooking | null> {
  if (!isResultId(id)) return null
  const html = await getPage(`/confirmation?id=${id}`)
  return html ? parseConfirmationHtml(html) : null
}

export async function loadFailure(kind: 'payment_failed' | 'booking_failed', id: string): Promise<FailureDetails | null> {
  if (!isResultId(id)) return null
  const html = await getPage(`/booknow/${kind === 'booking_failed' ? 'bookingfailure' : 'paymentfailure'}?id=${id}`)
  return html ? parseFailureHtml(html) : null
}

/** Results that mean the gateway took the money. Anything else (CANCELED, NOT CAPTURED, DENIED…) means the payment did not complete. */
export const paymentTookMoney = (result: string) => /^(captured|success|successful|approved|accept)$/i.test(result.trim())
