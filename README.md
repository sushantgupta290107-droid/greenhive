# Green Hive

Green Hive is a sustainability platform that brings together waste management, food sharing, item exchange, environmental mapping, and eco-education in one place.

## Features

- **Authentication & Profiles:** JWT + bcrypt authentication, customizable user profiles, eco-points ledger, daily streaks, achievement badges, and live leaderboard.
- **Recycle & Food Share:** Interactive waste sorting guide with custom illustrations, recycling action logging (+15 pts), campus surplus meal sharing/claiming, and eco tips.
- **Share & Give Marketplace:** Post preloved clothes, shoes, and items with photo uploads, category filtering, claim status, and owner listing management.
- **Real-Time Messaging:** Live two-way student chat powered by Socket.io with typing indicators, online status, unread counts, and photo attachments.
- **Eco Map:** Live location centering, nearby recycling collection points, user-added drop-off spots, interactive NGO directory, and real-time Air Quality Index (AQI) overlays.
- **Learn & Earn:** Sustainability quiz, waste sorting game, searchable facts, and government initiative browser.
- **Contact Team:** Direct contact submissions stored in the database.

## Tech Stack

- **Frontend:** React 18, Vite, Leaflet / React-Leaflet, Socket.io Client, Lucide React
- **Backend:** Node.js, Express, Socket.io, Helmet, Express Rate Limit, JWT, bcryptjs
- **Database:** PostgreSQL (`pg`)

## Local Setup

1. Copy `.env.example` to `.env` and fill in `DATABASE_URL` and `JWT_SECRET`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the backend server (`http://localhost:5000`):
   ```bash
   npm run server
   ```
4. Start the frontend dev server (`http://localhost:5173`):
   ```bash
   npm run dev
   ```

## Testing, Linting & Production Build

- Run all frontend unit & component tests (Vitest + React Testing Library, `9` test files / `10` tests in `src/test/`, documented in `TEST_CASES.md`):
  ```bash
  npm test
  ```
- Run ESLint across `src/`:
  ```bash
  npm run lint
  ```
- Create a code-split production build in `dist/`:
  ```bash
  npm run build
  ```

