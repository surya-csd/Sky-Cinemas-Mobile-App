import { useQueryClient } from '@tanstack/react-query'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { ArrowRight, Armchair, Info, Lock, Mail, Phone, UserRound } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { Alert, BackHandler, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { releaseHold } from '@/api/booking'
import { loginGuest, loginRegistered, requestPasswordEmail } from '@/api/bookingFlow'
import { hasErrors, validateGuest, validateLogin } from '@/api/validation'
import { Card } from '@/components/Card'
import { Field } from '@/components/Field'
import { GoldButton } from '@/components/GoldButton'
import { HoldBar, useHoldTimer } from '@/components/HoldBar'
import { Screen } from '@/components/Screen'
import { Stepper } from '@/components/Stepper'
import { Text } from '@/components/Text'
import type { RootStackParamList } from '@/navigation/types'
import { colors, radius, space, type } from '@/theme'

type Props = NativeStackScreenProps<RootStackParamList, 'BookingLogin'>
type Tab = 'guest' | 'login' | 'forgot'

/**
 * The step between holding the seats and paying, exactly as on the website: "Guest login" (the default) or "Registered user".
 * The cinema system signs the visitor in and says where the booking goes next; a visitor who is already signed in never sees this
 * screen. The seats stay held (see the countdown) and leaving releases them.
 */
export function BookingLoginScreen({ route, navigation }: Props) {
  const { heldAt, title, seats } = route.params
  const queryClient = useQueryClient()
  const left = useHoldTimer(heldAt)
  const [tab, setTab] = useState<Tab>('guest')
  const [f, setF] = useState({ name: '', email: '', mobile: '', password: '' })
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null)
  const busyRef = useRef(false)
  const done = useRef(false)
  const set = (patch: Partial<typeof f>) => setF((v) => ({ ...v, ...patch }))

  const errors: Partial<Record<'name' | 'email' | 'mobile' | 'password', string>> = !tried ? {} : tab === 'guest' ? validateGuest(f) : tab === 'login' ? validateLogin(f) : validateLogin({ email: f.email, password: 'x' })

  const leave = async () => {
    if (done.current) return
    done.current = true
    await releaseHold()
    navigation.goBack()
  }
  const confirmLeave = () =>
    Alert.alert('Leave booking?', 'Your held seats will be released and you will need to choose them again.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Release seats', style: 'destructive', onPress: () => void leave() },
    ])

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmLeave()
      return true
    })
    return () => sub.remove()
  })
  useEffect(() => {
    if (left <= 0 && !done.current) Alert.alert('Seats released', 'The 20 minutes are over. Please choose your seats again.', [{ text: 'OK', onPress: () => void leave() }])
  }, [left])

  const switchTo = (next: Tab) => {
    setTab(next)
    setMessage(null)
    setTried(false)
  }

  const submit = async () => {
    setTried(true)
    setMessage(null)
    if (busyRef.current) return
    const found = tab === 'guest' ? validateGuest(f) : tab === 'login' ? validateLogin(f) : validateLogin({ email: f.email, password: 'x' })
    if (hasErrors(found)) return
    busyRef.current = true
    setBusy(true)
    try {
      if (tab === 'forgot') {
        const r = await requestPasswordEmail(f.email)
        setMessage({ tone: r.ok ? 'ok' : 'error', text: r.message })
        return
      }
      const r = tab === 'guest' ? await loginGuest(f) : await loginRegistered(f)
      if (!r.ok) {
        setMessage({ tone: 'error', text: r.message })
        return
      }
      void queryClient.invalidateQueries({ queryKey: ['session'] })
      done.current = true
      // The server chose the next page (payment, or food & drinks first); the request already ended there.
      navigation.replace('Checkout', { url: r.url, heldAt, title })
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const cta = tab === 'guest' ? 'Continue to Payment' : tab === 'login' ? 'Login & Continue' : 'Send e-mail'
  return (
    <Screen>
      <HoldBar title={title} subtitle="Sign in to continue" left={left} onClose={confirmLeave} />
      <Stepper current={2} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.held}>
            <Armchair size={18} color={colors.seatSelected} />
            <Text style={styles.heldText}>{seats ? `Your seats ${seats} are held for you.` : 'Your seats are held for you.'}</Text>
          </View>

          <Card edge="gold" style={{ gap: space[4] }}>
            <View style={styles.tabs} accessibilityRole="tablist">
              {(
                [
                  ['guest', 'GUEST LOGIN'],
                  ['login', 'REGISTERED USER'],
                ] as const
              ).map(([key, label]) => {
                const on = tab === key || (tab === 'forgot' && key === 'login')
                return (
                  <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => switchTo(key)} style={[styles.tab, on && styles.tabOn]}>
                    <Text style={[styles.tabText, on && { color: colors.onGold }]}>{label}</Text>
                  </Pressable>
                )
              })}
            </View>

            {tab === 'guest' ? (
              <>
                <Text style={styles.lead}>Book without signing in. Just tell us who the tickets are for.</Text>
                <Field label="Name" value={f.name} onChangeText={(name) => set({ name })} icon={<UserRound size={18} color={colors.textMuted} />} placeholder="Your full name" autoCapitalize="words" error={errors.name} />
                <Field label="Email" value={f.email} onChangeText={(email) => set({ email })} icon={<Mail size={18} color={colors.textMuted} />} placeholder="you@example.com" keyboardType="email-address" error={errors.email} />
                <Field label="Mobile number" value={f.mobile} onChangeText={(mobile) => set({ mobile })} icon={<Phone size={18} color={colors.textMuted} />} placeholder="Digits only" keyboardType="phone-pad" maxLength={10} error={errors.mobile} onSubmit={() => void submit()} />
                <View style={styles.info}>
                  <Info size={16} color={colors.cyan} />
                  <Text style={styles.infoText}>The cinema creates a SKY Cinemas account for this e-mail and sends the password to it, so you can see your tickets later.</Text>
                </View>
              </>
            ) : tab === 'login' ? (
              <>
                <Text style={styles.lead}>Sign in with your SKY Cinemas account.</Text>
                <Field label="Email" value={f.email} onChangeText={(email) => set({ email })} icon={<Mail size={18} color={colors.textMuted} />} placeholder="you@example.com" keyboardType="email-address" error={errors.email} />
                <Field label="Password" value={f.password} onChangeText={(password) => set({ password })} icon={<Lock size={18} color={colors.textMuted} />} placeholder="Your password" secure error={errors.password} onSubmit={() => void submit()} />
                <Pressable accessibilityRole="button" onPress={() => switchTo('forgot')} hitSlop={8}>
                  <Text style={styles.link}>Forgot password?</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.lead}>Enter your e-mail and the cinema system sends your password to it.</Text>
                <Field label="Email" value={f.email} onChangeText={(email) => set({ email })} icon={<Mail size={18} color={colors.textMuted} />} placeholder="you@example.com" keyboardType="email-address" error={errors.email} onSubmit={() => void submit()} />
                <Pressable accessibilityRole="button" onPress={() => switchTo('login')} hitSlop={8}>
                  <Text style={styles.link}>← Back to login</Text>
                </Pressable>
              </>
            )}

            {message ? (
              <Text style={[styles.message, message.tone === 'ok' ? styles.ok : styles.bad]} accessibilityLiveRegion="polite">
                {message.text}
              </Text>
            ) : null}
            <GoldButton label={cta} loading={busy} iconRight={<ArrowRight size={18} color={colors.onGold} />} onPress={() => void submit()} />
          </Card>
          <Text style={styles.foot}>New to SKY Cinemas? Continue as a guest, or create an account later from the profile menu.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  scroll: { padding: space[4], paddingBottom: space[8] * 2, gap: space[4] },
  held: { flexDirection: 'row', alignItems: 'center', gap: space[2], padding: space[3], borderRadius: radius.md, backgroundColor: 'rgba(95,224,176,0.1)', borderWidth: 1, borderColor: 'rgba(95,224,176,0.4)' },
  heldText: { ...type.small, color: colors.text, flex: 1, fontWeight: '700' },
  tabs: { flexDirection: 'row', padding: 3, borderRadius: radius.pill, backgroundColor: 'rgba(8,5,26,0.6)', borderWidth: 1, borderColor: colors.border },
  tab: { flex: 1, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.gold },
  tabText: { ...type.small, color: colors.textMuted, fontWeight: '800', letterSpacing: 0.4 },
  lead: { ...type.body, color: colors.textMuted },
  link: { ...type.body, color: colors.cyan, fontWeight: '700', textDecorationLine: 'underline' },
  info: { flexDirection: 'row', gap: space[2], padding: space[3], borderRadius: radius.md, backgroundColor: 'rgba(53,208,224,0.08)', borderWidth: 1, borderColor: colors.borderCyan },
  infoText: { ...type.small, color: colors.textMuted, flex: 1 },
  message: { ...type.small, textAlign: 'center', fontWeight: '700' },
  ok: { color: colors.seatSelected },
  bad: { color: colors.seatTaken },
  foot: { ...type.small, color: colors.textFaint, textAlign: 'center' },
})
