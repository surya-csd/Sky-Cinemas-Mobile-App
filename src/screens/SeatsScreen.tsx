import { useQuery } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { ArrowRight, Check, Minus, Plus, X } from 'lucide-react-native'
import { useMemo, useRef, useState, type ComponentRef } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { categoriesQuery, dayQuery } from '@/api/queries'
import { holdSeats } from '@/api/booking'
import { stepOf } from '@/api/bookingFlow'
import { ShowtimeSwitcher } from '@/components/ShowtimeSwitcher'
import { fetchSeatPlanLayout } from '@/api/seatPlan'
import type { LayoutArea } from '@/api/seatLayout/types'
import { messageOf } from '@/api/errors'
import { Card } from '@/components/Card'
import { GoldButton } from '@/components/GoldButton'
import { Poster } from '@/components/Poster'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { ScreenCurve } from '@/components/ScreenCurve'
import { fetchTrailerId } from '@/api/trailer'
import { Seat3DView } from '@/components/Seat3DView'
import { SeatIcon, type SeatTone } from '@/components/SeatIcon'
import { SeatMap, areaColor, type AreaKind } from '@/components/SeatMap'
import { SeatTerms } from '@/components/SeatTerms'
import { Skeleton } from '@/components/Skeleton'
import { Stepper } from '@/components/Stepper'
import { EmptyState, ErrorState } from '@/components/States'
import { Text } from '@/components/Text'
import { useDims } from '@/hooks/useDims'
import { formatDay, formatKWD, formatRunTime, formatTime } from '@/lib/format'
import { maxSeats } from '@/lib/sessions'
import { allowsArea, countSelectable, describeSelection, FAMILY_AREA_CODE, layoutToHallSeats, rejectionMessage, seatName, selectSeat, totalOf, type AreaFilter } from '@/lib/seatSelection'
import type { RootStackParamList } from '@/navigation/types'
import { colors, radius, space, type } from '@/theme'

type Props = NativeStackScreenProps<RootStackParamList, 'Seats'>

const kindOf = (area: LayoutArea, vip: boolean): AreaKind => (vip ? 'vip' : area.categoryCode === FAMILY_AREA_CODE ? 'family' : 'general')

function Legend({ vip }: { vip: boolean }) {
  const items: { label: string; tone: SeatTone }[] = [
    { label: vip ? 'VIP lounger' : 'Available', tone: vip ? 'vip' : 'standard' },
    { label: 'Selected', tone: 'selected' },
    { label: 'Booked', tone: 'taken' },
    { label: 'Not available', tone: 'blocked' },
  ]
  return (
    <View style={styles.legend}>
      {items.map((item) => (
        <View key={item.label} style={styles.legendItem}>
          <SeatIcon size={vip ? 16 : 22} tone={item.tone} vip={vip} />
          <Text style={styles.legendText}>{item.label}</Text>
        </View>
      ))}
    </View>
  )
}

export function SeatsScreen({ route }: Props) {
  const { sessionId, movieId, date, categoryId, vip = false } = route.params
  const nav = useNavigation()
  const { content } = useDims()
  const [selected, setSelected] = useState<string[]>([])
  const [view, setView] = useState<'2d' | '3d'>('2d')
  const [zoom, setZoom] = useState(1)
  const [agreed, setAgreed] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [notice3d, setNotice3d] = useState<string | null>(null)
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const [summaryY, setSummaryY] = useState(0)
  const [offset, setOffset] = useState(0)
  const [viewport, setViewport] = useState(0)

  const day = useQuery(dayQuery(date))
  const film = day.data?.find((entry) => entry.movie.id === movieId)
  const session = film?.sessions.find((s) => s.sessionId === sessionId)
  const trailer = useQuery({ queryKey: ['trailer', movieId], queryFn: ({ signal }) => (film?.movie.trailerId ? Promise.resolve(film.movie.trailerId) : fetchTrailerId(movieId, signal)), staleTime: 30 * 60_000, enabled: Boolean(film) })
  const trailerId = trailer.data ?? null
  const plan = useQuery({ queryKey: ['seat-plan', sessionId], queryFn: ({ signal }) => fetchSeatPlanLayout(sessionId, signal), staleTime: 20_000, retry: 1 })
  const layout = plan.data

  const filter: AreaFilter = vip ? 'vip' : categoryId === FAMILY_AREA_CODE ? 'family' : 'general'
  const quantity = maxSeats
  const hall = useMemo(() => (layout ? layoutToHallSeats(layout, vip, filter) : []), [layout, vip, filter])
  const selectable = layout ? countSelectable(layout, filter) : 0
  const total = layout ? totalOf(layout, selected) : null
  const groups = layout && selected.length ? describeSelection(layout, selected) : []
  const categoryLabel = vip ? 'VIP' : filter === 'family' ? 'Family' : groups[0]?.area.description || 'Standard'
  const title = film?.movie.title.replace(/\s*\[[^\]]*\]\s*$/, '') ?? ''
  const screening = session ? [formatDay(date), formatTime(session.startsAt), session.screen].filter(Boolean).join(' • ') : ''
  const heading = vip ? 'Select Your VIP Seats' : 'Select Your Seats'

  const toggle = (key: string) => {
    if (!layout) return
    const result = selectSeat(layout, selected, key, quantity, filter)
    setNotice(result.rejected ? rejectionMessage(result.rejected, quantity) : null)
    if (!result.rejected) setSelected(result.selected)
  }

  const summaryVisible = offset + viewport > summaryY + 40
  const categories = useQuery({ ...categoriesQuery(sessionId), enabled: !vip })
  const [holding, setHolding] = useState(false)
  const [holdError, setHoldError] = useState<string | null>(null)
  const busy = useRef(false)
  const proceed = async () => {
    if (busy.current || !layout || !session) return
    busy.current = true
    setHolding(true)
    setHoldError(null)
    try {
      // Seats may have been taken since the map loaded: validate against a fresh seat plan first, like the website.
      const fresh = await fetchSeatPlanLayout(sessionId)
      const gone = selected.filter((key) => fresh.seats.get(key)?.seat.state !== 'available')
      if (gone.length) {
        setSelected(selected.filter((k) => !gone.includes(k)))
        void plan.refetch()
        setHoldError(`${gone.map(seatName).join(', ')} ${gone.length === 1 ? 'is' : 'are'} no longer available. Please choose other seats.`)
        return
      }
      const experience = session.experience
      if (!experience) throw new Error('This showtime has no experience information, so it cannot be booked from the app.')
      const passingValues = selected.map((key) => fresh.seats.get(key)?.seat.passingValue).filter((v): v is string => !!v)
      if (passingValues.length !== selected.length) throw new Error('A seat could not be read. Please choose your seats again.')
      const cat = vip ? null : categories.data?.find((c) => c.id === categoryId)
      if (!vip && !cat) throw new Error('The ticket category could not be loaded. Please go back and choose it again.')
      const result = await holdSeats({ sessionId, movieId, date, experience, category: cat ? { id: cat.id, name: cat.name } : null, passingValues })
      // The cinema system sends a signed-in visitor straight to payment and anyone else to its sign-in step (guest or registered).
      const seatText = selected.map(seatName).join(', ')
      if (stepOf(result.nextUrl) === 'login') nav.navigate('BookingLogin', { url: result.nextUrl, heldAt: result.heldAt, title, seats: seatText })
      else nav.navigate('Checkout', { url: result.nextUrl, heldAt: result.heldAt, title })
    } catch (e) {
      setHoldError(messageOf(e))
      void plan.refetch()
    } finally {
      busy.current = false
      setHolding(false)
    }
  }
  const canContinue = agreed && selected.length >= 1 && selected.length <= quantity

  return (
    <Screen>
      <ScreenHeader title={heading.toUpperCase()} subtitle={title ? `${title}${screening ? ` • ${screening}` : ''}` : 'Choose your seats'} />
      <Stepper current={1} />
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => setOffset(e.nativeEvent.contentOffset.y)}
        onLayout={(e) => setViewport(e.nativeEvent.layout.height)}
      >
        <ShowtimeSwitcher movieId={movieId} date={date} sessionId={sessionId} vip={vip} categoryId={categoryId} />
        <Card edge={vip ? 'violet' : 'gold'} style={styles.hall}>
          <View>
            <Text style={styles.heading}>{heading.toUpperCase()}</Text>
            <Text style={styles.muted}>
              {title}
              {screening ? ` • ${screening}` : ''}
              {layout ? ` • ${layout.seats.size} Seats` : ''}
            </Text>
          </View>

          <View style={styles.toolbar}>
            <View style={styles.views} accessibilityRole="tablist">
              {(['2d', '3d'] as const).map((value) => (
                <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: view === value, disabled: !layout }} disabled={!layout} onPress={() => { setNotice3d(null); setView(value) }} style={[styles.viewBtn, view === value && styles.viewBtnOn]}>
                  <Text style={[styles.viewText, view === value && { color: colors.onGold }]}>{value.toUpperCase()}</Text>
                </Pressable>
              ))}
            </View>
            {view === '2d' ? (
              <View style={styles.zoom}>
                <Pressable accessibilityLabel="Zoom out" disabled={!layout || zoom <= 0.7} onPress={() => setZoom(Math.max(0.7, +(zoom - 0.3).toFixed(1)))} style={[styles.zbtn, zoom <= 0.7 && { opacity: 0.4 }]}>
                  <Minus size={14} color={colors.text} />
                </Pressable>
                <Text style={styles.zoomText}>{Math.round(zoom * 100)}%</Text>
                <Pressable accessibilityLabel="Zoom in" disabled={!layout || zoom >= 2.1} onPress={() => setZoom(Math.min(2.1, +(zoom + 0.3).toFixed(1)))} style={[styles.zbtn, zoom >= 2.1 && { opacity: 0.4 }]}>
                  <Plus size={14} color={colors.text} />
                </Pressable>
              </View>
            ) : null}
          </View>
          {zoom > 1 && view === '2d' && layout ? <Text style={styles.muted}>Swipe the map sideways to see more seats.</Text> : null}
          {notice3d ? <Text style={styles.infoNote}>{notice3d}</Text> : null}

          {plan.isPending ? (
            <View style={{ gap: space[3] }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton key={i} height={34} round={radius.sm} />
              ))}
            </View>
          ) : plan.isError ? (
            <ErrorState message={messageOf(plan.error)} onRetry={() => void plan.refetch()} />
          ) : !layout || layout.areas.length === 0 ? (
            <EmptyState title="No seats to show" text="The cinema system returned no seating for this show." />
          ) : view === '3d' ? (
            <Seat3DView
              hall={hall}
              selected={selected}
              maxSeats={quantity}
              notice={notice}
              trailerId={trailerId}
              onToggle={toggle}
              onFail={() => {
                setNotice3d('The 3D view could not start just now, so the 2D seat map is shown. Choose 3D again to retry.')
                setView('2d')
              }}
            />
          ) : (
            <>
              {layout.areas.map((area) => {
                const kind = kindOf(area, vip)
                const rows = area.rows.map((r) => r.name)
                const locked = !allowsArea(area, filter)
                return (
                  <View key={area.number} style={[styles.area, { borderColor: `${areaColor(kind)}66` }]}>
                    <View style={styles.areaHead}>
                      <Text style={styles.areaTitle}>
                        {(area.description + (rows.length ? ` • Rows ${rows[0]}${rows.length > 1 ? `–${rows[rows.length - 1]}` : ''}` : '')).toUpperCase()}
                      </Text>
                      <Text style={[styles.areaPrice, { color: areaColor(kind) }]}>{formatKWD(area.price)}</Text>
                    </View>
                    <SeatMap area={area} kind={kind} selected={new Set(selected)} locked={locked} zoom={zoom} availableWidth={content - 2 * 14 - 2 * 12} onToggle={(seat) => toggle(seat.key)} />
                    {locked ? <Text style={styles.locked}>Not part of the category you chose</Text> : null}
                  </View>
                )
              })}
              <ScreenCurve width={content - 2 * 14} />
            </>
          )}
          {layout && selectable === 0 ? <Text style={styles.warn}>No seats are available for this ticket category on this screening.</Text> : null}
          {notice && view === '2d' ? <Text style={styles.notice}>{notice}</Text> : null}
          {layout ? <Legend vip={vip} /> : null}
        </Card>

        <SeatTerms />

        <View onLayout={(e) => setSummaryY(e.nativeEvent.layout.y)}>
          <Card edge="gold" tone="primary" style={styles.summary}>
            <View>
              <Text style={styles.brand}>SKY CINEMAS</Text>
              <Text style={styles.summaryTitle}>BOOKING SUMMARY</Text>
            </View>
            <View style={styles.film}>
              <Poster uri={film?.movie.posterUrl} width={64} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.filmTitle}>{title || 'Your film'}</Text>
                {screening ? <Text style={styles.muted}>{screening}</Text> : null}
                {film ? <Text style={styles.muted}>{[film.movie.rating, film.movie.genre, formatRunTime(film.movie.runTimeMinutes)].filter(Boolean).join(' • ')}</Text> : null}
                <Text style={styles.muted}>Category: {categoryLabel}</Text>
              </View>
            </View>

            <View style={styles.seatsHead}>
              <Text style={styles.label}>
                Selected Seats: {selected.length} <Text style={styles.muted}>(max {quantity})</Text>
              </Text>
              <Pressable accessibilityRole="button" disabled={selected.length === 0} onPress={() => setSelected([])} style={[styles.clear, selected.length === 0 && { opacity: 0.4 }]}>
                <Text style={styles.clearText}>Clear</Text>
              </Pressable>
            </View>
            {selected.length === 0 ? (
              <Text style={styles.muted}>No seats selected</Text>
            ) : (
              <View style={styles.chips}>
                {selected.map((key) => (
                  <Pressable key={key} accessibilityRole="button" accessibilityLabel={`Remove seat ${seatName(key)}`} onPress={() => toggle(key)} style={styles.chip}>
                    <Text style={styles.chipText}>{seatName(key)}</Text>
                    <X size={12} color={colors.textMuted} />
                  </Pressable>
                ))}
              </View>
            )}
            {groups.map(({ area, seats }) => (
              <Text key={`${area.number}-${area.categoryCode}`} style={styles.muted}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>{area.description || 'Seating'}</Text>: {seats.map(seatName).join(', ')}
                {area.price !== null ? ` • ${formatKWD(area.price)} each` : ''}
              </Text>
            ))}

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>TOTAL PAYABLE</Text>
              <Text style={styles.totalValue}>{selected.length === 0 ? formatKWD(0) : total !== null ? formatKWD(total) : 'Price unavailable'}</Text>
            </View>
            {total !== null && selected.length > 0 ? <Text style={styles.muted}>Final amount based on your selected seats.</Text> : null}

            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} onPress={() => setAgreed(!agreed)} style={styles.agree}>
              <View style={[styles.box, agreed && styles.boxOn]}>{agreed ? <Check size={14} color={colors.onGold} strokeWidth={3} /> : null}</View>
              <Text style={styles.agreeText}>
                I agree to the{' '}
                <Text style={styles.link} onPress={() => nav.navigate('Legal', { kind: 'terms' })}>
                  Terms & Conditions
                </Text>
                .
              </Text>
            </Pressable>
            {selected.length === quantity ? <Text style={styles.muted}>You have chosen the maximum of {quantity} seats. Remove a seat to pick a different one.</Text> : null}
            {holdError ? <Text style={styles.holdError}>{holdError}</Text> : null}
            <GoldButton label={holding ? 'Holding your seats…' : 'Continue to Payment'} iconRight={holding ? <ActivityIndicator color={colors.onGold} /> : <ArrowRight size={18} color={colors.onGold} />} disabled={!canContinue || holding} onPress={() => void proceed()} />
            <Text style={styles.muted}>{layout ? 'Tap any seat or chip above to add or remove it.' : 'No seats are held and nothing is charged.'}</Text>
          </Card>
        </View>
      </ScrollView>

      {layout && !summaryVisible ? (
        <View style={styles.bar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.barText} numberOfLines={1}>
              {selected.length === 0 ? 'No seats selected' : `${selected.length} seat${selected.length === 1 ? '' : 's'}: ${selected.map(seatName).join(', ')}`}
            </Text>
            <Text style={styles.barTotal}>{formatKWD(total ?? 0)}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => scroll.current?.scrollTo({ y: summaryY, animated: true })} style={styles.barBtn}>
            <Text style={styles.barBtnText}>{selected.length === 0 ? 'View summary' : 'Review & continue'}</Text>
          </Pressable>
        </View>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  scroll: { padding: space[4], paddingBottom: space[8] * 3, gap: space[4] },
  hall: { gap: space[3], padding: space[3] },
  heading: { ...type.heading, color: colors.text },
  muted: { ...type.small, color: colors.textMuted },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  views: { flexDirection: 'row', padding: 3, borderRadius: radius.pill, backgroundColor: 'rgba(8,5,26,0.6)', borderWidth: 1, borderColor: colors.border },
  viewBtn: { paddingHorizontal: space[4], height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  viewBtnOn: { backgroundColor: colors.gold },
  viewText: { ...type.small, color: colors.textMuted, fontWeight: '800' },
  zoom: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  zbtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: colors.border },
  zoomText: { ...type.small, color: colors.text, minWidth: 40, textAlign: 'center' },
  infoNote: { ...type.small, color: colors.cyan, padding: space[2], borderRadius: radius.md, backgroundColor: 'rgba(53,208,224,0.08)', borderWidth: 1, borderColor: colors.borderCyan },
  holdError: { ...type.small, color: colors.seatTaken, textAlign: 'center' },
  warn: { ...type.small, color: colors.gold, textAlign: 'center' },
  notice: { ...type.small, color: colors.goldLight, textAlign: 'center' },
  screenBar: { height: 5, borderRadius: 4, marginBottom: space[2], marginHorizontal: space[6], backgroundColor: colors.cyan, shadowColor: colors.cyan, shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  screenLabel: { ...type.tiny, color: colors.gold, textAlign: 'center', letterSpacing: 1.2 },
  area: { borderWidth: 1, borderRadius: radius.lg, padding: space[3], gap: space[2], backgroundColor: 'rgba(8,6,22,0.45)' },
  areaHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space[2] },
  areaTitle: { ...type.small, color: colors.text, fontWeight: '700', flex: 1 },
  areaPrice: { ...type.small, fontWeight: '800' },
  locked: { ...type.tiny, color: colors.textFaint, textAlign: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3], justifyContent: 'center', paddingTop: space[2] },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { ...type.small, color: colors.textMuted },
  summary: { gap: space[3] },
  brand: { ...type.tiny, color: colors.gold, letterSpacing: 2 },
  summaryTitle: { ...type.heading, color: colors.text },
  film: { flexDirection: 'row', gap: space[3] },
  filmTitle: { ...type.subheading, color: colors.text },
  seatsHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { ...type.body, color: colors.text, fontWeight: '800' },
  clear: { paddingHorizontal: space[3], paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  clearText: { ...type.small, color: colors.text, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space[3], paddingVertical: 6, borderRadius: radius.pill, backgroundColor: 'rgba(95,224,176,0.12)', borderWidth: 1, borderColor: colors.seatSelected },
  chipText: { ...type.small, color: colors.text, fontWeight: '800' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space[3] },
  totalLabel: { ...type.label, color: colors.text },
  totalValue: { ...type.heading, color: colors.gold },
  agree: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[1] },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: colors.textMuted, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  agreeText: { ...type.body, color: colors.text, flex: 1 },
  link: { color: colors.cyan, fontWeight: '800', textDecorationLine: 'underline' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3], backgroundColor: 'rgba(8,5,26,0.96)', borderTopWidth: 1, borderTopColor: colors.borderGold },
  barText: { ...type.small, color: colors.textMuted },
  barTotal: { ...type.subheading, color: colors.gold },
  barBtn: { paddingHorizontal: space[4], height: 40, borderRadius: radius.pill, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  barBtnText: { ...type.small, color: colors.onGold, fontWeight: '800' },
})
