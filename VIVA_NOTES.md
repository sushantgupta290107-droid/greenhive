# Green Hive — Viva & Presentation Notes (`VIVA_NOTES.md`)

> **Note:** This file is intentionally left **uncommitted** for your personal viva and presentation preparation on **14 December 2026**.

---

## 1. Problem, Objectives, Features, Tech Choices & Workflow

- **Problem:** College campuses generate high volumes of recyclable waste, e-waste, surplus cafeteria meals, and usable items (books, clothes, electronics) that get thrown away because students lack an easy way to sort waste, share items, or find nearby recycling points.
- **Objectives:**
  1. Encourage daily sustainable habits with eco-points, streaks, badges, and a campus leaderboard.
  2. Connect students to share preloved items and surplus meals in real time.
  3. Educate users with waste sorting guides, quizzes, facts, government schemes, and an interactive eco-map with live AQI.
- **Key Features:**
  - **Authentication & Profile (`LoginPage`, `ProfilePage`):** JWT + bcrypt sign in/up (`+50` welcome pts), editable profile & avatar, `150` pts/day cap, badges, points history, and leaderboard.
  - **Home & Contact (`HomePage`):** Hero slider, stats ticker, module cards, and contact form saved to PostgreSQL.
  - **Recycling & Food Share (`RecyclingPage`, `SortingGuide`):** Sorting rules, recycling log (`+15` pts, `0.8 kg` CO2), meal donation/claiming, and eco-tips.
  - **Share & Give Marketplace + Real-Time Chat (`ShareMarketplacePage`, `MessagesPage`):** Item CRUD with photo compression (`+20` pts) and Socket.io two-way chat with typing indicators, online presence, and read receipts.
  - **Eco Map (`MapPage`) & Learn Hub (`LearnPage`):** React-Leaflet map with live AQI (Open-Meteo), nearby hubs (Overpass), NGO directory, plus quizzes, sorting game, facts, and schemes.
- **Technology Choices:**
  - **React 18 + Vite:** Fast component-based UI, hooks, and quick ES-module bundling with `React.lazy()` code splitting.
  - **Context API (`AppContext`):** Lightweight global state (user, navigation, toasts, threads, Socket.io sync) without heavy Redux boilerplate.
  - **Express 5 + Socket.io + PostgreSQL (`pg`):** REST APIs + WebSockets + relational data persistence.
  - **Vitest + React Testing Library + ESLint:** Automated unit/UI testing in `jsdom` and static code quality checks.
- **Workflow:** User signs in -> receives JWT saved in `localStorage` -> `apiClient.js` attaches `Authorization: Bearer <token>` on API calls -> `AppContext` syncs user/leaderboard/threads/Socket.io -> actions update PostgreSQL and refresh UI state.

---

## 2. Screen-by-Screen Demo Order (3–4 Minutes)

1. **Login / Sign Up (`LoginPage.jsx`):** Show Sign In / Sign Up toggle, client-side validation (1-char username error), and sign in.
2. **Home Landing Page (`HomePage.jsx`):** Show hero slider, clickable sector cards, and submit a quick test message in "Contact the team".
3. **Profile & Leaderboard (`ProfilePage.jsx`):** Show eco-points progress bar, badges, recent points activity, edit name/avatar, and switch to the **Leaderboard** tab (`/profile/leaderboard`).
4. **Recycling & Food Share (`RecyclingPage.jsx`):** Open a sorting card in `SortingGuide`, switch to **Food Share** to show meal count/CO2 stats.
5. **Share & Give + Chat (`ShareMarketplacePage.jsx`, `MessagesPage.jsx`):** Filter items, open an item detail dialog, and show real-time chat thread view.
6. **Eco Map & Learn (`MapPage.jsx`, `LearnPage.jsx`):** Show Leaflet map + NGO directory, then answer 1 quiz question in Learn & Earn.
7. **Terminal Verification (Optional):** Run `npm test` (`10/10` passing) and `npm run build` (`dist/` code-split chunks).

---

## 3. Architecture Decisions & What Changed

| Area | What Changed & Why | File(s) |
| :--- | :--- | :--- |
| **Lazy Loading & 404** | Switched 8 static page imports to `React.lazy()` + `<Suspense>` and added `NotFoundPage` so unknown URLs don't silently load Home and main bundle dropped from `543.69 kB` to `255.65 kB`. | `src/App.jsx` |
| **Nested Sub-Routes** | Added `parseRoute()` so `/profile/stats` and `/profile/leaderboard` sync cleanly with browser history (`pushState`/`popstate`). | `src/context/AppContext.jsx`, `src/pages/ProfilePage.jsx` |
| **Performance & Cleanup** | Memoized leaderboard sorting/rank with `useMemo` and stored `ServerWakeBanner` timeout in `useRef` to clear on unmount. | `src/pages/ProfilePage.jsx`, `src/components/ServerWakeBanner.jsx` |
| **Form Validation & Async States** | Added client length checks (`LoginPage`), email regex + `noValidate` (`HomePage`), empty-name error + `historyLoading`/`historyError`/`boardLoading` states (`ProfilePage`), and fixed `slowTimer` (`apiClient`). | `src/pages/LoginPage.jsx`, `src/pages/HomePage.jsx`, `src/pages/ProfilePage.jsx`, `src/services/apiClient.js` |
| **Semantics & Accessibility** | Added `id="main-content"` on `HomePage`, replaced clickable `<div>`/`<a href="#">` sector & footer links with semantic `<article>` and `<button>`. | `src/pages/HomePage.jsx`, `src/components/Footer.jsx` |
| **10 Automated Tests & Lint** | Added `"test"` (`vitest run`) & `"lint"` (`eslint src`), fixed 2 ESLint issues, and wrote 10 tests (`TC01`–`TC10`) documented in `TEST_CASES.md`. | `package.json`, `vite.config.js`, `src/test/*`, `TEST_CASES.md` |

---

## 4. 20 Likely Viva Questions & Short Answers

1. **What problem does Green Hive solve?**  
   It reduces campus waste by combining waste sorting guides, surplus meal/item sharing, real-time chat, eco-mapping, and sustainability quizzes in one app.
2. **Why did you choose React + Vite?**  
   React lets us build reusable UI components, and Vite gives instant dev server startup and fast production bundling with automatic code splitting.
3. **What is JSX?**  
   JavaScript XML—it lets us write HTML-like UI markup directly inside JavaScript functions.
4. **Difference between `useState` and `useRef` in your code?**  
   `useState` triggers a re-render when updated (e.g., `editing` in `ProfilePage`), while `useRef` holds mutable values across renders without re-rendering (e.g., `wakeTimerRef` in `ServerWakeBanner`).
5. **Why did you use `useMemo` in `ProfilePage.jsx`?**  
   So the leaderboard sorting (`sorted`) and rank calculation (`userRank`) only re-run when `leaderboard` or `user` changes, not on every keystroke while typing in the edit form.
6. **How does `useEffect` cleanup work in `Navbar.jsx` and `ServerWakeBanner.jsx`?**  
   Returning a cleanup function from `useEffect` removes event listeners (`removeEventListener`) or clears timers (`clearTimeout`) when the component unmounts, preventing memory leaks.
7. **How does routing work without `react-router-dom`?**  
   `AppContext` uses the browser History API (`window.history.pushState`, `popstate`) and `parseRoute()` to split paths into `{ page, subRoute }`, while `App.jsx` renders the matching lazy component or `NotFoundPage`.
8. **What is `AppContext` and why use `useApp()`?**  
   React Context shares global state (user, points, toasts, navigation, chat threads) across all pages without passing props down manually through every level ("prop drilling").
9. **What is a controlled component?**  
   An input whose `value` is stored in React `useState` and updated via `onChange`, like the login, contact, and profile edit forms.
10. **Why add `noValidate` to the contact form in `HomePage.jsx`?**  
    So our custom React validation (`submitError`) displays consistently across all browsers and tests instead of native browser tooltips blocking `onSubmit`.
11. **How does authentication work in Green Hive?**  
    On login/signup, the server verifies credentials with `bcryptjs` and returns a signed JWT, which the frontend saves in `localStorage` (`gh-token`) and sends as `Authorization: Bearer <token>`.
12. **What happens if the JWT expires or is invalid (`401`)?**  
    `apiClient.js` clears `gh-token`, `gh-auth`, and `gh-user` from `localStorage` and dispatches a `gh-unauthorized` `CustomEvent`, which `App.jsx` listens for to log the user out.
13. **What is `AbortController` doing in `apiClient.js`?**  
    It sets a 5-second timeout on `pingServer()` so the request cancels cleanly if the Render backend is sleeping instead of hanging.
14. **How do you handle loading, empty, and error states in `ProfilePage.jsx`?**  
    We track `historyLoading`, `historyError`, and `boardLoading` states so the UI shows `"Loading activity…"` while fetching, an alert on error, and `"No activity logged yet."` only when empty.
15. **What is `React.lazy()` and `<Suspense>`?**  
    `React.lazy()` loads each page's JavaScript only when the user visits it (code splitting), and `<Suspense>` shows `PageLoader` while that chunk downloads.
16. **Why did code splitting matter in `npm run build`?**  
    Before splitting, the bundle was `543.69 kB` (triggering Vite's `>500 kB` warning). After `React.lazy()`, the main bundle dropped to `255.65 kB` with smaller per-page chunks.
17. **What testing tools did you use and what is `jsdom`?**  
    Vitest (Jest-compatible test runner) + React Testing Library running in `jsdom`, which simulates browser `window`, `document`, and `localStorage` inside Node.js.
18. **How do your tests run without a live backend?**  
    We mock `fetch`, `api` methods, and `useApp()` with `vi.spyOn` and `vi.mock` so tests are fast, deterministic, and never touch the production database.
19. **Give an example of a negative/boundary test case you wrote.**  
    `TC02` checks that a 1-character username triggers `"at least 2 characters"` without calling `api.auth.login`; `TC03` tests `401` token cleanup; `TC06` tests empty profile name rejection.
20. **How does the backend protect passwords and prevent point abuse?**  
    `server/routes/auth.js` hashes passwords with `bcryptjs` and strips `password_hash` via `sanitizeUser()`, while `server/routes/user.js` enforces a `150` pts/day cap (`MAX_DAILY_ACTION_POINTS`).

---

## 5. Extra Detail on My Part (Member 1)

- **Files I Own:** `src/main.jsx`, `src/App.jsx`, `src/pages/LoginPage.jsx`, `src/pages/HomePage.jsx`, `src/pages/ProfilePage.jsx`, `src/components/Navbar.jsx`, `Footer.jsx`, `ServerWakeBanner.jsx`, `ToastContainer.jsx`, `Icon.jsx`, `src/services/apiClient.js`, `authService.js`, `userService.js`, `contactService.js`, `src/styles/karo-landing.css`, `profile-premium.css`, and backend `server/server.js`, `middleware/*`, `routes/auth.js`, `user.js`, `contact.js`.
- **Key Line-by-Line Flows to Know:**
  - `src/App.jsx`: `isAuthenticated` state -> `gh-unauthorized` listener -> `AppProvider` -> `<Suspense>` -> `switch (page)` + `NotFoundPage`.
  - `src/services/apiClient.js`: `request()` builds `Bearer` header -> starts `slowTimer` -> `fetch()` -> `401` cleanup -> `catch` offline error formatting.
  - `src/pages/ProfilePage.jsx`: `useEffect` fetches `pointsHistory` -> `useMemo` sorts leaderboard & finds `userRank` -> `handleSave()` validates non-empty name, calls `api.user.updateProfile()`, updates React state + `localStorage`, and triggers `addToast()`.
