import { useQuery } from '@tanstack/react-query'
import { StackActions, useNavigation } from '@react-navigation/native'
import { CalendarClock, ChevronDown, ChevronUp } from 'lucide-react-native'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { movieSessionsQuery } from '@/api/queries'
import { Chip } from '@/components/Chip'
import { Session } from '@/components/ShowtimePicker'
import { Skeleton } from '@/components/Skeleton'
import { Text } from '@/components/Text'
import { formatDay } from '@/lib/format'
import { classifyShowtime } from '@/lib/sessions'
import { colors, radius, space, type } from '@/theme'

interface Props {
  movieId: string
  date: string
  sessionId: string
  vip: boolean
  categoryId?: string
}

/**
 * The website's "Change date or showtime" panel on the seat page (ShowtimeSwitcher.tsx): look at another date or time of the same
 * film. A VIP show offers only VIP times and a Standard show only Standard ones; the ticket category stays. Choosing a time opens
 * that showtime's seat map with nothing selected, because seats never carry over between showtimes.
 */
export function ShowtimeSwitcher({ movieId, date, sessionId, vip, categoryId }: Props) {
  const nav = useNavigation()
  const [open, setOpen] = useState(false)
  const [day, setDay] = useState(date)
  const days = useQuery({ ...movieSessionsQuery(movieId), enabled: open })
  const sessions = useMemo(() => (days.data?.find((d) => d.date === day)?.sessions ?? []).filter((s) => classifyShowtime(s).vip === vip), [days.data, day, vip])

  return (
    <View style={styles.box}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.toggle}>
        <CalendarClock size={16} color={colors.cyan} />
        <Text style={styles.toggleText}>Change date or showtime</Text>
        {open ? <ChevronUp size={16} color={colors.textMuted} /> : <ChevronDown size={16} color={colors.textMuted} />}
      </Pressable>
      {open ? (
        <View style={{ gap: space[3], marginTop: space[3] }}>
          {days.isPending ? (
            <>
              <Skeleton height={40} round={radius.pill} />
              <Skeleton height={56} round={radius.sm} />
            </>
          ) : days.isError ? (
            <Text style={styles.muted} onPress={() => void days.refetch()}>
              The showtimes could not be loaded. Tap to try again.
            </Text>
          ) : (
            <>
              <Text style={styles.label}>SHOW DATE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2] }}>
                {(days.data ?? []).map((d) => (
                  <Chip key={d.date} label={formatDay(d.date)} selected={d.date === day} onPress={() => setDay(d.date)} />
                ))}
              </ScrollView>
              <Text style={styles.label}>SHOW TIME</Text>
              {sessions.length === 0 ? (
                <Text style={styles.muted}>No other showtimes on this date.</Text>
              ) : (
                <View style={styles.times}>
                  {sessions.map((s) => (
                    <Session
                      key={s.sessionId}
                      session={s}
                      selected={s.sessionId === sessionId}
                      onPress={() => {
                        if (s.sessionId !== sessionId) nav.dispatch(StackActions.replace('Seats', { sessionId: s.sessionId, movieId, date: day, categoryId: vip ? undefined : categoryId, vip }))
                      }}
                    />
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { padding: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderCyan, backgroundColor: 'rgba(53,208,224,0.06)' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 28 },
  toggleText: { ...type.body, color: colors.text, fontWeight: '800', flex: 1 },
  label: { ...type.label, color: colors.textMuted },
  muted: { ...type.small, color: colors.textMuted },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
})
