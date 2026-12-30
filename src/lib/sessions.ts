import type { Showtime } from '@/api/types'

/** A showtime is "Late Night" when it starts from midnight up to (not including) this hour, cinema time. Not yet confirmed by the client. */
export const lateNightBeforeHour = 6

/** The most seats one booking can hold. */
export const maxSeats = 10

const localHour = (startsAt: string) => {
  const match = /T(\d{2}):/.exec(startsAt)
  return match ? Number(match[1]) : null
}

export const isVip = (s: Showtime) => s.experience === 'VIP' || s.screen?.toUpperCase() === 'VIP'
export const isStandard = (s: Showtime) => s.experience === 'STANDARD'
export const isLateNight = (s: Showtime) => {
  const hour = localHour(s.startsAt)
  return hour !== null && hour < lateNightBeforeHour
}

export interface ShowtimeClass {
  vip: boolean
  lateNight: boolean
  standard: boolean
}

/** The one place that decides what kind of showtime this is. */
export const classifyShowtime = (s: Showtime): ShowtimeClass => {
  const vip = isVip(s)
  return { vip, lateNight: isLateNight(s), standard: !vip && isStandard(s) }
}
