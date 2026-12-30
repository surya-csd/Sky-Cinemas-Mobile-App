import {
  SEAT_STATUS,
  SEAT_STYLE,
  SeatLayoutError,
  type LayoutArea,
  type LayoutAreaCategory,
  type LayoutRow,
  type LayoutScreen,
  type LayoutSeat,
  type SeatLayout,
  type SeatState,
  type SeatStyleName,
} from './types'

const malformed = (what: string) => new SeatLayoutError('malformed', `Seat layout is invalid: ${what}.`)
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const bool = (value: unknown): boolean | null => (typeof value === 'boolean' ? value : null)
const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

/** Enum value from its number or its name. Null when it is neither. */
function enumIndex(value: unknown, names: readonly string[]): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < names.length) return value
  if (typeof value === 'string') {
    const found = names.findIndex((name) => name.toLowerCase() === value.trim().toLowerCase())
    if (found >= 0) return found
  }
  return null
}

interface Classified {
  /** Null: not a seat, keep the column as a gap. */
  state: SeatState | null
  status: number | null
  statusName: string | null
}

/**
 * Legacy evidence (BookNowController.LoadSeatData ~lines 868-895): Empty and Reserved are drawn selectable; Sold, House and
 * Broken are drawn as "sold-seat" (disabled); the other statuses are not drawn. Unknown values are never made available.
 */
function classify(value: unknown): Classified {
  const index = enumIndex(value, SEAT_STATUS)
  if (index === null) return { state: 'unknown', status: num(value), statusName: null }
  const name = SEAT_STATUS[index] as (typeof SEAT_STATUS)[number]
  const state: SeatState | null =
    name === 'Empty' || name === 'Reserved' ? 'available' : name === 'Sold' ? 'sold' : name === 'Placeholder' ? null : name === 'House' || name === 'Broken' || name === 'Special' || name === 'Companion' ? 'blocked' : 'unknown'
  return { state, status: index, statusName: name }
}

function styleOf(value: unknown): SeatStyleName {
  const index = enumIndex(value, SEAT_STYLE)
  return index === null ? 'Unknown' : (SEAT_STYLE[index] as SeatStyleName)
}

function parseScreen(data: Record<string, unknown>): LayoutScreen | null {
  const screen = { start: num(data.ScreenStart), width: num(data.ScreenWidth), boundary: { left: num(data.BoundaryLeft), right: num(data.BoundaryRight), top: num(data.BoundaryTop) } }
  return Object.values(screen).some((value) => value !== null) || Object.values(screen.boundary).some((value) => value !== null) ? screen : null
}

/**
 * The value the legacy seat page posts for a chosen seat: `AreaCategoryCode|AreaNumber|RowIndex|ColumnIndex|SeatId`
 * (BookNowController.cs:857). Every part is Vista's own value, never a grid position, and nothing is guessed: any missing or
 * malformed part gives null, and the seat then cannot be sent to the booking server.
 */
export function legacySeatValue(categoryCode: string, areaNumber: number | null, position: Record<string, unknown> | null, id: string): string | null {
  const index = (value: unknown) => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null)
  const positionArea = index(position?.AreaNumber)
  const row = index(position?.RowIndex)
  const column = index(position?.ColumnIndex)
  const part = (value: string) => value !== '' && !/[|#\s]/.test(value)
  if (!part(categoryCode) || !part(id) || areaNumber === null || positionArea === null || row === null || column === null) return null
  if (positionArea !== areaNumber) return null // the area and the seat disagree: do not send either
  return `${categoryCode}|${areaNumber}|${row}|${column}|${id}`
}

/**
 * Raw Vista seat layout → Areas → Rows → Seats. Defensive: problems with single seats, rows or areas are handled and listed in
 * `warnings`; only an unusable response (not an object, no areas array, an error code, nothing drawable) throws.
 * Positions come only from ColumnIndex (verified: the legacy site fills gaps from it). Area Left/Top/Width/Height and the screen
 * bounds are kept but their units are unverified, so they are not used to place anything.
 * @param prices ticket price per AreaCategoryCode (currency units). Areas without an entry stay unpriced.
 */
export function parseSeatLayout(raw: unknown, prices: Readonly<Record<string, number>> = {}): SeatLayout {
  if (!isRecord(raw)) throw malformed('response is not an object')
  const code = raw.ResponseCode
  if (code !== undefined && code !== null && Number(code) !== 0) {
    throw new SeatLayoutError('api', typeof raw.ErrorDescription === 'string' && raw.ErrorDescription ? raw.ErrorDescription : 'The cinema system refused the request.')
  }
  const data = raw.SeatLayoutData
  if (data === null || data === undefined) throw new SeatLayoutError('empty', 'This screening has no seat layout.')
  if (!isRecord(data)) throw malformed('SeatLayoutData is not an object')
  if (data.Areas === null || data.Areas === undefined) throw new SeatLayoutError('empty', 'This screening has no seat layout.')
  if (!Array.isArray(data.Areas)) throw malformed('SeatLayoutData.Areas is not a list')

  const warnings: string[] = []
  const seats = new Map<string, { seat: LayoutSeat; area: LayoutArea }>()
  const areas: LayoutArea[] = []

  for (const [areaIndex, rawArea] of (data.Areas as unknown[]).entries()) {
    if (!isRecord(rawArea)) {
      warnings.push(`Area ${areaIndex + 1} is not an object and was skipped.`)
      continue
    }
    const categoryCode = text(rawArea.AreaCategoryCode)
    if (!categoryCode) warnings.push(`Area ${areaIndex + 1} has no AreaCategoryCode; its seats cannot be chosen.`)
    const number = num(rawArea.Number)
    const price = prices[categoryCode]
    const area: LayoutArea = {
      number: number ?? areaIndex + 1,
      categoryCode,
      description: text(rawArea.Description),
      descriptionAlt: text(rawArea.DescriptionAlt),
      price: typeof price === 'number' && Number.isFinite(price) && price >= 0 ? price : null,
      numberOfSeats: num(rawArea.NumberOfSeats),
      isAllocatedSeating: bool(rawArea.IsAllocatedSeating),
      hasSofaSeating: bool(rawArea.HasSofaSeatingEnabled),
      bounds: { left: num(rawArea.Left), top: num(rawArea.Top), width: num(rawArea.Width), height: num(rawArea.Height) },
      rowCount: num(rawArea.RowCount),
      columnCount: num(rawArea.ColumnCount),
      rows: [],
    }
    const rawRows = Array.isArray(rawArea.Rows) ? (rawArea.Rows as unknown[]) : []
    if (!Array.isArray(rawArea.Rows)) warnings.push(`Area ${area.number} has no rows.`)
    let drawn = 0

    for (const rawRow of rawRows) {
      const name = isRecord(rawRow) ? text(rawRow.PhysicalName) : ''
      if (!isRecord(rawRow) || !name) {
        // Vista pads each area with unnamed rows that hold no seats; only a nameless row that has seats is worth a warning.
        if (isRecord(rawRow) && Array.isArray(rawRow.Seats) && rawRow.Seats.length > 0) warnings.push(`A row in area ${area.number} has no PhysicalName and was skipped.`)
        continue
      }
      if (!Array.isArray(rawRow.Seats)) continue // legacy skips rows without seats
      const cells: (LayoutSeat | null)[] = []
      for (const rawSeat of rawRow.Seats as unknown[]) {
        if (!isRecord(rawSeat)) {
          warnings.push(`Row ${name} holds an entry that is not a seat.`)
          continue
        }
        const position = isRecord(rawSeat.Position) ? rawSeat.Position : null
        const column = num(position?.ColumnIndex)
        const id = rawSeat.Id === undefined || rawSeat.Id === null ? '' : String(rawSeat.Id).trim()
        if (column === null || !Number.isInteger(column) || column < 0) {
          warnings.push(`A seat in row ${name} has no valid ColumnIndex and was skipped.`)
          continue
        }
        const { state, status, statusName } = classify(rawSeat.Status)
        if (state === null) {
          while (cells.length <= column) cells.push(null)
          continue // Placeholder: not a seat, the column stays a gap
        }
        if (!id) {
          warnings.push(`A seat in row ${name} has no Id and was skipped.`)
          continue
        }
        while (cells.length <= column) cells.push(null)
        const key = `${name}-${id}`
        const existing = cells[column]
        const duplicate = seats.get(key)
        if (existing || duplicate) {
          // Two seats claim one place or one name: neither can be trusted, so neither can be selected.
          warnings.push(`Seat ${key} appears more than once; it was made unavailable.`)
          if (duplicate) duplicate.seat.state = 'unknown'
          if (existing) existing.state = 'unknown'
          continue
        }
        const originalStatus = enumIndex(rawSeat.OriginalStatus, SEAT_STATUS)
        const seat: LayoutSeat = {
          key,
          row: name,
          number: id,
          state,
          status,
          statusName,
          originalStatus,
          style: styleOf(rawSeat.SeatStyle),
          priority: num(rawSeat.Priority),
          group: typeof rawSeat.SeatsInGroup === 'string' && rawSeat.SeatsInGroup ? rawSeat.SeatsInGroup : null,
          column,
          rowIndex: num(position?.RowIndex),
          areaNumber: num(position?.AreaNumber),
          // Only seats that can be chosen carry the value; sold, blocked and unknown seats never reach the booking server.
          passingValue: state === 'available' ? (legacySeatValue(categoryCode, number, position, id) ?? undefined) : undefined,
        }
        cells[column] = seat
        seats.set(key, { seat, area })
        drawn++
      }
      if (cells.some(Boolean)) area.rows.push({ name, cells } satisfies LayoutRow)
    }
    if (area.numberOfSeats !== null && area.numberOfSeats !== drawn) warnings.push(`Area ${area.number} says ${area.numberOfSeats} seats but ${drawn} were drawn.`)
    areas.push(area)
  }

  if (seats.size === 0) throw new SeatLayoutError('empty', 'This screening has no seats to choose from.')

  const areaCategories: LayoutAreaCategory[] = (Array.isArray(data.AreaCategories) ? (data.AreaCategories as unknown[]) : []).flatMap((item) =>
    isRecord(item)
      ? [
          {
            code: text(item.AreaCategoryCode),
            seatsToAllocate: num(item.SeatsToAllocate),
            seatsAllocatedCount: num(item.SeatsAllocatedCount),
            seatsNotAllocatedCount: num(item.SeatsNotAllocatedCount),
            selectedSeats: Array.isArray(item.SelectedSeats) ? (item.SelectedSeats as unknown[]) : [],
            isInSeatDeliveryEnabled: bool(item.IsInSeatDeliveryEnabled),
          },
        ]
      : [],
  )
  for (const area of areas) {
    if (area.categoryCode && areaCategories.length > 0 && !areaCategories.some((item) => item.code === area.categoryCode)) {
      warnings.push(`Area ${area.number} uses category ${area.categoryCode}, which is not in AreaCategories.`)
    }
  }

  return { areas, seats, areaCategories, screen: parseScreen(data), warnings }
}
