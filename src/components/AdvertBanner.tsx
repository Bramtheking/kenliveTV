import React, { useEffect, useState } from 'react';
import { subscribeToAdverts } from '../lib/adverts';
import type { Advert } from '../lib/adverts';

export const AdvertBanner: React.FC = () => {
  const [adverts, setAdverts] = useState<Advert[]>([]);

  useEffect(() => {
    const unsub = subscribeToAdverts(setAdverts);
    return () => unsub();
  }, []);

  if (adverts.length === 0) return null;

  return (
    <section className="my-8">
      {/* Section header */}
      <div className="mb-3">
        <span className="text-[10px] font-heading font-extrabold uppercase tracking-widest text-gray-500 dark:text-gray-500 light:text-gray-400">
          SPONSORED
        </span>
      </div>

      {adverts.length === 1 ? (
        /* Single advert — full width, centered */
        <div className="max-w-2xl mx-auto">
          <AdvertCard advert={adverts[0]} />
        </div>
      ) : (
        /* Multiple adverts — responsive grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {adverts.map((advert) => (
            <AdvertCard key={advert.id} advert={advert} />
          ))}
        </div>
      )}
    </section>
  );
};

interface AdvertCardProps {
  advert: Advert;
}

const AdvertCard: React.FC<AdvertCardProps> = ({ advert }) => {
  return (
    <a
      href={advert.linkUrl}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className="block relative rounded-2xl overflow-hidden bg-[#14141A] dark:bg-[#14141A] light:bg-white border border-[#242430] dark:border-[#242430] light:border-gray-200 hover:border-[#C30D12]/50 hover:shadow-xl transition-all duration-300 group"
    >
      {/* SPONSORED label */}
      <div className="absolute top-2 left-2 z-10">
        <span className="px-2 py-0.5 rounded text-[9px] font-heading font-extrabold uppercase tracking-widest bg-black/70 backdrop-blur-sm text-gray-300 border border-white/10">
          SPONSORED
        </span>
      </div>

      {/* Advert image */}
      {advert.imageUrl && (
        <div className="aspect-video overflow-hidden bg-gray-900">
          <img
            src={advert.imageUrl}
            alt={advert.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      )}

      {/* Text content */}
      <div className="p-4">
        <h3 className="font-heading font-bold text-sm text-white dark:text-white light:text-gray-900 group-hover:text-[#C30D12] transition-colors line-clamp-2 mb-1">
          {advert.title}
        </h3>
        {advert.body && (
          <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 line-clamp-2 leading-relaxed">
            {advert.body}
          </p>
        )}
      </div>
    </a>
  );
};

export default AdvertBanner;
