/**
 * Vista seat-layout contract, taken from the legacy customer site DTOs
 * (SkyCinemasWeb/Models/SkyCinemasEntity.cs: ODataSeatLayoutData → SeatLayoutData → Area → Row → Seat).
 * Only fields the screen needs are typed. Nothing here is invented: a field that is absent stays absent.
 */
/** Everything below is untrusted input: every field may be missing, null or of the wrong type. */
export interface RawSeatPosition {
  AreaNumber?: number
  ColumnIndex?: number
  RowIndex?: number
}

export interface RawSeat {
  Id?: string | number
  /** Numeric SeatStatus enum, or its name. */
  Status?: number | string
  SeatStyle?: number | string
  OriginalStatus?: number | string
  Priority?: number
  /** Format unverified: the legacy site never reads it. Kept as sent. */
  SeatsInGroup?: string | null
  Position?: RawSeatPosition
}

export interface RawRow {
  PhysicalName?: string | null
  Seats?: RawSeat[] | null
}

export interface RawArea {
  Number?: number
  AreaCategoryCode?: string
  Description?: string
  DescriptionAlt?: string
  NumberOfSeats?: number
  IsAllocatedSeating?: boolean
  HasSofaSeatingEnabled?: boolean
  Left?: number
  Top?: number
  Height?: number | null
  Width?: number | null
  ColumnCount?: number
  RowCount?: number
  Rows?: RawRow[] | null
}

export interface RawAreaCategory {
  AreaCategoryCode?: string
  SeatsToAllocate?: number
  SeatsAllocatedCount?: number
  SeatsNotAllocatedCount?: number
  SelectedSeats?: unknown[] | null
  IsInSeatDeliveryEnabled?: boolean
}

export interface RawSeatLayoutResponse {
  ResponseCode?: number | string
  ErrorDescription?: string | null
  SeatLayoutData?: {
    Areas?: RawArea[] | null
    AreaCategories?: RawAreaCategory[] | null
    BoundaryLeft?: number | null
    BoundaryRight?: number | null
    BoundaryTop?: number | null
    ScreenStart?: number | null
    ScreenWidth?: number | null
  } | null
}

/** Vista SeatStatus enum order (Reference.cs). */
export const SEAT_STATUS = ['Empty', 'Sold', 'House', 'Special', 'Reserved', 'Broken', 'Placeholder', 'Companion'] as const

/** Vista SeatStyle enum order (Reference.cs). */
export const SEAT_STYLE = ['Normal', 'SofaLeft', 'SofaMiddle', 'SofaRight'] as const
export type SeatStyleName = (typeof SEAT_STYLE)[number] | 'Unknown'

/**
 * What the response can express. "Selected" is not here: it is the visitor's own choice, kept outside the layout.
 * - available: Empty, Reserved (the legacy site lets both be chosen)
 * - sold: Sold
 * - blocked: House, Broken (legacy draws both as unavailable), and Special, Companion (legacy draws nothing and they have no
 *   verified meaning, so they are shown as not selectable rather than hidden or offered)
 * - unknown: a status value outside the enum, or a seat that could not be trusted (duplicate position). Never selectable.
 * Placeholder is not a seat: it keeps its column as a gap.
 */
export type SeatState = 'available' | 'sold' | 'blocked' | 'unknown'

export interface LayoutSeat {
  /** `${row}-${seatId}`, the same shape as the rest of the booking flow ("A-5" shows as "A5"). */
  key: string
  row: string
  number: string
  state: SeatState
  /**
   * Opaque value the legacy site posts back for this seat: "#areaCode|areaNumber|rowIndex|colIndex|seatId".
   * Present only when the response supplied it. Never built here.
   */
  passingValue?: string
  /** Backend values kept as sent, for display and debugging. Absent when the source does not supply them. */
  status?: number | null
  statusName?: string | null
  originalStatus?: number | null
  style?: SeatStyleName
  priority?: number | null
  /** SeatsInGroup as sent. Meaning unverified, so it never changes selection. */
  group?: string | null
  column?: number
  rowIndex?: number | null
  areaNumber?: number | null
}

export interface LayoutRow {
  name: string
  /** Indexed by Position.ColumnIndex; null is a gap (aisle or an undrawn seat). */
  cells: (LayoutSeat | null)[]
}

export interface LayoutArea {
  number: number
  categoryCode: string
  description: string
  /** Null unless a ticket price for this area category was supplied. Never guessed. */
  price: number | null
  rows: LayoutRow[]
  /** Backend fields, kept. Units of the bounds are unverified, so nothing is positioned from them. */
  descriptionAlt?: string
  numberOfSeats?: number | null
  isAllocatedSeating?: boolean | null
  hasSofaSeating?: boolean | null
  bounds?: { left: number | null; top: number | null; width: number | null; height: number | null }
  rowCount?: number | null
  columnCount?: number | null
}

export interface LayoutAreaCategory {
  code: string
  seatsToAllocate: number | null
  seatsAllocatedCount: number | null
  seatsNotAllocatedCount: number | null
  selectedSeats: unknown[]
  isInSeatDeliveryEnabled: boolean | null
}

export interface LayoutScreen {
  start: number | null
  width: number | null
  boundary: { left: number | null; right: number | null; top: number | null }
}

export interface SeatLayout {
  areas: LayoutArea[]
  seats: ReadonlyMap<string, { seat: LayoutSeat; area: LayoutArea }>
  areaCategories?: LayoutAreaCategory[]
  screen?: LayoutScreen | null
  /** Data problems that were handled without failing (dropped or distrusted seats, count mismatches). */
  warnings?: string[]
}

export type SeatLayoutErrorKind = 'unavailable' | 'timeout' | 'api' | 'empty' | 'malformed'

export class SeatLayoutError extends Error {
  readonly kind: SeatLayoutErrorKind
  constructor(kind: SeatLayoutErrorKind, message: string) {
    super(message)
    this.kind = kind
    this.name = 'SeatLayoutError'
  }
}

export interface SeatLayoutRequest {
  /** Not known to the booking context yet; a source that needs it must report unavailable. */
  cinemaId?: string
  sessionId: string
  /** Area category code (GetCategory CategoryID) the visitor chose. Needed by GetSeatLayoutNew. */
  categoryId?: string
  /** Number of tickets chosen. */
  quantity?: number
  /** Needed only by the MVC page source (it starts the legacy booking). */
  movieId?: string
  /** yyyy-MM-dd */
  showDate?: string
  /** "STANDARD" or "VIP" as classified; never guessed. */
  experience?: string | null
  /** Display name of the category, as GetCategory gives it. */
  categoryName?: string
}

/** Returns the raw seat-layout JSON. Must be a read-only source: never one that creates a Vista order. */
export type SeatLayoutSource = (request: SeatLayoutRequest, signal: AbortSignal) => Promise<unknown | SeatLayout>

export const isSeatLayout = (value: unknown): value is SeatLayout =>
  typeof value === 'object' && value !== null && (value as SeatLayout).seats instanceof Map && Array.isArray((value as SeatLayout).areas)
