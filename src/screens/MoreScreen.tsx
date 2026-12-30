import { useQuery } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import { ChevronRight, FileText, ShieldCheck, UserRound } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { ScrollView } from '@/components/BgScrollView'
import { Text } from '@/components/Text'
import { Card } from '@/components/Card'
import { ContactCard } from '@/components/ContactCard'
import { GoldButton } from '@/components/GoldButton'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { accountStateQuery, contactQuery } from '@/api/queries'
import { colors, radius, space, type } from '@/theme'

function Row({ icon, label, value, onPress }: { icon: ReactNode; label: string; value?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={styles.rowIcon}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      </View>
      <ChevronRight size={16} color={colors.textFaint} />
    </Pressable>
  )
}

export function MoreScreen() {
  const nav = useNavigation()
  const me = useQuery(accountStateQuery).data
  const contact = useQuery(contactQuery).data
  return (
    <Screen>
      <ScreenHeader root title="More" subtitle="Account & preferences" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => me && nav.navigate('Account')} accessibilityRole="button"><Card edge="gold" style={styles.account}>
          <View style={styles.avatar}>
            <UserRound size={24} color={colors.onGold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{me ? me.name || 'My Account' : 'Welcome to SKY Cinemas'}</Text>
            <Text style={styles.sub}>{me ? me.email : 'Login to see your bookings and SKY Movie Card.'}</Text>
          </View>
        </Card></Pressable>
        {me ? null : (
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            <GoldButton label="Login" onPress={() => nav.navigate('Auth', { mode: 'login' })} style={{ flex: 1 }} />
            <GoldButton label="Sign up" onPress={() => nav.navigate('Auth', { mode: 'register' })} style={{ flex: 1 }} />
          </View>
        )}

        {contact ? (
          <>
            <Text style={styles.section}>CONTACT US</Text>
            <ContactCard info={contact} />
          </>
        ) : null}

        <Text style={styles.section}>OTHER OPTIONS</Text>
        <Card style={styles.list}>
          <Row icon={<FileText size={18} color={colors.cyan} />} label="Terms & Conditions" onPress={() => nav.navigate('Legal', { kind: 'terms' })} />
          <Row icon={<ShieldCheck size={18} color={colors.cyan} />} label="Privacy Policy" onPress={() => nav.navigate('Legal', { kind: 'privacy' })} />
        </Card>
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  scroll: { padding: space[4], paddingBottom: space[8] * 2, gap: space[3] },
  account: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  avatar: { width: 52, height: 52, borderRadius: radius.pill, backgroundColor: colors.goldLight, alignItems: 'center', justifyContent: 'center' },
  name: { ...type.subheading, color: colors.text },
  sub: { ...type.small, color: colors.textMuted },
  section: { ...type.label, color: colors.cyan, marginTop: space[2] },
  list: { padding: 0, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowIcon: { width: 36, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(53,208,224,0.1)' },
  rowLabel: { ...type.body, color: colors.text, fontWeight: '700' },
  rowValue: { ...type.small, color: colors.textMuted, marginTop: 1 },
})
