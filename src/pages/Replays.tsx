import React from 'react';
import { PlayCircle } from 'lucide-react';

export const Replays: React.FC = () => {
  return (
    <main className="min-h-screen flex items-center justify-center py-20 bg-[#070709] dark:bg-[#070709] light:bg-[#F8F9FA]">
      <div className="flex flex-col items-center gap-4 text-center px-4">
        <div className="p-5 rounded-full bg-[#C30D12]/10 border border-[#C30D12]/30">
          <PlayCircle className="w-10 h-10 text-[#C30D12]" />
        </div>
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white dark:text-white light:text-gray-900">
          Replays & Clips
        </h1>
        <p className="text-sm text-gray-400 light:text-gray-600 max-w-sm">
          Catch-up content and highlights coming soon.
        </p>
      </div>
    </main>
  );
};

export default Replays;
