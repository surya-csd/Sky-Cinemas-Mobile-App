import type { LayoutArea, SeatLayout } from '@/api/seatLayout/types'

/** Port of the website's features/booking/seatLayout/selection.ts. Legacy site: category code 0000000001 is Family; every other area is General. */
export const FAMILY_AREA_CODE = '0000000001'
export type AreaFilter = 'family' | 'general' | 'vip'

export const allowsArea = (area: LayoutArea, category: AreaFilter) =>
  area.categoryCode !== '' && (category === 'vip' || (area.categoryCode === FAMILY_AREA_CODE) === (category === 'family'))

export type Rejection = 'unknown_seat' | 'not_available' | 'other_category' | 'quantity'

export function selectSeat(layout: SeatLayout, selected: string[], key: string, quantity: number, category: AreaFilter): { selected: string[]; rejected?: Rejection } {
  if (selected.includes(key)) return { selected: selected.filter((item) => item !== key) }
  const found = layout.seats.get(key)
  if (!found) return { selected, rejected: 'unknown_seat' }
  if (found.seat.state !== 'available') return { selected, rejected: 'not_available' }
  if (!allowsArea(found.area, category)) return { selected, rejected: 'other_category' }
  if (selected.length >= Math.max(1, quantity)) return { selected, rejected: 'quantity' }
  return { selected: [...selected, key] }
}

export const rejectionMessage = (rejection: Rejection, quantity: number) =>
  ({
    unknown_seat: 'That seat is not part of this layout.',
    not_available: 'That seat is not available.',
    other_category: 'That seat belongs to a different ticket category.',
    quantity: `You can book up to ${quantity} seats at a time. Remove a seat to pick another.`,
  })[rejection]

export function describeSelection(layout: SeatLayout, selected: string[]) {
  const groups = new Map<string, { area: LayoutArea; seats: string[] }>()
  for (const key of selected) {
    const found = layout.seats.get(key)
    if (!found) continue
    const id = `${found.area.number}|${found.area.categoryCode}`
    const group = groups.get(id) ?? { area: found.area, seats: [] }
    group.seats.push(key)
    groups.set(id, group)
  }
  return [...groups.values()]
}

export function countSelectable(layout: SeatLayout, category: AreaFilter): number {
  let count = 0
  for (const { seat, area } of layout.seats.values()) if (seat.state === 'available' && allowsArea(area, category)) count++
  return count
}

/** Shown total only; a seat in an unpriced area makes it unavailable (null), never zero. The server prices the real order. */
export function totalOf(layout: SeatLayout, selected: string[]): number | null {
  let sum = 0
  for (const key of selected) {
    const price = layout.seats.get(key)?.area.price
    if (price === null || price === undefined) return null
    sum += price
  }
  return Math.round(sum * 1000) / 1000
}

export const seatName = (key: string) => key.replace('-', '')

export interface HallSeat {
  id: string
  row: string
  number: number
  category: 'standard' | 'vip' | 'family'
  status: 'available' | 'booked' | 'unavailable'
  price: number
  col: number
  cols: number
}

/** Port of seatLayout/to3d.ts: rows are walked back to front so the row nearest the screen comes first. */
export function layoutToHallSeats(layout: SeatLayout, vip: boolean, category: AreaFilter): HallSeat[] {
  const cols = Math.max(1, ...layout.areas.flatMap((area) => area.rows.map((row) => row.cells.length)))
  const out: HallSeat[] = []
  for (const area of [...layout.areas].reverse()) {
    const allowed = allowsArea(area, category)
    for (const row of [...area.rows].reverse()) {
      row.cells.forEach((seat, col) => {
        if (!seat) return
        out.push({
          id: seat.key,
          row: seat.row,
          number: Number(seat.number) || col + 1,
          category: vip ? 'vip' : area.categoryCode === FAMILY_AREA_CODE ? 'family' : 'standard',
          status: seat.state === 'sold' ? 'booked' : seat.state === 'available' && allowed ? 'available' : 'unavailable',
          price: area.price ?? 0,
          col,
          cols,
        })
      })
    }
  }
  return out
}
