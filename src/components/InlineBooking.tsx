import { useQuery } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import { ArrowRight, Check, Crown, Ticket, UserRound, Users } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { categoriesQuery, freeSeatsByCategory, seatPlanCountsQuery } from '@/api/queries'
import type { Showtime } from '@/api/types'
import { messageOf } from '@/api/errors'
import { classifyShowtime } from '@/lib/sessions'
import { formatTime } from '@/lib/format'
import { colors, radius, space, type } from '@/theme'
import { GoldButton } from './GoldButton'
import { Skeleton } from './Skeleton'
import { ErrorState } from './States'

const FAMILY = '0000000001'

/**
 * The panel the website's Showtimes page opens under a chosen time: a Standard show asks for its ticket category (with free seats),
 * a VIP show is one class of seat and only asks to continue. Nothing navigates until the button is pressed.
 */
export function InlineBooking({ movieId, date, session }: { movieId: string; date: string; session: Showtime }) {
  const nav = useNavigation()
  const vip = classifyShowtime(session).vip
  const [picked, setPicked] = useState('')
  const categories = useQuery({ ...categoriesQuery(session.sessionId), enabled: !vip, retry: false })
  const plan = useQuery({ ...seatPlanCountsQuery(session.sessionId), enabled: !vip })
  const free = plan.data ? freeSeatsByCategory(plan.data) : undefined
  const offered = categories.data ?? []
  const category = offered.length === 1 ? offered[0]!.id : offered.some((c) => c.id === picked) ? picked : ''

  const go = () => nav.navigate('Seats', { sessionId: session.sessionId, movieId, date, categoryId: vip ? undefined : category, vip })

  if (vip) {
    return (
      <View style={[styles.panel, styles.vipPanel]}>
        <View style={styles.vipHead}>
          <Crown size={16} color={colors.gold} />
          <Text style={styles.vipTitle}>VIP Lounge • {formatTime(session.startsAt)}</Text>
        </View>
        <Text style={styles.sub}>One class of seat — no category to choose.</Text>
        <GoldButton label="GO TO SEAT SELECTION" icon={<Ticket size={16} color={colors.onGold} />} iconRight={<ArrowRight size={16} color={colors.onGold} />} size="sm" onPress={go} />
      </View>
    )
  }
  return (
    <View style={styles.panel}>
      <Text style={styles.title}>Select Category</Text>
      {categories.isPending ? (
        <Skeleton height={56} round={radius.md} />
      ) : categories.isError ? (
        <ErrorState message={messageOf(categories.error)} onRetry={() => void categories.refetch()} />
      ) : (
        offered.map((c) => {
          const on = c.id === category
          const count = free?.[c.id]
          return (
            <Pressable key={c.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPicked(c.id)} style={[styles.cat, on && styles.catOn]}>
              <View style={styles.icon}>{c.id === FAMILY ? <Users size={16} color={on ? colors.gold : colors.textMuted} /> : <UserRound size={16} color={on ? colors.gold : colors.textMuted} />}</View>
              <View style={{ flex: 1 }}>
                <Text style={styles.catName}>{c.name}</Text>
                <Text style={styles.sub}>{count === undefined ? (plan.isError ? 'Seat count unavailable' : 'Counting free seats…') : `${count} seat${count === 1 ? '' : 's'} available`}</Text>
              </View>
              <View style={[styles.check, on && styles.checkOn]}>{on ? <Check size={12} color={colors.onGold} /> : null}</View>
            </Pressable>
          )
        })
      )}
      <GoldButton label="GO TO SEAT SELECTION" icon={<Ticket size={16} color={colors.onGold} />} iconRight={<ArrowRight size={16} color={colors.onGold} />} size="sm" disabled={category === ''} onPress={go} />
      {category === '' && !categories.isPending ? <Text style={styles.hint}>Choose a ticket category.</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  panel: { gap: space[2], padding: space[3], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderGold, backgroundColor: 'rgba(8,5,26,0.55)' },
  vipPanel: { backgroundColor: 'rgba(63,31,125,0.35)' },
  vipHead: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  vipTitle: { ...type.subheading, color: colors.goldLight },
  title: { ...type.subheading, color: colors.text },
  sub: { ...type.small, color: colors.textMuted },
  hint: { ...type.small, color: colors.textMuted, textAlign: 'center' },
  cat: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 56, paddingHorizontal: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(32,29,56,0.6)' },
  catOn: { borderColor: colors.borderGold, backgroundColor: 'rgba(234,175,30,0.12)' },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  catName: { ...type.body, color: colors.text, fontWeight: '800' },
  check: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  checkOn: { backgroundColor: colors.gold, borderColor: colors.gold },
})
