import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import { CheckCircle2, CreditCard, Lock, MapPin, Phone, ShieldAlert, UserRound, Mail } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { changePassword, linkMovieCard, updateProfile, validateChangePassword, type ChangeResult } from '@/api/accountActions'
import { accountStateQuery } from '@/api/queries'
import { passwordRule, hasErrors } from '@/api/validation'
import { Card } from '@/components/Card'
import { Field } from '@/components/Field'
import { GoldButton } from '@/components/GoldButton'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { Skeleton } from '@/components/Skeleton'
import { Text } from '@/components/Text'
import { formatKWD } from '@/lib/format'
import { colors, radius, space, type } from '@/theme'

function Note({ result }: { result: ChangeResult | null }) {
  if (!result) return null
  return (
    <View style={[styles.note, result.ok ? styles.ok : styles.bad]} accessibilityLiveRegion="polite">
      {result.ok ? <CheckCircle2 size={18} color={colors.mint} /> : <ShieldAlert size={18} color={colors.seatTaken} />}
      <Text style={styles.noteText}>{result.message}</Text>
    </View>
  )
}

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <Screen>
      <ScreenHeader title={title} subtitle={subtitle} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

function useSignedOutGuard(result: ChangeResult | null) {
  const nav = useNavigation()
  useEffect(() => {
    if (result && !result.ok && result.signedOut) nav.navigate('Auth', { mode: 'login' })
  }, [result, nav])
}

export function EditProfileScreen() {
  const qc = useQueryClient()
  const nav = useNavigation()
  const me = useQuery(accountStateQuery).data
  const [form, setForm] = useState({ firstName: '', lastName: '', mobile: '', address1: '', address2: '' })
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ChangeResult | null>(null)
  useSignedOutGuard(result)
  useEffect(() => {
    if (me && !loaded) {
      setForm({ firstName: me.profile.firstName, lastName: me.profile.lastName, mobile: me.profile.mobile, address1: '', address2: '' })
      setLoaded(true)
    }
  }, [me, loaded])
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  const save = async () => {
    if (busy) return
    setBusy(true)
    setResult(null)
    const r = await updateProfile(form)
    setResult(r)
    if (r.ok) await qc.invalidateQueries({ queryKey: ['session'] })
    setBusy(false)
  }

  return (
    <Shell title="Edit Profile" subtitle="Your personal information">
      {!me ? (
        <Skeleton height={320} round={radius.lg} />
      ) : (
        <Card edge="gold" style={{ gap: space[4] }}>
          <Field label="First name" value={form.firstName} onChangeText={(v) => set({ firstName: v })} autoCapitalize="words" icon={<UserRound size={18} color={colors.textMuted} />} />
          <Field label="Last name" value={form.lastName} onChangeText={(v) => set({ lastName: v })} autoCapitalize="words" icon={<UserRound size={18} color={colors.textMuted} />} />
          <Field label="Email address" value={me.profile.email} onChangeText={() => {}} hint="Your e-mail cannot be changed." icon={<Mail size={18} color={colors.textMuted} />} editable={false} />
          <Field label="Mobile number" value={form.mobile} onChangeText={(v) => set({ mobile: v.replace(/\D/g, '').slice(0, 10) })} keyboardType="phone-pad" icon={<Phone size={18} color={colors.textMuted} />} />
          <Field label="Address 1 (optional)" value={form.address1} onChangeText={(v) => set({ address1: v })} autoCapitalize="words" icon={<MapPin size={18} color={colors.textMuted} />} hint="Leave empty to keep your saved address." />
          <Field label="Address 2 (optional)" value={form.address2} onChangeText={(v) => set({ address2: v })} autoCapitalize="words" icon={<MapPin size={18} color={colors.textMuted} />} />
          <Note result={result} />
          <GoldButton label={busy ? 'Saving…' : 'Save Changes'} disabled={busy} onPress={() => void save()} />
          <GoldButton label="Cancel" onPress={() => nav.goBack()} />
        </Card>
      )}
    </Shell>
  )
}

export function ChangePasswordScreen() {
  const [f, setF] = useState({ current: '', password: '', confirm: '' })
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ChangeResult | null>(null)
  useSignedOutGuard(result)
  const errors = tried ? validateChangePassword(f) : {}
  const set = (patch: Partial<typeof f>) => setF((v) => ({ ...v, ...patch }))

  const save = async () => {
    setTried(true)
    setResult(null)
    if (busy || hasErrors(validateChangePassword(f))) return
    setBusy(true)
    const r = await changePassword(f)
    setResult(r)
    if (r.ok) setF({ current: '', password: '', confirm: '' })
    setBusy(false)
  }

  return (
    <Shell title="Change Password" subtitle="Keep your account secure">
      <Card edge="gold" style={{ gap: space[4] }}>
        <Field label="Current password" value={f.current} onChangeText={(v) => set({ current: v })} secure icon={<Lock size={18} color={colors.textMuted} />} error={errors.current} />
        <Field label="New password" value={f.password} onChangeText={(v) => set({ password: v })} secure maxLength={8} icon={<Lock size={18} color={colors.textMuted} />} error={errors.password} hint={passwordRule} />
        <Field label="Confirm new password" value={f.confirm} onChangeText={(v) => set({ confirm: v })} secure maxLength={8} icon={<Lock size={18} color={colors.textMuted} />} error={errors.confirm} onSubmit={() => void save()} />
        <Note result={result} />
        <GoldButton label={busy ? 'Updating…' : 'Update Password'} disabled={busy} onPress={() => void save()} />
      </Card>
    </Shell>
  )
}

export function MovieCardScreen() {
  const qc = useQueryClient()
  const card = useQuery(accountStateQuery).data?.card ?? null
  const [number, setNumber] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ChangeResult | null>(null)
  useSignedOutGuard(result)

  const save = async () => {
    if (busy) return
    setBusy(true)
    setResult(null)
    const r = await linkMovieCard(number)
    setResult(r)
    if (r.ok) await qc.invalidateQueries({ queryKey: ['session'] })
    setBusy(false)
  }

  return (
    <Shell title="My SKY Movie Card" subtitle="Balance, points & free tickets">
      <Text style={styles.lead}>Link your SKY Movie Card to pay for tickets online and track your loyalty points.</Text>
      <Card edge="gold" style={{ gap: space[3] }}>
        <Image source={require('@/assets/movie-card-art.jpg')} style={styles.art} resizeMode="cover" accessibilityLabel="SKY Movie Card" />
        <View style={styles.cardRow}>
          <CreditCard size={18} color={colors.gold} />
          <Text style={styles.cardNumber}>{card?.number || '•••• •••• •••• ••••'}</Text>
          <View style={[styles.badge, card ? styles.badgeOn : null]}>
            <Text style={[styles.badgeText, card ? { color: colors.mint } : null]}>{card ? 'Linked' : 'Not linked'}</Text>
          </View>
        </View>
        <View style={styles.stats}>
          {[
            ['Balance', card ? formatKWD(Number(card.balance.replace(/[^\d.]/g, '')) || 0) : '—'],
            ['Points', card?.loyaltyPoints || '—'],
            ['Free tickets', card?.freeTickets || '—'],
          ].map(([label, value]) => (
            <View key={label} style={styles.stat}>
              <Text style={styles.statValue}>{value}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </View>
          ))}
        </View>
      </Card>
      {!card ? (
        <Card style={{ gap: space[4] }}>
          <Text style={styles.heading}>Link your Movie Card</Text>
          <Field label="SKY Movie Card number" value={number} onChangeText={(v) => setNumber(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={16} icon={<CreditCard size={18} color={colors.textMuted} />} onSubmit={() => void save()} />
          <Note result={result} />
          <GoldButton label={busy ? 'Saving…' : 'Save'} disabled={busy} onPress={() => void save()} />
          <Text style={styles.small}>Misplaced or damaged card? Replace it at the Dalal Complex Box Office and link the new number here.</Text>
        </Card>
      ) : null}
    </Shell>
  )
}

const styles = StyleSheet.create({
  scroll: { padding: space[4], gap: space[4], paddingBottom: space[8] * 2 },
  note: { flexDirection: 'row', gap: space[2], alignItems: 'flex-start', padding: space[3], borderRadius: radius.md, borderWidth: 1 },
  ok: { backgroundColor: 'rgba(95,224,176,0.10)', borderColor: 'rgba(95,224,176,0.45)' },
  bad: { backgroundColor: 'rgba(255,143,122,0.10)', borderColor: 'rgba(255,143,122,0.5)' },
  noteText: { ...type.body, color: colors.text, flex: 1 },
  lead: { ...type.body, color: colors.textMuted },
  art: { width: '100%', height: 160, borderRadius: radius.lg },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  cardNumber: { ...type.subheading, color: colors.text, flex: 1 },
  badge: { paddingHorizontal: space[3], paddingVertical: 4, borderRadius: radius.pill, backgroundColor: 'rgba(53,208,224,0.12)', borderWidth: 1, borderColor: colors.borderCyan },
  badgeOn: { backgroundColor: 'rgba(95,224,176,0.12)', borderColor: 'rgba(95,224,176,0.5)' },
  badgeText: { ...type.small, color: colors.cyan, fontWeight: '800' },
  stats: { flexDirection: 'row', gap: space[2] },
  stat: { flex: 1, alignItems: 'center', padding: space[3], borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)' },
  statValue: { ...type.subheading, color: colors.goldLight },
  statLabel: { ...type.small, color: colors.textMuted },
  heading: { ...type.heading, color: colors.text },
  small: { ...type.small, color: colors.textMuted },
})
