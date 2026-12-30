import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import { ChevronRight, CreditCard, Lock, LogOut, Mail, Phone, Ticket, UserRound } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { signOut } from '@/api/account'
import { messageOf } from '@/api/errors'
import { accountStateQuery } from '@/api/queries'
import { Card } from '@/components/Card'
import { GoldButton } from '@/components/GoldButton'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { Skeleton } from '@/components/Skeleton'
import { ErrorState } from '@/components/States'
import { Text } from '@/components/Text'
import { colors, radius, space, type } from '@/theme'

function MenuRow({ icon, label, sub, onPress, last }: { icon: React.ReactNode; label: string; sub: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, !last && styles.rowLine, pressed && { opacity: 0.7 }]}>
      <View style={styles.rowIcon}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowSub}>{sub}</Text>
      </View>
      <ChevronRight size={16} color={colors.textFaint} />
    </Pressable>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value || '—'}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

export function AccountScreen() {
  const nav = useNavigation()
  const qc = useQueryClient()
  const account = useQuery(accountStateQuery)
  const [busy, setBusy] = useState(false)

  const out = async () => {
    setBusy(true)
    try {
      await signOut()
    } finally {
      qc.setQueryData(['session'], null)
      setBusy(false)
      nav.goBack()
    }
  }

  const me = account.data
  return (
    <Screen>
      <ScreenHeader title="My Account" subtitle="Profile & SKY Movie Card" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {account.isPending ? (
          <>
            <Card edge="gold" style={styles.profile}>
              <Skeleton width={64} height={64} round={32} />
              <Skeleton width={160} height={22} />
              <Skeleton width={200} height={16} />
            </Card>
            <Skeleton height={150} round={radius.xl} />
            <Skeleton height={56} round={radius.pill} />
          </>
        ) : account.isError ? (
          <ErrorState message={messageOf(account.error)} onRetry={() => void account.refetch()} />
        ) : !me ? (
          <Card edge="gold" style={styles.center}>
            <Text style={styles.title}>You are signed out</Text>
            <GoldButton label="Login" onPress={() => nav.navigate('Auth', { mode: 'login' })} />
          </Card>
        ) : (
          <>
            <Card edge="gold" style={styles.profile}>
              <View style={styles.avatar}>
                <Text style={{ color: colors.onGold, fontWeight: '800', fontSize: 22 }}>{`${(me.profile.firstName || me.name).charAt(0)}${(me.profile.lastName || me.name.split(' ')[1] || '').charAt(0)}`.toUpperCase()}</Text>
              </View>
              <Text style={styles.title}>{me.name || `${me.profile.firstName} ${me.profile.lastName}`.trim()}</Text>
              {me.email ? (
                <View style={styles.line}>
                  <Mail size={14} color={colors.cyan} />
                  <Text style={styles.sub}>{me.email}</Text>
                </View>
              ) : null}
              {me.mobile ? (
                <View style={styles.line}>
                  <Phone size={14} color={colors.cyan} />
                  <Text style={styles.sub}>{me.mobile}</Text>
                </View>
              ) : null}
            </Card>

            <Card style={styles.menu}>
              <MenuRow icon={<UserRound size={18} color={colors.cyan} />} label="Edit Profile" sub="Name, mobile and address" onPress={() => nav.navigate('EditProfile')} />
              <MenuRow icon={<Lock size={18} color={colors.cyan} />} label="Change Password" sub="Keep your account secure" onPress={() => nav.navigate('ChangePassword')} />
              <MenuRow icon={<CreditCard size={18} color={colors.cyan} />} label="SKY Movie Card" sub={me.card ? `Balance ${me.card.balance || '—'} • ${me.card.loyaltyPoints || 0} points` : 'Link your card'} onPress={() => nav.navigate('MovieCard')} />
              <MenuRow icon={<Ticket size={18} color={colors.cyan} />} label="Booking History" sub={`${me.bookings.length} booking${me.bookings.length === 1 ? '' : 's'}`} onPress={() => nav.navigate('Tabs', { screen: 'MyBookings' })} last />
            </Card>
            <GoldButton label={busy ? 'Signing out…' : 'Sign out'} icon={<LogOut size={18} color={colors.onGold} />} disabled={busy} onPress={() => void out()} />
          </>
        )}
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  menu: { padding: 0, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4] },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowIcon: { width: 38, height: 38, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(53,208,224,0.1)' },
  rowLabel: { ...type.body, color: colors.text, fontWeight: '800' },
  rowSub: { ...type.small, color: colors.textMuted },
  scroll: { padding: space[4], gap: space[3], paddingBottom: space[8] * 2 },
  center: { alignItems: 'center', gap: space[3] },
  profile: { alignItems: 'center', gap: space[2] },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.goldLight, alignItems: 'center', justifyContent: 'center' },
  title: { ...type.heading, color: colors.text, textAlign: 'center' },
  sub: { ...type.body, color: colors.textMuted },
  line: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  cardTitle: { ...type.subheading, color: colors.text },
  stats: { flexDirection: 'row', gap: space[2] },
  stat: { flex: 1, alignItems: 'center', padding: space[3], borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)' },
  statValue: { ...type.heading, color: colors.goldLight },
  statLabel: { ...type.small, color: colors.textMuted },
})
