# SKY Cinemas mobile (React Native CLI)

React Native 0.89 (bare CLI, **no Expo**), TypeScript, React Navigation, TanStack Query. Talks to the existing live SKY Cinemas services. See [docs/MOBILE_ARCHITECTURE.md](docs/MOBILE_ARCHITECTURE.md) for the API audit and what is still blocked on approvals.

## Run (Android, Windows)

```bash
npm install
npm start                 # Metro
npx react-native run-android
```

- Windows limits paths to 260 characters and the native build creates very long ones. Build from a short path, e.g. `subst R: "<full path to this folder>"` then work from `R:\`.
- First build downloads Android SDK 37, build-tools 37 and NDK 28.2 and takes a long time.
- Emulator used for checks: AVD `Pixel_4a`. Use `-PreactNativeArchitectures=x86_64` for an emulator-only debug build.

## iOS

The `ios/` project is generated but **has not been built**: it needs a Mac with Xcode, then `bundle install && bundle exec pod install` and `npx react-native run-ios`.

## Checks

```bash
npx tsc --noEmit
npx jest                      # parsers, formatting
LIVE=1 npx jest liveApi       # read-only smoke test against the live service
```

## Rules

- All film, showtime, category, seat and price data comes from the live API. No mock data.
- `src/config/env.ts` holds the server addresses and the `features.liveBooking` switch. It is off: seat holds and payments are real actions and stay disabled until a safe test procedure is approved.
- Never put a Vista token, gateway key or password in this app. A mobile bundle can be unpacked.
