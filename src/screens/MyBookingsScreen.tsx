import { useQuery } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import { Clapperboard, Info, LogIn, Ticket } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'
import { BookingRowSkeleton } from '@/components/Skeletons'
import { Card } from '@/components/Card'
import { Text } from '@/components/Text'
import LinearGradient from 'react-native-linear-gradient'
import { accountStateQuery } from '@/api/queries'
import type { AccountBooking } from '@/api/account'
import { messageOf } from '@/api/errors'
import { ErrorState } from '@/components/States'
import { GoldButton } from '@/components/GoldButton'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { colors, radius, shadow, space, type } from '@/theme'


function BookingRow({ b }: { b: AccountBooking }) {
  return (
    <View style={[styles.booking, shadow.card]}>
      <Text style={styles.bTitle}>{b.movie}</Text>
      <Text style={styles.bLine}>{b.showTime}</Text>
      {b.seats ? <Text style={styles.bLine}>Seats: {b.seats}{b.quantity ? ` (${b.quantity})` : ''}</Text> : null}
      <View style={styles.bFoot}>
        <Text style={styles.bId}>#{b.id}</Text>
        <Text style={[styles.bId, b.cancelled && { color: colors.seatTaken }]}>{b.cancelled ? 'Cancelled' : b.amount}</Text>
      </View>
    </View>
  )
}

/**
 * Bookings belong to the signed-in account, which is read from the cinema system once sign-in is connected. Until then there is
 * nothing to list, and nothing is invented: the screen is a designed empty state that leads to booking.
 */
export function MyBookingsScreen() {
  const nav = useNavigation()
    const account = useQuery(accountStateQuery)
  const me = account.data
    const shown = me?.bookings ?? []
  return (
    <Screen>
      <ScreenHeader root title="My Bookings" subtitle="Booking history" />
      {account.isPending ? (
        <View style={styles.pad}>
          {[0, 1, 2].map((i) => <BookingRowSkeleton key={i} />)}
        </View>
      ) : account.isError ? (
        <View style={styles.pad}>
          <ErrorState message={messageOf(account.error)} onRetry={() => void account.refetch()} />
        </View>
      ) : !me ? (
        <View style={styles.pad}>
          <View style={[styles.card, shadow.card]}>
            <LinearGradient colors={['rgba(234,175,30,0.16)', 'rgba(53,208,224,0.05)', 'transparent']} style={StyleSheet.absoluteFill} />
            <View style={styles.ticketInner}>
              <LogIn size={38} color={colors.gold} />
            </View>
            <Text style={styles.title}>Login to see your bookings</Text>
            <Text style={styles.text}>Sign in to your SKY Cinemas account to view your upcoming tickets and past bookings.</Text>
            <GoldButton label="Login" onPress={() => nav.navigate('Auth', { mode: 'login' })} style={styles.cta} />
            <Text style={styles.text} onPress={() => nav.navigate('Auth', { mode: 'register' })}>
              New here? <Text style={styles.explainStrong}>Create an account</Text>
            </Text>
          </View>
        </View>
      ) : (
      <View style={styles.pad}>
        <View style={styles.explain}>
          <Info size={16} color={colors.cyan} />
          <Text style={styles.explainText}>
            <Text style={styles.explainStrong}>Booking History</Text> lists every ticket booked with your account. Show the collection number at the cinema.
          </Text>
        </View>

        {shown.map((b) => <BookingRow key={b.id} b={b} />)}
        {shown.length === 0 ? (
        <Card tone="primary" style={[styles.card, shadow.card]}>
          <View style={styles.ticket}>
            <View style={styles.ticketInner}>
              <Ticket size={38} color={colors.gold} />
            </View>
            <View style={[styles.notch, { left: -9 }]} />
            <View style={[styles.notch, { right: -9 }]} />
          </View>
          <Text style={styles.title}>No bookings yet</Text>
          <Text style={styles.text}>
            Tickets you book with this account will be listed here.
          </Text>
          <GoldButton label="Book Tickets" icon={<Clapperboard size={18} color={colors.onGold} />} onPress={() => nav.navigate('InstantBooking')} style={styles.cta} />
        </Card>
        ) : null}
      </View>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  pad: { padding: space[4], gap: space[4] },
  seg: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: 'rgba(8,5,26,0.6)', borderWidth: 1, borderColor: colors.border },
  segItem: { flex: 1, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, overflow: 'hidden' },
  segOn: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.cyan },
  segText: { ...type.body, color: colors.textMuted, fontWeight: '700' },
  segTextOn: { color: colors.text },
  explain: { flexDirection: 'row', gap: space[2], alignItems: 'flex-start', padding: space[3], borderRadius: radius.md, backgroundColor: 'rgba(53,208,224,0.08)', borderWidth: 1, borderColor: colors.borderCyan },
  explainText: { ...type.small, color: colors.textMuted, flex: 1, lineHeight: 18 },
  explainStrong: { color: colors.text, fontWeight: '800' },
  card: { overflow: 'hidden', alignItems: 'center', gap: space[3], paddingVertical: space[8], paddingHorizontal: space[5], borderRadius: radius.xl, backgroundColor: colors.surfaceGlass, borderWidth: 1, borderColor: colors.borderGold },
  ticket: { width: 120, height: 92, alignItems: 'center', justifyContent: 'center', marginBottom: space[2] },
  ticketInner: { width: 120, height: 92, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(234,175,30,0.1)', borderWidth: 1.5, borderColor: colors.borderGold, borderStyle: 'dashed' },
  notch: { position: 'absolute', top: 37, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.bgDeep, borderWidth: 1, borderColor: colors.borderGold },
  title: { ...type.heading, color: colors.text, textAlign: 'center' },
  text: { ...type.body, color: colors.textMuted, textAlign: 'center', maxWidth: 280 },
  booking: { gap: 4, padding: space[4], borderRadius: radius.lg, backgroundColor: colors.surfaceGlass, borderWidth: 1, borderColor: colors.borderCyan },
  bTitle: { ...type.subheading, color: colors.text },
  bLine: { ...type.body, color: colors.textMuted },
  bFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  bId: { ...type.small, color: colors.goldLight, fontWeight: '800' },
  cta: { marginTop: space[2], alignSelf: 'stretch' },
})
