/** Opt-in smoke test against the live read-only service: `LIVE=1 npx jest liveApi`. Never books, holds or pays. */
import { QueryClient } from '@tanstack/react-query'
import { activeDatesQuery, dayQuery, categoriesQuery } from '@/api/queries'
import { fetchSeatPlanLayout } from '@/api/seatPlan'

declare const process: { env: Record<string, string | undefined> }
const run = process.env.LIVE ? it : it.skip

describe('live read-only API', () => {
  run('reads dates, films, sessions, categories and a seat plan', async () => {
    const client = new QueryClient()
    const dates = await client.fetchQuery(activeDatesQuery)
    expect(dates.length).toBeGreaterThan(0)
    const films = await client.fetchQuery(dayQuery(dates[0]!))
    expect(films.length).toBeGreaterThan(0)
    const film = films[0]!
    console.log(dates, film.movie, film.sessions.slice(0, 3))
    const session = film.sessions[0]!
    const categories = await client.fetchQuery(categoriesQuery(session.sessionId))
    console.log(categories)
    const layout = await fetchSeatPlanLayout(session.sessionId)
    console.log(layout.areas.map((a) => ({ n: a.number, code: a.categoryCode, d: a.description, p: a.price, rows: a.rows.length })))
    expect(layout.areas.length).toBeGreaterThan(0)
  }, 90_000)
})
