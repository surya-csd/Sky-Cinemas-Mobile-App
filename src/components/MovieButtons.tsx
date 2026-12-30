import { useNavigation } from '@react-navigation/native'
import { Clapperboard, Info } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import LinearGradient from 'react-native-linear-gradient'
import { Text } from '@/components/Text'
import { colors, gradients, radius, space, type } from '@/theme'

function Pill({ label, icon, colorsList, onPress, hint, style }: { label: string; icon: ReactNode; colorsList: readonly string[]; onPress: () => void; hint: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={hint} onPress={onPress} style={({ pressed }) => [styles.wrap, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }, style]}>
      <LinearGradient colors={[...colorsList]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fill}>
        {icon}
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      </LinearGradient>
    </Pressable>
  )
}

/** The website's indigo "Watch Trailer" button. It opens the trailer in the app; films without a known id are looked up on first use. */
export function WatchTrailerButton({ movieId, title, trailerId, style, gradient }: { movieId: string; title: string; trailerId: string | null; gradient?: readonly string[]; style?: StyleProp<ViewStyle> }) {
  const nav = useNavigation()
  return (
    <Pill
      label="Watch Trailer"
      hint={`Watch trailer: ${title}`}
      icon={<Clapperboard size={15} color={colors.text} />}
      colorsList={gradient ?? gradients.trailer}
      onPress={() => nav.navigate('Trailer', { movieId, title, trailerId })}
      style={style}
    />
  )
}

/** The website's blue "Info" button (circled i): the one label for film details everywhere. */
export function InfoButton({ movieId, title, style }: { movieId: string; title: string; style?: StyleProp<ViewStyle> }) {
  const nav = useNavigation()
  return <Pill label="Info" hint={`Info: ${title}`} icon={<Info size={15} color={colors.text} />} colorsList={gradients.info} onPress={() => nav.navigate('MovieDetails', { movieId })} style={style} />
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderViolet, overflow: 'hidden' },
  fill: { minHeight: 44, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], paddingHorizontal: space[4] },
  label: { ...type.body, color: colors.text, fontWeight: '700' },
})
