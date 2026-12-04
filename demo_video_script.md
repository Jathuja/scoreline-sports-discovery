# Scoreline – 3-Minute Demonstration Video Script

**Module:** IN3210 Mobile Applications Development – Assignment 2  
**Project:** Scoreline – Sports Discovery App  
**Student Index:** 234089P (Domain: Sports | Special Feature: Share & Deep Link)  
**Target Duration:** Maximum 3 minutes (~1:00 Live App Demo + ~2:00 Narrated Code Walkthrough)

---

## Pre-Recording Preparation

1. Start the Android emulator (`Pixel_10_Pro`) and Metro bundler (`npx react-native start --port 8088` with `adb reverse tcp:8088 tcp:8088`), with the app launched cleanly at `LoginScreen`.
2. Keep a terminal window ready with:
   ```bash
   adb shell am start -W -a android.intent.action.VIEW -d "scoreline://league/4328" com.scorelineapp
   ```
3. Have VS Code open on the `main` branch showing `src/` and `__tests__/`.

---

## Part A – Live Application Demonstration (~1 Minute)

### 0:00 – 0:12 | Login & Authentication
- **Show:** `LoginScreen` on emulator. Briefly tap `Sign In` empty to show validation, then tap `Use Demo Account (emilys)` and `Sign In`.
- **Say:** *"Hi, I'm student index 234089P presenting Scoreline, my React Native TypeScript sports discovery app. On launch, authentication is required through DummyJSON, with client-side validation. I'll sign in using the demo user, which stores the token securely in Android Keystore via react-native-keychain."*

### 0:12 – 0:25 | Sports Discovery & Search
- **Show:** On `HomeScreen`, tap the `Soccer` category chip to load Soccer leagues. Switch to the `Search` tab, search `"Arsenal"`, and tap the `Arsenal` result card.
- **Say:** *"On the Discover tab, we can browse sports categories or switch to Search to query teams, leagues, and players from TheSportsDB API. Tapping Arsenal navigates to Team Details using only its item ID."*

### 0:25 – 0:40 | Details, Add Favourite & Restart Persistence
- **Show:** On `TeamDetailsScreen` (Arsenal), tap `Favourite` so it changes to `Saved`. Open the `Favourites` tab to show Arsenal saved. Force-close and reopen the app, then open Arsenal again (or `Favourites` tab) to show it remained saved and the session stayed signed in.
- **Say:** *"Detail screens load team info, images, and squad roster independently. Adding Arsenal saves it locally with AsyncStorage. When I restart the app, both my Keychain session and my saved favourites are restored automatically."*

### 0:40 – 1:00 | Share, Deep Linking & Remembered Dark Mode
- **Show:** On `TeamDetailsScreen`, tap `Share` to open the native Android share sheet showing `scoreline://team/133604`. Dismiss it, run `adb shell am start -W -a android.intent.action.VIEW -d "scoreline://league/4328" com.scorelineapp` to jump directly into `LeagueDetailsScreen` (`English Premier League`). Finally open `Profile` and toggle `Dark Mode`.
- **Say:** *"My assigned special feature is Share and Deep Link. Tapping Share opens the native share sheet with `scoreline://team/133604`, and opening `scoreline://league/4328` routes straight to English Premier League details. Lastly, the Profile screen shows user info and a Dark Mode switch remembered across restarts."*

---

## Part B – Narrated Code Walkthrough (~2 Minutes)

### 1:00 – 1:15 | React Native CLI, TypeScript & Feature Architecture
- **Show:** File explorer in VS Code (`App.tsx`, `tsconfig.json`, `src/features/`, `src/theme/`).
- **Say:** *"Scoreline is built with React Native CLI and strict TypeScript in a feature-based folder structure under `src/features/`, wrapped in Redux `Provider` and `SafeAreaProvider` inside `App.tsx`."*

### 1:15 – 1:35 | Authentication & Keychain Storage
- **Show:** `src/api/authApi.ts`, `src/features/auth/slices/authSlice.ts`, `src/services/keychain.ts`.
- **Say:** *"`loginApi` and `registerApi` talk to DummyJSON. Inside `loginThunk`, tokens are saved strictly via `saveAuthTokens` using `react-native-keychain`, never AsyncStorage. On startup, `restoreSessionThunk` calls `getAuthTokens`, and `logoutThunk` clears credentials with `clearAuthTokens`."*

### 1:35 – 1:55 | Navigation & Typed ID Parameters
- **Show:** `src/navigation/RootNavigator.tsx`, `AuthNavigator.tsx`, `MainNavigator.tsx`, `TabNavigator.tsx`, `src/navigation/types.ts`.
- **Say:** *"`RootNavigator` switches between `AuthNavigator` and `MainNavigator` based on `isAuthenticated`. `TabNavigator` uses Feather icons across four tabs, and `MainNavigator` defines typed `TeamDetails`, `LeagueDetails`, and `PlayerDetails` routes taking `{ id, name? }` so details always fetch fresh data by ID."*

### 1:55 – 2:15 | TheSportsDB API & Redux Toolkit State
- **Show:** `src/api/sportsApi.ts`, `src/store/index.ts`, `src/features/discovery/slices/discoverySlice.ts`.
- **Say:** *"`sportsApi.ts` integrates TheSportsDB endpoints like `searchTeamsApi`, `searchLeaguesApi`, `searchPlayersApi`, and `getTeamDetailsApi`. Redux Toolkit slices in `src/store/rootReducer.ts` manage async loading, error retry, and empty states using `createAsyncThunk`."*

### 2:15 – 2:30 | Favourites Persistence
- **Show:** `src/features/favourites/slices/favouritesSlice.ts`, `src/services/storage.ts`.
- **Say:** *"`favouritesSlice` persists saved items in AsyncStorage via `saveFavourites` and `loadFavourites`. `RootNavigator` calls `loadFavouritesThunk` after authentication, and `resolveCurrentItems` hydrates storage before toggling so cold-start saves never overwrite existing favourites."*

### 2:30 – 2:45 | Share & Deep Linking + Dark Mode
- **Show:** `src/services/share.ts`, `src/navigation/linking.ts`, `src/navigation/RootNavigator.tsx`, `src/theme/ThemeContext.tsx`.
- **Say:** *"`shareTeam`, `shareLeague`, and `sharePlayer` generate `scoreline://` links. `linking.ts` maps `team/:id`, `league/:id`, and `player/:id`, while `parseDeepLinkUrl` queues links received while logged out until sign-in completes. `ThemeContext` and `appSlice` provide remembered dark mode via `useAppTheme`."*

### 2:45 – 3:00 | Automated Tests & Release Quality
- **Show:** `__tests__/` folder and terminal test output.
- **Say:** *"The project passes ESLint with zero errors, TypeScript strict checking, Docker verification, GitHub Actions CI, and 27 Jest suites covering 197 tests across auth, navigation, deep linking, API parsing, favourites, and UI components. Thank you."*
