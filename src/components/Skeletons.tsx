import { StyleSheet, View } from 'react-native'
import { Card } from '@/components/Card'
import { Skeleton } from '@/components/Skeleton'
import { colors, radius, space } from '@/theme'

/** Placeholders that copy the size, spacing and radius of the real cards, so nothing jumps when the data arrives. */

/** Home poster card: poster at 2:3, one-line title, one-line subtitle (same paddings as `PosterCard`). */
export function PosterCardSkeleton({ width }: { width: number }) {
  return (
    <Card tone="primary" style={[{ width, borderRadius: 12, padding: 0, borderColor: 'rgba(255,255,255,0.18)' }]}>
      <Skeleton width={width - 2} height={Math.round((width - 2) * 1.5)} round={0} />
      <View style={styles.posterBody}>
        <Skeleton width="85%" height={13} />
        <Skeleton width="55%" height={10} style={{ marginTop: 6 }} />
      </View>
    </Card>
  )
}

/** Showtimes film card: poster, title, format tags, meta and language lines, trailer button, then a grid of showtime buttons. */
export function FilmCardSkeleton() {
  return (
    <Card edge="cyan" tone="primary" style={{ gap: space[3] }}>
      <View style={styles.row}>
        <Skeleton width={86} height={129} round={radius.md} />
        <View style={{ flex: 1, gap: space[2] }}>
          <Skeleton width="85%" height={22} />
          <Skeleton width={96} height={26} round={radius.pill} />
          <Skeleton width="70%" height={16} />
          <Skeleton width={64} height={14} />
          <Skeleton width={170} height={44} round={radius.pill} />
        </View>
      </View>
      <View style={styles.times}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} width={92} height={44} round={radius.md} />
        ))}
      </View>
    </Card>
  )
}

/** My Bookings row: title, show time, seats, and the id / amount footer. */
export function BookingRowSkeleton() {
  return (
    <View style={styles.booking}>
      <Skeleton width="65%" height={20} />
      <Skeleton width="50%" height={16} />
      <Skeleton width="40%" height={16} />
      <View style={styles.foot}>
        <Skeleton width={70} height={13} />
        <Skeleton width={80} height={13} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  posterBody: { paddingHorizontal: 8, paddingTop: 8, paddingBottom: 10 },
  row: { flexDirection: 'row', gap: space[3] },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  booking: { gap: 6, padding: space[4], borderRadius: radius.lg, backgroundColor: colors.surfaceGlass, borderWidth: 1, borderColor: colors.borderCyan },
  foot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
})
