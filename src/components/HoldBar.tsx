import { Clock, X } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HOLD_MINUTES } from '@/api/booking'
import { Text } from '@/components/Text'
import { colors, radius, space, type } from '@/theme'

const pad = (n: number) => String(n).padStart(2, '0')

/** Seconds left of the seat hold, counting down once a second. */
export function useHoldTimer(heldAt: number) {
  const [left, setLeft] = useState(HOLD_MINUTES * 60 - Math.floor((Date.now() - heldAt) / 1000))
  useEffect(() => {
    const t = setInterval(() => setLeft(HOLD_MINUTES * 60 - Math.floor((Date.now() - heldAt) / 1000)), 1000)
    return () => clearInterval(t)
  }, [heldAt])
  return left
}

/** The top bar of the booking steps after the seats are held: close, film title and the hold countdown. */
export function HoldBar({ title, subtitle, left, onClose }: { title: string; subtitle: string; left: number; onClose: () => void }) {
  const insets = useSafeAreaInsets()
  const low = left < 120
  return (
    <View style={[styles.bar, { paddingTop: insets.top + space[2] }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Leave booking" hitSlop={8} onPress={onClose} style={styles.close}>
        <X size={20} color={colors.text} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.sub}>{subtitle}</Text>
      </View>
      <View style={[styles.timer, low && styles.timerLow]} accessibilityLabel={`Seats held for ${Math.max(0, Math.floor(left / 60))} minutes`}>
        <Clock size={14} color={low ? colors.seatTaken : colors.gold} />
        <Text style={[styles.timerText, low && { color: colors.seatTaken }]}>
          {pad(Math.max(0, Math.floor(left / 60)))}:{pad(Math.max(0, left % 60))}
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingBottom: space[3], backgroundColor: 'rgba(8,5,26,0.9)', borderBottomWidth: 1, borderBottomColor: colors.borderGold },
  close: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,5,26,0.55)', borderWidth: 1, borderColor: colors.border },
  title: { ...type.subheading, color: colors.text },
  sub: { ...type.small, color: colors.textMuted },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space[3], height: 34, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderGold, backgroundColor: 'rgba(234,175,30,0.1)' },
  timerLow: { borderColor: colors.seatTaken, backgroundColor: 'rgba(255,143,122,0.1)' },
  timerText: { ...type.small, color: colors.goldLight, fontWeight: '800' },
})
