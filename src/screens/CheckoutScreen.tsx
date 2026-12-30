import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useEffect, useRef, useState } from 'react'
import { Alert, BackHandler, StyleSheet, View } from 'react-native'
import { WebView, type WebViewNavigation } from 'react-native-webview'
import { releaseHold } from '@/api/booking'
import { resultIdOf, resultKindOf } from '@/api/bookingResult'
import { HoldBar, useHoldTimer } from '@/components/HoldBar'
import { Screen } from '@/components/Screen'
import { Skeleton } from '@/components/Skeleton'
import { Stepper } from '@/components/Stepper'
import { env } from '@/config/env'
import type { RootStackParamList } from '@/navigation/types'
import { space } from '@/theme'

type Props = NativeStackScreenProps<RootStackParamList, 'Checkout'>

/**
 * Payment, on the cinema's own booking pages inside the app (the website hands over to the same pages). The seats are held for about
 * 20 minutes; leaving releases them. When the cinema system finishes (confirmed, payment failed, booking failed) or the visitor cancels,
 * the page is not shown: the app opens its own result screen instead and the checkout is closed.
 */
export function CheckoutScreen({ route, navigation }: Props) {
  const { url, heldAt, title } = route.params
  const left = useHoldTimer(heldAt)
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(2)
  const web = useRef<WebView>(null)
  const done = useRef(false)

  const finish = (status: 'confirmed' | 'payment_failed' | 'booking_failed' | 'cancelled' | 'expired', id?: string) => {
    if (done.current) return
    done.current = true
    navigation.replace('BookingResult', { status, id, title })
  }

  const cancel = async () => {
    if (done.current) return
    done.current = true
    await releaseHold()
    navigation.replace('BookingResult', { status: 'cancelled', title })
  }

  const confirmLeave = () =>
    Alert.alert('Cancel this booking?', 'Your held seats will be released and you will need to choose them again.', [
      { text: 'Keep booking', style: 'cancel' },
      { text: 'Cancel booking', style: 'destructive', onPress: () => void cancel() },
    ])

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmLeave()
      return true
    })
    return () => sub.remove()
  })

  useEffect(() => {
    if (left <= 0 && !done.current) {
      done.current = true
      void releaseHold().finally(() => navigation.replace('BookingResult', { status: 'expired', title }))
    }
  }, [left, navigation, title])

  /** Returns true when the address is a booking result or the home page (the site's cancel), which the app handles itself. */
  const intercept = (address: string): boolean => {
    const kind = resultKindOf(address)
    if (kind) {
      finish(kind, resultIdOf(address) ?? undefined)
      return true
    }
    let path = ''
    try {
      path = new URL(address).pathname.toLowerCase().replace(/\/$/, '')
    } catch {
      return false
    }
    // The cinema's own error page (its answer to a cancelled or ended booking): the app shows its own screen instead of that page.
    if (path.startsWith('/error') && address.startsWith(env.siteOrigin)) {
      void releaseHold().finally(() => finish('expired'))
      return true
    }
    // The legacy CANCEL button and any return to the home page: the site cancels the order itself when it reaches home.
    if (path === '' && address.startsWith(env.siteOrigin)) {
      void cancel()
      return true
    }
    return false
  }

  const onNav = (s: WebViewNavigation) => {
    if (intercept(s.url)) return
    setStep(/payment/.test(s.url.toLowerCase()) ? 2 : 2)
  }

  return (
    <Screen>
      <HoldBar title={title} subtitle="Complete your payment" left={left} onClose={confirmLeave} />
      <Stepper current={step} />
      <View style={{ flex: 1 }}>
        <WebView
          ref={web}
          source={{ uri: url }}
          originWhitelist={['https://*']} mixedContentMode="never" allowFileAccess={false} setSupportMultipleWindows={false} cacheEnabled={false}
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          javaScriptEnabled
          domStorageEnabled
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onNavigationStateChange={onNav}
          onShouldStartLoadWithRequest={(r) => !intercept(r.url)}
          style={{ flex: 1, backgroundColor: '#0b0720' }}
        />
        {loading ? (
          <View style={styles.loading} pointerEvents="none">
            <Skeleton height={14} width="60%" />
            <Skeleton height={14} width="80%" />
            <Skeleton height={14} width="40%" />
          </View>
        ) : null}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  loading: { position: 'absolute', top: 0, left: 0, right: 0, padding: space[4], gap: space[3] },
})
