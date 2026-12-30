import type { NavigatorScreenParams } from '@react-navigation/native'

export type TabParamList = {
  Home: undefined
  MyBookings: undefined
  Showtimes: undefined
  More: undefined
}

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined
  MovieDetails: { movieId: string; date?: string; sessionId?: string }
  InstantBooking: undefined
  Trailer: { movieId: string; title: string; trailerId: string | null }
  Auth: { mode?: 'login' | 'register' | 'forgot' } | undefined
  Account: undefined
  EditProfile: undefined
  ChangePassword: undefined
  MovieCard: undefined
  BookingLogin: { url: string; heldAt: number; title: string; seats?: string }
  Checkout: { url: string; heldAt: number; title: string }
  BookingResult: { status: 'confirmed' | 'payment_failed' | 'booking_failed' | 'cancelled' | 'expired'; id?: string; title?: string }
  Legal: { kind: 'terms' | 'privacy' }
  Seats: { sessionId: string; movieId: string; date: string; categoryId?: string; vip?: boolean }
}

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
