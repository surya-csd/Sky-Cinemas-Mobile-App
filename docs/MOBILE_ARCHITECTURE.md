# SKY Cinemas mobile: API audit and architecture

Written from the existing website project (`sky-cinemas-new/frontend`) and its docs. Nothing below was run against a booking, hold or payment.

## 1. What the app can reuse directly (verified from React Native)

| Need | Operation (existing ASMX, read-only) | Mobile status |
|---|---|---|
| Show dates | `GetMoviesShowDates` | Works. Parsed in `src/api/parsers.ts`. |
| Films and sessions of a day | `GetMovieShowtimeByDate` | Works. |
| VIP vs Standard | `GetSessionListShowTimes` (price group 0004 = VIP, 0002/0007 = Standard) | Works. |
| Coming soon (synopsis, cast, trailer id) | `GetMovieList_ByType` | Works. |
| Ticket categories | `GetCategory` | Works (this cinema returns Family and Bachelor). |
| Seat map | `SeatPlan.asmx` `GetSeatPlan` | Works (read-only; no Vista order opened). |
| Seat prices | `SeatPlan.asmx` `GetTicketPrices` | Works. |

Checked with `LIVE=1 npx jest liveApi`: dates, films, sessions with experience, categories, and a seat plan with prices all parse in the React Native stack.

Differences from the website that were handled:
- React Native has no `DOMParser`. XML is parsed with `fast-xml-parser` into a small tree (`src/api/xml.ts`); the parsers were ported, not rewritten.
- Poster URLs come back as `http://`. They are rewritten to `https://` (Android blocks cleartext by default).
- There is no browser CORS in a native app, so the website's "no credentials" workaround is not needed. CORS is not a security control; the service is still public and unauthenticated for these operations.

## 2. What the app cannot reuse as is

| Area | Why | What it needs |
|---|---|---|
| Booking entry, category POST, seat page, payment page | The website drives the legacy **ASP.NET MVC** site: server session cookie (`ASP.NET_SessionId`, HttpOnly), form POSTs, HTML pages that React reads back, redirects to `/error/sessionfail` when state is missing. | Either (a) a cookie-jar-aware native client that repeats the MVC sequence and parses HTML (fragile, needs an HTML parser), or (b) approved JSON endpoints on a trusted backend. Recommendation: (b). Needs approval. |
| Sign-in, register, My Account, bookings, transactions, Movie Card | Same MVC cookies (`loggedin`, `UDID`); the name is inside an encrypted cookie. | Same decision as above. No token-based login API exists today. |
| Hold seats | ASMX `BookSeat` creates a real Vista order and booking row. | Stays off (`features.liveBooking = false`) until a safe test procedure is approved. |
| Payment | KNET and CyberSource redirect from the MVC site; success is decided server-side after the bank callback. | Open the gateway page in a WebView / system browser from a server-created payment URL; confirm the result with the backend, never from the redirect. The legacy site already has `Payment*App` variants for the old apps; they need to be reviewed with the client. |
| Existing weaknesses | `docs/PRODUCTION_BLOCKERS.md` lists server-side issues (payment confirmation, forged callbacks, public services). They exist in the live system and affect any client. | Client / backend team decision. |

## 3. Architecture (as built)

```
sky-cinemas-mobile/
  App.tsx                       providers: SafeArea, React Query, Navigation
  src/
    api/                        ws.ts (one HTTP call), xml.ts, parsers.ts, queries.ts, seatPlan.ts, seatLayout/
    components/                 Screen, ScreenHeader, GoldButton, Chip, Poster, Skeleton, SeatMap, ShowtimePicker, ...
    config/env.ts               the one place for server addresses + feature switches
    lib/                        format.ts (cinema-local times, KWD), sessions.ts (VIP / late night)
    navigation/                 4 tabs (Home, My Bookings, Showtimes, More) + stack (Movie, Instant Booking, Seats)
    screens/                    one file per screen
    theme/                      colours, gradients, spacing, type (from website tokens + the supplied designs)
  __tests__/                    parsers / formatting; opt-in live smoke test
```

Rules followed: every movie, poster, showtime, category, seat and price comes from the live API; no mock data; UI labels are local; screens never build URLs.

## 4. Environments

`src/config/env.ts` selects `development` (Metro / debug builds) or `production` (release builds) from `__DEV__`. Both currently point at the live service because no separate test service exists. Nothing secret is stored in the app (a mobile bundle can be unpacked). Vista and gateway credentials must stay on the server. When a test service exists, change the two `base()` calls only.

## 5. Platform setup

- Node >= 22.11 (present: 22.18), React Native 0.89.1 (CLI, no Expo), React 19.3.
- Android: JDK 21 present; template needs compileSdk/buildTools 37 and NDK 28.2 (Gradle installs them; first build is long). Emulator `Pixel_4a` exists.
- iOS: configured by the template (`ios/`, Podfile) but **cannot be built on Windows**. A Mac with Xcode and `bundle exec pod install` is required; iOS is untested.

## 6. Open questions for the client

1. Approve a JSON booking/account interface on the backend, or approve driving the MVC site from the app?
2. A test cinema or test Vista environment for seat holds and payments?
3. Late Night rule (currently: starts before 06:00) and the Family / Bachelor naming.
4. Is the `SeatPlan.asmx` service the approved permanent seat source?
5. App identifiers (Android application ID, iOS bundle ID) and signing owners.
