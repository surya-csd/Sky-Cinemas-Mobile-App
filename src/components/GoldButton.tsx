import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { Text } from '@/components/Text'
import LinearGradient from 'react-native-linear-gradient'
import { colors, gradients, radius, shadow, space, type } from '@/theme'

interface Props {
  label: string
  onPress?: () => void
  icon?: ReactNode
  /** An icon after the label (the arrow on a "continue" button). */
  iconRight?: ReactNode
  loading?: boolean
  disabled?: boolean
  size?: 'md' | 'sm'
  style?: StyleProp<ViewStyle>
}

/** The primary action: the website's gold gradient with dark text. */
export function GoldButton({ label, onPress, icon, iconRight, loading = false, disabled = false, size = 'md', style }: Props) {
  const off = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [styles.wrap, size === 'sm' && styles.wrapSm, !off && shadow.gold, off && styles.off, pressed && styles.pressed, style]}
    >
      <LinearGradient colors={[...gradients.gold]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[styles.fill, size === 'sm' && styles.fillSm]}>
        {loading ? (
          <ActivityIndicator color={colors.onGold} />
        ) : (
          <View style={styles.row}>
            {icon}
            <Text style={[styles.label, size === 'sm' && styles.labelSm]}>{label}</Text>
            {iconRight}
          </View>
        )}
      </LinearGradient>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.pill },
  wrapSm: { borderRadius: radius.pill },
  fill: { minHeight: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[5], borderWidth: 1, borderColor: 'rgba(255,240,190,0.45)' },
  fillSm: { minHeight: 44, borderRadius: radius.pill, paddingHorizontal: space[4] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  label: { ...type.subheading, color: colors.onGold, fontWeight: '800' },
  labelSm: { fontSize: 14 },
  off: { opacity: 0.45 },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.92 },
})
