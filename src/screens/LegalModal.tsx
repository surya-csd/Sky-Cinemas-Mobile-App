import { useQuery } from '@tanstack/react-query'
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native'
import { FileText, ShieldCheck, X } from 'lucide-react-native'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { messageOf } from '@/api/errors'
import { legalQuery } from '@/api/queries'
import { Skeleton } from '@/components/Skeleton'
import { ErrorState } from '@/components/States'
import type { RootStackParamList } from '@/navigation/types'
import { colors, radius, space, type } from '@/theme'

/** Terms & Conditions / Privacy Policy, loaded from the website's own page and shown inside the app as a sheet. */
export function LegalModal() {
  const nav = useNavigation()
  const insets = useSafeAreaInsets()
  const { params } = useRoute<RouteProp<RootStackParamList, 'Legal'>>()
  const legal = useQuery(legalQuery)
  const isTerms = params.kind === 'terms'
  const Icon = isTerms ? FileText : ShieldCheck
  const items = isTerms ? legal.data?.terms : legal.data?.privacy

  return (
    <View style={styles.root}>
      {/* The tinted area above the sheet closes it. */}
      <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={() => nav.goBack()} />
      <View style={[styles.sheet, { height: '75%', paddingBottom: Math.max(insets.bottom, space[4]) }]}>
        <View style={styles.grab} />
        <View style={styles.head}>
          <View style={styles.titleRow}>
            <View style={styles.icon}>
              <Icon size={18} color={colors.gold} />
            </View>
            <Text style={styles.title}>{isTerms ? 'Terms & Conditions' : 'Privacy Policy'}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} onPress={() => nav.goBack()} style={styles.close}>
            <X size={18} color={colors.text} />
          </Pressable>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          {legal.isPending ? (
            <View style={{ gap: space[3] }}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} width="100%" height={54} />
              ))}
            </View>
          ) : legal.isError ? (
            <ErrorState message={messageOf(legal.error)} onRetry={() => void legal.refetch()} />
          ) : (
            (items ?? []).map((line, i) => (
              <View key={i} style={styles.item}>
                {isTerms ? (
                  <View style={styles.num}>
                    <Text style={styles.numText}>{i + 1}</Text>
                  </View>
                ) : null}
                <Text style={styles.text}>{line}</Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(5,3,16,0.6)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderWidth: 1, borderBottomWidth: 0, borderColor: colors.borderGold, paddingHorizontal: space[4], paddingTop: space[2] },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)', marginBottom: space[3] },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: space[3] },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], flex: 1 },
  icon: { width: 34, height: 34, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(234,175,30,0.12)', borderWidth: 1, borderColor: colors.borderGold },
  title: { ...type.heading, color: colors.text, flexShrink: 1 },
  close: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: colors.border },
  body: { gap: space[4], paddingVertical: space[2], paddingBottom: space[4] },
  item: { flexDirection: 'row', gap: space[3], alignItems: 'flex-start' },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(53,208,224,0.14)', borderWidth: 1, borderColor: colors.borderCyan },
  numText: { ...type.small, color: colors.cyan, fontWeight: '800' },
  text: { ...type.body, color: colors.text, flex: 1, fontSize: 16, lineHeight: 26 },
})
