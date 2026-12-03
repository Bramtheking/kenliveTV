import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Loader2,
  AlertCircle,
  Trash2,
  Plus,
  CheckCircle2,
  LogOut,
  Megaphone,
  Newspaper,
  Upload,
  BookOpen,
} from 'lucide-react';
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { getDb } from '../../lib/firebase';
import { adminSignOut, onAdminAuthChange } from '../../lib/adminAuth';
import type { User } from 'firebase/auth';

// ── Types ─────────────────────────────────────────────────────────────────────

interface AdvertDoc {
  id: string;
  title: string;
  isActive: boolean;
}

interface ArticleDoc {
  id: string;
  title: string;
  category: string;
}

type DashTab = 'adverts' | 'articles' | 'kikuyu';

// ── Cloudinary Upload ─────────────────────────────────────────────────────────

const CLOUDINARY_CLOUD = 'dlvgrs5vp';
const CLOUDINARY_PRESET = 'kenlive_preset';
const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`;

async function uploadToCloudinary(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_PRESET);

  const res = await fetch(CLOUDINARY_URL, { method: 'POST', body: formData });
  if (!res.ok) throw new Error(`Cloudinary upload failed: ${res.status}`);
  const data = await res.json();
  return data.secure_url as string;
}

// ── AdminDashboard ─────────────────────────────────────────────────────────────

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<DashTab>('adverts');

  // Auth guard
  useEffect(() => {
    const unsub = onAdminAuthChange((u) => {
      setUser(u);
      setAuthChecked(true);
      if (!u) navigate('/admin', { replace: true });
    });
    return () => unsub();
  }, [navigate]);

  const handleSignOut = async () => {
    await adminSignOut();
    navigate('/admin', { replace: true });
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#070709] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#C30D12] animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#070709] text-white">
      {/* Header */}
      <header className="border-b border-[#242430] bg-[#0E0E12] px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-white rounded-xl p-1.5 border border-gray-200">
            <img
              src="/kenlive_logo.png"
              alt="KenLive TV"
              className="h-9 w-auto object-contain"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          </div>
          <div>
            <h1 className="font-heading font-extrabold text-lg uppercase tracking-tight leading-none">
              Admin Dashboard
            </h1>
            <p className="text-xs text-gray-400">{user.email}</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1C26] hover:bg-[#C30D12] text-gray-300 hover:text-white text-xs font-bold uppercase tracking-wider transition-all border border-[#313142] hover:border-[#C30D12]"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </header>

      {/* Tab Bar */}
      <div className="border-b border-[#242430] bg-[#0E0E12] px-4 sm:px-6 lg:px-8 flex gap-1">
        {(
          [
            { id: 'adverts',  label: 'Adverts',  Icon: Megaphone },
            { id: 'articles', label: 'Articles', Icon: Newspaper },
            { id: 'kikuyu',   label: 'Gĩkũyũ',  Icon: BookOpen  },
          ] as { id: DashTab; label: string; Icon: React.FC<{ className?: string }> }[]
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-5 py-3.5 text-sm font-heading font-bold uppercase tracking-wider border-b-2 transition-colors ${
              activeTab === id
                ? 'border-[#C30D12] text-white'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'adverts' && <AdvertsTab />}
        {activeTab === 'articles' && <ArticlesTab />}
        {activeTab === 'kikuyu' && <KikuyuTab />}
      </div>
    </div>
  );
};

// ── Adverts Tab ───────────────────────────────────────────────────────────────

const AdvertsTab: React.FC = () => {
  const [adverts, setAdverts] = useState<AdvertDoc[]>([]);
  const [listLoading, setListLoading] = useState(true);

  // Form state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAdverts = async () => {
    setListLoading(true);
    const db = getDb();
    if (!db) { setListLoading(false); return; }
    const snap = await getDocs(query(collection(db, 'adverts'), orderBy('createdAt', 'desc')));
    const list: AdvertDoc[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, title: d.data().title || '', isActive: d.data().isActive ?? true });
    });
    setAdverts(list);
    setListLoading(false);
  };

  useEffect(() => { loadAdverts(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this advert?')) return;
    const db = getDb();
    if (!db) return;
    await deleteDoc(doc(db, 'adverts', id));
    setAdverts((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitMsg(null);
    try {
      let imageUrl = '';
      if (imageFile) {
        imageUrl = await uploadToCloudinary(imageFile);
      }
      const db = getDb();
      if (!db) throw new Error('Firestore not available');
      await addDoc(collection(db, 'adverts'), {
        title,
        body,
        imageUrl,
        linkUrl,
        isActive,
        createdAt: serverTimestamp(),
      });
      setSubmitMsg({ type: 'success', text: 'Advert published successfully!' });
      setTitle(''); setBody(''); setImageFile(null); setLinkUrl(''); setIsActive(true);
      loadAdverts();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSubmitMsg({ type: 'error', text: `Failed: ${msg}` });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Existing Adverts */}
      <section>
        <h2 className="font-heading font-extrabold text-lg uppercase tracking-tight mb-4 flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#C30D12]" />
          Current Adverts
        </h2>
        {listLoading ? (
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading…
          </div>
        ) : adverts.length === 0 ? (
          <p className="text-gray-500 text-sm">No adverts yet.</p>
        ) : (
          <div className="space-y-2">
            {adverts.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#14141A] border border-[#242430]"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`h-2 w-2 rounded-full ${a.isActive ? 'bg-emerald-500' : 'bg-gray-500'}`}
                  />
                  <span className="text-sm font-medium text-gray-200">{a.title || '(untitled)'}</span>
                </div>
                <button
                  onClick={() => handleDelete(a.id)}
                  className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-950/40 transition-colors"
                  aria-label="Delete advert"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add New Advert Form */}
      <section>
        <h2 className="font-heading font-extrabold text-lg uppercase tracking-tight mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#C30D12]" />
          Add New Advert
        </h2>

        {submitMsg && (
          <div
            className={`flex items-center gap-2 p-3 mb-5 rounded-xl text-xs border ${
              submitMsg.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-red-950/60 border-red-500/40 text-red-300'
            }`}
          >
            {submitMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{submitMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-[#14141A] border border-[#242430] rounded-2xl p-6 space-y-4">
          <FormField label="Title">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputCls}
              placeholder="Advert headline"
            />
          </FormField>

          <FormField label="Body / Description">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              className={inputCls}
              placeholder="Short description"
            />
          </FormField>

          <FormField label="Image">
            <label className="flex items-center gap-2 cursor-pointer w-fit">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1C1C26] border border-[#313142] text-gray-300 text-xs font-semibold hover:border-[#C30D12] transition-colors">
                <Upload className="w-4 h-4" />
                {imageFile ? imageFile.name : 'Choose image file'}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </FormField>

          <FormField label="Link URL">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className={inputCls}
              placeholder="https://..."
            />
          </FormField>

          <FormField label="">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-[#C30D12] rounded"
              />
              <span className="text-sm text-gray-300">Active (show on site)</span>
            </label>
          </FormField>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#C30D12] hover:bg-[#A0090E] active:scale-95 text-white font-heading font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {submitting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Publishing…</>
            ) : (
              <><Plus className="w-4 h-4" /> Publish Advert</>
            )}
          </button>
        </form>
      </section>
    </div>
  );
};

// ── Articles Tab ──────────────────────────────────────────────────────────────

const ARTICLE_CATEGORIES = [
  'POLITICS', 'BUSINESS', 'HEALTH', 'SPORTS', 'GENERALNEWS', 'CULTURE',
];

const ArticlesTab: React.FC = () => {
  const [articles, setArticles] = useState<ArticleDoc[]>([]);
  const [listLoading, setListLoading] = useState(true);

  // Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('POLITICS');
  const [author, setAuthor] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [featured, setFeatured] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadArticles = async () => {
    setListLoading(true);
    const db = getDb();
    if (!db) { setListLoading(false); return; }
    const snap = await getDocs(query(collection(db, 'articles'), orderBy('createdAt', 'desc')));
    const list: ArticleDoc[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, title: d.data().title || '', category: d.data().category || '' });
    });
    setArticles(list);
    setListLoading(false);
  };

  useEffect(() => { loadArticles(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this article?')) return;
    const db = getDb();
    if (!db) return;
    await deleteDoc(doc(db, 'articles', id));
    setArticles((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitMsg(null);
    try {
      let imageUrl = '';
      if (imageFile) {
        imageUrl = await uploadToCloudinary(imageFile);
      }
      const db = getDb();
      if (!db) throw new Error('Firestore not available');
      await addDoc(collection(db, 'articles'), {
        title,
        category,
        author,
        excerpt,
        content,
        imageUrl,
        featured,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmitMsg({ type: 'success', text: 'Article published successfully!' });
      setTitle(''); setCategory('POLITICS'); setAuthor(''); setExcerpt('');
      setContent(''); setImageFile(null); setFeatured(false);
      loadArticles();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSubmitMsg({ type: 'error', text: `Failed: ${msg}` });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Existing Articles */}
      <section>
        <h2 className="font-heading font-extrabold text-lg uppercase tracking-tight mb-4 flex items-center gap-2">
          <Newspaper className="w-5 h-5 text-[#C30D12]" />
          Current Articles
        </h2>
        {listLoading ? (
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading…
          </div>
        ) : articles.length === 0 ? (
          <p className="text-gray-500 text-sm">No articles yet.</p>
        ) : (
          <div className="space-y-2">
            {articles.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#14141A] border border-[#242430]"
              >
                <div>
                  <span className="text-sm font-medium text-gray-200">{a.title || '(untitled)'}</span>
                  <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#1C1C26] text-gray-400 border border-[#313142]">
                    {a.category}
                  </span>
                </div>
                <button
                  onClick={() => handleDelete(a.id)}
                  className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-950/40 transition-colors"
                  aria-label="Delete article"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add New Article Form */}
      <section>
        <h2 className="font-heading font-extrabold text-lg uppercase tracking-tight mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#C30D12]" />
          Add New Article
        </h2>

        {submitMsg && (
          <div
            className={`flex items-center gap-2 p-3 mb-5 rounded-xl text-xs border ${
              submitMsg.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-red-950/60 border-red-500/40 text-red-300'
            }`}
          >
            {submitMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{submitMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-[#14141A] border border-[#242430] rounded-2xl p-6 space-y-4">
          <FormField label="Title">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputCls}
              placeholder="Article headline"
            />
          </FormField>

          <FormField label="Category">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputCls}
            >
              {ARTICLE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </FormField>

          <FormField label="Author">
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className={inputCls}
              placeholder="Reporter name"
            />
          </FormField>

          <FormField label="Excerpt">
            <textarea
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={2}
              className={inputCls}
              placeholder="Short summary (1–2 sentences)"
            />
          </FormField>

          <FormField label="Content (HTML)">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              className={`${inputCls} font-mono text-xs`}
              placeholder="<p>Article body…</p>"
            />
          </FormField>

          <FormField label="Featured Image">
            <label className="flex items-center gap-2 cursor-pointer w-fit">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1C1C26] border border-[#313142] text-gray-300 text-xs font-semibold hover:border-[#C30D12] transition-colors">
                <Upload className="w-4 h-4" />
                {imageFile ? imageFile.name : 'Choose image file'}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </FormField>

          <FormField label="">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#C30D12] rounded"
              />
              <span className="text-sm text-gray-300">Featured article</span>
            </label>
          </FormField>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#C30D12] hover:bg-[#A0090E] active:scale-95 text-white font-heading font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {submitting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Publishing…</>
            ) : (
              <><Plus className="w-4 h-4" /> Publish Article</>
            )}
          </button>
        </form>
      </section>
    </div>
  );
};

// ── Kikuyu Tab ───────────────────────────────────────────────────────────────

interface KikuyuDoc {
  id: string;
  title: string;
  category: string;
}

const KikuyuTab: React.FC = () => {
  const [articles, setArticles] = useState<KikuyuDoc[]>([]);
  const [listLoading, setListLoading] = useState(true);

  // Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('POLITICS');
  const [author, setAuthor] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [featured, setFeatured] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadArticles = async () => {
    setListLoading(true);
    const db = getDb();
    if (!db) { setListLoading(false); return; }
    // Query only Kikuyu articles
    const snap = await getDocs(
      query(
        collection(db, 'articles'),
        where('language', '==', 'kikuyu'),
        orderBy('createdAt', 'desc')
      )
    );
    const list: KikuyuDoc[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, title: d.data().title || '', category: d.data().category || '' });
    });
    setArticles(list);
    setListLoading(false);
  };

  useEffect(() => { loadArticles(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this Gĩkũyũ article?')) return;
    const db = getDb();
    if (!db) return;
    await deleteDoc(doc(db, 'articles', id));
    setArticles((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitMsg(null);
    try {
      let imageUrl = '';
      if (imageFile) {
        imageUrl = await uploadToCloudinary(imageFile);
      }
      const db = getDb();
      if (!db) throw new Error('Firestore not available');
      await addDoc(collection(db, 'articles'), {
        title,
        category,
        author,
        excerpt,
        content,
        imageUrl,
        featured,
        language: 'kikuyu', // Important: mark as Kikuyu
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmitMsg({ type: 'success', text: 'Gĩkũyũ article published successfully!' });
      setTitle(''); setCategory('POLITICS'); setAuthor(''); setExcerpt('');
      setContent(''); setImageFile(null); setFeatured(false);
      loadArticles();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSubmitMsg({ type: 'error', text: `Failed: ${msg}` });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Existing Kikuyu Articles */}
      <section>
        <h2 className="font-heading font-extrabold text-lg uppercase tracking-tight mb-4 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#C30D12]" />
          Gĩkũyũ Articles
        </h2>
        {listLoading ? (
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading…
          </div>
        ) : articles.length === 0 ? (
          <p className="text-gray-500 text-sm">No Gĩkũyũ articles yet.</p>
        ) : (
          <div className="space-y-2">
            {articles.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#14141A] border border-[#242430]"
              >
                <div>
                  <span className="text-sm font-medium text-gray-200">{a.title || '(untitled)'}</span>
                  <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#1C1C26] text-gray-400 border border-[#313142]">
                    {a.category}
                  </span>
                </div>
                <button
                  onClick={() => handleDelete(a.id)}
                  className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-950/40 transition-colors"
                  aria-label="Delete article"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add New Kikuyu Article Form */}
      <section>
        <h2 className="font-heading font-extrabold text-lg uppercase tracking-tight mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#C30D12]" />
          Add New Gĩkũyũ Article
        </h2>

        {submitMsg && (
          <div
            className={`flex items-center gap-2 p-3 mb-5 rounded-xl text-xs border ${
              submitMsg.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-red-950/60 border-red-500/40 text-red-300'
            }`}
          >
            {submitMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{submitMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-[#14141A] border border-[#242430] rounded-2xl p-6 space-y-4">
          <FormField label="Title (Gĩkũyũ)">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputCls}
              placeholder="Article headline"
            />
          </FormField>

          <FormField label="Category">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputCls}
            >
              {ARTICLE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </FormField>

          <FormField label="Author">
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className={inputCls}
              placeholder="Reporter name"
            />
          </FormField>

          <FormField label="Excerpt">
            <textarea
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={2}
              className={inputCls}
              placeholder="Short summary (1–2 sentences)"
            />
          </FormField>

          <FormField label="Content (simple text for now)">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={10}
              className={inputCls}
              placeholder="Article body in Gĩkũyũ..."
            />
          </FormField>

          <FormField label="Featured Image">
            <label className="flex items-center gap-2 cursor-pointer w-fit">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1C1C26] border border-[#313142] text-gray-300 text-xs font-semibold hover:border-[#C30D12] transition-colors">
                <Upload className="w-4 h-4" />
                {imageFile ? imageFile.name : 'Choose image file'}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </FormField>

          <FormField label="">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#C30D12] rounded"
              />
              <span className="text-sm text-gray-300">Featured article</span>
            </label>
          </FormField>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#C30D12] hover:bg-[#A0090E] active:scale-95 text-white font-heading font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {submitting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Publishing…</>
            ) : (
              <><Plus className="w-4 h-4" /> Publish Article</>
            )}
          </button>
        </form>
      </section>
    </div>
  );
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const inputCls =
  'w-full bg-[#1C1C26] text-white placeholder-gray-500 text-sm px-4 py-2.5 rounded-xl border border-[#313142] focus:outline-none focus:ring-2 focus:ring-[#C30D12] transition-all';

const FormField: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    {label && (
      <label className="block text-xs font-semibold text-gray-300 mb-1.5 uppercase tracking-wider">
        {label}
      </label>
    )}
    {children}
  </div>
);

export default AdminDashboard;
