import { useQuery } from '@tanstack/react-query'
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native'
import { X } from 'lucide-react-native'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { WebView } from 'react-native-webview'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { env } from '@/config/env'
import { fetchTrailerId } from '@/api/trailer'
import { trailerHtml } from '@/lib/trailerHtml'
import { Text } from '@/components/Text'
import { useDims } from '@/hooks/useDims'
import type { RootStackParamList } from '@/navigation/types'
import { colors, radius, space, type } from '@/theme'


/** The trailer in the app: the film's title above one picture, no YouTube chrome. Same flow as the website's trailer dialog. */
export function TrailerScreen() {
  const nav = useNavigation()
  const insets = useSafeAreaInsets()
  const { width } = useDims()
  const { params } = useRoute<RouteProp<RootStackParamList, 'Trailer'>>()
  const lookup = useQuery({
    queryKey: ['trailer', params.movieId],
    queryFn: ({ signal }) => (params.trailerId ? Promise.resolve(params.trailerId) : fetchTrailerId(params.movieId, signal)),
    staleTime: 30 * 60_000,
  })
  const id = lookup.data
  const html = id ? trailerHtml(id, { cover: true }) : ''

  const stageWidth = width - 32 - 2 * space[3]
  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Tapping outside the dialog closes it, as on the website. */}
      <Pressable accessibilityLabel="Close trailer" style={StyleSheet.absoluteFill} onPress={() => nav.goBack()} />
      <View style={styles.dialog}>
        <View style={styles.head}>
          <Text style={styles.title} numberOfLines={2}>
            {params.title}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close trailer" hitSlop={10} onPress={() => nav.goBack()} style={styles.close}>
            <X size={18} color={colors.text} />
          </Pressable>
        </View>
        <View style={[styles.stage, { width: stageWidth, height: Math.round((stageWidth * 9) / 16) }]}>
          {lookup.isPending ? (
            <ActivityIndicator color={colors.gold} />
          ) : id ? (
            <WebView source={{ html, baseUrl: env.siteOrigin }} originWhitelist={['*']} mixedContentMode="never" allowFileAccess={false} setSupportMultipleWindows={false} allowsInlineMediaPlayback allowsFullscreenVideo mediaPlaybackRequiresUserAction={false} javaScriptEnabled domStorageEnabled style={{ width: stageWidth, height: Math.round((stageWidth * 9) / 16), backgroundColor: '#000' }} />
          ) : (
            <Text style={styles.missing}>The trailer for this film is not available right now.</Text>
          )}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#07041a', alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[4] },
  dialog: { alignSelf: 'stretch', gap: space[3], padding: space[3], borderRadius: radius.xl, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderViolet },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3] },
  title: { ...type.subheading, color: colors.text, flex: 1 },
  close: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: colors.border },
  stage: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  web: { flex: 1, alignSelf: 'stretch', backgroundColor: '#000' },
  missing: { ...type.body, color: colors.textMuted, textAlign: 'center', padding: space[4] },
})
