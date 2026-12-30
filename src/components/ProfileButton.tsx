import { useQuery } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import { User } from 'lucide-react-native'
import { Pressable, StyleSheet } from 'react-native'
import LinearGradient from 'react-native-linear-gradient'
import { accountStateQuery } from '@/api/queries'
import { Text } from '@/components/Text'
import { colors, gradients, radius } from '@/theme'

/** Round profile button: a person icon when signed out (opens Login), the first letters of first and last name on gold when signed in (opens Account). */
export function ProfileButton() {
  const nav = useNavigation()
  const me = useQuery(accountStateQuery).data
  const first = me?.profile.firstName || me?.name.split(' ')[0] || ''
  const last = me?.profile.lastName || me?.name.split(' ').slice(1).join(' ') || ''
  const initials = `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={me ? 'My account' : 'Login or sign up'}
      hitSlop={8}
      onPress={() => (me ? nav.navigate('Account') : nav.navigate('Auth', { mode: 'login' }))}
      style={({ pressed }) => [styles.btn, me ? styles.on : styles.off, pressed && { opacity: 0.7 }]}
    >
      {me ? (
        <>
          <LinearGradient colors={[...gradients.gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: radius.pill }]} />
          {initials ? <Text style={styles.text}>{initials}</Text> : <User size={18} color={colors.onGold} />}
        </>
      ) : (
        <User size={20} color={colors.cyan} />
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  btn: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  off: { backgroundColor: 'rgba(8,5,26,0.55)', borderWidth: 1, borderColor: colors.border },
  on: { borderWidth: 1, borderColor: 'rgba(255,240,190,0.5)' },
  text: { color: colors.onGold, fontWeight: '800', fontSize: 15 },
})
