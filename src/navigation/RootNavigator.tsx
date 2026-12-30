import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { Clock, House, Menu, Ticket } from 'lucide-react-native'
import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HomeScreen } from '@/screens/HomeScreen'
import { InstantBookingScreen } from '@/screens/InstantBookingScreen'
import { MoreScreen } from '@/screens/MoreScreen'
import { MovieDetailsScreen } from '@/screens/MovieDetailsScreen'
import { MyBookingsScreen } from '@/screens/MyBookingsScreen'
import { TrailerScreen } from '@/screens/TrailerScreen'
import { AuthScreen } from '@/screens/AuthScreen'
import { AccountScreen } from '@/screens/AccountScreen'
import { ChangePasswordScreen, EditProfileScreen, MovieCardScreen } from '@/screens/AccountEditScreens'
import { CheckoutScreen } from '@/screens/CheckoutScreen'
import { BookingLoginScreen } from '@/screens/BookingLoginScreen'
import { BookingResultScreen } from '@/screens/BookingResultScreen'
import { LegalModal } from '@/screens/LegalModal'
import { SeatsScreen } from '@/screens/SeatsScreen'
import { ShowtimesScreen } from '@/screens/ShowtimesScreen'
import { colors, radius, space, type } from '@/theme'
import type { RootStackParamList, TabParamList } from './types'

const Tab = createBottomTabNavigator<TabParamList>()
const Stack = createNativeStackNavigator<RootStackParamList>()

const tabs = {
  Home: { label: 'Home', Icon: House },
  MyBookings: { label: 'My Bookings', Icon: Ticket },
  Showtimes: { label: 'Showtimes', Icon: Clock },
  More: { label: 'More', Icon: Menu },
} as const

/** Four tabs as in the design: the active one is a cyan label with a slight zoom, no box. */
function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space[2]) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index
        const { label, Icon } = tabs[route.name as keyof typeof tabs]
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: focused }}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name)
            }}
            style={styles.tab}
          >
            <View style={[styles.pill, focused && styles.pillOn]}>
              <Icon size={21} color={focused ? colors.cyan : colors.textMuted} />
              <Text style={[styles.label, focused && { color: colors.cyan, fontWeight: '800' }]} numberOfLines={1}>
                {label}
              </Text>
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

function Tabs() {
  return (
    <Tab.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="MyBookings" component={MyBookingsScreen} />
      <Tab.Screen name="Showtimes" component={ShowtimesScreen} />
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  )
}

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.bgDeep } }}>
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="MovieDetails" component={MovieDetailsScreen} />
      <Stack.Screen name="InstantBooking" component={InstantBookingScreen} />
      <Stack.Screen name="Seats" component={SeatsScreen} />
      <Stack.Screen name="Auth" component={AuthScreen} />
      <Stack.Screen name="Account" component={AccountScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="MovieCard" component={MovieCardScreen} />
      <Stack.Screen name="BookingLogin" component={BookingLoginScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="BookingResult" component={BookingResultScreen} options={{ gestureEnabled: false, animation: 'fade' }} />
      <Stack.Screen name="Trailer" component={TrailerScreen} options={{ animation: 'fade', contentStyle: { backgroundColor: '#07041a' } }} />
      <Stack.Screen name="Legal" component={LegalModal} options={{ presentation: 'transparentModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: 'transparent' } }} />
    </Stack.Navigator>
  )
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: 'rgba(11,9,26,0.97)', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space[2], paddingHorizontal: space[2] },
  tab: { flex: 1, alignItems: 'center' },
  pill: { alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 52, minWidth: 74, paddingHorizontal: space[3], borderRadius: radius.xl },
  pillOn: { transform: [{ scale: 1.1 }] },
  label: { ...type.tiny, color: colors.textMuted },
})
