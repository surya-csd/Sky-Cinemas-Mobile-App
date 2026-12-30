import { useQueries } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import { Clapperboard, Clock, ShieldCheck, Ticket } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import type { HeroBanner } from '@/api/banners'
import { movieQuery } from '@/api/queries'
import type { MovieSummary } from '@/api/types'
import { WatchTrailerButton } from '@/components/MovieButtons'
import { GoldButton } from '@/components/GoldButton'
import { Skeleton } from '@/components/Skeleton'
import { useDims } from '@/hooks/useDims'
import { formatRunTime } from '@/lib/format'
import { colors, radius, space, type } from '@/theme'

/** Same artwork ratio the website uses for its hero banners (1155 x 550). */
const ratio = 1155 / 550
const slideMs = 5_000
const clean = (title: string) => title.replace(/\s*\[[^\]]*\]\s*$/, '')

/** The service stores some titles in capitals; those are shown in title case, mixed-case titles are left alone. */
const minor = new Set(['a', 'an', 'and', 'for', 'of', 'the', 'in', 'on', 'to'])
function displayTitle(title: string): string {
  const base = clean(title)
  if (base !== base.toUpperCase()) return base
  return base.toLowerCase().replace(/[^\s-]+/g, (word, offset: number) => (offset > 0 && minor.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
}

/** The hero's shape while it loads: the large banner, title, three chips, two buttons and the dots, at the real sizes. */
export function BannerHeroSkeleton() {
  const { content, width } = useDims()
  const peek = 6
  const bleed = (width - content) / 2 - 8
  const stageW = content + 2 * bleed
  const cardW = stageW - 4 * peek
  const cardH = Math.round(cardW / ratio)
  return (
    <View style={{ paddingHorizontal: (width - content) / 2, paddingTop: space[3] }}>
      <View style={{ width: stageW, height: cardH, marginHorizontal: -bleed, alignItems: 'center' }}>
        <Skeleton width={cardW} height={cardH} round={12} />
      </View>
      <View style={styles.caption}>
        <Skeleton width="70%" height={34} />
        <View style={styles.metaRow}>
          <Skeleton height={32} round={radius.pill} style={{ flex: 1.7 }} />
          <Skeleton height={32} round={radius.pill} style={{ flex: 1 }} />
          <Skeleton height={32} round={radius.pill} style={{ flex: 1 }} />
        </View>
        <View style={styles.actions}>
          <Skeleton height={44} round={radius.pill} style={{ flex: 1 }} />
          <Skeleton height={44} round={radius.pill} style={{ flex: 1 }} />
        </View>
      </View>
      <View style={styles.dots}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={i === 0 ? 22 : 8} height={8} round={4} />
        ))}
      </View>
    </View>
  )
}

/**
 * The hero of the home screen: the Admin Panel banners, as on the website. A banner that opens a film is shown only when that film
 * really exists; plain promotions are kept. The caption comes from the film itself.
 */
export function BannerHero({ banners, films }: { banners: HeroBanner[]; films: MovieSummary[] }) {
  const nav = useNavigation()
  const { content, width } = useDims()
  const [index, setIndex] = useState(0)

  const unlisted = [...new Set(banners.flatMap((b) => (b.movieId && !films.some((f) => f.id === b.movieId) ? [b.movieId] : [])))]
  const lookups = useQueries({ queries: unlisted.map((id) => ({ ...movieQuery(id), retry: false })) })
  const checking = lookups.some((l) => l.isPending)
  const known = new Set(unlisted.filter((_, i) => Boolean(lookups[i]?.data?.movie?.title)))
  const slides = banners.filter((b) => !b.movieId || films.some((f) => f.id === b.movieId) || known.has(b.movieId))
  const count = slides.length
  const current = slides[index % Math.max(count, 1)]
  const fade = useRef(new Animated.Value(1)).current
  const slideId = current?.id
  useEffect(() => {
    fade.setValue(0)
    Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }).start()
  }, [slideId, fade])

  useEffect(() => {
    if (count < 2) return
    const timer = setTimeout(() => setIndex((v) => (v + 1) % count), slideMs)
    return () => clearTimeout(timer)
  }, [index, count])

  const movieId = current?.movieId ?? null
  const listed = films.find((f) => f.id === movieId)
  const detail = useQueries({ queries: [{ ...movieQuery(movieId ?? ''), enabled: Boolean(movieId), retry: false }] })[0]
  const film = listed ?? detail?.data?.movie
  const soon = detail?.data?.status === 'coming-soon'

  // The front banner is large; the neighbouring banners peek out slightly smaller on both sides (previous on the left, next on the right).
  const peek = 6
  const depth = count > 1 ? Math.min(2, count - 1) : 0
  const bleed = (width - content) / 2 - 8 // the banner is wider than the text column
  const stageW = content + 2 * bleed
  const cardW = stageW - 2 * depth * peek
  const cardH = Math.round(cardW / ratio)
  if (checking) return <BannerHeroSkeleton />
  if (!current) return null

  const open = () => movieId && nav.navigate('MovieDetails', { movieId })

  const side = (dir: 1 | -1) => Array.from({ length: depth }, (_, k) => ({ slide: slides[(((index + dir * (k + 1)) % count) + count) % count]!, k, dir })).reverse()
  const meta = film
    ? ([
        film.genre ? { Icon: Clapperboard, label: film.genre, grow: 1.7 } : null,
        film.runTimeMinutes ? { Icon: Clock, label: formatRunTime(film.runTimeMinutes), grow: 1 } : null,
        film.rating ? { Icon: ShieldCheck, label: film.rating, grow: 1 } : null,
      ].filter(Boolean) as { Icon: typeof Clock; label: string; grow: number }[])
    : []
  const behind = depth ? [...side(-1), ...side(1)] : []

  return (
    <View style={{ paddingHorizontal: (width - content) / 2, paddingTop: space[3] }}>
      <View style={{ width: stageW, height: cardH, marginHorizontal: -bleed }}>
        {behind.map(({ slide, k, dir }) => (
          <View key={`${dir}-${k}-${slide.id}`} style={[styles.back, { left: depth * peek + dir * (k + 1) * peek, top: (k + 1) * 6, bottom: (k + 1) * 6, width: cardW, opacity: 1 - k * 0.25 }]}>
            <Animated.Image source={{ uri: slide.imageUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,5,26,0.3)' }]} />
          </View>
        ))}
        <Pressable accessibilityRole="imagebutton" accessibilityLabel={film ? clean(film.title) : 'Promotion'} disabled={!movieId} onPress={open} style={[styles.front, { left: depth * peek, width: cardW, height: cardH }]}>
          <Animated.Image source={{ uri: current.imageUrl }} style={{ width: cardW, height: cardH, opacity: fade }} resizeMode="cover" />
        </Pressable>
      </View>

      {film ? (
        <View style={styles.caption}>
          <Text style={styles.title} numberOfLines={2}>
            {displayTitle(film.title)}
          </Text>
          {meta.length ? (
            <View style={styles.metaRow}>
              {meta.map((m) => (
                <View key={m.label} style={[styles.metaChip, { flex: m.grow }]}>
                  <m.Icon size={14} color={colors.gold} />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {m.label}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          <View style={styles.actions}>
            <GoldButton
            label={soon ? 'View movie' : 'Book Now'}
            size="sm"
            icon={soon ? undefined : <Ticket size={16} color={colors.onGold} />}
            onPress={open}
            style={styles.cta}
            />
            <WatchTrailerButton movieId={film.id} title={displayTitle(film.title)} trailerId={film.trailerId} style={styles.half} />
          </View>
        </View>
      ) : null}

      {count > 1 ? (
        <View style={styles.dots} accessibilityRole="tablist">
          {slides.map((s, i) => (
            <Pressable key={s.id} accessibilityRole="tab" accessibilityLabel={`Promotion ${i + 1}`} accessibilityState={{ selected: i === index % count }} onPress={() => setIndex(i)} hitSlop={8}>
              <View style={[styles.dot, i === index % count && styles.dotOn]} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  front: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: colors.bg, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 10 },
  back: { position: 'absolute', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: colors.bg },
  caption: { gap: space[2], paddingTop: space[4], alignItems: 'flex-start' },
  title: { ...type.title, color: colors.text, fontSize: 28, lineHeight: 34, fontFamily: 'PlayfairDisplay-Bold', fontWeight: 'normal' },
  metaRow: { flexDirection: 'row', alignItems: 'stretch', gap: space[2], alignSelf: 'stretch' },
  metaChip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: space[2], paddingVertical: 9, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  metaText: { ...type.small, color: colors.text, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'stretch', gap: space[3], marginTop: space[2], alignSelf: 'stretch' },
  cta: { flex: 1, minWidth: 140 },
  half: { flex: 1, minWidth: 140 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingTop: space[3] },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.3)' },
  dotOn: { width: 22, backgroundColor: colors.gold },
})
