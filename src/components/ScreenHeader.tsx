import { useNavigation } from '@react-navigation/native'
import { ArrowLeft } from 'lucide-react-native'
import { Pressable, StyleSheet, View } from 'react-native'
import { ProfileButton } from '@/components/ProfileButton'
import { Text } from '@/components/Text'
import LinearGradient from 'react-native-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, gradients, radius, space, type } from '@/theme'

interface Props {
  title: string
  subtitle?: string
  /** Hide the back button on a tab's root screen. */
  root?: boolean
}

/** Compact glass header: round back button, centred title and one-line context, the cinema's area as a pill on the right. */
export function ScreenHeader({ title, subtitle, root = false }: Props) {
  const insets = useSafeAreaInsets()
  const navigation = useNavigation()
  return (
    <LinearGradient colors={[...gradients.header]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.bar, { paddingTop: insets.top + space[2] }]}>
      <View style={styles.side}>
        <Pressable accessibilityRole="button" accessibilityLabel={root ? "Back to home" : "Go back"} hitSlop={8} onPress={() => (root ? navigation.navigate("Tabs", { screen: "Home" }) : navigation.goBack())} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
            <ArrowLeft size={20} color={colors.text} />
          </Pressable>
      </View>
      <View style={styles.center}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={[styles.side, styles.right]}>
        <ProfileButton />
      </View>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingBottom: space[3], borderBottomWidth: 1, borderBottomColor: colors.borderGold },
  side: { width: 48 },
  right: { alignItems: 'flex-end' },
  center: { flex: 1, alignItems: 'center' },
  title: { ...type.subheading, color: colors.text, fontSize: 17 },
  subtitle: { ...type.small, color: colors.textMuted, marginTop: 1 },
  back: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,5,26,0.55)', borderWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
  badge: { paddingHorizontal: space[3], paddingVertical: 5, borderRadius: radius.pill, backgroundColor: 'rgba(53,208,224,0.14)', borderWidth: 1, borderColor: colors.borderCyan },
  badgeText: { ...type.small, color: colors.cyan, fontWeight: '700' },
})
