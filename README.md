# Core — Home Assistant mobile client

Expo + React Native + TypeScript + NativeWind. See `../core-app-flow-prompt.md` for the
full behavioral spec and `../design/` for the source screens; the implementation plan
this was built from is `phase 1` of a phased build — check in with whoever's driving
this before starting the next phase.

## Why you can't just use Expo Go

From phase 2 onward this app needs native capabilities Expo Go doesn't grant:
mDNS/Bonjour discovery of the HA server, and (later) local-network WebSocket access
under iOS's local-network privacy prompt. Both need entitlements declared in the
native project (`app.config.ts` → `ios.infoPlist` already has `NSBonjourServices` /
`NSLocalNetworkUsageDescription`), which only exist once you've prebuilt a real native
project. **Use a custom dev client, not Expo Go, from here on:**

```sh
npm install
npx expo prebuild        # generates ios/ and android/ from app.config.ts — safe to rerun
npx expo run:android     # or: npx expo run:ios (macOS only)
```

`npm run start` still works for fast-refresh iteration once the dev client is installed
on your device/emulator — just don't scan the QR code with the plain Expo Go app.

## OAuth setup (needed before phase 2's sign-in works)

See `oauth-redirect/README.md`. Short version: deploy `oauth-redirect/index.html`
somewhere public (GitHub Pages is enough), then paste that URL into
`src/lib/ha/authConfig.ts`.

## Project layout

```
src/
  app/            Expo Router routes (file-based). (auth)/ and (tabs)/ are route
                  groups — the parens don't appear in the URL.
  components/     Shared UI components.
  lib/
    ui/           Design tokens (tokens.ts), font loading (fonts.ts), Icon wrapper
                  (icons.tsx) — the Material Symbols → Expo vector-icons name map.
    ha/           Home Assistant integration: WebSocket client, config API,
                  auth. Stubs today; filled in starting phase 2.
```

`tailwind.config.js` is ported token-for-token from `design/kinetic_grid/DESIGN.md`
(cross-checked against every screen's embedded config in `design/*/code.html`), so
screen markup can reuse the same class names as the design export directly —
`bg-surface-container`, `text-on-surface-variant`, `font-label-caps`, etc.

## Commands

```sh
npm run typecheck   # tsc --noEmit
npm run start       # Metro, for use with the dev client built above
```
