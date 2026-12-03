/**
 * KenLive - Firestore Articles Service
 * ======================================
 * Reads real articles from the shared Firestore `articles` collection.
 * Falls back to WordPress REST API, then to static fallback.
 *
 * Firestore article document shape (from your Firebase console):
 *   author: string
 *   category: string   (e.g. "POLITICS", "BUSINESS")
 *   content: string    (HTML)
 *   createdAt: Timestamp
 *   excerpt: string
 *   featured: boolean
 *   imageUrl: string
 *   title: string
 *   updatedAt: Timestamp
 */

import {
  collection,
  query,
  orderBy,
  limit,
  where,
  getDocs,
  Timestamp,
} from 'firebase/firestore';
import { getDb } from './firebase';
import { fetchKenLiveNews, NewsArticle, FALLBACK_ARTICLES } from './wordpress';

function calculateTimeAgo(date: Date): string {
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 172800) return 'Yesterday';
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').trim();
}

async function fetchFromFirestore(
  categorySlug?: string
): Promise<NewsArticle[] | null> {
  const db = getDb();
  if (!db) return null;

  try {
    const colRef = collection(db, 'articles');

    let q;
    if (categorySlug && categorySlug !== 'all') {
      // Category field in Firestore is uppercase (e.g. "POLITICS")
      q = query(
        colRef,
        where('category', '==', categorySlug.toUpperCase()),
        orderBy('createdAt', 'desc'),
        limit(12)
      );
    } else {
      q = query(colRef, orderBy('createdAt', 'desc'), limit(12));
    }

    const snap = await getDocs(q);
    if (snap.empty) return null;

    const articles: NewsArticle[] = [];

    snap.forEach((doc) => {
      const d = doc.data();
      const createdAt: Date =
        d.createdAt instanceof Timestamp
          ? d.createdAt.toDate()
          : new Date(d.createdAt);

      const rawExcerpt = stripHtml(d.excerpt || d.content || '');
      const excerpt =
        rawExcerpt.slice(0, 160) + (rawExcerpt.length > 160 ? '...' : '');

      articles.push({
        id: doc.id as unknown as number,
        title: d.title || 'KenLive Article',
        excerpt,
        // URL built from current site origin + /article/{docId}
        // Works on any domain (tv.kenlive.co.ke, localhost, etc.)
        url: `${window.location.origin}/article/${doc.id}`,
        featuredImageUrl:
          d.imageUrl || d.featuredImageUrl ||
          'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=800&q=80',
        categoryName: d.category
          ? d.category.charAt(0).toUpperCase() +
            d.category.slice(1).toLowerCase()
          : 'KenLive News',
        publishedAt: createdAt.toISOString(),
        timeAgo: calculateTimeAgo(createdAt),
        authorName: d.author || 'KenLive Desk',
      });
    });

    return articles.length > 0 ? articles : null;
  } catch (err) {
    console.warn('Firestore articles fetch failed:', err);
    return null;
  }
}

export async function loadArticles(categorySlug?: string): Promise<{
  articles: NewsArticle[];
  source: 'firestore' | 'wordpress' | 'fallback';
}> {
  // 1. Firestore first — URL is built from doc ID: kenlive.co.ke/article/{docId}
  const firestoreArticles = await fetchFromFirestore(categorySlug);
  if (firestoreArticles && firestoreArticles.length > 0) {
    return { articles: firestoreArticles, source: 'firestore' };
  }

  // 2. WordPress REST API fallback
  try {
    const wpResult = await fetchKenLiveNews(categorySlug);
    if (!wpResult.isFallback && wpResult.articles.length > 0) {
      return { articles: wpResult.articles, source: 'wordpress' };
    }
  } catch {
    // fall through
  }

  // 3. Last resort static fallback
  if (categorySlug && categorySlug !== 'all') {
    const filtered = FALLBACK_ARTICLES.filter(
      (a) => a.categoryName.toLowerCase() === categorySlug.toLowerCase()
    );
    return {
      articles: filtered.length > 0 ? filtered : FALLBACK_ARTICLES,
      source: 'fallback',
    };
  }
  return { articles: FALLBACK_ARTICLES, source: 'fallback' };
}

/**
 * Load Kikuyu articles specifically (language === 'kikuyu')
 */
export async function loadKikuyuArticles(): Promise<NewsArticle[]> {
  const db = getDb();
  if (!db) return [];

  try {
    const colRef = collection(db, 'articles');
    const q = query(
      colRef,
      where('language', '==', 'kikuyu'),
      orderBy('createdAt', 'desc'),
      limit(24)
    );

    const snap = await getDocs(q);
    if (snap.empty) return [];

    const articles: NewsArticle[] = [];

    snap.forEach((doc) => {
      const d = doc.data();
      const createdAt: Date =
        d.createdAt instanceof Timestamp
          ? d.createdAt.toDate()
          : new Date(d.createdAt);

      const rawExcerpt = stripHtml(d.excerpt || d.content || '');
      const excerpt =
        rawExcerpt.slice(0, 160) + (rawExcerpt.length > 160 ? '...' : '');

      articles.push({
        id: doc.id as unknown as number,
        title: d.title || 'KenLive Article',
        excerpt,
        url: `${window.location.origin}/article/${doc.id}`,
        featuredImageUrl:
          d.imageUrl || d.featuredImageUrl ||
          'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=800&q=80',
        categoryName: d.category
          ? d.category.charAt(0).toUpperCase() +
            d.category.slice(1).toLowerCase()
          : 'KenLive News',
        publishedAt: createdAt.toISOString(),
        timeAgo: calculateTimeAgo(createdAt),
        authorName: d.author || 'KenLive Desk',
      });
    });

    return articles;
  } catch (err) {
    console.warn('Kikuyu articles fetch failed:', err);
    return [];
  }
}
