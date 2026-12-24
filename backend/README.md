# immigrantsgamebackend

This backend provides the API and data management for the Immigrants Game project.

## Features

- RESTful API using Express.js
- Modular route structure: events, user, config
- Firestore integration for data persistence (Firebase Admin SDK)
- Request logging to the console and `logs/app.log`
- TypeScript, ESLint, and Prettier best practices

## Project Structure

- `server.ts` — Entry point. Starts HTTP, or HTTPS with `--https`.
- `app.ts` — Express app setup and middleware
- `routes/` — Route handlers split by resource:
  - `events.ts` — Event management endpoints
  - `user.ts` — User save/load endpoints
  - `config.ts` — System configuration endpoints
- `firebase.ts` — Firebase Admin initialisation and credential loading
- `logger.ts` — Logger and `requestLogger` middleware (writes `logs/app.log`)
- `export-events.ts` — Event export script (no npm script is defined for it yet)

## Environment

Set these in the repo root `.env` (the backend reads `../.env`):

- `PORT` — HTTP port. Use `3001`, which the web dev server proxies to.
- `HTTPS_PORT` — HTTPS port for `dev:https` (default `3443`).
- Firebase Admin credentials, one of:
  - the git-ignored `immigrants-game-firebase-adminsdk-*.json` in this folder (loaded by default),
  - `FIREBASE_CREDENTIALS_PATH` — path to a JSON key file,
  - `FIREBASE_SERVICE_ACCOUNT` — the JSON as a string.
- `FIRESTORE_EMULATOR_HOST` — optional; uses the Firestore emulator without credentials.

## Scripts

| Script                    | What it does                                         |
| ------------------------- | ---------------------------------------------------- |
| `npm run dev`             | API with hot reload on http://localhost:3001         |
| `npm run dev:https`       | API over HTTPS on https://localhost:3443             |
| `npm run start`           | Production mode                                      |
| `npm run start:https`     | Production mode over HTTPS                           |
| `npm run lint`            | ESLint                                               |
| `npm run type-check`      | TypeScript check without emitting files              |
| `npm run test`            | Vitest                                               |

## Development

Install once from the repo root:

```powershell
npm install
```

Start the API from this folder:

```powershell
npm --workspace=backend run dev
```

Check it is up at http://localhost:3001/health.

To run the whole stack (API and web game), use `npm run dev` in the repo root. See the root README.

## Linting & Formatting

- ESLint and Prettier are configured for code quality and consistency.
- Run `npm run lint` to check for lint errors.

## License

MIT
