import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc, Timestamp } from 'firebase/firestore';
import { getDb } from '../lib/firebase';
import {
  Clock, User, ArrowLeft, ExternalLink, Share2,
  MessageCircle, Loader2, AlertCircle, Tag,
} from 'lucide-react';

interface ArticleData {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  author: string;
  category: string;
  imageUrl: string;
  createdAt: Date;
  updatedAt?: Date;
  featured: boolean;
}

function calculateTimeAgo(date: Date): string {
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 172800) return 'Yesterday';
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-KE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  }) + ' EAT';
}

export const ArticleDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [article, setArticle] = useState<ArticleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) { setNotFound(true); setLoading(false); return; }

    const db = getDb();
    if (!db) { setNotFound(true); setLoading(false); return; }

    getDoc(doc(db, 'articles', id)).then((snap) => {
      if (!snap.exists()) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      const d = snap.data();
      const createdAt: Date =
        d.createdAt instanceof Timestamp ? d.createdAt.toDate() : new Date(d.createdAt);
      const updatedAt: Date | undefined =
        d.updatedAt instanceof Timestamp ? d.updatedAt.toDate() : undefined;

      setArticle({
        id: snap.id,
        title: d.title || '',
        content: d.content || '',
        excerpt: d.excerpt || '',
        author: d.author || 'KenLive Desk',
        category: d.category || 'NEWS',
        imageUrl: d.imageUrl || '',
        createdAt,
        updatedAt,
        featured: d.featured ?? false,
      });
      setLoading(false);
    }).catch(() => {
      setNotFound(true);
      setLoading(false);
    });
  }, [id]);

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: article?.title, url });
    } else {
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleWhatsApp = () => {
    const text = `${article?.title} — ${window.location.href}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <Loader2 className="w-8 h-8 animate-spin text-[#C30D12]" />
          <span className="text-sm">Loading article…</span>
        </div>
      </main>
    );
  }

  // ── Not found ──────────────────────────────────────────────────────────────
  if (notFound || !article) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-4 text-center max-w-sm">
          <AlertCircle className="w-12 h-12 text-[#C30D12]" />
          <h1 className="font-heading text-2xl font-extrabold uppercase text-white dark:text-white light:text-gray-900">
            Article Not Found
          </h1>
          <p className="text-sm text-gray-400 light:text-gray-600">
            This article may have been removed or the link is incorrect.
          </p>
          <Link
            to="/news"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C30D12] text-white font-bold text-sm uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" /> Back to News
          </Link>
        </div>
      </main>
    );
  }

  const categoryLabel = article.category.charAt(0).toUpperCase() + article.category.slice(1).toLowerCase();

  return (
    <main className="min-h-screen py-8 sm:py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">

        {/* Back + category breadcrumb */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 light:text-gray-600 hover:text-white dark:hover:text-white light:hover:text-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <span className="text-gray-600">/</span>
          <Link to="/news" className="text-xs text-gray-400 light:text-gray-600 hover:text-[#C30D12]">News</Link>
          <span className="text-gray-600">/</span>
          <span className="px-2 py-0.5 rounded-md bg-[#C30D12] text-white text-[10px] font-heading font-extrabold uppercase tracking-wider">
            {categoryLabel}
          </span>
        </div>

        {/* Title */}
        <h1 className="font-heading text-2xl sm:text-4xl font-extrabold uppercase tracking-tight text-white dark:text-white light:text-gray-900 leading-tight mb-4">
          {article.title}
        </h1>

        {/* Meta: author + date + share */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-[#242430] dark:border-[#242430] light:border-gray-200">
          <div className="flex items-center gap-4 text-xs text-gray-400 light:text-gray-600">
            <span className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#C30D12]" />
              <span className="font-semibold text-gray-200 dark:text-gray-200 light:text-gray-800">
                {article.author}
              </span>
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#C30D12]" />
              <span title={formatDate(article.createdAt)}>
                {calculateTimeAgo(article.createdAt)}
              </span>
            </span>
          </div>

          {/* Share buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleWhatsApp}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider transition-all"
            >
              <MessageCircle className="w-3.5 h-3.5 fill-current" />
              <span>Share</span>
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1C26] dark:bg-[#1C1C26] light:bg-gray-100 hover:bg-[#282836] dark:hover:bg-[#282836] light:hover:bg-gray-200 text-gray-200 dark:text-gray-200 light:text-gray-800 text-xs font-bold uppercase tracking-wider border border-[#2B2B38] dark:border-[#2B2B38] light:border-gray-300 transition-all"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copied ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>
        </div>

        {/* Featured image */}
        {article.imageUrl && (
          <div className="relative aspect-video rounded-2xl overflow-hidden mb-8 bg-black/40">
            <img
              src={article.imageUrl}
              alt={article.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        )}

        {/* Excerpt / lead paragraph */}
        {article.excerpt && (
          <p className="text-base sm:text-lg text-gray-300 dark:text-gray-300 light:text-gray-700 leading-relaxed mb-6 font-medium border-l-4 border-[#C30D12] pl-4 italic">
            {article.excerpt.replace(/<[^>]*>/g, '')}
          </p>
        )}

        {/* Full article content (HTML from Firestore) */}
        <div
          className="prose prose-sm sm:prose-base max-w-none
            prose-headings:font-heading prose-headings:uppercase prose-headings:tracking-tight
            prose-headings:text-white dark:prose-headings:text-white prose-headings:light:text-gray-900
            prose-p:text-gray-300 dark:prose-p:text-gray-300 prose-p:light:text-gray-700
            prose-p:leading-relaxed prose-p:text-sm sm:prose-p:text-base
            prose-a:text-[#C30D12] prose-a:no-underline hover:prose-a:underline
            prose-strong:text-white dark:prose-strong:text-white prose-strong:light:text-gray-900
            prose-li:text-gray-300 dark:prose-li:text-gray-300 prose-li:light:text-gray-700
            prose-img:rounded-xl prose-img:w-full
            prose-blockquote:border-[#C30D12] prose-blockquote:text-gray-300"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />

        {/* Footer: updated date + category tag */}
        <div className="mt-10 pt-6 border-t border-[#242430] dark:border-[#242430] light:border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            {article.updatedAt && (
              <span>Updated: {formatDate(article.updatedAt)}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Tag className="w-3.5 h-3.5 text-gray-500" />
            <Link
              to={`/news?category=${article.category.toLowerCase()}`}
              className="text-xs text-[#C30D12] font-semibold hover:underline uppercase tracking-wider"
            >
              {categoryLabel}
            </Link>
          </div>
        </div>

        {/* Back to news CTA */}
        <div className="mt-8 flex justify-center">
          <Link
            to="/news"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#14141A] dark:bg-[#14141A] light:bg-gray-100 hover:bg-[#C30D12] text-gray-300 dark:text-gray-300 light:text-gray-700 hover:text-white font-heading font-bold text-sm uppercase tracking-wider border border-[#242430] dark:border-[#242430] light:border-gray-200 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            More News
          </Link>
        </div>

      </div>
    </main>
  );
};

export default ArticleDetail;
