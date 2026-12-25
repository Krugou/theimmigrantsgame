# immigrantsgame Frontend

This is the frontend for the Immigrants Game project, built with Next.js and React.

## Features

- Modern React (19+) and Next.js 16
- TypeScript, ESLint, and Prettier best practices
- Modular component structure
- Internationalization (i18n) support
- E2E and unit testing with Playwright and Vitest
- Firebase for user profiles and cloud saves (client SDK)

## Project Structure

- `src/` — Application source code
  - `app/` — Next.js routes (`/`, `/admin`, `/manifest.json`)
  - `components/`, `context/`, `hooks/`, `services/`, `workers/` — game UI and logic
  - `locales/` — translations
- `public/` — Static assets
- `art/` — The original artwork that the 3D world is modelled on, and the app icon (not shipped)
- `scripts/` — tooling (translation check, icon generation)
- `next.config.mjs` — build configuration (see Build targets)
- `package.json` — scripts and dependencies
- `.prettierrc`, `eslint.config.mjs` — code style and lint config

## Development

Install once from the repo root (the workspace install covers this package):

```powershell
npm install
```

Start the web game:

```powershell
npm --workspace=frontend run dev
```

Open **https://localhost:3100**. The dev server uses a self-signed certificate, so accept the browser warning.

The admin page is at https://localhost:3100/admin. It calls the API on `http://localhost:3001` (started by the backend or the root `npm run dev`), which Next.js proxies for `/api/admin/*`.

## Scripts

| Script               | What it does                            |
| -------------------- | --------------------------------------- |
| `npm run dev`        | Dev server on https://localhost:3100    |
| `npm run build`      | Production build (web server build)     |
| `npm run start`      | Serves the production build             |
| `npm run lint`       | ESLint                                  |
| `npm run type-check` | TypeScript check without emitting files |
| `npm run test`       | Vitest unit tests                       |
| `npm run test:e2e`   | Playwright end-to-end tests             |
| `npm run check:i18n` | Checks translation files                |

Run them from this folder, or from the repo root with `npm --workspace=frontend run <script>`.

## Build targets

`next.config.mjs` switches on the `BUILD_TARGET` environment variable:

- **Default (web):** normal Next.js build with the admin API proxy.
- **`BUILD_TARGET=android`:** static export to `out/`, used by the Android app. The admin page needs a server, so the Android build leaves it out (the sync script in `immigrants-android` removes it). Type errors do not stop this build.

## Data Fetching

- The game can read data from Firebase at runtime.
- Alternatively, data can be hard-coded and updated by a scheduled GitHub Action that fetches it and commits the result.

## Linting & Formatting

- ESLint and Prettier are configured for code quality and consistency.
- Run `npm run lint` to check for lint errors.

## License

MIT
