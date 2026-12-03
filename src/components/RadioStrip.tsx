import React from 'react';
import { ExternalLink } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';

const RADIO_EMBED_URL = 'https://radio.amiasradio.co.ke/public/kenlive/embed';

export const RadioStrip: React.FC = () => {
  return (
    <section className="my-8 sm:my-12">
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#0B5CAB]/90 via-[#0B2545] to-[#121218] border border-[#0B5CAB]/40 shadow-2xl p-5 sm:p-7 text-white">

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">

          {/* Left: Branding */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="shrink-0 bg-white rounded-xl p-3 shadow-lg">
              <img
                src="/kenlive_radio_logo.jpg"
                alt="KenLive Radio"
                className="h-16 w-auto object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded text-[10px] font-heading font-extrabold uppercase tracking-wider bg-blue-500 text-white shadow-sm">
                  LIVE AUDIO BROADCAST
                </span>
                <span className="text-xs text-blue-200">radio.kenlive.co.ke</span>
              </div>
              <h3 className="font-heading font-extrabold text-xl sm:text-2xl uppercase tracking-tight text-white leading-tight">
                Listen Live on KenLive Radio
              </h3>
              <p className="text-xs sm:text-sm text-blue-100/80 font-sans">
                Sauti Safi, Muziki Bora, na Habari Papo Hapo Moja kwa Moja
              </p>

              {/* External link */}
              <a
                href={SITE_CONFIG.network.radio}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 mt-2 text-xs text-blue-300 hover:text-white transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open full radio portal
              </a>
            </div>
          </div>

          {/* Right: Official AmiasRadio Embed Player */}
          <div className="flex-1 min-w-0 w-full md:max-w-lg">
            <iframe
              src={RADIO_EMBED_URL}
              frameBorder="0"
              allowTransparency={true}
              allow="autoplay"
              title="KenLive Radio Live Player"
              style={{ width: '100%', minHeight: '150px', height: '150px', border: 0, borderRadius: '12px' }}
            />
          </div>

        </div>
      </div>
    </section>
  );
};

export default RadioStrip;
