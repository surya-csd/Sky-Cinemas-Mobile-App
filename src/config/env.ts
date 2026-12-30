/**
 * The ONE place that decides which server the app talks to. Values here are public: a mobile bundle can be unpacked, so nothing
 * secret may ever be added (no Vista token, no gateway key). Those stay on the existing server.
 *
 * Development and production currently point at the same live SKY Cinemas service, because no separate test service exists
 * (see docs/MOBILE_ARCHITECTURE.md). Every call the app makes in this phase is read-only.
 */
type AppEnv = 'development' | 'production'

interface Environment {
  name: AppEnv
  /** Origin of the existing website, which also serves the poster files. */
  siteOrigin: string
  /** The existing ASMX service the old SKY mobile apps and kiosk use. */
  wsBaseUrl: string
  /** The read-only seat-plan service deployed next to it. */
  seatPlanService: string
  /** Vista cinema code of the single SKY Cinemas site (legacy `defaultcinemacode`). */
  cinemaId: string
}

const live = 'https://www.skycinemaskw.com'
const base = (name: AppEnv): Environment => ({
  name,
  siteOrigin: live,
  wsBaseUrl: `${live}/WSVistaWebClientJSON/DataServiceJson.asmx`,
  seatPlanService: `${live}/WSVistaWebClientJSON/SeatPlan.asmx`,
  cinemaId: '0000000001',
})

export const env: Environment = base(__DEV__ ? 'development' : 'production')

/**
 * Switches for operations that change something in Vista (hold seats, pay, cancel). They stay OFF until the client approves a
 * safe test procedure; with them off, the booking screens stop at the seat map and say so.
 */
export const features = {
  liveBooking: true,
} as const
