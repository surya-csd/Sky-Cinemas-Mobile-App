import { env } from '@/config/env'
import { ApiError } from './errors'
import { operations } from './endpoints'
import { parseSeatLayout } from './seatLayout/parse'
import { SeatLayoutError, type SeatLayout } from './seatLayout/types'
import { text } from './xml'
import { wsCall } from './ws'

/** Both operations are read-only GETs to Vista made by the server with its own token. The ASMX wraps the JSON text in <string>…</string>. */
async function jsonText(operation: string, sessionId: string, signal?: AbortSignal): Promise<unknown> {
  const root = await wsCall(operation, { cinemaid: env.cinemaId, sessionid: sessionId }, signal, env.seatPlanService)
  const body = text(root)
  if (!body) throw new SeatLayoutError('api', 'The cinema system did not answer. Please try again shortly.')
  try {
    return JSON.parse(body) as unknown
  } catch {
    throw new SeatLayoutError('malformed', 'Seat layout is invalid: the answer is not readable.')
  }
}

/** GetTicketPrices → price per AreaCategoryCode in currency units. A category whose tickets disagree on price is left out, never guessed. */
export function pricesByArea(raw: unknown): Record<string, number> {
  const tickets = typeof raw === 'object' && raw !== null ? (raw as { Tickets?: unknown }).Tickets : null
  if (!Array.isArray(tickets)) return {}
  const found = new Map<string, Set<number>>()
  for (const ticket of tickets as unknown[]) {
    if (typeof ticket !== 'object' || ticket === null) continue
    const { AreaCategoryCode: code, PriceInCents: cents } = ticket as { AreaCategoryCode?: unknown; PriceInCents?: unknown }
    if (typeof code !== 'string' || !code || typeof cents !== 'number' || !Number.isFinite(cents) || cents < 0) continue
    found.set(code, (found.get(code) ?? new Set()).add(cents))
  }
  const prices: Record<string, number> = {}
  for (const [code, cents] of found) if (cents.size === 1) prices[code] = [...cents][0]! / 100
  return prices
}

/** Seat plan + prices for one session. Nothing is opened or held in Vista. */
export async function fetchSeatPlanLayout(sessionId: string, signal?: AbortSignal): Promise<SeatLayout> {
  const [plan, prices] = await Promise.allSettled([jsonText(operations.seatPlan, sessionId, signal), jsonText(operations.ticketPrices, sessionId, signal)])
  if (plan.status === 'rejected') {
    if (plan.reason instanceof ApiError || plan.reason instanceof SeatLayoutError) throw plan.reason
    throw plan.reason
  }
  return parseSeatLayout(plan.value, prices.status === 'fulfilled' ? pricesByArea(prices.value) : {})
}
