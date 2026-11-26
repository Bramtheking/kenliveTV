import React from 'react';
import { Link } from 'react-router-dom';
import { Megaphone, ChevronRight, Handshake } from 'lucide-react';

export const SponsorsRow: React.FC = () => {
  return (
    <section className="my-10 sm:my-14 border-t border-[#242430] dark:border-[#242430] light:border-gray-200 pt-8 sm:pt-10">
      <div className="flex flex-col items-center text-center gap-4 py-8">
        <div className="p-4 rounded-full bg-[#C30D12]/10 border border-[#C30D12]/30">
          <Handshake className="w-10 h-10 text-[#C30D12]" />
        </div>
        <div>
          <h3 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-white dark:text-white light:text-gray-900 mb-2">
            Partner With KenLive
          </h3>
          <p className="text-sm text-gray-400 light:text-gray-600 max-w-2xl">
            Reach over 500,000 daily viewers across Kenya with targeted advertising, sponsored segments, and live event coverage.
          </p>
        </div>
        <Link
          to="/advertise"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C30D12] hover:bg-[#A0090E] text-white font-heading font-bold text-sm uppercase tracking-wider transition-all shadow-lg"
        >
          <Megaphone className="w-4 h-4" />
          <span>Advertise With KenLive TV</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
};

export default SponsorsRow;
