import { useQuery } from '@tanstack/react-query'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Image, StyleSheet, View } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { Text } from '@/components/Text'
import { movieQuery } from '@/api/queries'
import { messageOf } from '@/api/errors'
import { Card } from '@/components/Card'
import { WatchTrailerButton } from '@/components/MovieButtons'
import { Poster } from '@/components/Poster'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { ShowtimePicker } from '@/components/ShowtimePicker'
import { Skeleton } from '@/components/Skeleton'
import { ErrorState } from '@/components/States'
import { formatDate, formatRunTime } from '@/lib/format'
import type { RootStackParamList } from '@/navigation/types'
import { colors, radius, space, type } from '@/theme'

type Props = NativeStackScreenProps<RootStackParamList, 'MovieDetails'>

function Pill({ text, tone }: { text: string; tone: 'gold' | 'cyan' }) {
  return (
    <View style={[styles.pill, tone === 'gold' ? styles.pillGold : styles.pillCyan]}>
      <Text style={[styles.pillText, { color: tone === 'gold' ? colors.goldLight : colors.cyan }]}>{text}</Text>
    </View>
  )
}

const POSTER_W = 136

function Detail({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label.toUpperCase()}</Text>
      <Text style={[styles.detailValue, accent && { color: colors.gold }]}>{value}</Text>
    </View>
  )
}

export function MovieDetailsScreen({ route, navigation }: Props) {
  const { movieId, date, sessionId } = route.params
  const query = useQuery(movieQuery(movieId))
  const detail = query.data
  const movie = detail?.movie

  return (
    <Screen>
      <ScreenHeader title={movie?.title ?? 'Movie'} subtitle="Movie Details & Showtimes" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {query.isPending ? (
          <View style={styles.heroBox}>
            <View style={styles.hero}>
              <View style={styles.posterCol}>
                <Skeleton width={POSTER_W} height={Math.round(POSTER_W * 1.5)} round={radius.md} />
                <Skeleton height={44} round={radius.pill} />
              </View>
              <View style={styles.heroText}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Skeleton width={46} height={24} round={radius.pill} />
                  <Skeleton width={72} height={24} round={radius.pill} />
                </View>
                <Skeleton width="90%" height={30} />
                <Skeleton width="75%" height={30} />
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} width="70%" height={16} style={{ marginTop: 6 }} />
                ))}
                <Skeleton height={14} style={{ marginTop: 10 }} />
                <Skeleton height={14} />
                <Skeleton width="60%" height={14} />
              </View>
            </View>
          </View>
        ) : query.isError ? (
          <ErrorState message={messageOf(query.error)} onRetry={() => void query.refetch()} />
        ) : movie ? (
          <>
            <View style={styles.heroBox}>
              {movie.posterUrl ? <Image source={{ uri: movie.posterUrl }} blurRadius={22} resizeMode="cover" style={StyleSheet.absoluteFill} /> : null}
              <View style={styles.heroShade} />
              <View style={styles.hero}>
                <View style={styles.posterCol}>
                  <Poster uri={movie.posterUrl} width={POSTER_W} radiusSize={radius.md} />
                  <WatchTrailerButton movieId={movie.id} title={movie.title.replace(/\s*\[[^\]]*\]\s*$/, '')} trailerId={movie.trailerId} style={styles.trailerBtn} />
                </View>
                <View style={styles.heroText}>
                  <View style={styles.pills}>
                    {movie.rating ? <Pill text={movie.rating} tone="gold" /> : null}
                    <Pill text={movie.language} tone="cyan" />
                  </View>
                  <Text style={styles.title}>{movie.title.replace(/\s*\[[^\]]*\]\s*$/, '')}</Text>
                  {detail?.status === 'coming-soon' && movie.openingDate ? <Detail label="Opens" value={formatDate(movie.openingDate)} accent /> : null}
                  {movie.runTimeMinutes ? <Detail label="Duration" value={formatRunTime(movie.runTimeMinutes)} /> : null}
                  {movie.genre ? <Detail label="Genre" value={movie.genre} /> : null}
                  {detail?.directors.length ? <Detail label="Director" value={detail.directors.join(', ')} /> : null}
                  {detail?.cast.length ? <Detail label="Stars" value={detail.cast.join(', ')} /> : null}
                  {detail?.synopsis ? <Text style={styles.synopsis}>{detail.synopsis}</Text> : null}
                </View>
              </View>
            </View>

            {detail?.status === 'now-showing' ? (
              <View style={styles.block}>
                <ShowtimePicker
                  movieId={movie.id}
                  initialDate={date}
                  initialSessionId={sessionId}
                  onContinue={({ session, date: day, categoryId }) =>
                    navigation.navigate('Seats', { sessionId: session.sessionId, movieId: movie.id, date: day, categoryId, vip: session.experience === 'VIP' })
                  }
                />
              </View>
            ) : (
              <Card style={styles.block}>
                <Text style={styles.blockTitle}>Coming soon</Text>
                <Text style={styles.body}>Tickets are not on sale yet. Check back when the showtimes are published.</Text>
              </Card>
            )}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  trailerBtn: { alignSelf: 'stretch' },
  heroBox: { borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderViolet, padding: space[3] },
  heroShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(10,6,28,0.62)' },
  detail: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  detailLabel: { ...type.tiny, color: colors.gold, letterSpacing: 0.8, fontWeight: '800', width: 62, paddingTop: 3 },
  detailValue: { ...type.small, color: colors.text, fontWeight: '600', flex: 1 },
  synopsis: { ...type.small, color: colors.textMuted, lineHeight: 19, marginTop: space[1] },
  scroll: { padding: space[4], paddingBottom: space[8] * 2, gap: space[4] },
  hero: { flexDirection: 'row', gap: space[4], alignItems: 'flex-start' },
  posterCol: { width: POSTER_W, gap: space[3] },
  posterMeta: { ...type.small, color: colors.textMuted, textAlign: 'center' },
  heroText: { flex: 1, gap: 6, paddingBottom: space[1] },
  pills: { flexDirection: 'row', gap: space[2], flexWrap: 'wrap' },
  pill: { paddingHorizontal: space[3], paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1 },
  pillGold: { backgroundColor: 'rgba(234,175,30,0.16)', borderColor: colors.borderGold },
  pillCyan: { backgroundColor: 'rgba(53,208,224,0.12)', borderColor: colors.borderCyan },
  pillText: { ...type.small, fontWeight: '700' },
  title: { ...type.title, color: colors.text },
  meta: { ...type.body, color: colors.textMuted },
  opens: { ...type.body, color: colors.gold, fontWeight: '700' },
  block: { gap: space[2] },
  blockTitle: { ...type.subheading, color: colors.text },
  body: { ...type.body, color: colors.textMuted, lineHeight: 21 },
  credit: { ...type.small, color: colors.textMuted },
})
