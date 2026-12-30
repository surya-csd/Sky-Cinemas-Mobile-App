import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import LinearGradient from 'react-native-linear-gradient'
import { colors, gradients, radius, space, type } from '@/theme'

type Tone = 'default' | 'vip' | 'late'

interface Props {
  label: string
  /** Second, smaller line (screen, price). */
  caption?: string
  selected?: boolean
  disabled?: boolean
  tone?: Tone
  icon?: ReactNode
  onPress?: () => void
  minWidth?: number
  /** Dates are pills; showtimes and categories are tiles (as on the website). */
  shape?: 'pill' | 'tile'
}

/** A selectable pill / tile for dates, showtimes and categories. Selected = violet fill with cyan ring, as in the design. */
export function Chip({ label, caption, selected = false, disabled = false, tone = 'default', icon, onPress, minWidth, shape = 'tile' }: Props) {
  const vip = tone === 'vip'
  const late = tone === 'late'
  const palette = selected
    ? { bg: [...gradients.gold], border: colors.gold, text: colors.onGold }
    : vip
      ? { bg: [...gradients.vip], border: colors.borderGold, text: colors.goldLight }
      : late
        ? { bg: [...gradients.late], border: colors.borderViolet, text: colors.lateNight }
        : { bg: ['rgba(32,29,56,0.92)', 'rgba(24,22,44,0.92)'], border: colors.border, text: colors.text }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={caption ? `${label}, ${caption}` : label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.wrap, shape === 'pill' && { borderRadius: radius.pill }, minWidth ? { minWidth } : null, disabled && styles.disabled, pressed && styles.pressed]}
    >
      <LinearGradient colors={palette.bg} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[styles.fill, shape === 'pill' && { borderRadius: radius.pill }, { borderColor: palette.border }, selected && styles.shadowGold]}>
        <View style={styles.row}>
          {icon}
          <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
        </View>
        {caption ? <Text style={[styles.caption, { color: selected ? colors.onGold : colors.textFaint }]}>{caption}</Text> : null}
      </LinearGradient>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.sm },
  fill: { minHeight: 44, borderRadius: radius.sm, borderWidth: 1, paddingHorizontal: space[3], paddingVertical: space[2], alignItems: 'center', justifyContent: 'center' },
  shadowGold: { shadowColor: '#eaaf1e', shadowOpacity: 0.5, shadowRadius: 8, elevation: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { ...type.body, fontWeight: '700' },
  caption: { ...type.tiny, marginTop: 1 },
  disabled: { opacity: 0.4 },
  pressed: { transform: [{ scale: 0.97 }] },
})
