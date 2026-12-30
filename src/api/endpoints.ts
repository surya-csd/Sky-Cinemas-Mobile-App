// The live ASMX operations this app calls. All are read-only (verified for the website on 2026-12-21).
export const operations = {
  showDates: 'GetMoviesShowDates',
  showtimesByDate: 'GetMovieShowtimeByDate',
  sessionsByFilm: 'GetSessionListShowTimes',
  moviesByType: 'GetMovieList_ByType',
  categories: 'GetCategory',
  seatPlan: 'GetSeatPlan',
  ticketPrices: 'GetTicketPrices',
} as const
