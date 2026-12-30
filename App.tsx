import { DarkTheme, NavigationContainer, type Theme } from '@react-navigation/native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { RootNavigator } from '@/navigation/RootNavigator'
import { colors } from '@/theme'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnReconnect: true, staleTime: 60_000 } },
})

const theme: Theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.bgDeep, card: colors.surface, text: colors.text, border: colors.border, primary: colors.gold } }

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer theme={theme}>
          <RootNavigator />
        </NavigationContainer>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
