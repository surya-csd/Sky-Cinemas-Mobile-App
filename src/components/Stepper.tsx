import { Armchair, Check, Clapperboard, CreditCard, Ticket, type LucideIcon } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'
import LinearGradient from 'react-native-linear-gradient'
import { Text } from '@/components/Text'
import { colors, radius, space, type } from '@/theme'

export const bookingSteps = ['Movie', 'Seats', 'Payment', 'Confirmation'] as const
const icons: LucideIcon[] = [Clapperboard, Armchair, CreditCard, Ticket]

/** The website's booking progress bar: finished steps tick, the current step glows and keeps its name, later steps stay dim. */
export function Stepper({ current }: { current: number }) {
  return (
    <View style={styles.row} accessibilityRole="progressbar" accessibilityLabel={`Booking step ${current + 1} of ${bookingSteps.length}: ${bookingSteps[current]}`}>
      {bookingSteps.map((step, index) => {
        const Icon = icons[index]!
        const done = index < current
        const on = index === current
        return (
          <View key={step} style={styles.item}>
            {index > 0 ? (
              <View style={styles.line}>
                {index <= current ? <LinearGradient colors={[colors.cyan, colors.lilac ?? '#b79cff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} /> : null}
              </View>
            ) : null}
            <View style={[styles.dot, (done || on) && styles.dotOn, on && styles.glow]}>
              {done || on ? <LinearGradient colors={on ? ['#b79cff', colors.cyan] : [colors.cyan, '#b79cff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: radius.pill }]} /> : null}
              {done ? <Check size={14} color="#0b0720" strokeWidth={3} /> : <Icon size={14} color={on ? '#0b0720' : colors.textMuted} />}
            </View>
            {on ? <Text style={styles.label}>{step}</Text> : null}
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: space[2] },
  item: { flexDirection: 'row', alignItems: 'center' },
  line: { width: 22, height: 2, marginHorizontal: space[2], borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' },
  dot: { width: 28, height: 28, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: colors.border },
  dotOn: { borderColor: 'transparent' },
  glow: { shadowColor: '#b79cff', shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  label: { ...type.small, color: colors.text, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase', marginLeft: 6 },
})
