import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Firestore, getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

const ENV_KEY_MAP: Array<{ field: keyof typeof firebaseConfig; envName: string }> = [
  { field: 'apiKey', envName: 'VITE_FIREBASE_API_KEY' },
  { field: 'authDomain', envName: 'VITE_FIREBASE_AUTH_DOMAIN' },
  { field: 'projectId', envName: 'VITE_FIREBASE_PROJECT_ID' },
  { field: 'storageBucket', envName: 'VITE_FIREBASE_STORAGE_BUCKET' },
  { field: 'messagingSenderId', envName: 'VITE_FIREBASE_MESSAGING_SENDER_ID' },
  { field: 'appId', envName: 'VITE_FIREBASE_APP_ID' },
];

export function getMissingFirebaseEnvKeys(): string[] {
  return ENV_KEY_MAP.filter(({ field }) => !firebaseConfig[field]).map(({ envName }) => envName);
}

export function isFirebaseConfigured(): boolean {
  return getMissingFirebaseEnvKeys().length === 0;
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;

if (isFirebaseConfigured()) {
  try {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    cachedDb = getFirestore(cachedApp);
  } catch {
    cachedApp = null;
    cachedDb = null;
  }
}

export const app: FirebaseApp | null = cachedApp;
export const db: Firestore | null = cachedDb;

export function requireFirestore(): Firestore {
  const missing = getMissingFirebaseEnvKeys();
  if (missing.length > 0) {
    throw new Error(
      `Konfigurasi Firebase belum lengkap. Harap isi environment variable: ${missing.join(', ')}.`
    );
  }

  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!cachedDb) {
    cachedDb = getFirestore(cachedApp);
  }

  return cachedDb;
}
