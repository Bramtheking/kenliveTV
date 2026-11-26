import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Video } from 'lucide-react';

export const ShowDetail: React.FC = () => {
  const { slug } = useParams();

  return (
    <main className="min-h-screen flex items-center justify-center py-20 bg-[#070709] dark:bg-[#070709] light:bg-[#F8F9FA]">
      <div className="flex flex-col items-center gap-4 text-center px-4">
        <div className="p-5 rounded-full bg-[#C30D12]/10 border border-[#C30D12]/30">
          <Video className="w-10 h-10 text-[#C30D12]" />
        </div>
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white dark:text-white light:text-gray-900">
          {slug?.replace(/-/g, ' ') || 'Show Detail'}
        </h1>
        <p className="text-sm text-gray-400 light:text-gray-600 max-w-sm">
          Show details coming soon.
        </p>
        <Link
          to="/shows"
          className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-xl bg-[#14141A] dark:bg-[#14141A] light:bg-gray-100 text-white dark:text-white light:text-gray-900 font-bold text-sm uppercase tracking-wider border border-[#242430] dark:border-[#242430] light:border-gray-200 hover:bg-[#C30D12] hover:border-[#C30D12] hover:text-white transition-all"
        >
          <ArrowLeft className="w-4 h-4" /> All Shows
        </Link>
      </div>
    </main>
  );
};

export default ShowDetail;
