import type { ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import LinearGradient from 'react-native-linear-gradient'
import { colors, radius, shadow, space } from '@/theme'

interface Props {
  children: ReactNode
  edge?: 'plain' | 'gold' | 'cyan' | 'violet'
  /** `primary` is the website's feature panel (indigo to a soft purple); the default is the dark glass card. */
  tone?: 'glass' | 'primary'
  style?: StyleProp<ViewStyle>
}

export function Card({ children, edge = 'plain', tone = 'glass', style }: Props) {
  const primary = tone === 'primary'
  return (
    <View style={[styles.card, primary && styles.primary, edge === 'gold' && styles.gold, edge === 'cyan' && styles.cyan, edge === 'violet' && styles.violet, shadow.card, style]}>
      {primary ? <LinearGradient colors={['#2c3896', '#3b3095', '#52298c']} locations={[0, 0.5, 1]} start={{ x: 0.05, y: 0 }} end={{ x: 0.7, y: 1 }} style={StyleSheet.absoluteFill} pointerEvents="none" /> : null}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceGlass, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: space[4], overflow: 'hidden' },
  primary: { backgroundColor: '#35309a' },
  gold: { borderColor: colors.borderGold },
  cyan: { borderColor: colors.borderCyan },
  violet: { borderColor: 'rgba(157,114,242,0.55)' },
})
