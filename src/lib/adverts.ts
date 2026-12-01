/**
 * KenLive - Firestore Adverts Service
 * Reads adverts from `adverts` collection.
 * Document shape:
 *   title: string
 *   body: string
 *   imageUrl: string (Cloudinary)
 *   linkUrl: string
 *   isActive: boolean
 *   createdAt: Timestamp
 */
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { getDb } from './firebase';

export interface Advert {
  id: string;
  title: string;
  body: string;
  imageUrl: string;
  linkUrl: string;
}

export function subscribeToAdverts(cb: (adverts: Advert[]) => void): () => void {
  const db = getDb();
  if (!db) { cb([]); return () => {}; }

  const q = query(
    collection(db, 'adverts'),
    where('isActive', '==', true),
    orderBy('createdAt', 'desc'),
    limit(5)
  );

  return onSnapshot(q, (snap) => {
    const adverts: Advert[] = [];
    snap.forEach((doc) => {
      const d = doc.data();
      adverts.push({
        id: doc.id,
        title: d.title || '',
        body: d.body || '',
        imageUrl: d.imageUrl || '',
        linkUrl: d.linkUrl || '#',
      });
    });
    cb(adverts);
  }, () => cb([]));
}
