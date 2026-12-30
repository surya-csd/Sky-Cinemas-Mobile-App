import { useQuery } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { Text } from '@/components/Text'
import { activeDatesQuery, dayQuery } from '@/api/queries'
import type { DayFilm } from '@/api/types'
import { messageOf } from '@/api/errors'
import { FilmCardSkeleton } from '@/components/Skeletons'
import { useLazyCount } from '@/hooks/useLazyCount'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { InlineBooking } from '@/components/InlineBooking'
import { WatchTrailerButton } from '@/components/MovieButtons'
import { Session } from '@/components/ShowtimePicker'
import { Poster } from '@/components/Poster'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { Skeleton } from '@/components/Skeleton'
import { EmptyState, ErrorState } from '@/components/States'
import { formatDay, formatRunTime } from '@/lib/format'
import { classifyShowtime } from '@/lib/sessions'
import { colors, radius, space, type } from '@/theme'

type Format = 'all' | 'standard' | 'vip'
const formats: { key: Format; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'standard', label: 'Standard' },
  { key: 'vip', label: 'VIP' },
]
const clean = (title: string) => title.replace(/\s*\[[^\]]*\]\s*$/, '')

function FilmCard({ entry, date, format }: { entry: DayFilm; date: string; format: Format }) {
  const nav = useNavigation()
  const { movie } = entry
  const [selected, setSelected] = useState('')
  const sessions = entry.sessions.filter((s) => format === 'all' || (format === 'vip' ? classifyShowtime(s).vip : !classifyShowtime(s).vip))
  const chosen = sessions.find((s) => s.sessionId === selected)
  if (sessions.length === 0) return null
  const hasVip = entry.sessions.some((s) => classifyShowtime(s).vip)
  const hasStandard = entry.sessions.some((s) => !classifyShowtime(s).vip)
  return (
    <Card edge="cyan" tone="primary" style={styles.film}>
      <View style={styles.filmTop}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${clean(movie.title)} details`} onPress={() => nav.navigate('MovieDetails', { movieId: movie.id, date })}>
          <Poster uri={movie.posterUrl} width={86} />
        </Pressable>
        <View style={styles.filmInfo}>
          <Text style={styles.filmTitle} numberOfLines={2}>
            {clean(movie.title)}
          </Text>
          <View style={styles.tags}>
            {hasStandard ? (
              <View style={styles.tagInfo}>
                <Text style={styles.tagInfoText}>Standard</Text>
              </View>
            ) : null}
            {hasVip ? (
              <View style={styles.tagVip}>
                <Text style={styles.tagVipText}>VIP Lounge</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.filmMeta}>{[movie.genre, formatRunTime(movie.runTimeMinutes), movie.rating].filter(Boolean).join(' • ')}</Text>
          <Text style={styles.filmLang}>{movie.language}</Text>
          <WatchTrailerButton gradient={['#e8336d', '#ff8a3d']} movieId={movie.id} title={clean(movie.title)} trailerId={movie.trailerId} style={styles.trailer} />
        </View>
      </View>
      <View style={styles.times}>
        {sessions.map((s) => (
          <Session key={s.sessionId} session={s} selected={s.sessionId === chosen?.sessionId} onPress={() => setSelected(s.sessionId === selected ? '' : s.sessionId)} />
        ))}
      </View>
      {chosen ? <InlineBooking key={chosen.sessionId} movieId={movie.id} date={date} session={chosen} /> : null}
    </Card>
  )
}

export function ShowtimesScreen() {
  const dates = useQuery(activeDatesQuery)
  const [date, setDate] = useState('')
  useEffect(() => {
    if (dates.data?.length && !dates.data.includes(date)) setDate(dates.data[0]!)
  }, [dates.data, date])
  const day = useQuery({ ...dayQuery(date), enabled: date !== '' })
  const [format, setFormat] = useState<Format>('all')
  const lazy = useLazyCount(day.data?.length ?? 0, 4, 3)

  return (
    <Screen>
      <ScreenHeader root title="Showtimes" subtitle="Browse the screenings" />
      {dates.isPending ? (
        <View style={styles.datesRow}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} width={104} height={44} round={radius.pill} />
          ))}
        </View>
      ) : dates.isError ? (
        <ErrorState message={messageOf(dates.error)} onRetry={() => void dates.refetch()} />
      ) : dates.data?.length ? (
        <>
          <View style={styles.sticky}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dates}>
              {dates.data.map((d) => (
                <Chip key={d} label={formatDay(d)} selected={d === date} onPress={() => setDate(d)} />
              ))}
            </ScrollView>
            <View style={styles.formats}>
              {formats.map((f) => (
                <Chip key={f.key} label={f.label} selected={f.key === format} onPress={() => setFormat(f.key)} />
              ))}
            </View>
          </View>
          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false} onScroll={lazy.onScroll} scrollEventThrottle={64}>
            {day.isPending || date === '' ? (
              [0, 1].map((i) => <FilmCardSkeleton key={i} />)
            ) : day.isError ? (
              <ErrorState message={messageOf(day.error)} onRetry={() => void day.refetch()} />
            ) : day.data?.length ? (
              day.data.filter((entry) => entry.sessions.length > 0).slice(0, lazy.count).map((entry) => <FilmCard key={entry.movie.id} entry={entry} date={date} format={format} />)
            ) : (
              <EmptyState title="No shows on this date" />
            )}
          </ScrollView>
        </>
      ) : (
        <EmptyState title="No showtimes yet" text="New showtimes appear here as soon as they are published." />
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  datesRow: { flexDirection: 'row', gap: space[2], paddingHorizontal: space[4], paddingVertical: space[3] },
  sticky: { zIndex: 2, paddingBottom: space[1] },
  dates: { gap: space[2], paddingHorizontal: space[4], paddingVertical: space[3] },
  list: { paddingHorizontal: space[4], paddingBottom: space[8] * 2, gap: space[3] },
  film: { gap: space[3] },
  filmTop: { flexDirection: 'row', gap: space[3] },
  filmInfo: { flex: 1, gap: 4 },
  filmTitle: { ...type.heading, color: colors.text, fontSize: 18, lineHeight: 23 },
  filmMeta: { ...type.small, color: colors.textMuted },
  filmLang: { ...type.small, color: colors.cyan, fontWeight: '700' },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  tagInfo: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: 'rgba(53,208,224,0.14)', borderWidth: 1, borderColor: colors.borderCyan },
  tagInfoText: { ...type.tiny, color: colors.cyan, fontWeight: '800' },
  tagVip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: 'rgba(234,175,30,0.16)', borderWidth: 1, borderColor: colors.borderGold },
  tagVipText: { ...type.tiny, color: colors.goldLight, fontWeight: '800' },
  trailer: { alignSelf: 'flex-start', marginTop: 4 },
  formats: { flexDirection: 'row', gap: space[2], paddingHorizontal: space[4], paddingBottom: space[3] },
})
