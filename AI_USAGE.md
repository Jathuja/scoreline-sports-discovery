# AI Usage Disclosure

**Project**: Scoreline – Sports Discovery App  
**Module**: IN3210 Mobile Applications Development – Assignment 2  
**Student Index Number**: 234089P

---

## Overview

This document discloses how AI assistance was used during development of Scoreline in accordance with the module policy. Every AI suggestion was reviewed, modified where needed, and verified via automated tests and live emulator runs.

---

## AI Tools Used

| Tool | Purpose |
|------|---------|
| **Google Antigravity** | Scaffolding assistance, TypeScript/Redux patterns, Jest test setup, debugging support |

---

## Examples of AI Usage & Human Corrections

### 1. Project Scaffolding and Feature-Based Folder Structure

**What AI helped with**: Suggested a standard React Native feature-based structure separating `features/` from shared `components/`, `store/`, `navigation/`, `services/`, and `theme/`.

**Adjustment I made**: Placed API clients separately under `src/api/` (`authApi.ts`, `sportsApi.ts`), kept `src/features/details/components/DetailsShared.tsx` co-located with detail screens, and moved domain slices (`authSlice`, `discoverySlice`, `favouritesSlice`) into their respective feature directories while keeping `appSlice` in `src/store/slices/`.

---

### 2. Redux Auth Thunks & Secure Token Storage

**What AI helped with**: Generated an initial `createAsyncThunk` outline for `loginThunk` returning DummyJSON API data directly into Redux state.

**Problem identified**: The generated thunk kept tokens only in Redux in-memory state, which would lose sessions on restart and violate the secure storage requirement.

**Correction implemented** (`src/features/auth/slices/authSlice.ts` & `src/services/keychain.ts`): Updated `loginThunk` to persist `accessToken` and `refreshToken` via `saveAuthTokens()` (wrapping `Keychain.setGenericPassword`), implemented `restoreSessionThunk` to restore sessions via `getAuthTokens()` and `getCurrentUserApi()`, and added `clearAuthTokens()` on `logoutThunk`.

---

### 3. TheSportsDB API Key & Rate-Limit Handling

**What AI helped with**: Initial endpoint overview for TheSportsDB search and lookup endpoints.

**Problem identified**: The AI example referenced legacy key `3`, which failed with HTTP `403` on certain endpoints during live Android testing.

**Correction implemented** (`src/config/env.ts` & `.env.example`): Switched `API_BASE_URL` to `https://www.thesportsdb.com/api/v1/json/123` and added fallback filtering in `searchLeaguesApi` (`/all_leagues.php`) when `/search_all_leagues.php` returns empty.

---

### 4. Deep Link Configuration & Logged-Out Deferred Navigation

**What AI helped with**: Generated an initial flat `linking` snippet mapping `TeamDetails: 'team/:teamId'`.

**Problems identified**:
1. Typed routes in `src/navigation/types.ts` use `id` (`team/:id`, `league/:id`, `player/:id`) and nest the bottom tabs inside `Main`.
2. Leaving React Navigation `linking` unconditionally enabled while `AuthNavigator` was active caused an unhandled `NAVIGATE` console error when a `scoreline://` link arrived while logged out, and dropped the destination after sign-in.

**Correction implemented** (`src/navigation/linking.ts` & `src/navigation/RootNavigator.tsx`): Corrected paths to `team/:id`, `league/:id`, and `player/:id`, added `parseDeepLinkUrl()`, disabled React Navigation's `linking` prop while logged out, and queued incoming logged-out URLs in `RootNavigator` until authentication completes.

---

### 5. Cold-Start Favourites Hydration Protection

**What AI helped with**: Initial `toggleFavouriteThunk` snippet reading directly from Redux `state.favourites.items`.

**Problem identified**: Because `FavouritesScreen` only loaded stored items when that tab focused, opening a detail screen via Home Quick Jump or a deep link after a cold restart left `state.favourites.items` empty (`isLoaded === false`), risking overwriting previously saved favourites in `AsyncStorage`.

**Correction implemented** (`src/features/favourites/slices/favouritesSlice.ts` & `src/navigation/RootNavigator.tsx`): Dispatched `loadFavouritesThunk()` upon authentication in `RootNavigator` and added `resolveCurrentItems()` in `favouritesSlice.ts` to hydrate persisted favourites before adding/removing/toggling if `!isLoaded`.

---

### 6. Dark Mode ThemeContext & Safe Test Fallback

**What AI helped with**: Basic `ThemeContext` provider pattern.

**Problem identified**: Isolated component tests rendered outside `ThemeProvider` failed with `undefined` theme access.

**Correction implemented** (`src/theme/ThemeContext.tsx`): Provided `lightTheme` as the context default and fallback in `useAppTheme()` while driving runtime theme updates from `appSlice` (`@scoreline/theme`).

---

## Ethical Statement

All code, tests, architectural choices, and fixes were reviewed, tested locally (`npm run lint`, `npm run typecheck`, `npm test`), verified in Docker, and validated on the Android emulator.

---

*AI_USAGE.md | 234089P | IN3210 Assignment 2 | Scoreline Sports Discovery App*
