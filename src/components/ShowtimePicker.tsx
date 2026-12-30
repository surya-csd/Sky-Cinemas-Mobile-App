import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, Clock, Crown, Moon, Ticket, UserRound, Users } from 'lucide-react-native'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import LinearGradient from 'react-native-linear-gradient'
import { Text } from '@/components/Text'
import { categoriesQuery, freeSeatsByCategory, movieSessionsQuery, seatPlanCountsQuery } from '@/api/queries'
import type { Showtime } from '@/api/types'
import { messageOf } from '@/api/errors'
import { formatDay, formatTime } from '@/lib/format'
import { classifyShowtime } from '@/lib/sessions'
import { colors, gradients, radius, space, type } from '@/theme'
import { Card } from './Card'
import { Chip } from './Chip'
import { GoldButton } from './GoldButton'
import { EmptyState, ErrorState } from './States'
import { Skeleton } from './Skeleton'

export interface Choice {
  session: Showtime
  date: string
  categoryId?: string
}

interface Props {
  movieId: string
  initialDate?: string
  initialSessionId?: string
  onContinue: (choice: Choice) => void
  title?: string
}

/** Same wording as the website's seating notice for the Family section. */
const familySeatingNote =
  'Families seating section is not permitted for bachelors and wrong seating selection could lead to losing your chance to watch the movie and not getting any ticket refund.'
const FAMILY = '0000000001'

const FieldLabel = ({ children }: { children: string }) => <Text style={styles.fieldLabel}>{children}</Text>

export function Session({ session, selected, onPress }: { session: Showtime; selected: boolean; onPress: () => void }) {
  const kind = classifyShowtime(session)
  const tone = kind.vip ? 'vip' : kind.lateNight ? 'late' : 'default'
  const caption = kind.vip ? 'VIP' : kind.lateNight ? 'Late Night' : undefined
  const ink = selected ? colors.onGold : kind.vip ? colors.goldLight : colors.lateNight
  return (
    <Chip
      label={formatTime(session.startsAt)}
      caption={caption}
      icon={kind.vip ? <Crown size={12} color={ink} /> : kind.lateNight ? <Moon size={12} color={ink} /> : undefined}
      tone={tone}
      selected={selected}
      disabled={session.seatsAvailable === 0}
      minWidth={100}
      onPress={onPress}
    />
  )
}

/**
 * The website's booking entry: Show Date, Show Time (VIP and Late Night marked on the same list), the ticket category with its free
 * seats (Standard shows only) and one button to the seat map. Date starts on the first day with shows (today). The category comes
 * from the live service for the chosen show; none is pre-selected unless the service offers exactly one. A VIP show asks nothing.
 */
export function ShowtimePicker({ movieId, initialDate, initialSessionId, onContinue, title = 'Book Your Tickets' }: Props) {
  const days = useQuery(movieSessionsQuery(movieId))
  const [date, setDate] = useState(initialDate ?? '')
  const [sessionId, setSessionId] = useState(initialSessionId ?? '')
  const [categoryId, setCategoryId] = useState('')

  useEffect(() => {
    if (!days.data?.length) return
    if (!days.data.some((d) => d.date === date)) {
      const fromSession = initialSessionId ? days.data.find((d) => d.sessions.some((s) => s.sessionId === initialSessionId))?.date : undefined
      setDate(fromSession ?? days.data[0]!.date)
    }
  }, [days.data, date, initialSessionId])

  const sessions = useMemo(() => days.data?.find((d) => d.date === date)?.sessions ?? [], [days.data, date])
  const session = sessions.find((s) => s.sessionId === sessionId)
  const isVip = session ? classifyShowtime(session).vip : false

  const categories = useQuery({ ...categoriesQuery(sessionId), enabled: Boolean(session) && !isVip, retry: false })
  const plan = useQuery({ ...seatPlanCountsQuery(sessionId), enabled: Boolean(session) && !isVip })
  const free = plan.data ? freeSeatsByCategory(plan.data) : undefined
  const offered = categories.data ?? []
  const category = offered.length === 1 ? offered[0]!.id : offered.some((c) => c.id === categoryId) ? categoryId : ''
  const ready = Boolean(session) && (isVip || (category !== '' && !categories.isPending))

  const hint = !session ? 'Choose a showtime to continue.' : isVip ? '' : categories.isPending ? 'Checking ticket categories…' : category === '' ? 'Choose a ticket category.' : ''

  if (days.isPending) {
    return (
      <Card edge="cyan" tone="primary" style={styles.card}>
        <Skeleton width={180} height={22} />
        <View style={styles.rowWrap}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} width={88} height={44} round={radius.pill} />
          ))}
        </View>
        <View style={styles.rowWrap}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} width={100} height={56} round={radius.sm} />
          ))}
        </View>
        <Skeleton height={52} round={radius.pill} />
      </Card>
    )
  }
  if (days.isError) return <ErrorState message={messageOf(days.error)} onRetry={() => void days.refetch()} />
  if (!days.data?.length) return <EmptyState title="No upcoming shows for this movie" text="This film has no showtimes on sale right now." />

  return (
    <View style={{ gap: space[4] }}>
      <Card edge="cyan" tone="primary" style={styles.card}>
        <View style={styles.head}>
          <View style={styles.tile}>
            <Clock size={16} color={colors.cyan} />
          </View>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
        </View>

        <View style={styles.field}>
          <FieldLabel>Show Date</FieldLabel>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" contentContainerStyle={styles.dates}>
            {days.data.map((day) => (
              <Chip
                key={day.date}
               
                label={formatDay(day.date)}
                selected={day.date === date}
                onPress={() => {
                  setDate(day.date)
                  setSessionId('')
                  setCategoryId('')
                }}
              />
            ))}
          </ScrollView>
        </View>

        <View style={styles.field}>
          <FieldLabel>Show Time</FieldLabel>
          {sessions.length === 0 ? (
            <EmptyState title="No showtimes on this date" />
          ) : (
            <View style={styles.rowWrap}>
              {sessions.map((s) => (
                <Session
                  key={s.sessionId}
                  session={s}
                  selected={s.sessionId === sessionId}
                  onPress={() => {
                    setSessionId(s.sessionId)
                    setCategoryId('')
                  }}
                />
              ))}
            </View>
          )}
        </View>
      </Card>

      {session && !isVip ? (
        <Card edge="gold" tone="primary" style={styles.card}>
          <View style={styles.head}>
            <View style={styles.tile}>
              <Users size={16} color={colors.cyan} />
            </View>
            <Text style={styles.title}>Select Category</Text>
          </View>
          {categories.isPending ? (
            <View style={{ gap: space[2] }}>
              <Skeleton height={64} round={radius.md} />
              <Skeleton height={64} round={radius.md} />
            </View>
          ) : categories.isError ? (
            <ErrorState message={messageOf(categories.error)} onRetry={() => void categories.refetch()} />
          ) : (
            <>
              <View style={{ gap: space[2] }} accessibilityRole="radiogroup">
                {offered.map((c) => {
                  const on = c.id === category
                  const count = free?.[c.id]
                  const family = c.id === FAMILY
                  return (
                    <Pressable key={c.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setCategoryId(c.id)} style={({ pressed }) => [styles.cat, pressed && { opacity: 0.85 }]}>
                      {on ? <LinearGradient colors={['rgba(234,175,30,0.22)', 'rgba(124,92,255,0.18)']} style={[StyleSheet.absoluteFill, { borderRadius: radius.md }]} /> : null}
                      <View style={[styles.catIcon, on && { backgroundColor: 'rgba(234,175,30,0.2)' }]}>{family ? <Users size={18} color={on ? colors.gold : colors.textMuted} /> : <UserRound size={18} color={on ? colors.gold : colors.textMuted} />}</View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.catName}>{c.name}</Text>
                        <Text style={styles.catSub}>{count === undefined ? (plan.isError ? 'Seat count unavailable' : 'Counting free seats…') : `${count} seat${count === 1 ? '' : 's'} available`}</Text>
                      </View>
                      <View style={[styles.check, on && styles.checkOn]}>{on ? <Check size={13} color={colors.onGold} /> : null}</View>
                    </Pressable>
                  )
                })}
              </View>
              <Text style={styles.note}>
                <Text style={styles.noteStrong}>Please Note: </Text>
                {familySeatingNote}
              </Text>
            </>
          )}
        </Card>
      ) : null}

      <View style={styles.cta}>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        <GoldButton
          label="GO TO SEAT SELECTION"
          icon={<Ticket size={17} color={colors.onGold} />}
          iconRight={<ArrowRight size={17} color={colors.onGold} />}
          disabled={!ready}
          onPress={() => session && onContinue({ session, date, categoryId: isVip ? undefined : category })}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { gap: space[4] },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  tile: { width: 34, height: 34, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(53,208,224,0.12)', borderWidth: 1, borderColor: colors.borderCyan },
  title: { ...type.subheading, color: colors.text, flex: 1 },
  field: { gap: space[2] },
  fieldLabel: { ...type.label, color: colors.textMuted, textTransform: 'uppercase' },
  dates: { gap: space[2], paddingRight: space[2] },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  cat: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 64, paddingHorizontal: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(32,29,56,0.6)' },
  catIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  catName: { ...type.body, color: colors.text, fontWeight: '800' },
  catSub: { ...type.small, color: colors.textMuted },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  checkOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  note: { ...type.small, color: colors.textMuted, lineHeight: 18 },
  noteStrong: { color: colors.text, fontWeight: '800' },
  cta: { gap: space[2] },
  hint: { ...type.small, color: colors.textMuted, textAlign: 'center' },
})
