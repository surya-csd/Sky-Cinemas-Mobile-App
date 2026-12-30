import { fetchMovieInfo } from './movieInfo'
import { queryOptions, type QueryClient } from '@tanstack/react-query'
import { env } from '@/config/env'
import { loadMyAccount } from './account'
import { loadHeroBanners } from './banners'
import { loadContact } from './contact'
import { loadLegal } from './legal'
import { fetchSeatPlanLayout } from './seatPlan'
import { ApiError } from './errors'
import { operations } from './endpoints'
import {
  experienceFromPriceGroup,
  parseCategories,
  parseComingSoon,
  parseSessionGroups,
  parseShowDates,
  parseShowtimesByDate,
  toBizDate,
} from './parsers'
import type { DayFilm, MovieDetail, MovieSummary, Showtime, TicketCategory } from './types'
import { wsCall } from './ws'

const minutes = (count: number) => count * 60_000

const datesQuery = queryOptions({
  queryKey: ['showtimes', 'dates'],
  queryFn: async ({ signal }) => parseShowDates(await wsCall(operations.showDates, { cinemaid: env.cinemaId }, signal)),
  staleTime: minutes(5),
})

/** The films and sessions of one day, each session tagged VIP or Standard from the price group the live service reports. */
export const dayQuery = (date: string) =>
  queryOptions({
    queryKey: ['showtimes', 'day', date],
    queryFn: async ({ signal }): Promise<DayFilm[]> => {
      const day = parseShowtimesByDate(await wsCall(operations.showtimesByDate, { cinemaId: env.cinemaId, bizDate: toBizDate(date) }, signal))
      return Promise.all(
        day.map(async (entry) => {
          try {
            const groups = parseSessionGroups(
              await wsCall(operations.sessionsByFilm, { cinemaid: env.cinemaId, bizdate: toBizDate(date), moviename: entry.movie.title }, signal),
            )
            return { ...entry, sessions: entry.sessions.map((s): Showtime => ({ ...s, experience: experienceFromPriceGroup(groups.get(s.sessionId) ?? null) })) }
          } catch {
            signal?.throwIfAborted()
            return entry
          }
        }),
      )
    },
    staleTime: minutes(1),
  })

/** Dates that really have showtimes (the service also publishes empty days). */
export const activeDatesQuery = queryOptions({
  queryKey: ['showtimes', 'active-dates'],
  queryFn: async ({ client }): Promise<string[]> => {
    const dates = await client.ensureQueryData(datesQuery)
    const days = await Promise.all(dates.map(async (date) => ({ date, films: await client.ensureQueryData(dayQuery(date)) })))
    return days.filter((day) => day.films.some((entry) => entry.sessions.length > 0)).map((day) => day.date)
  },
  staleTime: minutes(1),
})

const comingSoonDetailsQuery = queryOptions({
  queryKey: ['movies', 'coming-soon-details'],
  queryFn: async ({ signal }) => parseComingSoon(await wsCall(operations.moviesByType, { Type: 'cs', MovieName: '', CinemaId: env.cinemaId }, signal)),
  staleTime: minutes(5),
})

const nowShowingFilms = async (client: QueryClient): Promise<MovieSummary[]> => {
  const dates = await client.ensureQueryData(datesQuery)
  const days = await Promise.all(dates.map((date) => client.ensureQueryData(dayQuery(date))))
  const films = new Map<string, MovieSummary>()
  for (const day of days) for (const { movie } of day) if (!films.has(movie.id)) films.set(movie.id, movie)
  return [...films.values()]
}

export const nowShowingQuery = queryOptions({
  queryKey: ['movies', 'now-showing'],
  queryFn: ({ client }) => nowShowingFilms(client),
  staleTime: minutes(5),
})

export const comingSoonQuery = queryOptions({
  queryKey: ['movies', 'coming-soon'],
  queryFn: async ({ client }): Promise<MovieSummary[]> => (await client.ensureQueryData(comingSoonDetailsQuery)).map((detail) => detail.movie),
  staleTime: minutes(5),
})

/** Every date a film has sessions on, with those sessions. */
export const movieSessionsQuery = (movieId: string) =>
  queryOptions({
    queryKey: ['showtimes', 'film', movieId],
    queryFn: async ({ client }): Promise<{ date: string; sessions: Showtime[] }[]> => {
      const dates = await client.ensureQueryData(datesQuery)
      const days = await Promise.all(
        dates.map(async (date) => ({ date, sessions: (await client.ensureQueryData(dayQuery(date))).find((e) => e.movie.id === movieId)?.sessions ?? [] })),
      )
      return days.filter((day) => day.sessions.length > 0)
    },
    staleTime: minutes(1),
  })

export const movieQuery = (id: string) =>
  queryOptions({
    queryKey: ['movies', 'detail', id],
    queryFn: async ({ client, signal }): Promise<MovieDetail> => {
      const upcoming = (await client.ensureQueryData(comingSoonDetailsQuery)).find((detail) => detail.movie.id === id)
      if (upcoming) return upcoming
      const movie = (await nowShowingFilms(client)).find((film) => film.id === id)
      if (!movie) throw new ApiError('This film is not on the schedule.', 404, 'not_found')
      const info = await fetchMovieInfo(id, signal)
      return { movie, status: 'now-showing', synopsis: info.synopsis, cast: info.cast, directors: info.directors }
    },
    staleTime: minutes(5),
  })

export const categoriesQuery = (sessionId: string) =>
  queryOptions({
    queryKey: ['sessions', sessionId, 'categories'],
    queryFn: async ({ signal }): Promise<TicketCategory[]> => parseCategories(await wsCall(operations.categories, { cinemaid: env.cinemaId, sessionId }, signal)),
    staleTime: minutes(1),
  })

/** Admin Panel hero banners, read from the website's home page (see api/banners.ts). */
export const heroBannersQuery = queryOptions({
  queryKey: ['home', 'banners'],
  queryFn: ({ signal }) => loadHeroBanners(signal),
  staleTime: minutes(10),
})

/** Phone, e-mail and address, read from the website's contact page. */
export const contactQuery = queryOptions({
  queryKey: ['content', 'contact'],
  queryFn: ({ signal }) => loadContact(signal),
  staleTime: minutes(60),
})

/** Terms and privacy text, read from the website's own page. */
export const legalQuery = queryOptions({
  queryKey: ['content', 'legal'],
  queryFn: ({ signal }) => loadLegal(signal),
  staleTime: minutes(30),
})

export interface VipFilm {
  movie: MovieSummary
  shows: number
}

/** Films that have at least one VIP showtime on the dates that have shows (same live day lists the Showtimes screen reads). */
export const vipFilmsQuery = queryOptions({
  queryKey: ['movies', 'vip'],
  queryFn: async ({ client }): Promise<VipFilm[]> => {
    const dates = await client.ensureQueryData(activeDatesQuery)
    const days = await Promise.all(dates.map((date) => client.ensureQueryData(dayQuery(date))))
    const films = new Map<string, VipFilm>()
    for (const day of days)
      for (const entry of day) {
        const vip = entry.sessions.filter((s) => s.experience === 'VIP' || s.screen?.toUpperCase() === 'VIP').length
        if (vip === 0) continue
        const known = films.get(entry.movie.id)
        films.set(entry.movie.id, { movie: entry.movie, shows: (known?.shows ?? 0) + vip })
      }
    return [...films.values()]
  },
  staleTime: minutes(1),
})

/** The live seat plan of one showtime, read only to count free seats per category (nothing is opened or held). */
export const seatPlanCountsQuery = (sessionId: string) =>
  queryOptions({
    queryKey: ['seat-plan-counts', env.cinemaId, sessionId],
    queryFn: ({ signal }) => fetchSeatPlanLayout(sessionId, signal),
    staleTime: 30_000,
    retry: false,
  })

/** Free seats per area-category code, counted from the real seat plan. */
export function freeSeatsByCategory(layout: { seats: ReadonlyMap<string, { seat: { state: string }; area: { categoryCode: string } }> }): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const { seat, area } of layout.seats.values()) {
    if (seat.state !== 'available' || area.categoryCode === '') continue
    counts[area.categoryCode] = (counts[area.categoryCode] ?? 0) + 1
  }
  return counts
}

/** The signed-in member, read from the website's account page. An `unauthorized` error means nobody is signed in. */

/** The signed-in account, or null when signed out. Only a real 401 from the site means "signed out"; other failures surface as errors. */
export const accountStateQuery = queryOptions({
  queryKey: ['session'],
  queryFn: async ({ signal }) => {
    try {
      return await loadMyAccount(signal)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'unauthorized') return null
      throw e
    }
  },
  staleTime: minutes(5),
  retry: false,
})
