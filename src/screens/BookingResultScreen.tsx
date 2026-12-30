import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { CalendarClock, CheckCircle2, Home, RotateCcw, Ticket, TimerOff, XCircle } from 'lucide-react-native'
import { useEffect, type ReactNode } from 'react'
import { BackHandler, Image, Pressable, StyleSheet, View } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import LinearGradient from 'react-native-linear-gradient'
import { loadConfirmation, loadFailure, paymentTookMoney } from '@/api/bookingResult'
import { Card } from '@/components/Card'
import { GoldButton } from '@/components/GoldButton'
import { Poster } from '@/components/Poster'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { Skeleton } from '@/components/Skeleton'
import { Stepper } from '@/components/Stepper'
import { Text } from '@/components/Text'
import type { RootStackParamList } from '@/navigation/types'
import { colors, radius, space, type } from '@/theme'

type Props = NativeStackScreenProps<RootStackParamList, 'BookingResult'>

function Badge({ tone, icon }: { tone: 'ok' | 'bad' | 'warn'; icon: ReactNode }) {
  const ring = tone === 'ok' ? colors.seatSelected : tone === 'bad' ? colors.seatTaken : colors.gold
  return (
    <View style={[styles.badgeOuter, { borderColor: `${ring}55`, shadowColor: ring }]}>
      <LinearGradient colors={[`${ring}33`, `${ring}0d`]} style={styles.badgeInner}>
        {icon}
      </LinearGradient>
    </View>
  )
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  if (!value) return null
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, strong && { color: colors.gold, fontWeight: '800' }]}>{value}</Text>
    </View>
  )
}

/**
 * Where a booking ends. Confirmed, failed and cancelled are three different screens, but each shows only what the cinema system's own
 * page printed: a booking is "confirmed" only when the server's confirmation page came back with a booking id, and nothing is said
 * about refunds or money beyond the server's wording. Back always leads home (the checkout is over and cannot be re-entered).
 */
export function BookingResultScreen({ route, navigation }: Props) {
  const { status, id, title } = route.params
  const insets = useSafeAreaInsets()
  const queryClient = useQueryClient()
  const home = () => navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] })
  const bookings = () => navigation.reset({ index: 0, routes: [{ name: 'Tabs', params: { screen: 'MyBookings' } }] })
  const retry = () => navigation.reset({ index: 0, routes: [{ name: 'Tabs', params: { screen: 'Showtimes' } }] })

  useEffect(() => {
    // The seats and the booking history have changed on the server.
    void queryClient.invalidateQueries({ queryKey: ['seat-plan'] })
    void queryClient.invalidateQueries({ queryKey: ['session'] })
    void queryClient.invalidateQueries({ queryKey: ['days'] })
  }, [queryClient])
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      home()
      return true
    })
    return () => sub.remove()
  })

  const confirmed = useQuery({ queryKey: ['booking-result', 'confirmed', id], queryFn: () => loadConfirmation(id as string), enabled: status === 'confirmed' && !!id, retry: 1, staleTime: Infinity })
  const failed = useQuery({
    queryKey: ['booking-result', status, id],
    queryFn: () => loadFailure(status as 'payment_failed' | 'booking_failed', id as string),
    enabled: (status === 'payment_failed' || status === 'booking_failed') && !!id,
    retry: 1,
    staleTime: Infinity,
  })

  const pad = { paddingTop: space[4], paddingBottom: insets.bottom + space[6] }
  const headerTitle = status === 'confirmed' ? 'Booking Confirmation' : status === 'cancelled' ? 'Booking Cancelled' : status === 'expired' ? 'Session Ended' : status === 'booking_failed' ? 'Booking Failed' : 'Payment Failed'
  const header = <ScreenHeader root title={headerTitle} subtitle={title || 'SKY Cinemas'} />

  if (status === 'confirmed') {
    const c = confirmed.data
    const step = <Stepper current={3} />
    if (confirmed.isPending) {
      return (
        <Screen>
          {header}
          <ScrollView contentContainerStyle={[styles.scroll, pad]}>
            {step}
            <Skeleton height={96} round={48} width={96} style={{ alignSelf: 'center' }} />
            <Skeleton height={28} width="70%" style={{ alignSelf: 'center' }} />
            <Skeleton height={220} round={radius.lg} />
          </ScrollView>
        </Screen>
      )
    }
    if (!c) {
      // The server did not confirm this booking: say so plainly instead of claiming success.
      return (
        <Screen>
          {header}
          <ScrollView contentContainerStyle={[styles.scroll, pad]}>
            <Badge tone="warn" icon={<CalendarClock size={44} color={colors.gold} />} />
            <Text style={styles.h1}>We could not confirm your booking</Text>
            <Text style={styles.lead}>The cinema system did not return a confirmation for this booking just now. Check My Bookings or your e-mail for your tickets before trying to book again.</Text>
            <GoldButton label="Open My Bookings" icon={<Ticket size={18} color={colors.onGold} />} onPress={bookings} />
            <GhostButton label="Back to Home" icon={<Home size={18} color={colors.text} />} onPress={home} />
          </ScrollView>
        </Screen>
      )
    }
    return (
      <Screen>
        {header}
          <ScrollView contentContainerStyle={[styles.scroll, pad]} showsVerticalScrollIndicator={false}>
          {step}
          <Badge tone="ok" icon={<CheckCircle2 size={46} color={colors.seatSelected} />} />
          <Text style={styles.h1}>Booking Confirmed</Text>
          <Text style={styles.lead}>Your tickets are ready. Show the QR code at the cinema entrance.</Text>

          <Card edge="gold" style={{ gap: space[4] }}>
            <View style={styles.film}>
              <Poster uri={c.posterUrl || undefined} width={72} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.filmTitle}>{c.title || title}</Text>
                {c.info.length ? <Text style={styles.muted}>{c.info.join(' • ')}</Text> : null}
              </View>
            </View>
            <View style={styles.idBox}>
              <Text style={styles.idLabel}>BOOKING ID</Text>
              <Text style={styles.idValue} selectable>
                {c.bookingId}
              </Text>
              {c.qrUrl ? (
                <View style={styles.qrFrame}>
                  <Image source={{ uri: c.qrUrl }} style={styles.qr} resizeMode="contain" accessibilityLabel={`QR code for booking ${c.bookingId}`} />
                </View>
              ) : null}
            </View>
          </Card>

          <Card style={{ gap: space[2] }}>
            <Text style={styles.cardTitle}>Show details</Text>
            {c.facts.map((fact) => (
              <Row key={fact.label} label={fact.label} value={fact.value} />
            ))}
          </Card>

          <Card style={{ gap: space[2] }}>
            <Text style={styles.cardTitle}>Tickets & payment</Text>
            <Row label="Ticket type" value={c.ticketType} />
            <Row label="Quantity" value={c.quantity} />
            <Row label="Cost" value={c.cost} />
            {c.food.map((item) => (
              <Row key={item.name} label={item.name} value={item.price} />
            ))}
            {c.payment.map((item) => (
              <Row key={item.label} label={item.label} value={item.value} />
            ))}
            {c.grandTotal ? (
              <View style={styles.total}>
                <Text style={styles.totalLabel}>TOTAL PAID</Text>
                <Text style={styles.totalValue}>{c.grandTotal}</Text>
              </View>
            ) : null}
          </Card>
          {c.contactNote ? <Text style={styles.note}>{c.contactNote}</Text> : null}

          <GoldButton label="My Bookings" icon={<Ticket size={18} color={colors.onGold} />} onPress={bookings} />
          <GhostButton label="Back to Home" icon={<Home size={18} color={colors.text} />} onPress={home} />
        </ScrollView>
      </Screen>
    )
  }

  if (status === 'cancelled' || status === 'expired') {
    const expired = status === 'expired'
    return (
      <Screen>
        {header}
          <ScrollView contentContainerStyle={[styles.scroll, pad]}>
          <Badge tone="warn" icon={expired ? <TimerOff size={44} color={colors.gold} /> : <XCircle size={44} color={colors.gold} />} />
          <Text style={styles.h1}>{expired ? 'Booking session ended' : 'Booking cancelled'}</Text>
          <Text style={styles.lead}>
            {expired ? 'This booking session has ended, so the held seats were released for other guests. Nothing was charged unless you received a confirmation.' : 'You cancelled this booking and your held seats were released. Nothing was charged.'}
          </Text>
          {title ? (
            <Card style={styles.center}>
              <Text style={styles.muted}>Film</Text>
              <Text style={styles.filmTitle}>{title}</Text>
            </Card>
          ) : null}
          <GoldButton label="Choose seats again" icon={<RotateCcw size={18} color={colors.onGold} />} onPress={retry} />
          <GhostButton label="Back to Home" icon={<Home size={18} color={colors.text} />} onPress={home} />
        </ScrollView>
      </Screen>
    )
  }

  // payment_failed | booking_failed
  const d = failed.data
  const took = d ? paymentTookMoney(d.result) : false
  const headline = status === 'booking_failed' ? 'Booking not completed' : 'Payment not completed'
  return (
    <Screen>
      {header}
          <ScrollView contentContainerStyle={[styles.scroll, pad]} showsVerticalScrollIndicator={false}>
        <Badge tone="bad" icon={<XCircle size={46} color={colors.seatTaken} />} />
        <Text style={styles.h1}>{headline}</Text>
        <Text style={styles.lead}>
          {took
            ? 'The payment was received but the booking could not be completed. Please keep the details below and contact the cinema.'
            : status === 'booking_failed'
              ? 'We could not complete this booking, and your seats were released.'
              : 'The payment did not go through, and your seats were released. You can choose your seats again.'}
        </Text>
        {failed.isPending && id ? (
          <Skeleton height={180} round={radius.lg} />
        ) : d ? (
          <Card edge="plain" style={{ gap: space[2] }}>
            <Text style={styles.cardTitle}>Payment details</Text>
            <Row label="Amount" value={d.amount ? `${d.amount} KWD` : ''} strong />
            <Row label="Result" value={d.result} />
            <Row label="Track ID" value={d.trackId} />
            <Row label="Payment ID" value={d.paymentId} />
            <Row label="Transaction ID" value={d.transactionId} />
            <Row label="Reference ID" value={d.referenceId} />
            {d.notice ? <Text style={styles.noticeText}>{d.notice}</Text> : null}
          </Card>
        ) : null}
        <GoldButton label="Try again" icon={<RotateCcw size={18} color={colors.onGold} />} onPress={retry} />
        <GhostButton label="Back to Home" icon={<Home size={18} color={colors.text} />} onPress={home} />
      </ScrollView>
    </Screen>
  )
}

function GhostButton({ label, icon, onPress }: { label: string; icon: ReactNode; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.ghost, pressed && { opacity: 0.8 }]}>
      {icon}
      <Text style={styles.ghostText}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: space[4], gap: space[4] },
  badgeOuter: { alignSelf: 'center', width: 112, height: 112, borderRadius: 56, borderWidth: 1, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.5, shadowRadius: 22, elevation: 10 },
  badgeInner: { width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center' },
  h1: { ...type.title, color: colors.text, textAlign: 'center' },
  lead: { ...type.body, color: colors.textMuted, textAlign: 'center' },
  film: { flexDirection: 'row', gap: space[3] },
  filmTitle: { ...type.subheading, color: colors.text },
  muted: { ...type.small, color: colors.textMuted },
  center: { alignItems: 'center', gap: 4 },
  idBox: { alignItems: 'center', gap: space[2], padding: space[3], borderRadius: radius.md, backgroundColor: 'rgba(8,5,26,0.55)', borderWidth: 1, borderColor: colors.borderGold },
  idLabel: { ...type.tiny, color: colors.gold, letterSpacing: 1.6 },
  idValue: { ...type.heading, color: colors.text, letterSpacing: 1 },
  qrFrame: { padding: space[2], borderRadius: radius.md, backgroundColor: '#fff' },
  qr: { width: 150, height: 150 },
  cardTitle: { ...type.subheading, color: colors.text, marginBottom: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space[3], paddingVertical: 4 },
  rowLabel: { ...type.small, color: colors.textMuted, flexShrink: 0 },
  rowValue: { ...type.small, color: colors.text, fontWeight: '700', flex: 1, textAlign: 'right' },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space[3], marginTop: space[2] },
  totalLabel: { ...type.label, color: colors.text },
  totalValue: { ...type.heading, color: colors.gold },
  note: { ...type.small, color: colors.textMuted, textAlign: 'center' },
  noticeText: { ...type.small, color: colors.goldLight, marginTop: space[2] },
  ghost: { minHeight: 52, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(255,255,255,0.05)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2] },
  ghostText: { ...type.body, color: colors.text, fontWeight: '700' },
})
