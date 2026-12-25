import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';

let db: Firestore | null = null;

export const getAdminDb = (): Firestore => {
  if (db) {
    return db;
  }

  if (!getApps().length) {
    let serviceAccount: Record<string, unknown> | null = null;

    // First try env var
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      try {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) as Record<
          string,
          unknown
        >;
      } catch (_e) {
        console.error('FIREBASE_SERVICE_ACCOUNT is not valid JSON');
      }
    }

    // Next try the legacy path from backend if developing locally
    if (!serviceAccount) {
      const devPath = path.resolve(
        '../backend/immigrants-game-firebase-adminsdk-fbsvc-da4aa4541e.json',
      );
      if (fs.existsSync(devPath)) {
        serviceAccount = JSON.parse(fs.readFileSync(devPath, 'utf8'));
      }
    }

    if (serviceAccount) {
      initializeApp({
        credential: cert(serviceAccount as ServiceAccount),
      });
    } else {
      const projectId =
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
        process.env.FIREBASE_PROJECT_ID ||
        'dummy-project-id';
      initializeApp({ projectId });
      console.warn('Firebase admin initialized without credentials (using projectId only)');
    }
  }

  db = getFirestore();
  return db;
};
