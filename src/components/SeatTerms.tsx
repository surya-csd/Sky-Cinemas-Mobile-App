import { Ban, Baby, Clock, ShieldAlert, Ticket, type LucideIcon } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'
import { Card } from '@/components/Card'
import { Text } from '@/components/Text'
import { colors, radius, space, type } from '@/theme'

/** The website's seat booking rules (content/copy.ts seatTerms), word for word. The family-area rule leads because it is the one that costs a ticket. */
const rules: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Ticket, title: 'Collect your tickets', text: 'Tickets can only be collected using your Booking Reference at the Kiosk or the Box Office in the theatre.' },
  { icon: Clock, title: 'Collect on time', text: "If you fail to collect the tickets you have reserved, the tickets amount won't be reimbursed." },
  { icon: Ban, title: 'All sales are final', text: 'All tickets sale are final and cancelations are not accepted.' },
  { icon: Baby, title: 'Everyone needs a ticket', text: 'Children of all ages need tickets for admission.' },
]

export function SeatTerms() {
  return (
    <Card edge="gold" style={{ gap: space[4] }}>
      <View>
        <Text style={styles.kicker}>BEFORE YOU BOOK</Text>
        <Text style={styles.title}>Seat Booking Terms</Text>
      </View>

      <View style={styles.alert}>
        <ShieldAlert size={22} color={colors.gold} />
        <View style={{ flex: 1 }}>
          <Text style={styles.alertTitle}>Family seating area</Text>
          <Text style={styles.alertText}>Bachelors are not allowed to be seated in the Families seating area and Cinema management has the right to cancel your ticket without refund.</Text>
        </View>
      </View>

      <View>
        {rules.map(({ icon: Icon, title, text }, index) => (
          <View key={title} style={[styles.item, index > 0 && styles.divider]}>
            <Icon size={18} color={colors.cyan} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{title}</Text>
              <Text style={styles.text}>{text}</Text>
            </View>
          </View>
        ))}
      </View>
      <Text style={styles.foot}>By ticking “I agree” below you accept these terms.</Text>
    </Card>
  )
}

const styles = StyleSheet.create({
  kicker: { ...type.tiny, color: colors.gold, letterSpacing: 2 },
  title: { ...type.heading, color: colors.text },
  alert: { flexDirection: 'row', gap: space[3], padding: space[3], borderRadius: radius.md, backgroundColor: 'rgba(234,175,30,0.1)', borderWidth: 1, borderColor: colors.borderGold },
  alertTitle: { ...type.body, color: colors.goldLight, fontWeight: '800' },
  alertText: { ...type.small, color: colors.text, marginTop: 2, lineHeight: 19 },
  item: { flexDirection: 'row', gap: space[3], paddingVertical: space[3] },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  itemTitle: { ...type.body, color: colors.text, fontWeight: '700' },
  text: { ...type.small, color: colors.textMuted, marginTop: 2, lineHeight: 19 },
  foot: { ...type.small, color: colors.textFaint, textAlign: 'center' },
})
