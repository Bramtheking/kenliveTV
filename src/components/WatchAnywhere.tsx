import React, { useState } from 'react';
import { Smartphone, Tv, Check, BellRing, Sparkles, Send, Loader2, AlertCircle } from 'lucide-react';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { getDb } from '../lib/firebase';

export const WatchAnywhere: React.FC = () => {
  const [contactInput, setContactInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'duplicate'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const contact = contactInput.trim();
    if (contact.length < 4) return;

    setStatus('loading');

    try {
      const db = getDb();

      if (!db) {
        // Firestore not configured — still give success UX
        setStatus('success');
        setContactInput('');
        return;
      }

      // Check for duplicate
      const q = query(
        collection(db, 'subscribers'),
        where('contact', '==', contact)
      );
      const existing = await getDocs(q);
      if (!existing.empty) {
        setStatus('duplicate');
        return;
      }

      // Save to Firestore subscribers collection
      await addDoc(collection(db, 'subscribers'), {
        contact,
        source: 'tv_app_alert',
        createdAt: serverTimestamp(),
      });

      setStatus('success');
      setContactInput('');
    } catch (err) {
      console.error('Subscriber save failed:', err);
      setStatus('error');
    }
  };

  const reset = () => setStatus('idle');

  return (
    <section className="my-10 sm:my-16">
      <div className="rounded-3xl bg-gradient-to-br from-[#181822] via-[#121218] to-[#0D0D12] dark:from-[#181822] dark:via-[#121218] dark:to-[#0D0D12] light:from-white light:via-gray-50 light:to-gray-100 border border-[#2B2B38] dark:border-[#2B2B38] light:border-gray-200 p-6 sm:p-10 relative overflow-hidden shadow-2xl">

        {/* Glow accents */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#C30D12]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#0B5CAB]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">

          {/* Left: info & signup */}
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C30D12]/20 border border-[#C30D12]/40 text-[#C30D12] text-xs font-heading font-extrabold uppercase tracking-widest mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Multi-Platform Broadcasting</span>
            </div>

            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white dark:text-white light:text-gray-900 mb-2 leading-tight">
              Watch KenLive TV Anywhere, <span className="text-[#C30D12]">Anytime</span>
            </h2>

            <p className="text-sm text-gray-300 dark:text-gray-300 light:text-gray-600 mb-6 leading-relaxed">
              Tazama matangazo ya moja kwa moja kwenye simu yako, kompyuta, au Smart TV bila kukatizwa. Optimized for low-latency and light data consumption across all 47 counties.
            </p>

            {/* Platform badges */}
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-black border border-white/20 shadow-lg">
                <div className="text-xl">▶</div>
                <div className="text-left">
                  <div className="text-[10px] uppercase font-bold text-gray-400 leading-none">COMING SOON ON</div>
                  <div className="font-heading font-extrabold text-sm text-white leading-tight">Google Play</div>
                </div>
              </div>
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#20202C] dark:bg-[#20202C] light:bg-gray-100 border border-white/10 dark:border-white/10 light:border-gray-200 text-gray-200 dark:text-gray-200 light:text-gray-700">
                <Tv className="w-4 h-4 text-[#0B5CAB]" />
                <span className="text-xs font-heading font-bold uppercase tracking-wider">Android TV & Apple AirPlay</span>
              </div>
            </div>

            {/* Notify form */}
            <div className="bg-[#14141A] dark:bg-[#14141A] light:bg-white border border-[#2B2B38] dark:border-[#2B2B38] light:border-gray-200 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-2">
                <BellRing className="w-4 h-4 text-amber-400" />
                <span className="font-heading font-bold text-sm uppercase text-white dark:text-white light:text-gray-900 tracking-wide">
                  Get Notified When Mobile App Drops
                </span>
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 mb-3">
                Enter your WhatsApp number or Email to receive the direct download link and early access features.
              </p>

              {/* Success state */}
              {status === 'success' && (
                <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 font-medium">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Asante! You're on the VIP early access list. We'll alert you on launch day.</span>
                </div>
              )}

              {/* Duplicate state */}
              {status === 'duplicate' && (
                <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>You're already on the list! We'll notify you on launch day.</span>
                  </div>
                  <button onClick={reset} className="underline font-semibold shrink-0">OK</button>
                </div>
              )}

              {/* Error state */}
              {status === 'error' && (
                <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Something went wrong. Please try again.</span>
                  </div>
                  <button onClick={reset} className="underline font-semibold shrink-0">Retry</button>
                </div>
              )}

              {/* Form — hidden after success */}
              {(status === 'idle' || status === 'loading') && (
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    value={contactInput}
                    onChange={(e) => setContactInput(e.target.value)}
                    placeholder="WhatsApp No (+254...) or Email"
                    className="flex-1 bg-[#1C1C26] dark:bg-[#1C1C26] light:bg-gray-50 text-white dark:text-white light:text-gray-900 placeholder-gray-500 text-xs px-3.5 py-2.5 rounded-xl border border-[#313142] dark:border-[#313142] light:border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#C30D12] min-h-[44px]"
                  />
                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="px-5 py-2.5 rounded-xl bg-[#C30D12] hover:bg-[#A0090E] active:scale-95 text-white font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all min-h-[44px] disabled:opacity-60"
                  >
                    {status === 'loading' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Get Alerts</span>
                        <Send className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right: device visuals */}
          <div className="relative flex justify-center items-center">
            <div className="w-full max-w-md bg-[#000000] rounded-2xl p-2 sm:p-3 border-4 border-gray-800 shadow-2xl relative">
              <div className="aspect-video rounded-lg overflow-hidden relative bg-gray-900">
                <img
                  src="https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=700&q=80"
                  alt="KenLive TV Broadcast"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 left-2 flex items-center gap-1 bg-white/95 px-2 py-0.5 rounded shadow">
                  <img src="/kenlive_logo.png" alt="Logo" className="h-3.5 w-auto" />
                </div>
                <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#C30D12] text-white text-[9px] font-bold">
                  ● LIVE HD
                </div>
              </div>
              <div className="w-20 h-2 bg-gray-700 mx-auto mt-2 rounded-full" />
            </div>

            <div className="hidden sm:block absolute -bottom-6 -right-2 sm:-right-4 w-36 sm:w-44 bg-black rounded-3xl p-1.5 border-2 border-gray-700 shadow-2xl transform rotate-6">
              <div className="aspect-[9/19] rounded-2xl overflow-hidden bg-gray-950 relative">
                <img
                  src="https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=400&q=80"
                  alt="KenLive Mobile"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 left-2 right-2 bg-black/80 backdrop-blur-sm p-1.5 rounded-lg text-[9px] text-white">
                  <div className="font-bold text-[#C30D12]">KenLive Mobile</div>
                  <div className="truncate text-gray-300">Data Saver: ON</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default WatchAnywhere;
