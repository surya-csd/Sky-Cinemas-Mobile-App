import { StyleSheet, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { Text } from '@/components/Text'
import { colors, type } from '@/theme'

/** The cinema screen, drawn below the seats: a glowing curved screen with its light beam falling towards the rows, and a quiet caption. */
export function ScreenCurve({ width }: { width: number }) {
  const w = Math.max(200, Math.round(width))
  const h = 84
  const edge = 44
  const sag = 22
  // The middle of the screen dips towards the bottom, like the website's curved screen seen from the seats.
  const arc = `M 8 ${edge} Q ${w / 2} ${edge + sag * 2} ${w - 8} ${edge}`
  const beam = `M 8 ${edge} Q ${w / 2} ${edge + sag * 2} ${w - 8} ${edge} L ${w * 0.9} 0 L ${w * 0.1} 0 Z`
  return (
    <View style={styles.wrap} accessible accessibilityLabel="Cinema screen, below the seats">
      <Svg width={w} height={h}>
        <Defs>
          <LinearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
            <Stop offset="0" stopColor="#35d0e0" stopOpacity="0.32" />
            <Stop offset="1" stopColor="#35d0e0" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="edge" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#5b3fd4" />
            <Stop offset="0.5" stopColor="#7fe8f2" />
            <Stop offset="1" stopColor="#7a3fc8" />
          </LinearGradient>
        </Defs>
        <Path d={beam} fill="url(#beam)" />
        <Path d={arc} stroke="#35d0e0" strokeOpacity={0.14} strokeWidth={18} strokeLinecap="round" fill="none" />
        <Path d={arc} stroke="#35d0e0" strokeOpacity={0.28} strokeWidth={9} strokeLinecap="round" fill="none" />
        <Path d={arc} stroke="url(#edge)" strokeWidth={4} strokeLinecap="round" fill="none" />
      </Svg>
      <Text style={styles.label}>S C R E E N</Text>
      <Text style={styles.sub}>ALL EYES THIS WAY</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', marginTop: 4 },
  label: { ...type.small, color: colors.text, fontWeight: '800', letterSpacing: 3, marginTop: -6 },
  sub: { ...type.tiny, color: colors.gold, letterSpacing: 2, marginTop: 2 },
})
