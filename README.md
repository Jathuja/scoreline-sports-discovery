# Scoreline – Sports Discovery App

**IN3210 Mobile Applications Development – Assignment 2**  
**Student Index Number: 234089P**  
**Assigned Domain: Sports | Special Feature: Share & Deep Link**

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Technology Stack](#technology-stack)
4. [Architecture Overview](#architecture-overview)
5. [Navigation Architecture](#navigation-architecture)
6. [State Management](#state-management)
7. [Authentication](#authentication)
8. [API Integration](#api-integration)
9. [Share & Deep Link](#share--deep-link)
10. [UI/UX & Theming](#uiux--theming)
11. [Installation & Setup](#installation--setup)
12. [Running the App](#running-the-app)
13. [Docker](#docker)
14. [Testing](#testing)
15. [Folder Structure](#folder-structure)
16. [Screenshots](#screenshots)
17. [Key Decisions](#key-decisions)
18. [Assignment Compliance Checklist](#assignment-compliance-checklist)

---

## Project Overview

**Scoreline** is a React Native CLI sports discovery application built for the IN3210 Mobile Applications Development module. Users can register and sign in via DummyJSON, explore sports categories, search teams, leagues and players via **TheSportsDB** public API, inspect item details independently by ID, manage offline-persisted favourites, toggle remembered dark mode, and share or open sports items via `scoreline://` deep links.

---

## Features

| Feature | Description |
|---------|-------------|
| **Authentication** | Registration and login via DummyJSON (`src/api/authApi.ts`), input validation, hardware Keychain/Keystore token storage (`src/services/keychain.ts`), session restore, and sign-out clearing |
| **Sports Discovery** | Browse sports categories & leagues on Home (`HomeScreen.tsx`); debounced search across Teams, Leagues, and Players (`SearchScreen.tsx`) |
| **Detail Views** | Team (`TeamDetailsScreen.tsx`), League (`LeagueDetailsScreen.tsx`), and Player (`PlayerDetailsScreen.tsx`) screens loaded independently by ID, with loading, error+retry, and empty states |
| **Favourites** | Add/remove favourites with duplicate prevention, cold-start hydration in `RootNavigator.tsx`, and offline persistence in `AsyncStorage` (`@scoreline/favourites`) |
| **Share & Deep Link** | Native share sheet (`src/services/share.ts`) generating `scoreline://team/:id`, `scoreline://league/:id`, and `scoreline://player/:id` links; handles warm start, cold start, and deferred navigation after login |
| **Dark Mode (Bonus)** | Remembered light/dark theme toggle in `ProfileScreen.tsx`, backed by `ThemeContext.tsx`, `appSlice.ts`, and `AsyncStorage` (`@scoreline/theme`) |
| **Profile** | Displays authenticated user details, Keychain status, index number (`234089P`), theme switch, and sign-out |

---

## Technology Stack

| Category | Technology |
|----------|-----------|
| Framework | React Native CLI `0.76.6` (`react` `18.3.1`) |
| Language | TypeScript `5.0.4` |
| Navigation | React Navigation 7 (`@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`) |
| State Management | Redux Toolkit `2.5.0` (slices + `createAsyncThunk`) + `react-redux` |
| HTTP Client | Axios (`authApiClient` & `sportsApiClient`) |
| Authentication API | DummyJSON (`https://dummyjson.com`) |
| Sports API | TheSportsDB (`https://www.thesportsdb.com/api/v1/json/123`) |
| Secure Token Storage | `react-native-keychain` `11.0.0` (iOS Keychain / Android Keystore) |
| Local Persistence | `@react-native-async-storage/async-storage` `2.1.2` (favourites & theme mode) |
| Icons | `react-native-vector-icons/Feather` `10.2.0` |
| Testing | Jest `29.6.3` + `@testing-library/react-native` `12.8.1` |
| Linting & Types | ESLint `8.57.0` + Prettier `2.8.8` + `tsc --noEmit` |
| CI/CD | GitHub Actions (`.github/workflows/ci.yml`) |
| Containerisation | Docker (`node:22-alpine` in `Dockerfile` & `docker-compose.yml`) |

---

## Architecture Overview

Scoreline uses a **feature-based folder structure** under `src/features/`, paired with shared top-level infrastructure (`api/`, `components/`, `config/`, `navigation/`, `services/`, `store/`, `theme/`, `types/`, `utils/`).

```mermaid
graph TD
    A[App.tsx - Redux Provider & SafeAreaProvider] --> B[RootNavigator]
    B --> C{isAuthenticated?}
    C -->|false| D[AuthNavigator]
    C -->|true| E[MainNavigator]
    D --> F[LoginScreen]
    D --> G[RegisterScreen]
    E --> H[TabNavigator]
    H --> I[HomeScreen]
    H --> J[SearchScreen]
    H --> K[FavouritesScreen]
    H --> L[ProfileScreen]
    E --> M[TeamDetailsScreen]
    E --> N[LeagueDetailsScreen]
    E --> O[PlayerDetailsScreen]
```

---

## Navigation Architecture

Navigation is structured across four modules in `src/navigation/`:

1. **`RootNavigator.tsx`** – Dispatches `loadThemeThunk()` and `restoreSessionThunk()` on startup, hydrates `loadFavouritesThunk()` once authenticated, switches between `AuthNavigator` and `MainNavigator`, and defers incoming deep links while logged out until authentication succeeds.
2. **`AuthNavigator.tsx`** – Native stack containing `Login` and `Register`.
3. **`MainNavigator.tsx`** – Native stack hosting `Main` (`TabNavigator`) plus detail routes `TeamDetails`, `LeagueDetails`, and `PlayerDetails`, each typed to receive `{ id: string; name?: string }` rather than full entity objects (`src/navigation/types.ts`).
4. **`TabNavigator.tsx`** – Four bottom tabs with Feather icons: `HomeTab` (`Discover`), `SearchTab` (`Search`), `FavouritesTab` (`Favourites`), and `ProfileTab` (`Profile`).

**Deep linking** (`src/navigation/linking.ts`) configures:

```
scoreline://team/:id
scoreline://league/:id
scoreline://player/:id
https://scoreline.app/team/:id
https://scoreline.app/league/:id
https://scoreline.app/player/:id
```

Custom URL scheme handling is configured natively in [AndroidManifest.xml](android/app/src/main/AndroidManifest.xml) (`<data android:scheme="scoreline" />`) and [Info.plist](ios/ScorelineApp/Info.plist) (`CFBundleURLSchemes` = `scoreline`).

---

## State Management

Redux Toolkit (`src/store/index.ts`, `src/store/rootReducer.ts`) manages four domain slices:

### 1. `appSlice` (`src/store/slices/appSlice.ts`)
- State: `isInitialized`, `themeMode` (`'light' | 'dark' | 'system'`), `isOnline`.
- Thunks: `loadThemeThunk`, `saveThemeModeThunk` (backed by `src/services/storage.ts`).

### 2. `authSlice` (`src/features/auth/slices/authSlice.ts`)
- State: `user`, `isAuthenticated`, `isLoading`, `error`, `isRestoringSession`.
- Thunks: `loginThunk`, `registerThunk`, `restoreSessionThunk`, `logoutThunk`.
- Tokens (`accessToken`, `refreshToken`, `username`) are persisted strictly via `src/services/keychain.ts` and cleared on logout via `clearAuthTokens()`.

### 3. `discoverySlice` (`src/features/discovery/slices/discoverySlice.ts`)
- State: `sports`, `searchTeams`, `searchLeagues`, `searchPlayers`, `selectedTeam`, `selectedLeague`, `selectedPlayer`, `leagueTeams`, `teamPlayers`, `isSearching`, `isLoadingDetails`, `searchError`, `detailsError`.
- Thunks: `searchTeamsThunk`, `searchLeaguesThunk`, `searchPlayersThunk`, `getTeamDetailsThunk`, `getLeagueDetailsThunk`, `getPlayerDetailsThunk`, `getAllSportsThunk`, `getLeagueTeamsThunk`, `getTeamPlayersThunk`.

### 4. `favouritesSlice` (`src/features/favourites/slices/favouritesSlice.ts`)
- State: `items: FavouriteItem[]`, `isLoaded`, `isLoading`, `error`.
- Thunks: `loadFavouritesThunk`, `saveFavouriteThunk`, `removeFavouriteThunk`, `toggleFavouriteThunk`.
- Actions: `addFavourite`, `removeFavourite`, `setFavourites`, `toggleFavourite`.
- Persists to `AsyncStorage` under `@scoreline/favourites` (`src/services/storage.ts`). If toggled before initial load completes, `resolveCurrentItems` hydrates stored items first so existing favourites are never overwritten.

---

## Authentication

Implemented in `src/api/authApi.ts`, `src/features/auth/slices/authSlice.ts`, `src/services/keychain.ts`, `LoginScreen.tsx`, and `RegisterScreen.tsx`:

- **Login**: `POST https://dummyjson.com/auth/login` (`loginApi`). Demo credentials (`emilys` / `emilyspass`) are supported with an offline fallback when DummyJSON is unreachable.
- **Registration**: `POST https://dummyjson.com/users/add` (`registerApi`), with client-side validation for required fields, username length, email format, and password length.
- **Session Restoration**: `restoreSessionThunk` reads tokens from `react-native-keychain` (`getAuthTokens()`) and validates via `GET /auth/me` (`getCurrentUserApi`), with offline fallback if cached credentials exist.
- **Logout**: `logoutThunk` invokes `clearAuthTokens()` (`Keychain.resetGenericPassword`) and resets Redux auth state.

---

## API Integration

Sports discovery uses `src/api/sportsApi.ts` (`sportsApiClient` pointing to `ENV.API_BASE_URL`, defaulting to `https://www.thesportsdb.com/api/v1/json/123`):

| Function | Endpoint | Purpose |
|---|---|---|
| `searchTeamsApi` | `/searchteams.php?t={query}` | Search teams by name |
| `searchLeaguesApi` | `/search_all_leagues.php?s={query}` (fallback `/all_leagues.php`) | Search leagues by sport or name |
| `searchPlayersApi` | `/searchplayers.php?p={query}` | Search players by name |
| `getTeamDetailsApi` | `/lookupteam.php?id={id}` | Fetch individual team details by ID |
| `getLeagueDetailsApi` | `/lookupleague.php?id={id}` | Fetch individual league details by ID |
| `getPlayerDetailsApi` | `/lookupplayer.php?id={id}` | Fetch individual player details by ID |
| `getAllSportsApi` | `/all_sports.php` | List sports categories on Home |
| `getLeagueTeamsApi` | `/lookup_all_teams.php?id={leagueId}` | List teams in a league |
| `getTeamPlayersApi` | `/lookup_all_players.php?id={teamId}` | List players in a team roster |

Every screen handles loading, error with retry, and empty states using `LoadingView`, `ErrorView`, and `EmptyStateView`.

---

## Share & Deep Link

### Sharing (`src/services/share.ts`)

`shareTeam(id, name)`, `shareLeague(id, name)`, and `sharePlayer(id, name)` invoke React Native's `Share.share(...)` with a deep link URL (`scoreline://team/${id}`, `scoreline://league/${id}`, `scoreline://player/${id}`).

### Receiving Deep Links (`src/navigation/linking.ts` & `src/navigation/RootNavigator.tsx`)

- **App already running (warm start)**: React Navigation's `linking` listener navigates directly to `TeamDetails`, `LeagueDetails`, or `PlayerDetails` with `{ id }`.
- **Cold start (authenticated)**: `RootNavigator` restores the Keychain session first, mounts `MainNavigator` with `linking` enabled, and React Navigation resolves the initial URL to the target details screen.
- **Received while logged out**: `linking` is disabled while `AuthNavigator` is active so authentication is never bypassed; `parseDeepLinkUrl(url)` queues the destination in `RootNavigator`, and navigates there automatically once the user logs in.

### Testing Deep Links via ADB / Simulator

```bash
# Android Emulator / Device
adb shell am start -W -a android.intent.action.VIEW -d "scoreline://team/133604" com.scorelineapp
adb shell am start -W -a android.intent.action.VIEW -d "scoreline://league/4328" com.scorelineapp
adb shell am start -W -a android.intent.action.VIEW -d "scoreline://player/34145361" com.scorelineapp

# iOS Simulator
xcrun simctl openurl booted "scoreline://team/133604"
```

---

## UI/UX & Theming

Centralized design tokens live in `src/theme/`:

- `colors.ts` – `colors.light` and `colors.dark` (`ColorPalette`)
- `typography.ts` – Font sizes (`xs`–`xxxl`), weights, line heights
- `spacing.ts` – Spacing scale (`xxs`–`xxxl`)
- `layout.ts` – `touchTargets` (`minHeight: 48`, `minWidth: 48`), `borderRadius`, `hitSlop`
- `ThemeContext.tsx` – `ThemeProvider`, `lightTheme`, `darkTheme`, `useAppTheme()`

All icons across tabs, buttons, inputs, cards, detail screens, and feedback views use `react-native-vector-icons/Feather`.

---

## Installation & Setup

### Prerequisites

- Node.js `>= 18` (Docker & CI run Node 22)
- Android Studio + Android SDK (for Android builds/emulator)
- Xcode + CocoaPods / Ruby (for iOS builds)
- Docker Desktop (for containerized CI parity checks)

### Install Dependencies

```bash
git clone https://github.com/Jathuja/scoreline-sports-discovery.git
cd scoreline-sports-discovery
cp .env.example .env
npm install --legacy-peer-deps
```

### iOS CocoaPods Setup

```bash
cd ios && bundle exec pod install && cd ..
```

---

## Running the App

```bash
# Start Metro bundler (default port 8081, or pass --port 8088 if 8081 is occupied)
npm start

# Run on Android emulator / device
npm run android

# Run on iOS simulator
npm run ios
```

---

## Docker

`Dockerfile` uses `node:22-alpine` (`npm install --legacy-peer-deps`) to verify ESLint, TypeScript, and Jest in a clean environment (`docker-compose.yml` defines `test`, `lint`, and `typecheck` services). Native Android/iOS builds require the host environment.

```bash
docker build -t scoreline-test .
docker run --rm scoreline-test sh -c "npm run lint && npm run typecheck && npm test -- --ci --maxWorkers=2"
```

---

## Testing

```bash
npm run lint
npm run typecheck
npm test -- --ci --maxWorkers=2
npm run test:coverage
```

- **Automated Test Results**: **27 test suites / 197 tests passed** (ESLint `0` errors, TypeScript `0` errors).
- Suites cover authentication (`authApi`, `authSlice`, `keychain`, `LoginScreen`, `RegisterScreen`), navigation & deep linking (`navigationTypes`, `linking`, `RootNavigator`, `App`), sports API & discovery (`sportsApi`, `discoverySlice`, `HomeScreen`, `SearchScreen`, `TeamDetailsScreen`, `LeagueDetailsScreen`, `PlayerDetailsScreen`), favourites & persistence (`favouritesSlice`, `FavouritesScreen`, `storage`), UI & theme (`Button`, `Input`, `FeedbackViews`, `ProfileScreen`, `theme`, `store`, `env`), and sharing (`share`).

---

## Folder Structure

```
src/
├── api/
│   ├── authApi.ts
│   ├── sportsApi.ts
│   └── index.ts
├── components/
│   ├── common/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── ScreenContainer.tsx
│   │   └── Typography.tsx
│   ├── feedback/
│   │   ├── EmptyStateView.tsx
│   │   ├── ErrorView.tsx
│   │   └── LoadingView.tsx
│   └── index.ts
├── config/
│   └── env.ts
├── features/
│   ├── auth/
│   │   ├── screens/{LoginScreen.tsx, RegisterScreen.tsx}
│   │   ├── slices/authSlice.ts
│   │   └── types/index.ts
│   ├── details/
│   │   ├── components/DetailsShared.tsx
│   │   └── screens/{TeamDetailsScreen.tsx, LeagueDetailsScreen.tsx, PlayerDetailsScreen.tsx}
│   ├── discovery/
│   │   ├── slices/discoverySlice.ts
│   │   └── types/index.ts
│   ├── favourites/
│   │   ├── screens/FavouritesScreen.tsx
│   │   └── slices/favouritesSlice.ts
│   ├── home/
│   │   └── screens/HomeScreen.tsx
│   ├── profile/
│   │   └── screens/ProfileScreen.tsx
│   └── search/
│       └── screens/SearchScreen.tsx
├── navigation/
│   ├── AuthNavigator.tsx
│   ├── MainNavigator.tsx
│   ├── RootNavigator.tsx
│   ├── TabNavigator.tsx
│   ├── linking.ts
│   ├── types.ts
│   └── index.ts
├── services/
│   ├── keychain.ts
│   ├── share.ts
│   ├── storage.ts
│   └── index.ts
├── store/
│   ├── slices/appSlice.ts
│   ├── rootReducer.ts
│   └── index.ts
├── theme/
│   ├── ThemeContext.tsx
│   ├── colors.ts
│   ├── layout.ts
│   ├── spacing.ts
│   ├── typography.ts
│   └── index.ts
├── types/
│   └── common.ts
└── utils/
    └── responsive.ts
```

---

## Screenshots

Captured from the running Android Emulator (`Pixel_10_Pro`):

| Screen | Screenshot |
|---|---|
| Login screen | [`docs/screenshots/01_login.png`](docs/screenshots/01_login.png) |
| Registration screen | [`docs/screenshots/02_register.png`](docs/screenshots/02_register.png) |
| Home Discover screen | [`docs/screenshots/03_home.png`](docs/screenshots/03_home.png) |
| Home – Soccer leagues | [`docs/screenshots/04_home_leagues.png`](docs/screenshots/04_home_leagues.png) |
| Search – Teams (`Arsenal`) | [`docs/screenshots/05_search_teams.png`](docs/screenshots/05_search_teams.png) |
| Search – Leagues (`Premier`) | [`docs/screenshots/05b_search_leagues.png`](docs/screenshots/05b_search_leagues.png) |
| Search – Players (`Messi`) | [`docs/screenshots/06_search_players.png`](docs/screenshots/06_search_players.png) |
| Player Details (`Lionel Messi`) | [`docs/screenshots/07_player_details.png`](docs/screenshots/07_player_details.png) |
| Team Details (`Arsenal`) | [`docs/screenshots/08_team_details.png`](docs/screenshots/08_team_details.png) |
| Native Android Share Sheet | [`docs/screenshots/09_share_sheet.png`](docs/screenshots/09_share_sheet.png) |
| League Details (`English Premier League`) | [`docs/screenshots/10_league_details.png`](docs/screenshots/10_league_details.png) |
| Favourites Tab | [`docs/screenshots/11_favourites.png`](docs/screenshots/11_favourites.png) |
| Profile (Light Mode) | [`docs/screenshots/12_profile_light.png`](docs/screenshots/12_profile_light.png) |
| Profile (Dark Mode enabled) | [`docs/screenshots/13_dark_mode.png`](docs/screenshots/13_dark_mode.png) |
| Team Details (Dark Mode + Saved after restart) | [`docs/screenshots/14_team_dark_saved.png`](docs/screenshots/14_team_dark_saved.png) |
| Cold-start Deep Link (`scoreline://team/133604`) | [`docs/screenshots/15_deeplink_team.png`](docs/screenshots/15_deeplink_team.png) |

---

## Key Decisions

### 1. React Native Keychain Instead of AsyncStorage for Auth Tokens
**Decision**: Persist authentication credentials using `react-native-keychain` (`src/services/keychain.ts`) while restricting `AsyncStorage` (`src/services/storage.ts`) to non-sensitive favourites and theme preferences.  
**Rationale**: `AsyncStorage` stores unencrypted plaintext on disk, whereas Keychain/Keystore uses OS-backed secure storage.  
**Trade-off**: Requires native linking and mocking in Jest (`jest.setup.js`), in exchange for proper credential protection.

### 2. Redux Toolkit Domain Slices with `createAsyncThunk` Over RTK Query
**Decision**: Use Axios clients (`src/api/authApi.ts`, `src/api/sportsApi.ts`) paired with domain slices (`authSlice`, `discoverySlice`, `favouritesSlice`, `appSlice`).  
**Rationale**: TheSportsDB endpoints use inconsistent payload keys (`teams`, `countries`, `leagues`, `player`, `players`, or `null`). Custom normalization in `sportsApi.ts` and explicit per-slice state (`isSearching`, `isLoadingDetails`, `searchError`, `detailsError`) keep error handling and cold-start favourites hydration straightforward.  
**Trade-off**: Explicit thunks require manual loading/error flags compared to RTK Query auto-caching.

### 3. ID-Only Detail Route Parameters & Deferred Authenticated Deep Linking
**Decision**: Pass only `{ id, name? }` to `TeamDetails`, `LeagueDetails`, and `PlayerDetails` (`src/navigation/types.ts`), and defer deep links received while logged out via `parseDeepLinkUrl` in `RootNavigator.tsx` when `AuthNavigator` is active.  
**Rationale**: ID-only params allow both in-app navigation and external `scoreline://<type>/:id` links to hydrate full details independently from `sportsApi.ts`, while deferring logged-out links preserves authentication boundaries without triggering unhandled navigator warnings.  
**Trade-off**: Requires a lightweight URL parser (`parseDeepLinkUrl`) alongside React Navigation's `linking` config.

### 4. ThemeContext + Redux + AsyncStorage Hybrid for Remembered Dark Mode
**Decision**: Persist `themeMode` in `appSlice` / `AsyncStorage` and expose the resolved `AppTheme` via `ThemeContext` (`useAppTheme()` defaults safely to `lightTheme`).  
**Rationale**: Avoids needing every UI test to manually wrap components in a custom theme provider while supporting seamless runtime theme switching and persistence across app restarts.

---

## Assignment Compliance Checklist

| Requirement | Status |
|---|---|
| A. Authentication (Register, Login, Validation, DummyJSON, Profile info, Keychain, Logout) | ✅ PASS |
| B. Navigation (Auth/Main flow, Bottom tabs, Stack details, Typed params, ID-only detail routes) | ✅ PASS |
| C. API Integration (TheSportsDB, Cards, Images, Loading, Error+Retry, Empty, Independent detail fetch) | ✅ PASS |
| D. State Management & Persistence (Redux Toolkit, Thunks, Add/Remove/Dedup Favourites, Offline persistence) | ✅ PASS |
| E. Share & Deep Link (Share items, Item-specific links, Running + Cold-start + Logged-out deferred handling) | ✅ PASS |
| F. UI/UX (Centralized tokens, Feather icons throughout, Responsive layouts, 48dp touch targets) | ✅ PASS |
| G. Code Quality (TypeScript strict, Feature-based architecture, ESLint 0 errors, 197 Jest tests) | ✅ PASS |
| H. Git & Documentation (Public repo, Feature-branch `--no-ff` history, README, AI_USAGE, 16 screenshots) | ✅ PASS |
| I. Demo Video (max 3 min) | 🎬 Pending recording by student |
| **Bonus**: Remembered Dark Mode + Feather Icons + Extensive RNTL Test Suite | ✅ PASS |

---

*Scoreline – Sports Discovery App | Index: 234089P | IN3210 Assignment 2*
