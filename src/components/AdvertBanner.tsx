import React, { useState, useEffect } from 'react';
import { subscribeToAdverts, Advert } from '../lib/adverts';

export const AdvertBanner: React.FC = () => {
  const [adverts, setAdverts] = useState<Advert[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const unsub = subscribeToAdverts((ads) => setAdverts(ads));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (adverts.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % adverts.length);
    }, 12000);
    return () => clearInterval(timer);
  }, [adverts.length]);

  if (adverts.length === 0) return null;

  const ad = adverts[currentIndex];

  return (
    <section className="my-8 sm:my-10">
      <div className="max-w-2xl mx-auto">
        <a
          href={ad.linkUrl || '#'}
          target={ad.linkUrl ? '_blank' : undefined}
          rel={ad.linkUrl ? 'noopener noreferrer' : undefined}
          className="block bg-[#14141A] dark:bg-[#14141A] light:bg-white border border-[#242430] dark:border-[#242430] light:border-gray-200 rounded-2xl p-3.5 shadow-lg hover:shadow-xl transition-all"
        >
          <div className="flex gap-3.5">
            {/* Left: Larger Image */}
            {ad.imageUrl && (
              <div className="flex-shrink-0">
                <img
                  src={ad.imageUrl}
                  alt={ad.title}
                  className="w-28 h-28 rounded-xl object-cover"
                />
              </div>
            )}

            {/* Right: Content */}
            <div className="flex-1 flex flex-col justify-between">
              {/* Top: Title + Ad Badge */}
              <div>
                <div className="flex items-start gap-2 mb-1.5">
                  <h3 className="flex-1 text-white dark:text-white light:text-gray-900 font-bold text-base leading-snug line-clamp-2">
                    {ad.title}
                  </h3>
                  <span className="flex-shrink-0 px-1.5 py-0.5 border border-gray-500 dark:border-gray-500 light:border-gray-400 text-gray-400 dark:text-gray-400 light:text-gray-600 text-xs font-semibold rounded">
                    Ad
                  </span>
                </div>

                {/* Body */}
                {ad.body && (
                  <p className="text-gray-400 dark:text-gray-400 light:text-gray-600 text-sm leading-relaxed line-clamp-2 mb-3">
                    {ad.body}
                  </p>
                )}
              </div>

              {/* Bottom: Sponsored + CTA */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  <span className="text-gray-500 text-xs">Sponsored</span>
                </div>

                {ad.linkUrl && (
                  <span className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-full transition">
                    Learn more
                  </span>
                )}
              </div>
            </div>
          </div>
        </a>
      </div>
    </section>
  );
};

export default AdvertBanner;
