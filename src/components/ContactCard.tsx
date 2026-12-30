import { Clock, Mail, MapPin, Navigation, Phone, Printer, type LucideIcon } from 'lucide-react-native'
import { Image, Linking, Pressable, StyleSheet, View } from 'react-native'
import LinearGradient from 'react-native-linear-gradient'
import { WebView } from 'react-native-webview'
import type { ContactInfo } from '@/api/contact'
import { env } from '@/config/env'
import { Card } from '@/components/Card'
import { GoldButton } from '@/components/GoldButton'
import { Text } from '@/components/Text'
import { colors, radius, space, type } from '@/theme'

const building = require('@/assets/sky-building.webp')
const logo = require('@/assets/sky-logo.png')

const open = (url: string) => void Linking.openURL(url)

function Row({ Icon, label, value, onPress, last }: { Icon: LucideIcon; label: string; value: string; onPress?: () => void; last?: boolean }) {
  return (
    <Pressable accessibilityRole={onPress ? 'link' : 'text'} accessibilityLabel={`${label}, ${value}`} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.row, !last && styles.rowLine, pressed && { opacity: 0.7 }]}>
      <View style={styles.rowIcon}>
        <Icon size={18} color={colors.cyan} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label.toUpperCase()}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </Pressable>
  )
}

/** The Contact Us card: the building and logo, every contact line, a live map and the two actions people actually need. */
export function ContactCard({ info }: { info: ContactInfo }) {
  const mapsPage = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`SKY Cinemas ${info.address}`)}`
  const embed = `https://www.google.com/maps?q=${encodeURIComponent(`SKY Cinemas Dalal Complex Salmiya Kuwait`)}&z=16&output=embed`
  const [street] = info.address.replace(/^Dalal Complex,\s*/i, '').split(/\.\s*P\.?O/i)
  return (
    <Card edge="gold" tone="primary" style={styles.card}>
      <View style={styles.hero}>
        <Image source={building} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
        <LinearGradient colors={['rgba(8,5,26,0.15)', 'rgba(8,5,26,0.92)']} style={StyleSheet.absoluteFill} />
        <View style={styles.heroText}>
          <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityLabel="SKY Cinemas" />
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>DALAL COMPLEX</Text>
            <Text style={styles.heroSub} numberOfLines={2}>
              {street?.trim()}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <Row Icon={Phone} label="Telephone" value={info.phone} onPress={() => open(info.phoneLink)} />
        {info.fax ? <Row Icon={Printer} label="Fax" value={info.fax} /> : null}
        <Row Icon={Mail} label="Email" value={info.email} onPress={() => open(`mailto:${info.email}`)} />
        {info.hours ? <Row Icon={Clock} label="Working hours" value={info.hours} /> : null}
        <Row Icon={MapPin} label="Visit us" value={info.address} onPress={() => open(mapsPage)} last />
      </View>

      <View style={styles.mapFrame}>
        <WebView source={{ html: `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#0e0a24}iframe{border:0;width:100%;height:100%}</style></head><body><iframe src="${embed}" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></body></html>`, baseUrl: env.siteOrigin }} style={styles.map} originWhitelist={['*']} javaScriptEnabled domStorageEnabled scrollEnabled={false} pointerEvents="none" mixedContentMode="never" allowFileAccess={false} setSupportMultipleWindows={false} />
        <Pressable accessibilityRole="link" accessibilityLabel="Open the map in Google Maps" onPress={() => open(mapsPage)} style={StyleSheet.absoluteFill} />
      </View>

      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Call the box office" onPress={() => open(info.phoneLink)} style={({ pressed }) => [styles.callBtn, pressed && { opacity: 0.75 }]}>
          <Phone size={16} color={colors.cyan} />
          <Text style={styles.callText}>Call</Text>
        </Pressable>
        <GoldButton label="Directions" size="sm" icon={<Navigation size={16} color={colors.onGold} />} onPress={() => open(mapsPage)} style={{ flex: 1.4 }} />
      </View>
    </Card>
  )
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  hero: { height: 170, justifyContent: 'flex-end', overflow: 'hidden' },
  heroText: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4] },
  logo: { width: 84, height: 40 },
  heroTitle: { ...type.subheading, color: colors.text, letterSpacing: 1.5 },
  heroSub: { ...type.tiny, color: colors.goldLight, marginTop: 2 },
  body: { paddingHorizontal: space[4], paddingTop: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3] },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(53,208,224,0.1)', borderWidth: 1, borderColor: colors.borderCyan },
  rowLabel: { ...type.tiny, color: colors.gold, letterSpacing: 1.4 },
  rowValue: { ...type.body, color: colors.text, marginTop: 2 },
  mapFrame: { height: 170, marginHorizontal: space[4], marginTop: space[2], borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: '#0e0a24' },
  map: { flex: 1, backgroundColor: '#0e0a24' },
  actions: { flexDirection: 'row', gap: space[3], padding: space[4] },
  callBtn: { flex: 1, height: 44, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: colors.borderCyan, backgroundColor: 'rgba(53,208,224,0.08)' },
  callText: { ...type.body, color: colors.cyan, fontWeight: '800' },
})
