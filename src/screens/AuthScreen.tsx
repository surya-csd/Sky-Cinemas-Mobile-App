import { useQueryClient } from '@tanstack/react-query'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Lock, Mail, Phone, ShieldCheck, UserRound } from 'lucide-react-native'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { forgotPassword, register, signIn } from '@/api/account'
import { hasErrors, passwordRule, validateLogin, validateRegister, type RegisterField } from '@/api/validation'
import { Card } from '@/components/Card'
import { Field } from '@/components/Field'
import { GoldButton } from '@/components/GoldButton'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { Text } from '@/components/Text'
import type { RootStackParamList } from '@/navigation/types'
import { colors, radius, space, type } from '@/theme'

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>
type Mode = 'login' | 'register' | 'forgot'

const copy = {
  login: { title: 'Login', sub: 'Welcome back', heading: 'Welcome Back', text: 'Sign in to see your bookings and your SKY Movie Card.', cta: 'Login' },
  register: { title: 'Create Account', sub: 'Join SKY Cinemas', heading: 'Create your account', text: 'One account for bookings, tickets and your SKY Movie Card.', cta: 'Create Account' },
  forgot: { title: 'Forgot Password', sub: 'We will e-mail it to you', heading: 'Forgot password?', text: 'Enter your e-mail and the cinema system sends your password to it.', cta: 'Send e-mail' },
} as const

export function AuthScreen({ navigation, route }: Props) {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<Mode>(route.params?.mode ?? 'login')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null)
  const [tried, setTried] = useState(false)
  const [f, setF] = useState({ name: '', email: '', mobile: '', password: '', confirm: '', terms: false })
  const set = (patch: Partial<typeof f>) => setF((v) => ({ ...v, ...patch }))
  const c = copy[mode]

  const errors: Partial<Record<RegisterField, string>> = !tried ? {} : mode === 'login' ? validateLogin(f) : mode === 'register' ? validateRegister(f) : validateLogin({ email: f.email, password: 'x' })

  const switchTo = (next: Mode) => {
    setMode(next)
    setMessage(null)
    setTried(false)
  }

  const submit = async () => {
    setTried(true)
    setMessage(null)
    if (busy) return
    const found = mode === 'login' ? validateLogin(f) : mode === 'register' ? validateRegister(f) : validateLogin({ email: f.email, password: 'x' })
    if (hasErrors(found)) return
    setBusy(true)
    try {
      if (mode === 'forgot') {
        const r = await forgotPassword(f.email)
        setMessage({ tone: r.ok ? 'ok' : 'error', text: r.message })
        return
      }
      const r = mode === 'login' ? await signIn(f) : await register(f)
      if (r.ok) {
        await queryClient.invalidateQueries({ queryKey: ['session'] })
        navigation.goBack()
      } else setMessage({ tone: 'error', text: r.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen>
      <ScreenHeader title={c.title} subtitle={c.sub} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={styles.badge}>
              <ShieldCheck size={26} color={colors.gold} />
            </View>
            <Text style={styles.h1}>{c.heading}</Text>
            <Text style={styles.p}>{c.text}</Text>
          </View>

          <Card edge="gold" style={{ gap: space[4] }}>
            {message ? (
              <View style={[styles.alert, message.tone === 'ok' ? styles.alertOk : styles.alertBad]} accessibilityRole="alert">
                <Text style={styles.alertText}>{message.text}</Text>
              </View>
            ) : null}

            {mode === 'register' ? <Field label="Full name" value={f.name} onChangeText={(v) => set({ name: v })} icon={<UserRound size={18} color={colors.textMuted} />} placeholder="Your name" autoCapitalize="words" error={errors.name} /> : null}
            <Field label="Email" value={f.email} onChangeText={(v) => set({ email: v })} icon={<Mail size={18} color={colors.textMuted} />} placeholder="you@example.com" keyboardType="email-address" error={errors.email} />
            {mode === 'register' ? <Field label="Mobile" value={f.mobile} onChangeText={(v) => set({ mobile: v })} icon={<Phone size={18} color={colors.textMuted} />} placeholder="Digits only" keyboardType="number-pad" maxLength={10} error={errors.mobile} /> : null}
            {mode !== 'forgot' ? (
              <Field label={mode === 'register' ? 'Create password' : 'Password'} value={f.password} onChangeText={(v) => set({ password: v })} icon={<Lock size={18} color={colors.textMuted} />} secure maxLength={mode === 'register' ? 8 : undefined} error={errors.password} hint={mode === 'register' ? passwordRule : undefined} onSubmit={mode === 'login' ? () => void submit() : undefined} />
            ) : null}
            {mode === 'register' ? <Field label="Confirm password" value={f.confirm} onChangeText={(v) => set({ confirm: v })} icon={<Lock size={18} color={colors.textMuted} />} secure maxLength={8} error={errors.confirm} /> : null}

            {mode === 'register' ? (
              <View style={{ gap: 6 }}>
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: f.terms }} onPress={() => set({ terms: !f.terms })} style={styles.termsRow}>
                  <View style={[styles.box, f.terms && styles.boxOn]}>{f.terms ? <Text style={styles.tick}>✓</Text> : null}</View>
                  <Text style={styles.termsText}>
                    I agree to the{' '}
                    <Text style={styles.link} onPress={() => navigation.navigate('Legal', { kind: 'terms' })}>
                      Terms & Conditions
                    </Text>
                  </Text>
                </Pressable>
                {errors.terms ? <Text style={styles.err}>{errors.terms}</Text> : null}
              </View>
            ) : null}

            <GoldButton label={c.cta} loading={busy} onPress={() => void submit()} />

            {mode === 'login' ? (
              <Pressable accessibilityRole="button" onPress={() => switchTo('forgot')} hitSlop={8}>
                <Text style={[styles.link, styles.center]}>Forgot password?</Text>
              </Pressable>
            ) : null}
          </Card>

          <View style={styles.switchRow}>
            <Text style={styles.p}>{mode === 'register' ? 'Already have an account?' : mode === 'forgot' ? 'Remembered it?' : 'New to SKY Cinemas?'}</Text>
            <Pressable accessibilityRole="button" onPress={() => switchTo(mode === 'login' ? 'register' : 'login')} hitSlop={8}>
              <Text style={styles.link}>{mode === 'login' ? 'Create an account' : 'Login'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  scroll: { padding: space[4], paddingBottom: space[8] * 2, gap: space[4] },
  hero: { alignItems: 'center', gap: space[2], paddingVertical: space[2] },
  badge: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(234,175,30,0.12)', borderWidth: 1, borderColor: colors.borderGold },
  h1: { ...type.title, color: colors.text, textAlign: 'center' },
  p: { ...type.body, color: colors.textMuted, textAlign: 'center' },
  alert: { padding: space[3], borderRadius: radius.md, borderWidth: 1 },
  alertBad: { backgroundColor: 'rgba(255,143,122,0.12)', borderColor: colors.coral },
  alertOk: { backgroundColor: 'rgba(95,224,176,0.12)', borderColor: colors.mint },
  alertText: { ...type.body, color: colors.text },
  termsRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  tick: { color: colors.onGold, fontWeight: '800', fontSize: 13 },
  termsText: { ...type.body, color: colors.text, flex: 1 },
  err: { ...type.small, color: colors.coral },
  link: { ...type.body, color: colors.cyan, fontWeight: '800' },
  center: { textAlign: 'center' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space[2] },
})
