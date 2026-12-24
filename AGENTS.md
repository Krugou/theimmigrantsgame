# Agent Instructions

## Git workflow

- Always push all changes to `main`. Commit your work and push it directly to the `main` branch.

## Starting dev mode

Run these from the repo root, `C:\Users\moxch\Documents\GitHub\theimmigrantsgame`.

1. **First time only:** install dependencies.

   ```powershell
   npm install
   ```

2. **Check the environment.** The root `.env` must have the `NEXT_PUBLIC_FIREBASE_*` values and `PORT=3001`. The backend loads its Firebase Admin key from `backend/immigrants-game-firebase-adminsdk-*.json` (git-ignored), or from `FIREBASE_CREDENTIALS_PATH` / `FIREBASE_SERVICE_ACCOUNT` if those are set.

3. **Start both servers.**

   ```powershell
   npm run dev
   ```

   | What       | URL                          | Notes                                               |
   | ---------- | ---------------------------- | --------------------------------------------------- |
   | Web game   | https://localhost:3100       | Self-signed certificate: accept the browser warning |
   | Admin page | https://localhost:3100/admin | Calls the API through the web server                |
   | API        | http://localhost:3001        | Health check: `/health`                             |

4. **Stop** with Ctrl+C. If Node processes are left behind, run `killnode.bat`. It stops **every** `node.exe`, so close other Node apps first.

Do not use `npm run dev:admin`. It opens `http://localhost:3001/admin`, which is the API port. Use the admin URL in the table above.

To run one side only:

- Web: `npm --workspace=frontend run dev`
- API: `npm --workspace=backend run dev`

Both reload on save: the API restarts with `tsx --watch`, and Next.js hot-reloads the browser.

## Keeping docs current

When a command, script, port or URL changes, update every doc that mentions it in the same commit:

- `README.md` (root)
- `frontend/README.md`
- `backend/README.md`
- `immigrants-android/README.md` (in the sibling `immigrants-android` folder)
- `AGENTS.md`

Take ports and commands from `.env`, `frontend/package.json` and `backend/package.json`. Do not guess them.

## Android build

The game is edited only in `frontend/`. To build the Android app from it:

```powershell
cd C:\Users\moxch\Documents\GitHub\immigrants-android
npm run build      # copies the source, builds with BUILD_TARGET=android, syncs into the Android project
npm run apk        # builds the debug APK
```

Details are in `immigrants-android\README.md`.
