import { memo } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import type { LayoutArea, LayoutSeat } from '@/api/seatLayout/types'
import { colors, radius, space, type } from '@/theme'
import { SeatIcon, seatHeight, seatWidth, type SeatTone } from './SeatIcon'

export type AreaKind = 'general' | 'family' | 'vip'

export const areaColor = (kind: AreaKind) => (kind === 'family' ? colors.seatFamily : kind === 'vip' ? colors.seatVip : colors.seatGeneral)

interface SeatProps {
  seat: LayoutSeat
  size: number
  kind: AreaKind
  selected: boolean
  locked: boolean
  onToggle: (seat: LayoutSeat) => void
}

const Seat = memo(function Seat({ seat, size, kind, selected, locked, onToggle }: SeatProps) {
  const taken = seat.state === 'sold'
  const unavailable = seat.state !== 'available'
  const vip = kind === 'vip'
  const tone: SeatTone = selected ? 'selected' : taken ? 'taken' : unavailable || locked ? 'blocked' : kind === 'family' ? 'family' : kind === 'vip' ? 'vip' : 'standard'
  const disabled = unavailable || locked
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Seat ${seat.row}${seat.number}, ${selected ? 'selected' : taken ? 'booked' : unavailable ? 'not available' : 'available'}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={() => onToggle(seat)}
      style={[styles.seat, { width: seatWidth(size, vip), height: seatHeight(size, vip) }]}
    >
      <SeatIcon size={size} tone={tone} vip={vip} />
      {vip ? (
        <View style={[styles.vipPill, taken && { backgroundColor: 'rgba(0,0,0,0.35)' }]}>
          <Text style={[styles.vipNumber, { fontSize: Math.max(6, size * 0.28), color: taken ? '#7c6d86' : '#1d1405' }]} allowFontScaling={false}>
            S{seat.number}
          </Text>
        </View>
      ) : (
        <Text style={[styles.number, { fontSize: Math.max(6, size * 0.27), color: taken ? '#7c6d86' : colors.text }]} allowFontScaling={false}>
          {seat.number}
        </Text>
      )}
    </Pressable>
  )
})

interface Props {
  area: LayoutArea
  kind: AreaKind
  selected: ReadonlySet<string>
  /** Seats of this area cannot be chosen (another category was picked). */
  locked: boolean
  availableWidth: number
  /** 1 = fit the width; larger zooms in and scrolls sideways. */
  zoom?: number
  onToggle: (seat: LayoutSeat) => void
}

/** One seating area as rows of seats. Seat size shrinks to fit; if the hall is too wide, it scrolls sideways at a readable size. */
export function SeatMap({ area, kind, selected, locked, availableWidth, zoom = 1, onToggle }: Props) {
  const columns = Math.max(1, ...area.rows.map((row) => row.cells.length))
  const labelWidth = 22
  const gap = 3
  const ratio = kind === 'vip' ? 1.53 : 1
  const fit = Math.floor((availableWidth - labelWidth * 2) / columns / ratio) - gap
  // The whole hall is shown at once: seats shrink to fit the width and only scroll if they would become too small to tap.
  const size = Math.round(Math.max(16, Math.min(36, fit)) * zoom)
  const scrolls = columns * (seatWidth(size, kind === 'vip') + gap) + labelWidth * 2 > availableWidth
  const body = (
    <View>
      {area.rows.map((row) => (
        <View key={row.name} style={styles.row}>
          <Text style={[styles.rowLabel, { width: labelWidth }]}>{row.name}</Text>
          <View style={styles.cells}>
            {row.cells.map((seat, index) =>
              seat ? (
                <Seat key={seat.key} seat={seat} size={size} kind={kind} selected={selected.has(seat.key)} locked={locked} onToggle={onToggle} />
              ) : (
                <View key={`gap-${row.name}-${index}`} style={{ width: seatWidth(size, kind === 'vip'), height: seatHeight(size, kind === 'vip') }} />
              ),
            )}
          </View>
          <Text style={[styles.rowLabel, { width: labelWidth, textAlign: 'right' }]}>{row.name}</Text>
        </View>
      ))}
    </View>
  )
  return scrolls ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
      {body}
    </ScrollView>
  ) : (
    <View style={styles.center}>{body}</View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: 2 },
  cells: { flexDirection: 'row', gap: 3 },
  rowLabel: { ...type.tiny, color: colors.textMuted, textAlign: 'left' },
  seat: { alignItems: 'center', justifyContent: 'center' },
  vipPill: { position: 'absolute', top: '19%', minWidth: 22, paddingHorizontal: 4, borderRadius: 99, backgroundColor: '#fff6e4', alignItems: 'center' },
  vipNumber: { fontWeight: '800' },
  number: { position: 'absolute', left: 0, right: 0, top: '34%', bottom: '4%', textAlign: 'center', textAlignVertical: 'center', fontWeight: '800', includeFontPadding: false },
  locked: { opacity: 0.35 },
  center: { alignItems: 'center' },
  scroll: { paddingHorizontal: space[1] },
})

export const seatRadius = radius.sm
