import { env } from '@/config/env'
import { ApiError } from './errors'

/**
 * The booking hold, as the website does it (features/booking/orchestration + api/mvc/sessionInit.ts + seatConfirm.ts). The legacy site
 * keeps the order in its own cookie, so the three form posts below must run in this order with one cookie jar (React Native's native
 * jar is shared with the WebView, which is what shows the legacy sign-in and payment pages afterwards):
 *   1. entry POST  → writes the booking cookie (Date / Time / Quantity page)
 *   2. category POST (Standard only; a VIP show skips it)
 *   3. seat-confirm POST → holds the seats in Vista (about 20 minutes)
 * Nothing is paid here. Nothing is invented: the seat values come from the seat layout the cinema system returned.
 */
export const HOLD_MINUTES = 20

const routes = {
  entry: (movieId: string) => `/movie-information/date-time-quantity/m/${encodeURIComponent(movieId)}/NowShowing`,
  selectCategory: '/book-now/select-category',
  seatSelection: '/book-now/select-category/seat-selection',
}

export interface HoldInput {
  sessionId: string
  movieId: string
  /** yyyy-MM-dd */
  date: string
  /** 'VIP' or 'STANDARD', exactly as the showtime is classified. Never guessed. */
  experience: 'VIP' | 'STANDARD'
  /** Area category code and its display name (Standard shows only). */
  category: { id: string; name: string } | null
  /** Legacy seat values ("#areaCode|areaNumber|rowIndex|colIndex|seatId") from the seat layout. */
  passingValues: string[]
}

export interface HoldResult {
  /** The legacy page the visitor continues on (sign-in or payment). */
  nextUrl: string
  heldAt: number
}

export const pathOf = (url: string) => {
  try {
    return new URL(url).pathname.replace(/\/$/, '').toLowerCase()
  } catch {
    return ''
  }
}

const encode = (fields: Record<string, string>) =>
  Object.entries(fields)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&')

export async function post(route: string, fields: Record<string, string>, timeoutMs = 25_000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(`${env.siteOrigin}${route}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: encode(fields),
      signal: controller.signal,
    })
    const html = await response.text()
    return { status: response.status, url: response.url, path: pathOf(response.url), html }
  } catch {
    throw new ApiError(controller.signal.aborted ? 'SKY Cinemas is taking too long to answer. Please try again.' : 'We could not reach SKY Cinemas. Check your connection.', null, 'network')
  } finally {
    clearTimeout(timer)
  }
}

const expired = () => new ApiError('Your booking session could not be started. Please choose your showtime again.', null, 'session_init')

/** The seat-hold failure the legacy page reports in an alert(), turned into plain words. */
export function seatHoldFailureMessage(html: string): string {
  const alertText = /alert\('([^']*)'\)/.exec(html)?.[1]?.trim() ?? ''
  return alertText === 'SeatsUnavailable'
    ? 'Those seats were just taken by someone else. Please go back and choose different seats.'
    : 'The seats could not be held. Please go back and choose your seats again.'
}

export async function holdSeats(input: HoldInput): Promise<HoldResult> {
  if (input.passingValues.length < 1 || input.passingValues.length > 10) throw new ApiError('Please choose between 1 and 10 seats.', null, 'invalid')
  if (input.passingValues.some((v) => !/^#?[^|#]+\|\d+\|\d+\|\d+\|[^|#]+$/.test(v))) throw new ApiError('A seat could not be read. Please choose your seats again.', null, 'invalid')
  const vip = input.experience === 'VIP'
  if (!vip && (!input.category?.id || !input.category.name)) throw new ApiError('The ticket category is not known. Please choose your showtime again.', null, 'invalid')
  const quantity = input.passingValues.length

  // 1. entry
  const entry = await post(routes.entry(input.movieId), {
    strBookingCinema: env.cinemaId,
    strBookingExperience: input.experience,
    strBookingSession: input.sessionId,
    strBookingShowDate: input.date,
    strBookingShowTime: '',
    strBookingMovie: input.movieId,
    strBookingQty: String(quantity),
  })
  const expectedEntry = vip ? routes.seatSelection : routes.selectCategory
  if (entry.path !== expectedEntry) throw expired()

  // 2. category (Standard)
  if (!vip) {
    const category = await post(routes.selectCategory, { strEdit: '2', strBookingCategory: input.category!.id, strDisplayCategory: input.category!.name })
    if (category.path !== routes.seatSelection) throw expired()
  }

  // 3. hold the seats
  const confirm = await post(routes.seatSelection, {
    hddSelectedSeats: input.passingValues.map((v) => (v.startsWith('#') ? v : `#${v}`)).join(''),
    hddTicketQty: String(quantity),
    strCancel: '0',
  })
  if (confirm.path.startsWith('/error')) throw new ApiError(confirm.path.startsWith('/error/sessionfail') ? 'Your booking session has expired. Please choose your showtime again.' : 'SKY Cinemas could not continue this booking. Please try again.', null, 'mvc_error')
  // Still on the seat page: the server refused the hold.
  if (confirm.path === routes.seatSelection) throw new ApiError(seatHoldFailureMessage(confirm.html), null, 'seats_unavailable')
  return { nextUrl: confirm.url, heldAt: Date.now() }
}

/**
 * Releases a held order. The legacy site cancels a held order itself when the visitor reaches its home page (the website's notes on
 * /register and on leaving the booking), so this is the same request the browser makes when someone backs out.
 */
export async function releaseHold(): Promise<void> {
  try {
    await fetch(`${env.siteOrigin}/`, { credentials: 'include' })
  } catch {
    // The hold also lapses by itself after about 20 minutes.
  }
}
