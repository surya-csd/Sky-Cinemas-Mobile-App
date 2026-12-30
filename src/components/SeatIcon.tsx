import Svg, { Circle, Path, Rect } from 'react-native-svg'

/** The website's seat colours (SeatMap.module.css), one palette per seat state. */
export type SeatTone = 'standard' | 'family' | 'vip' | 'selected' | 'taken' | 'blocked'

interface Palette {
  fill: string
  line: string
  pillow: string
}

const palettes: Record<SeatTone, Palette> = {
  standard: { fill: '#2c2f3d', line: '#35d0e0', pillow: '#35d0e0' },
  family: { fill: '#2c2f3d', line: '#ffdb6b', pillow: '#ffdb6b' },
  vip: { fill: '#6a4836', line: '#d9b98a', pillow: '#9d72f2' },
  selected: { fill: 'rgba(63,224,168,0.55)', line: '#3fe0a8', pillow: '#3fe0a8' },
  taken: { fill: '#2a2733', line: '#7c6d86', pillow: '#4a4558' },
  blocked: { fill: 'rgba(255,255,255,0.05)', line: '#6f6a80', pillow: '#6f6a80' },
}

export const seatPalette = (tone: SeatTone) => palettes[tone]

/** Seat width / height. The VIP lounger is a taller 44×58 chair (website: 3.25rem × 4.25rem). */
export const seatHeight = (size: number, vip: boolean) => (vip ? Math.round(size * 1.31) : size)
export const seatWidth = (size: number, vip: boolean) => (vip ? Math.round(size * 1.53) : size)

/** The website's seat artwork, drawn the same way: a standard armchair, or the VIP lounger with wooden arms, lamps and tufting. */
export function SeatIcon({ size, tone, vip = false }: { size: number; tone: SeatTone; vip?: boolean }) {
  const { fill, line, pillow } = palettes[tone]
  const taken = tone === 'taken'
  const common = { fill, stroke: line, strokeLinejoin: 'round' as const }
  if (vip) {
    const w = seatWidth(size, true)
    const h = seatHeight(size, true)
    const sw = 1.4
    return (
      <Svg width={w} height={h} viewBox="0 0 44 58" opacity={tone === 'blocked' ? 0.45 : 1}>
        <Rect x="0.8" y="20" width="5" height="22" rx="2" fill="#8c5b36" />
        <Rect x="38.2" y="20" width="5" height="22" rx="2" fill="#8c5b36" />
        <Circle cx="3.3" cy="24" r="1.6" fill="#ffd9a0" />
        <Circle cx="40.7" cy="24" r="1.6" fill="#ffd9a0" />
        <Rect x="8" y="2" width="28" height="31" rx="8" {...common} strokeWidth={sw} />
        <Rect x="14" y="7" width="16" height="12" rx="4.5" fill={pillow} />
        <Path d="M17 23v8M22 23v8M27 23v8" fill="none" stroke={line} strokeWidth={0.8} opacity={tone === 'selected' ? 0.9 : 0.45} />
        <Rect x="5" y="16" width="7" height="28" rx="3.5" {...common} strokeWidth={sw} />
        <Rect x="32" y="16" width="7" height="28" rx="3.5" {...common} strokeWidth={sw} />
        <Rect x="10" y="35" width="24" height="12" rx="5" {...common} strokeWidth={sw} />
        <Rect x="11" y="48" width="22" height="8" rx="4" {...common} strokeWidth={sw} opacity={0.75} />
        {taken ? <Path d="M17 38l10 8M27 38l-10 8" stroke={line} strokeWidth={2} strokeLinecap="round" /> : null}
      </Svg>
    )
  }
  const sw = 1.2
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" opacity={tone === 'blocked' ? 0.45 : 1}>
      <Rect x="7" y="2" width="18" height="16" rx="5.5" {...common} strokeWidth={sw} />
      <Rect x="11" y="5" width="10" height="6" rx="3" fill={pillow} />
      <Rect x="2.5" y="12" width="7" height="14" rx="3.5" {...common} strokeWidth={sw} />
      <Rect x="22.5" y="12" width="7" height="14" rx="3.5" {...common} strokeWidth={sw} />
      <Rect x="6" y="17" width="20" height="9" rx="3.5" {...common} strokeWidth={sw} />
      <Rect x="8" y="27" width="16" height="4" rx="2" {...common} strokeWidth={sw} opacity={0.75} />
      {taken ? <Path d="M11 20l10 4M21 20l-10 4" stroke={line} strokeWidth={2} strokeLinecap="round" /> : null}
    </Svg>
  )
}
