import { ApiError } from './errors'
import type { DayFilm, MovieDetail, MovieSummary, Showtime, TicketCategory } from './types'
import { children, field, first, type XNode } from './xml'

/** Poster files exist over HTTPS; the service answers with http:// URLs, which Android blocks by default. */
export const secureUrl = (url: string | null): string => (url ?? '').replace(/^http:\/\//i, 'https://')

/** Legacy rule (SkycinemasBAL.GetlanuageFromTitle): text between the first "[" and last "]", else English. */
export function languageFromTitle(title: string): string {
  const from = title.indexOf('[')
  const to = title.lastIndexOf(']')
  return from >= 0 && to > from ? title.slice(from + 1, to).trim() : 'English'
}

const pad = (value: number | string) => String(value).padStart(2, '0')

/** "12/21/2026 12:30:00 PM" (M/d/yyyy h:mm:ss tt, as sent by the service) → "2026-12-21T12:30:00". */
export function parseServiceDateTime(value: string | null): string | null {
  const match = value?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}):(\d{2}) ?(AM|PM)?$/i)
  if (!match) return null
  const [month = '', day = '', year = '', hourText = '', minute = '', second = '', meridiem] = match.slice(1)
  let hour = Number(hourText)
  if (meridiem) hour = (hour % 12) + (meridiem.toUpperCase() === 'PM' ? 12 : 0)
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${minute}:${second}`
}

const toNumber = (value: string | null): number | null => {
  if (value === null) return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

/** Every answer carries `<status><StatusID>`; 1 is success, 0 is "nothing found" or a service-side refusal. */
function statusOf(root: XNode) {
  const status = first(root, 'status')
  return { ok: status ? field(status, 'StatusID') === '1' : false, description: status ? field(status, 'StatusDescription') : null }
}

export function parseShowDates(root: XNode): string[] {
  if (!statusOf(root).ok) return []
  return children(first(root, 'SessionDateList'), 'SessiondateApp')
    .map((item) => field(item, 'PassingDate'))
    .filter((value): value is string => value !== null && /^\d{8}/.test(value))
    .map((value) => `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`)
}

export const toBizDate = (isoDate: string) => `${isoDate.replaceAll('-', '')}000000`

/** Price group 0004 = VIP, 0002/0007 = Standard (checked against the website's own list). Anything else stays unknown. */
export function experienceFromPriceGroup(code: string | null): 'VIP' | 'STANDARD' | null {
  if (code === '0004') return 'VIP'
  if (code === '0002' || code === '0007') return 'STANDARD'
  return null
}

export function parseSessionGroups(root: XNode): Map<string, string> {
  const groups = new Map<string, string>()
  for (const item of children(first(root, 'SessionDateTimeList'), 'SessiondateTimeApp')) {
    const id = field(item, 'Session_strID')
    const code = field(item, 'Price_strGroup_Code')
    if (id && code) groups.set(id, code)
  }
  return groups
}

export function parseShowtimesByDate(root: XNode): DayFilm[] {
  if (!statusOf(root).ok) return []
  return children(first(root, 'Movieitems'), 'Movieitem').flatMap((item): DayFilm[] => {
    const id = field(item, 'Film_strCode')
    const title = field(item, 'Film_strTitle') ?? field(item, 'Movie_strName')
    if (!id || !title) return []
    const movie: MovieSummary = {
      id,
      title,
      language: languageFromTitle(title),
      genre: field(item, 'FilmCat_strName') ?? '',
      rating: field(item, 'Movie_strRating') ?? field(item, 'Film_strCensor') ?? '',
      runTimeMinutes: toNumber(field(item, 'Film_intDuration')),
      openingDate: null,
      posterUrl: secureUrl(field(item, 'Film_strURLforGraphic')),
      trailerId: null,
    }
    const sessions = children(first(item, 'movieshowtimes'), 'MovieShowTime').flatMap((entry): Showtime[] => {
      const sessionId = field(entry, 'Session_strID')
      const startsAt = parseServiceDateTime(field(entry, 'Session_dtmDate_Time'))
      if (!sessionId || !startsAt) return []
      return [{ sessionId, startsAt, screen: null, experience: null, seatsAvailable: toNumber(field(entry, 'Session_decSeats_Available')) }]
    })
    return [{ movie, sessions }]
  })
}

const youTubeId = (url: string | null): string | null => url?.match(/(?:v=|embed\/|youtu\.be\/)([\w-]{11})/)?.[1] ?? null

const splitPeople = (value: string | null): string[] =>
  (value ?? '')
    .split(',')
    .map((name) => name.replace(/\.$/, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)

export function parseComingSoon(root: XNode): MovieDetail[] {
  if (!statusOf(root).ok) return []
  return children(first(root, 'MovieInfoItem'), 'MovieInfo').flatMap((item): MovieDetail[] => {
    const id = field(item, 'Film_strCode')
    const title = field(item, 'Film_strTitle') ?? field(item, 'Movie_strName')
    if (!id || !title) return []
    const iso = parseServiceDateTime(field(item, 'Film_dtmOpeningDate'))
    return [
      {
        movie: {
          id,
          title,
          language: languageFromTitle(title),
          genre: field(item, 'FilmCat_strName') ?? '',
          rating: field(item, 'Movie_strRating') ?? field(item, 'Film_strCensor') ?? '',
          runTimeMinutes: toNumber(field(item, 'Film_intDuration')),
          openingDate: iso ? iso.slice(0, 10) : null,
          posterUrl: secureUrl(field(item, 'Film_strURLforGraphicweb') ?? field(item, 'Film_strURLforGraphic')),
          trailerId: youTubeId(field(item, 'Film_strURLforTrailer') ?? field(item, 'Film_strURLforTrailerEmbedded')),
        },
        status: 'coming-soon',
        synopsis: field(item, 'Film_strDescriptionLong') ?? field(item, 'Film_strContent'),
        cast: splitPeople(field(item, 'Actors')),
        directors: splitPeople(field(item, 'Director')),
      },
    ]
  })
}

export function parseCategories(root: XNode): TicketCategory[] {
  const status = statusOf(root)
  if (!status.ok) {
    if (status.description) throw new ApiError('No ticket categories are available for this showtime. Please choose another showtime.', null, 'no_categories')
    return []
  }
  return children(first(root, 'CategoryList'), 'Category').flatMap((item) => {
    const id = field(item, 'CategoryID')
    const name = field(item, 'CategoryName')
    return id && name ? [{ id, name }] : []
  })
}
