# The Immigrants

**Play it: https://krugou.github.io/theimmigrantsgame/**

An advanced event-driven incremental game about population movement, territory expansion, and space colonization. Build from "Caves to Space Stations" in a cinematic, high-tech environment.

## 🧩 Monorepo Structure

The project is an **npm workspace** with two packages:

- `frontend/` – Next.js game client (includes tests and configs)
- `backend/` – Express API server for admin endpoints

Run commands from the repo root. The root `package.json` orchestrates both packages.

Related project: `immigrants-android/` (a sibling folder, outside this repo) packages the game for Android. See [its README](../immigrants-android/README.md).

## 🚀 Technical Stack

- **Core**: Next.js 16 (App Router), React 19
- **Styling**: Tailwind CSS v4 (Cinematic/Dark Mode)
- **Database/Auth**: Firebase (client SDK) & Firebase Admin SDK
- **Backend**: Express API server in `backend/server.ts` for admin endpoints
- **Testing**: Vitest (unit), Playwright (E2E, responsive, accessibility)
- **Localization**: i18next (English, Finnish)

## 🏗️ Architecture

- **Frontend**: React UI with context-driven state (`AuthContext`, `GameContext`).
- **Admin API**: Express server (`backend/server.ts`) with CRUD operations for game events.
- **Service layer**: Firebase for user profiles and cloud saves.
- **Web server**: Next.js proxies `/api/admin/*` to the API on port 3001 during development.

## 🛠️ Development

### Setup

1. **Install dependencies** (from the repo root):

   ```powershell
   npm install
   ```

2. **Environment variables.** Create or check the root `.env`:
   - `NEXT_PUBLIC_FIREBASE_*` – Firebase web config for the game (see `.env.example`).
   - `PORT=3001` – API port.
   - Firebase Admin credentials, one of:
     - the git-ignored file `backend/immigrants-game-firebase-adminsdk-*.json` (loaded by default),
     - `FIREBASE_CREDENTIALS_PATH` (path to a JSON key file), or
     - `FIREBASE_SERVICE_ACCOUNT` (the JSON as a string).

3. **Firestore security rules.** Without matching rules, profile creation and cloud saves fail with `FirebaseError: Missing or insufficient permissions`. Example rules:

   ```text
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{uid} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
       match /saves/{uid} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
       // backend/admin SDK is exempt from rules
     }
   }
   ```

   If you use the emulator, export `FIRESTORE_EMULATOR_HOST`.

### Start dev mode

```powershell
npm run dev
```

This starts the API and the web game together.

| What       | URL                          | Notes                                               |
| ---------- | ---------------------------- | --------------------------------------------------- |
| Web game   | https://localhost:3100       | Self-signed certificate: accept the browser warning |
| Admin page | https://localhost:3100/admin | Uses the API through the web server                 |
| API        | http://localhost:3001        | Health check: `/health`                             |

Stop with Ctrl+C. If Node processes are left behind, run `killnode.bat`. It stops every `node.exe`, so close other Node apps first.

Do not use `npm run dev:admin`: it opens `http://localhost:3001/admin`, which is the API port, not the admin page. Use https://localhost:3100/admin.

### Run one package

```powershell
npm --workspace=frontend run dev    # web game only, https://localhost:3100
npm --workspace=backend run dev     # API only, http://localhost:3001
npm --workspace=backend run dev:https   # API over HTTPS on port 3443
```

### Commands

| Command               | What it does                                  |
| --------------------- | --------------------------------------------- |
| `npm run dev`         | Starts the API (3001) and the web game (3100) |
| `npm run build`       | Production build of the web game (`frontend`) |
| `npm run start`       | Starts the API in production mode             |
| `npm run lint`        | Lints the frontend                            |
| `npm run test`        | Runs the frontend test suite                  |
| `npx playwright test` | Runs the end-to-end tests                     |

### Dev utilities (not available in production)

- `/admin` – live event management.
- "Simulate 1 Hour" on the admin page runs 720 ticks instantly.
- `/tech` – switches every upgrade on or off without its population requirement.

### Android

The Android app is built from the same `frontend/` source. See [immigrants-android/README.md](../immigrants-android/README.md).

## 📖 Game Systems Spec

### Guiding people in

The population grows by itself, but clicking the big button is the fastest way to grow. Hold the button, or press Space, to keep people coming. Each click brings 1% of the population (at least 1), plus the bonus from click upgrades.

### Upgrades

Upgrades are free, but each one needs a certain population first. They are defined in `frontend/src/services/TechService.ts`.

### Ages

The scenery, the shade of blue and the music follow the age: dawn, city (from Urban Center), frontier (from Cave Network), space (from Lunar Colony), stars (from New Eden) and beyond (from Wormhole Gate). See `frontend/src/models/ageConfig.ts`. The tunes are played live by `frontend/src/lib/musicEngine.ts` and the scenery is a three.js world built in `frontend/src/lib/world3d.ts`, so there are no audio or image files. M turns the music on or off.

### Prestige

From 1 million people the player can launch an ark: the world starts over, and the launch earns stars. Every star ever earned adds 10% to growth and clicks for good, and stars buy permanent perks. Past 1 million people every tenfold is slower to reach (`ModifierService.distanceFactor`), so the later levels need stars. The rules are in `frontend/src/services/PrestigeService.ts`. Now and then a shooting star crosses the screen; catching it boosts clicks or brings a crowd.

### Events

Events are triggered every 5 seconds per territory. They can result in population gains (immigration) or losses (emigration).

**Structure:**

```json
{
  "id": "urban_jobs",
  "title": "Job Opportunities",
  "description": "New businesses open, creating jobs that attract workers.",
  "type": "immigration",
  "populationChange": 5.0,
  "probability": 0.4,
  "category": "opportunity"
}
```

**Examples:**

- **Good Harvest (Rural)**: +2.0 population (Probability: 0.3)
- **Housing Crisis (Urban)**: -2.0 population (Probability: 0.15)
- **Border Crossing (Border)**: +8.0 population (Probability: 0.3)

### Milestones

Milestones are global achievements triggered when the total population reaches specific thresholds.

**Structure:**

```json
{
  "id": "milestone_100",
  "title": "Regional Hub",
  "description": "One hundred people call your settlement home.",
  "type": "milestone",
  "populationChange": 10.0,
  "threshold": 100,
  "category": "milestone"
}
```

**Examples:**

- **Growing Community**: Threshold: 10 people
- **City Status**: Threshold: 500 people
- **Space Pioneer**: Threshold: 0 (Triggered by unlocking Orbital Platform)

## 🧪 Testing & Quality

- **Functional tests**: core gameplay and authentication loops.
- **Accessibility**: WCAG 2.1 AA scans with `@axe-core/playwright`.
- **Responsive audit**: Mobile, tablet and desktop layouts.

## 🛡️ Admin Dashboard

Open `/admin` on the web game: https://localhost:3100/admin in development. It manages territory events and milestones through the internal API.

## 🌟 Development Standards

For architecture, UI/UX standards and the roadmap, see [.agent/INSTRUCTIONS.md](.agent/INSTRUCTIONS.md). For agent rules, see [AGENTS.md](AGENTS.md).

## 🧾 Scripts and Tooling

- **Write scripts in TypeScript**: repository utility scripts in `scripts/` should be `.ts` or `.mts`, not plain JavaScript.
- Run a TypeScript script with `tsx`:

```powershell
npx tsx scripts/my-script.ts
```

## API: Creating Game Events

Create events through the local admin API: send a `POST` to `/api/admin/events` with an `event` object and a `territoryType`. In development, use the web server (`https://localhost:3100`), or the API directly (`http://localhost:3001`).

```bash
curl -X POST http://localhost:3001/api/admin/events -H "Content-Type: application/json" -d '{ "event": { "id": "evt_cosmic_tide", "title": "Cosmic Tide", "description": "A solar storm causes temporary migration toward orbital habitats.", "type": "opportunity", "populationChange": 120, "timestamp": 1740000000000 }, "territoryType": "orbital" }'
```

Adjust `territoryType` and the event fields as needed. If the admin API requires authentication, include the appropriate headers.
