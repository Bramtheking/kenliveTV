/**
 * KenLive - Firestore Live Comments Service
 * ==========================================
 * Uses Firestore `comments` collection (shared with radio site).
 * - Real-time via onSnapshot — no polling, no Realtime Database.
 * - Only shows comments from the last 24 hours.
 * - Falls back to a simple in-memory store if Firestore is not configured.
 *
 * Firestore comment document shape:
 *   author: string
 *   text: string
 *   createdAt: Timestamp
 */

import {
  collection,
  query,
  orderBy,
  where,
  Timestamp,
  addDoc,
  onSnapshot,
  serverTimestamp,
  limit,
} from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from './firebase';

export interface Comment {
  id: string;
  author: string;
  text: string;
  createdAt: Date;
  avatarColor: string;
}

export const MAX_COMMENT_LENGTH = 200;
export const SLOW_MODE_SECONDS = 5;

const AVATAR_COLORS = [
  '#C30D12', '#0B5CAB', '#10B981', '#8B5CF6',
  '#F59E0B', '#EC4899', '#06B6D4', '#6366F1',
];

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

type Listener = (comments: Comment[]) => void;

class CommentService {
  private listeners: Listener[] = [];
  private unsubscribeSnapshot: (() => void) | null = null;
  private localComments: Comment[] = [];

  /** Subscribe to live comments. Returns an unsubscribe function. */
  public subscribe(cb: Listener): () => void {
    this.listeners.push(cb);

    if (isFirebaseConfigured()) {
      this.ensureSnapshot();
    } else {
      // No Firebase — just emit the (empty) local list
      cb(this.localComments);
    }

    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
      if (this.listeners.length === 0) {
        this.unsubscribeSnapshot?.();
        this.unsubscribeSnapshot = null;
      }
    };
  }

  private ensureSnapshot() {
    if (this.unsubscribeSnapshot) return; // already listening

    const db = getDb();
    if (!db) return;

    const since = Timestamp.fromMillis(Date.now() - 24 * 60 * 60 * 1000);

    const q = query(
      collection(db, 'comments'),
      where('createdAt', '>=', since),
      orderBy('createdAt', 'asc'),
      limit(100)
    );

    this.unsubscribeSnapshot = onSnapshot(
      q,
      (snap) => {
        const comments: Comment[] = [];
        snap.forEach((doc) => {
          const d = doc.data();
          const ts: Date =
            d.createdAt instanceof Timestamp
              ? d.createdAt.toDate()
              : new Date();
          comments.push({
            id: doc.id,
            author: d.author || 'Anonymous',
            text: d.text || '',
            createdAt: ts,
            avatarColor: getAvatarColor(d.author || 'Anonymous'),
          });
        });
        this.localComments = comments;
        this.notify(comments);
      },
      (err) => {
        console.warn('Firestore comments snapshot error:', err);
      }
    );
  }

  private notify(comments: Comment[]) {
    this.listeners.forEach((cb) => cb(comments));
  }

  public async postComment(text: string, author: string): Promise<boolean> {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > MAX_COMMENT_LENGTH) return false;

    const cleanAuthor = author.trim() || 'Anonymous';

    if (isFirebaseConfigured()) {
      const db = getDb();
      if (!db) return false;
      try {
        await addDoc(collection(db, 'comments'), {
          author: cleanAuthor,
          text: trimmed,
          createdAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        console.warn('Failed to post comment to Firestore:', err);
        return false;
      }
    }

    // Offline fallback — add to local store and notify
    const local: Comment = {
      id: `local-${Date.now()}`,
      author: cleanAuthor,
      text: trimmed,
      createdAt: new Date(),
      avatarColor: getAvatarColor(cleanAuthor),
    };
    this.localComments = [...this.localComments, local];
    this.notify(this.localComments);
    return true;
  }

  public destroy() {
    this.unsubscribeSnapshot?.();
    this.unsubscribeSnapshot = null;
  }
}

export const commentService = new CommentService();

// Legacy export aliases so existing WatchLive/LiveChat references don't break
// during migration. Remove once LiveChat.tsx is fully updated.
export const chatService = commentService;
export type ChatMessage = Comment & {
  sender: string;
  timestamp: number;
  badge?: string | null;
  isPinned?: boolean;
};
export const MAX_CHAT_LENGTH = MAX_COMMENT_LENGTH;
