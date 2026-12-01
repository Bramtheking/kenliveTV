import { getFirebaseApp } from './firebase';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, User } from 'firebase/auth';

export function getAdminAuth() {
  const app = getFirebaseApp();
  if (!app) return null;
  return getAuth(app);
}

export async function adminSignIn(email: string, password: string) {
  const auth = getAdminAuth();
  if (!auth) throw new Error('Auth not initialized');
  return signInWithEmailAndPassword(auth, email, password);
}

export async function adminSignOut() {
  const auth = getAdminAuth();
  if (!auth) return;
  return signOut(auth);
}

export function onAdminAuthChange(cb: (user: User | null) => void) {
  const auth = getAdminAuth();
  if (!auth) { cb(null); return () => {}; }
  return onAuthStateChanged(auth, cb);
}
