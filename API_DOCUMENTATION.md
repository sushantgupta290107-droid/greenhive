# Green Hive REST API & WebSocket Documentation

This document describes the backend API endpoints, authentication model, and real-time events for **Green Hive**.

---

## 1. Quick Start

```bash
npm install
npm run server   # Starts Express + Socket.io on PORT (default 5000)
npm run dev      # Starts Vite frontend dev server on 5173
```

On startup, the server initializes PostgreSQL tables (`initSchema`) and seeds reference catalog data (`seedDatabase`).

---

## 2. Base Configuration & Auth

- **Base Path:** `/api`
- **Content-Type:** `application/json`
- **Authentication:** Bearer JWT header on protected endpoints:
  ```http
  Authorization: Bearer <jwt_token>
  ```

---

## 3. Endpoints Summary

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/` / `/api/ping` | No | Lightweight server keep-alive check (`GET`/`HEAD`) |
| `GET` | `/api/health` | No | Server & database connectivity check (`SELECT 1`) |
| `POST` | `/api/auth/register` | No | Register a new account (+50 welcome pts) |
| `POST` | `/api/auth/login` | No | Sign in and receive JWT |
| `GET` | `/api/auth/me` | Yes | Get authenticated user session |
| `POST` | `/api/auth/logout` | No | Client session sign-out |
| `GET` | `/api/user/profile` | Yes | Get current user profile & badges |
| `PUT` | `/api/user/profile` | Yes | Update `name`, `hostel`, `avatar` |
| `POST` | `/api/user/points` | Yes | Award challenge points (daily action cap: 150 pts) |
| `GET` | `/api/user/points/history` | Yes | Recent eco-points ledger entries |
| `POST` | `/api/user/badges` | Yes | Unlock achievement badge |
| `GET` | `/api/leaderboard` | No | Community rankings by eco-points |
| `GET` | `/api/items` | No | List shared items (`?category=&condition=&search=`) |
| `POST` | `/api/items` | Yes | Post item with optional compressed photo (+20 pts) |
| `GET` | `/api/items/:id` | No | Get single item details |
| `PUT` | `/api/items/:id` | Yes | Edit item (owner) or update claim `status` |
| `DELETE` | `/api/items/:id` | Yes | Delete own item listing |
| `GET` | `/api/messages/contacts` | Yes | List registered community members |
| `GET` | `/api/messages/threads` | Yes | Get user's conversation threads |
| `POST` | `/api/messages/threads` | Yes | Create or reuse a conversation thread |
| `GET` | `/api/messages/threads/:threadId/messages` | Yes | Get messages for a thread |
| `POST` | `/api/messages/threads/:threadId/messages` | Yes | Send text and/or photo attachment |
| `PUT` | `/api/messages/threads/:threadId/read` | Yes | Mark thread unread count as 0 |
| `POST` | `/api/recycling/log` | Yes | Log `recycled` (+15 pts) or `donated` meal |
| `GET` | `/api/recycling/stats` | No | Community `mealsAvailable`, `totalRecycled`, `totalCo2SavedKg` |
| `POST` | `/api/recycling/claim-meal` | Yes | Claim an available community meal |
| `GET` | `/api/recycling/materials` | No | Waste sorting categories & do/don't rules |
| `GET` | `/api/recycling/processes` | No | Step-by-step recycling process guides |
| `GET` | `/api/recycling/tips` | No | Eco tips list |
| `GET` | `/api/learn/quizzes` | No | Sustainability quiz questions |
| `POST` | `/api/learn/quizzes/submit` | Yes | Save quiz attempt, high score & badge |
| `GET` | `/api/learn/facts` | No | Environmental facts |
| `GET` | `/api/learn/schemes` | No | Sustainability initiatives & schemes |
| `GET` | `/api/learn/materials` | No | Sorting game categories & process guides |
| `GET` | `/api/map/locations` | No | Stored community recycling drop-off spots |
| `POST` | `/api/map/locations` | Yes | Add a new recycling drop-off spot |
| `GET` | `/api/map/nearby` | No | Nearby recycling collection points (`?lat=&lon=`) |
| `GET` | `/api/map/geocode` | No | Place/city coordinate lookup (`?q=`) |
| `GET` | `/api/map/geolocate` | No | Approximate location lookup |
| `GET` | `/api/map/environmental` | No | Live city & local area AQI metrics |
| `GET` | `/api/map/organizations` | No | Environmental NGOs & civic agencies directory |
| `POST` | `/api/contact` | Optional | Save contact form submission |

---

## 4. Real-Time Socket.io Events

Clients connect with `auth: { token: "<jwt_token>" }`:
- **Server → Client:** `users:online`, `message:new`, `thread:updated`, `typing:start`, `typing:stop`
- **Client → Server:** `thread:join`, `typing:start`, `typing:stop`
