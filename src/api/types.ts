// DTOs built from the live ASMX answers. A field the service does not provide is null or empty; it is never filled with a guess.
export interface MovieSummary {
  id: string
  title: string
  /** Legacy rule: the text inside [brackets] in the title, otherwise "English". */
  language: string
  genre: string
  rating: string
  runTimeMinutes: number | null
  openingDate: string | null
  posterUrl: string
  trailerId: string | null
}

export interface MovieDetail {
  movie: MovieSummary
  status: 'now-showing' | 'coming-soon'
  synopsis: string | null
  cast: string[]
  directors: string[]
}

export interface Showtime {
  sessionId: string
  /** Cinema-local time, `YYYY-MM-DDTHH:mm:ss`, no offset. */
  startsAt: string
  screen: string | null
  experience: 'VIP' | 'STANDARD' | null
  seatsAvailable: number | null
}

export interface DayFilm {
  movie: MovieSummary
  sessions: Showtime[]
}

export interface TicketCategory {
  id: string
  name: string
}
