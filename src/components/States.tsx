import { CircleAlert, Film } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, radius, space, type } from '@/theme'
import { GoldButton } from './GoldButton'

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.box} accessibilityRole="alert">
      <CircleAlert size={28} color={colors.coral} />
      <Text style={styles.title}>Couldn’t load this</Text>
      <Text style={styles.text}>{message}</Text>
      {onRetry ? <GoldButton label="Try again" size="sm" onPress={onRetry} /> : null}
    </View>
  )
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <View style={styles.box}>
      <Film size={28} color={colors.textFaint} />
      <Text style={styles.title}>{title}</Text>
      {text ? <Text style={styles.text}>{text}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: space[2], padding: space[6], borderRadius: radius.lg, backgroundColor: colors.surfaceGlass, borderWidth: 1, borderColor: colors.border, marginHorizontal: space[4], marginVertical: space[3] },
  title: { ...type.subheading, color: colors.text, textAlign: 'center' },
  text: { ...type.body, color: colors.textMuted, textAlign: 'center' },
})
