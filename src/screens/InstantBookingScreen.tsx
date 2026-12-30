import { useQuery } from '@tanstack/react-query'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { Text } from '@/components/Text'
import { nowShowingQuery } from '@/api/queries'
import { messageOf } from '@/api/errors'
import { Card } from '@/components/Card'
import { Poster } from '@/components/Poster'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { ShowtimePicker } from '@/components/ShowtimePicker'
import { Skeleton } from '@/components/Skeleton'
import { EmptyState, ErrorState } from '@/components/States'
import type { RootStackParamList } from '@/navigation/types'
import { colors, radius, space, type } from '@/theme'

type Props = NativeStackScreenProps<RootStackParamList, 'InstantBooking'>

/** Quick booking: pick a film from the live now-showing list, then the same date → showtime → category flow as the film page. */
export function InstantBookingScreen({ navigation }: Props) {
  const films = useQuery(nowShowingQuery)
  const [picked, setPicked] = useState('')
  // The first film is selected from the start; choosing another film resets the date and time to that film's own shows.
  const movieId = picked || films.data?.[0]?.id || ''
  const chosen = films.data?.find((film) => film.id === movieId)

  return (
    <Screen>
      <ScreenHeader title="Instant Booking" subtitle="Quick booking in a few taps" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card edge="cyan" style={styles.card}>
          <Text style={styles.step}>1. Select movie</Text>
          {films.isPending ? (
            <View style={styles.row}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} width={92} height={138} round={radius.md} />
              ))}
            </View>
          ) : films.isError ? (
            <ErrorState message={messageOf(films.error)} onRetry={() => void films.refetch()} />
          ) : films.data?.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
              {films.data.map((film) => {
                const on = film.id === movieId
                return (
                  <Pressable key={film.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={film.title} onPress={() => setPicked(film.id)} style={[styles.film, on && styles.filmOn]}>
                    <Poster uri={film.posterUrl} width={92} radiusSize={radius.sm} />
                    <Text numberOfLines={2} style={[styles.filmTitle, on && { color: colors.text }]}>
                      {film.title.replace(/\s*\[[^\]]*\]\s*$/, '')}
                    </Text>
                  </Pressable>
                )
              })}
            </ScrollView>
          ) : (
            <EmptyState title="No films on sale" />
          )}
        </Card>

        {chosen ? (
          <ShowtimePicker
            key={chosen.id}
            movieId={chosen.id}
                        onContinue={({ session, date, categoryId }) =>
              navigation.navigate('Seats', { sessionId: session.sessionId, movieId: chosen.id, date, categoryId, vip: session.experience === 'VIP' })
            }
          />
        ) : null}
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  scroll: { padding: space[4], paddingBottom: space[8] * 2, gap: space[4] },
  card: { gap: space[3] },
  step: { ...type.subheading, color: colors.text },
  row: { flexDirection: 'row', gap: space[3] },
  film: { width: 100, alignItems: 'center', gap: space[2], padding: 4, borderRadius: radius.md, borderWidth: 1.5, borderColor: 'transparent' },
  filmOn: { borderColor: colors.cyan, backgroundColor: 'rgba(53,208,224,0.1)' },
  filmTitle: { ...type.small, color: colors.textMuted, textAlign: 'center', minHeight: 32 },
})
