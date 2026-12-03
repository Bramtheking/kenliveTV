import React, { useState, useEffect } from 'react';
import { ExternalLink, Clock, Search } from 'lucide-react';
import { loadArticles, loadKikuyuArticles } from '../lib/articles';
import { fetchEnglishRSSNews, RSSArticle } from '../lib/rss';
import type { NewsArticle } from '../lib/wordpress';

type LanguageTab = 'english' | 'kiswahili' | 'kikuyu';

export const News: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<LanguageTab>('english');
  const [englishArticles, setEnglishArticles] = useState<RSSArticle[]>([]);
  const [kiswahiliArticles, setKiswahiliArticles] = useState<NewsArticle[]>([]);
  const [kikuyuArticles, setKikuyuArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setLoading(true);
    if (currentTab === 'english') {
      fetchEnglishRSSNews().then((arts) => {
        setEnglishArticles(arts);
        setLoading(false);
      });
    } else if (currentTab === 'kiswahili') {
      loadArticles(selectedCategory === 'all' ? undefined : selectedCategory).then((res) => {
        setKiswahiliArticles(res.articles);
        setLoading(false);
      });
    } else if (currentTab === 'kikuyu') {
      loadKikuyuArticles().then((arts) => {
        setKikuyuArticles(arts);
        setLoading(false);
      });
    }
  }, [currentTab, selectedCategory]);

  const categories = [
    { slug: 'all', label: 'All' },
    { slug: 'politics', label: 'Politics' },
    { slug: 'business', label: 'Business' },
    { slug: 'health', label: 'Health' },
    { slug: 'sports', label: 'Sports' },
    { slug: 'generalnews', label: 'General' },
  ];

  const filteredEnglish = englishArticles.filter((a) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q);
  });

  const filteredKiswahili = kiswahiliArticles.filter((a) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q);
  });

  const filteredKikuyu = kikuyuArticles.filter((a) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q);
  });

  return (
    <main className="min-h-screen py-8 sm:py-12 bg-[#070709] dark:bg-[#070709] light:bg-[#F8F9FA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#C30D12] text-white text-[11px] font-heading font-extrabold uppercase tracking-wider">
                HABARI ZA KENLIVE
              </span>
            </div>
            <h1 className="font-heading text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-white dark:text-white light:text-gray-900 leading-tight">
              KenLive News Desk
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 light:text-gray-600 mt-1 max-w-2xl">
              Curated reporting in English, Kiswahili, and Gĩkũyũ.
            </p>
          </div>
        </div>

        {/* Language Tabs */}
        <div className="flex items-center gap-3 mb-6 overflow-x-auto pb-1">
          <button
            onClick={() => setCurrentTab('english')}
            className={`shrink-0 px-5 py-2.5 rounded-xl text-sm font-heading font-extrabold uppercase tracking-wider transition-all ${
              currentTab === 'english'
                ? 'bg-[#C30D12] text-white shadow-lg shadow-[#C30D12]/20'
                : 'bg-[#14141A] dark:bg-[#14141A] light:bg-white text-gray-300 dark:text-gray-300 light:text-gray-700 border border-[#242430] dark:border-[#242430] light:border-gray-300'
            }`}
          >
            English
          </button>
          <button
            onClick={() => setCurrentTab('kiswahili')}
            className={`shrink-0 px-5 py-2.5 rounded-xl text-sm font-heading font-extrabold uppercase tracking-wider transition-all ${
              currentTab === 'kiswahili'
                ? 'bg-[#C30D12] text-white shadow-lg shadow-[#C30D12]/20'
                : 'bg-[#14141A] dark:bg-[#14141A] light:bg-white text-gray-300 dark:text-gray-300 light:text-gray-700 border border-[#242430] dark:border-[#242430] light:border-gray-300'
            }`}
          >
            Kiswahili
          </button>
          <button
            onClick={() => setCurrentTab('kikuyu')}
            className={`shrink-0 px-5 py-2.5 rounded-xl text-sm font-heading font-extrabold uppercase tracking-wider transition-all ${
              currentTab === 'kikuyu'
                ? 'bg-[#C30D12] text-white shadow-lg shadow-[#C30D12]/20'
                : 'bg-[#14141A] dark:bg-[#14141A] light:bg-white text-gray-300 dark:text-gray-300 light:text-gray-700 border border-[#242430] dark:border-[#242430] light:border-gray-300'
            }`}
          >
            Gĩkũyũ
          </button>
        </div>

        {/* Category filters + search (hide on Kikuyu tab) */}
        {currentTab !== 'kikuyu' && (
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {categories.map((c) => (
                <button
                  key={c.slug}
                  onClick={() => setSelectedCategory(c.slug)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-xs font-heading font-extrabold uppercase tracking-wider transition-all ${
                    selectedCategory === c.slug
                      ? 'bg-[#C30D12] text-white shadow-lg shadow-[#C30D12]/20'
                      : 'bg-[#14141A] dark:bg-[#14141A] light:bg-white text-gray-300 dark:text-gray-300 light:text-gray-700 border border-[#242430] dark:border-[#242430] light:border-gray-300'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search news..."
                className="w-full bg-[#14141A] dark:bg-[#14141A] light:bg-white text-white dark:text-white light:text-gray-900 text-xs pl-9 pr-4 py-2.5 rounded-xl border border-[#242430] dark:border-[#242430] light:border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#C30D12]"
              />
            </div>
          </div>
        )}

        {/* Kikuyu articles */}
        {currentTab === 'kikuyu' && !loading && filteredKikuyu.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredKikuyu.map((art) => (
              <a
                key={art.id}
                href={art.url}
                className="group rounded-2xl overflow-hidden bg-[#14141A] dark:bg-[#14141A] light:bg-white border border-[#242430] dark:border-[#242430] light:border-gray-200 hover:border-[#C30D12]/60 hover:shadow-2xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-video overflow-hidden bg-black/60">
                    <img
                      src={art.featuredImageUrl}
                      alt={art.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-heading font-extrabold uppercase tracking-wider bg-[#C30D12] text-white shadow-md">
                        {art.categoryName}
                      </span>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-[11px] text-gray-400 light:text-gray-500 mb-2">
                      <Clock className="w-3 h-3 text-[#C30D12]" />
                      <span>{art.timeAgo}</span>
                      <span>•</span>
                      <span className="truncate">{art.authorName}</span>
                    </div>
                    <h3 className="font-heading font-extrabold text-lg uppercase tracking-tight text-white dark:text-white light:text-gray-900 group-hover:text-[#C30D12] transition-colors line-clamp-2 leading-snug">
                      {art.title}
                    </h3>
                    <p className="text-xs text-gray-300 dark:text-gray-300 light:text-gray-600 mt-2 line-clamp-3 leading-relaxed">
                      {art.excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3.5 border-t border-[#20202B] dark:border-[#20202B] light:border-gray-100 flex items-center justify-between text-xs font-semibold text-gray-400 light:text-gray-600 group-hover:text-[#C30D12] transition-colors bg-[#121216] dark:bg-[#121216] light:bg-gray-50">
                  <span>Soma Zaidi</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              </a>
            ))}
          </div>
        )}

        {/* Kikuyu empty state */}
        {currentTab === 'kikuyu' && !loading && filteredKikuyu.length === 0 && (
          <div className="text-center py-20">
            <h2 className="font-heading text-2xl font-extrabold uppercase text-white dark:text-white light:text-gray-900 mb-2">
              Hakuna Habari Bado
            </h2>
            <p className="text-sm text-gray-400 light:text-gray-600">
              No Gĩkũyũ articles have been published yet.
            </p>
          </div>
        )}

        {/* English articles */}
        {currentTab === 'english' && !loading && filteredEnglish.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEnglish.map((art) => (
              <a
                key={art.id}
                href={art.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-2xl overflow-hidden bg-[#14141A] dark:bg-[#14141A] light:bg-white border border-[#242430] dark:border-[#242430] light:border-gray-200 hover:border-[#C30D12]/60 hover:shadow-2xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {art.imageUrl && (
                    <div className="relative aspect-video overflow-hidden bg-black/60">
                      <img
                        src={art.imageUrl}
                        alt={art.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3">
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-heading font-extrabold uppercase tracking-wider bg-[#C30D12] text-white shadow-md">
                          {art.category}
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-[11px] text-gray-400 light:text-gray-500 mb-2">
                      <Clock className="w-3 h-3 text-[#C30D12]" />
                      <span>{art.publishedAt.toLocaleDateString()}</span>
                      <span>•</span>
                      <span className="truncate">{art.author}</span>
                    </div>
                    <h3 className="font-heading font-extrabold text-lg uppercase tracking-tight text-white dark:text-white light:text-gray-900 group-hover:text-[#C30D12] transition-colors line-clamp-2 leading-snug">
                      {art.title}
                    </h3>
                    <p className="text-xs text-gray-300 dark:text-gray-300 light:text-gray-600 mt-2 line-clamp-3 leading-relaxed">
                      {art.excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3.5 border-t border-[#20202B] dark:border-[#20202B] light:border-gray-100 flex items-center justify-between text-xs font-semibold text-gray-400 light:text-gray-600 group-hover:text-[#C30D12] transition-colors bg-[#121216] dark:bg-[#121216] light:bg-gray-50">
                  <span>Read Full Story</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              </a>
            ))}
          </div>
        )}

        {/* Kiswahili articles */}
        {currentTab === 'kiswahili' && !loading && filteredKiswahili.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredKiswahili.map((art) => (
              <a
                key={art.id}
                href={art.url}
                className="group rounded-2xl overflow-hidden bg-[#14141A] dark:bg-[#14141A] light:bg-white border border-[#242430] dark:border-[#242430] light:border-gray-200 hover:border-[#C30D12]/60 hover:shadow-2xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-video overflow-hidden bg-black/60">
                    <img
                      src={art.featuredImageUrl}
                      alt={art.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-heading font-extrabold uppercase tracking-wider bg-[#C30D12] text-white shadow-md">
                        {art.categoryName}
                      </span>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-[11px] text-gray-400 light:text-gray-500 mb-2">
                      <Clock className="w-3 h-3 text-[#C30D12]" />
                      <span>{art.timeAgo}</span>
                      <span>•</span>
                      <span className="truncate">{art.authorName}</span>
                    </div>
                    <h3 className="font-heading font-extrabold text-lg uppercase tracking-tight text-white dark:text-white light:text-gray-900 group-hover:text-[#C30D12] transition-colors line-clamp-2 leading-snug">
                      {art.title}
                    </h3>
                    <p className="text-xs text-gray-300 dark:text-gray-300 light:text-gray-600 mt-2 line-clamp-3 leading-relaxed">
                      {art.excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3.5 border-t border-[#20202B] dark:border-[#20202B] light:border-gray-100 flex items-center justify-between text-xs font-semibold text-gray-400 light:text-gray-600 group-hover:text-[#C30D12] transition-colors bg-[#121216] dark:bg-[#121216] light:bg-gray-50">
                  <span>Soma Zaidi</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              </a>
            ))}
          </div>
        )}

        {/* Loading */}
        {loading && currentTab !== 'kikuyu' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="rounded-2xl overflow-hidden bg-[#14141A] dark:bg-[#14141A] light:bg-white border border-[#242430] dark:border-[#242430] light:border-gray-200 animate-pulse p-4 space-y-3">
                <div className="aspect-video bg-gray-800 dark:bg-gray-800 light:bg-gray-200 rounded-xl" />
                <div className="h-4 bg-gray-800 dark:bg-gray-800 light:bg-gray-200 rounded w-1/3" />
                <div className="h-5 bg-gray-800 dark:bg-gray-800 light:bg-gray-200 rounded w-5/6" />
                <div className="h-4 bg-gray-800 dark:bg-gray-800 light:bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        )}

      </div>
    </main>
  );
};

export default News;
