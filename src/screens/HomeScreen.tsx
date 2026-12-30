import { useQuery } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import { Crown, Ticket, Zap } from 'lucide-react-native'
import { useState } from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { ProfileButton } from '@/components/ProfileButton'
import { Text } from '@/components/Text'
import LinearGradient from 'react-native-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { comingSoonQuery, heroBannersQuery, nowShowingQuery, vipFilmsQuery } from '@/api/queries'
import { BannerHero, BannerHeroSkeleton } from '@/components/BannerHero'
import { PosterCardSkeleton } from '@/components/Skeletons'
import { useLazyCount } from '@/hooks/useLazyCount'
import type { MovieSummary } from '@/api/types'
import { messageOf } from '@/api/errors'
import { Card } from '@/components/Card'
import { GoldButton } from '@/components/GoldButton'
import { Poster } from '@/components/Poster'
import { Screen } from '@/components/Screen'
import { EmptyState, ErrorState } from '@/components/States'
import { useDims } from '@/hooks/useDims'
import { formatDate, formatRunTime } from '@/lib/format'
import { colors, gradients, radius, shadow, space, type } from '@/theme'

const logo = require('@/assets/sky-logo.png')
const tabs = [
  { key: 'showing', label: 'Now Showing' },
  { key: 'vip', label: 'VIP' },
  { key: 'soon', label: 'Coming Soon' },
] as const
const clean = (title: string) => title.replace(/\s*\[[^\]]*\]\s*$/, '')

function Hero({ films }: { films: MovieSummary[] }) {
  const nav = useNavigation()
  const [index, setIndex] = useState(0)
  const film = films[index] ?? films[0]!
  const meta = [film.genre, formatRunTime(film.runTimeMinutes)].filter(Boolean).join(' • ')
  return (
    <View style={styles.hero}>
      {/* The poster, blurred and darkened, is the backdrop; the crisp poster stands in front of it, so nothing is stretched. */}
      <Image source={film.posterUrl ? { uri: film.posterUrl } : require('@/assets/poster-fallback.webp')} blurRadius={22} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <LinearGradient colors={['rgba(11,7,32,0.35)', 'rgba(11,7,32,0.75)', colors.bg]} style={StyleSheet.absoluteFill} />
      <View style={styles.heroBody}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${clean(film.title)} details`} onPress={() => nav.navigate('MovieDetails', { movieId: film.id })} style={[styles.heroPoster, shadow.card]}>
          <Poster uri={film.posterUrl} width={150} radiusSize={radius.lg} />
        </Pressable>
        <View style={styles.pills}>
          <View style={[styles.pill, { backgroundColor: 'rgba(234,175,30,0.2)', borderWidth: 1, borderColor: colors.borderGold }]}>
              <Text style={[styles.pillText, { color: colors.goldLight }]}>{film.language}</Text>
            </View>
          {film.rating ? (
            <View style={[styles.pill, styles.pillOutline]}>
              <Text style={[styles.pillText, { color: colors.cyan }]}>{film.rating}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.heroTitle} numberOfLines={2}>
          {clean(film.title)}
        </Text>
        {meta ? <Text style={styles.heroMeta}>{meta}</Text> : null}
        <GoldButton label="Book Now" size="sm" icon={<Ticket size={16} color={colors.onGold} />} onPress={() => nav.navigate('MovieDetails', { movieId: film.id })} style={styles.heroCta} />
      </View>
      {films.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
          {films.slice(0, 8).map((f, i) => (
            <Pressable key={f.id} accessibilityRole="button" accessibilityLabel={clean(f.title)} accessibilityState={{ selected: i === index }} onPress={() => setIndex(i)} style={[styles.thumb, i === index && styles.thumbOn]}>
              <Image source={f.posterUrl ? { uri: f.posterUrl } : require('@/assets/poster-fallback.webp')} style={styles.thumbImg} resizeMode="cover" />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </View>
  )
}

function PosterCard({ film, width, onPress }: { film: MovieSummary; width: number; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={clean(film.title)} onPress={onPress} style={({ pressed }) => [{ width }, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
      <Card style={styles.card}>
        <View>
          <Poster uri={film.posterUrl} width={width - 2} radiusSize={0} style={{ borderWidth: 0 }} />
          {film.rating ? (
            <LinearGradient colors={[...gradients.gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ratingTag}>
              <Text style={styles.ratingText}>{film.rating}</Text>
            </LinearGradient>
          ) : null}
        </View>
        <View style={styles.cardBody}>
          <Text numberOfLines={1} style={styles.cardTitle}>
            {clean(film.title)}
          </Text>
          {film.openingDate ? <Text style={styles.cardSub}>Opens {formatDate(film.openingDate)}</Text> : film.genre ? <Text numberOfLines={1} style={styles.cardSub}>{film.genre}</Text> : null}
        </View>
      </Card>
    </Pressable>
  )
}

export function HomeScreen() {
  const nav = useNavigation()
  const insets = useSafeAreaInsets()
  const { content } = useDims()
  const showing = useQuery(nowShowingQuery)
  const soon = useQuery(comingSoonQuery)
  const banners = useQuery(heroBannersQuery)
  const vip = useQuery(vipFilmsQuery)
  const [view, setView] = useState<'showing' | 'vip' | 'soon'>('showing')
  const vipList = { ...vip, data: vip.data?.map((v) => v.movie) }
  const list = view === 'showing' ? showing : view === 'vip' ? vipList : soon
  const lazy = useLazyCount(list.data?.length ?? 0, 9, 6)
  const cols = 3
  const gap = space[3]
  const cardWidth = Math.floor((content - gap * (cols - 1)) / cols)

  return (
    <Screen>
      <LinearGradient colors={[...gradients.header]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.top, { paddingTop: insets.top + space[2] }]}>
        <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityLabel="SKY Cinemas" />
        <View style={styles.venue}>
          <Text style={styles.venueName}>Dalal Complex</Text>
          <Text style={styles.venueSub}>Salmiya • Kuwait</Text>
        </View>
        <ProfileButton />
      </LinearGradient>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: space[8] * 2 }} onScroll={lazy.onScroll} scrollEventThrottle={64}>

        {showing.isPending || banners.isPending ? (
          <BannerHeroSkeleton />
        ) : showing.isError ? (
          <ErrorState message={messageOf(showing.error)} onRetry={() => void showing.refetch()} />
        ) : banners.data?.length ? (
          <BannerHero banners={banners.data} films={showing.data ?? []} />
        ) : showing.data?.length ? (
          <Hero films={showing.data} />
        ) : null}

        <View style={styles.pad}>
          <Card edge="gold" tone="primary" style={styles.quick}>
            <View style={styles.quickIcon}>
              <Ticket size={22} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.quickTitle}>Book Tickets</Text>
              <Text style={styles.quickSub}>Quick booking</Text>
            </View>
            <GoldButton label="Instant Book" size="sm" icon={<Zap size={15} color={colors.onGold} />} onPress={() => nav.navigate('InstantBooking')} />
          </Card>
        </View>

        <View style={styles.pad}>
          <View style={styles.filterRow}>
            <View style={styles.toggle} accessibilityRole="tablist">
              {tabs.map(({ key, label }) => (
                <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: view === key }} onPress={() => setView(key)} style={[styles.toggleItem, key === 'vip' && view !== key && styles.vipTab]}>
                  {view === key ? <LinearGradient colors={[...gradients.gold]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[StyleSheet.absoluteFill, styles.toggleOn]} /> : null}
                  <View style={styles.toggleInner}>
                    {key === 'vip' ? <Crown size={13} color={view === key ? colors.onGold : colors.gold} /> : null}
                    <Text style={[styles.toggleText, key === 'vip' && view !== key && { color: colors.gold, letterSpacing: 0.8 }, view === key && styles.toggleTextOn]} numberOfLines={1}>
                      {label}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
          {list.isPending ? (
            <View style={styles.grid}>
              {Array.from({ length: 6 }, (_, i) => (
                <PosterCardSkeleton key={i} width={cardWidth} />
              ))}
            </View>
          ) : list.isError ? (
            <ErrorState message={messageOf(list.error)} onRetry={() => void list.refetch()} />
          ) : list.data?.length ? (
            <View style={styles.grid}>
              {list.data.slice(0, lazy.count).map((film) => (
                <PosterCard key={film.id} film={film} width={cardWidth} onPress={() => nav.navigate('MovieDetails', { movieId: film.id })} />
              ))}
            </View>
          ) : (
            <EmptyState title={view === 'vip' ? 'No VIP shows right now' : view === 'soon' ? 'Nothing announced yet' : 'No films on sale'} text="New films appear here as soon as they are published." />
          )}
        </View>
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingBottom: space[3], borderBottomWidth: 1, borderBottomColor: colors.borderGold },
  logo: { width: 104, height: 56 },
  venue: { flex: 1 },
  venueName: { ...type.subheading, color: colors.cyan },
  venueSub: { ...type.small, color: colors.text },
  account: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,5,26,0.55)', borderWidth: 1, borderColor: colors.border },
  accountText: { ...type.body, color: colors.text, fontWeight: '700' },
  hero: { minHeight: 480, paddingTop: space[5], paddingBottom: space[3], overflow: 'hidden' },
  heroBody: { alignItems: 'center', gap: space[2], paddingHorizontal: space[4] },
  heroPoster: { marginBottom: space[2], borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.borderGold },
  pills: { flexDirection: 'row', gap: space[2], flexWrap: 'wrap', justifyContent: 'center' },
  pill: { paddingHorizontal: space[3], paddingVertical: 4, borderRadius: radius.pill, maxWidth: 220 },
  pillOutline: { borderWidth: 1, borderColor: colors.borderCyan, backgroundColor: 'rgba(8,5,26,0.5)' },
  pillText: { ...type.small, fontWeight: '800' },
  heroTitle: { ...type.title, color: colors.text, textAlign: 'center', fontSize: 26 },
  heroMeta: { ...type.body, color: colors.textMuted, textAlign: 'center' },
  heroCta: { marginTop: space[2], minWidth: 160 },
  thumbs: { gap: space[2], paddingHorizontal: space[4], paddingTop: space[4] },
  thumb: { width: 54, height: 78, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 1.5, borderColor: 'transparent', opacity: 0.7 },
  thumbOn: { borderColor: colors.gold, opacity: 1 },
  thumbImg: { width: '100%', height: '100%' },
  pad: { paddingHorizontal: space[4], marginTop: space[5] },
  quick: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[3] },
  quickIcon: { width: 46, height: 46, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(234,175,30,0.12)', borderWidth: 1, borderColor: colors.borderGold },
  quickTitle: { ...type.subheading, color: colors.text },
  quickSub: { ...type.small, color: colors.textMuted },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space[3] },
  sectionTitle: { ...type.title, color: colors.text, fontSize: 22 },
  sectionSub: { ...type.small, color: colors.textMuted },
  more: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space[3], height: 36, borderRadius: radius.pill, backgroundColor: 'rgba(22,20,40,0.85)', borderWidth: 1, borderColor: colors.border },
  moreText: { ...type.small, color: colors.text, fontWeight: '700' },
  filterRow: { alignItems: 'center', marginBottom: space[3] },
  toggle: { flexDirection: 'row', padding: 3, borderRadius: radius.pill, backgroundColor: 'rgba(8,5,26,0.6)', borderWidth: 1, borderColor: colors.border },
  toggleItem: { height: 34, paddingHorizontal: space[4], marginHorizontal: 3, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, overflow: 'hidden' },
  vipTab: { backgroundColor: 'rgba(63,31,125,0.7)', borderWidth: 1, borderColor: colors.borderGold },
  toggleInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toggleOn: { borderRadius: radius.pill },
  toggleText: { ...type.small, color: colors.textMuted, fontWeight: '800' },
  toggleTextOn: { color: colors.onGold },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3], rowGap: space[4] },
  card: { borderRadius: 12, padding: 0, borderColor: 'rgba(255,255,255,0.18)' },
  cardBody: { paddingHorizontal: 8, paddingTop: 8, paddingBottom: 10 },
  cardTitle: { ...type.small, color: colors.text, fontWeight: '800', fontSize: 12.5, letterSpacing: 0 },
  cardSub: { ...type.tiny, color: colors.textMuted, marginTop: 2 },
  ratingTag: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  ratingText: { ...type.tiny, color: colors.onGold, fontWeight: '900', letterSpacing: 0.5 },
})
