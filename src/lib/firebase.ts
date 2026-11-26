/**
 * KenLive - Firebase Firestore Configuration
 * ===========================================
 * Single shared Firestore database for both KenLive TV and Radio.
 * Project: kenlive-58327
 *
 * Set these in your .env file:
 *   VITE_FIREBASE_API_KEY="..."
 *   VITE_FIREBASE_AUTH_DOMAIN="kenlive-58327.firebaseapp.com"
 *   VITE_FIREBASE_PROJECT_ID="kenlive-58327"
 *   VITE_FIREBASE_STORAGE_BUCKET="kenlive-58327.appspot.com"
 *   VITE_FIREBASE_MESSAGING_SENDER_ID="..."
 *   VITE_FIREBASE_APP_ID="..."
 */

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.projectId
  );
}

let _app: FirebaseApp | null = null;
let _db: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (!_app) {
    _app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return _app;
}

export function getDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!_db) {
    _db = getFirestore(app);
  }
  return _db;
}
