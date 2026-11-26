import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare, User, X, Loader2 } from 'lucide-react';
import { commentService, Comment, MAX_COMMENT_LENGTH, SLOW_MODE_SECONDS } from '../lib/chat';
import { isFirebaseConfigured } from '../lib/firebase';

export const LiveChat: React.FC = () => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [inputText, setInputText] = useState('');
  const [author, setAuthor] = useState<string>(() => localStorage.getItem('kenlive_chat_nickname') || '');
  const [showNameModal, setShowNameModal] = useState(false);
  const [tempName, setTempName] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [posting, setPosting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const cooldownRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const configured = isFirebaseConfigured();

  useEffect(() => {
    const unsub = commentService.subscribe((msgs) => setComments(msgs));
    return () => unsub();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  useEffect(() => {
    if (cooldown > 0) {
      cooldownRef.current = setTimeout(() => setCooldown((c) => c - 1), 1000);
    }
    return () => { if (cooldownRef.current) clearTimeout(cooldownRef.current); };
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim()) { setShowNameModal(true); return; }
    if (cooldown > 0 || posting || !inputText.trim()) return;
    setPosting(true);
    const ok = await commentService.postComment(inputText.trim(), author);
    setPosting(false);
    if (ok) {
      setInputText('');
      setCooldown(SLOW_MODE_SECONDS);
    } else {
      setNotice('Could not post. Try again.');
      setTimeout(() => setNotice(null), 3000);
    }
  };

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    const n = tempName.trim();
    if (n.length >= 2) {
      setAuthor(n);
      localStorage.setItem('kenlive_chat_nickname', n);
      setShowNameModal(false);
    }
  };

  function formatTime(d: Date) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <div className="flex flex-col bg-[#111116] dark:bg-[#111116] light:bg-white border border-[#242430] dark:border-[#242430] light:border-gray-200 rounded-2xl overflow-hidden h-[460px] lg:h-full min-h-[400px]">

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#16161D] dark:bg-[#16161D] light:bg-gray-100 border-b border-[#242430] dark:border-[#242430] light:border-gray-200 shrink-0">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="font-heading font-extrabold uppercase tracking-wide text-sm text-white dark:text-white light:text-gray-900">
            Live Comments
          </span>
          {comments.length > 0 && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#20202B] dark:bg-[#20202B] light:bg-gray-200 text-gray-400 dark:text-gray-400 light:text-gray-600">
              {comments.length}
            </span>
          )}
        </div>
        {!configured && (
          <span className="text-[10px] text-amber-400 font-mono">offline mode</span>
        )}
      </div>

      {/* Comment List */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2 bg-[#111116] dark:bg-[#111116] light:bg-white">
        {comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-gray-500 dark:text-gray-500 light:text-gray-400">
            <MessageSquare className="w-7 h-7 opacity-30" />
            <p className="text-xs">Be the first to comment!</p>
          </div>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2">
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0 mt-0.5"
                style={{ backgroundColor: c.avatarColor }}
              >
                {c.author.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-[11px] font-semibold text-gray-200 dark:text-gray-200 light:text-gray-900 truncate max-w-[100px]">
                    {c.author}
                  </span>
                  <span className="text-[10px] text-gray-500 shrink-0">
                    {formatTime(c.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-gray-300 dark:text-gray-300 light:text-gray-700 leading-relaxed break-words mt-0.5">
                  {c.text}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Error notice */}
      {notice && (
        <div className="px-3 py-1.5 bg-red-900/40 text-red-300 text-[11px] flex items-center justify-between shrink-0 border-t border-red-800/30">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)}><X className="w-3 h-3" /></button>
        </div>
      )}

      {/* Input area */}
      <div className="px-3 pb-3 pt-2 bg-[#14141A] dark:bg-[#14141A] light:bg-gray-50 border-t border-[#242430] dark:border-[#242430] light:border-gray-200 shrink-0">
        <div className="flex items-center justify-between text-[10px] text-gray-500 dark:text-gray-500 light:text-gray-500 mb-1.5">
          {author ? (
            <button
              onClick={() => { setTempName(author); setShowNameModal(true); }}
              className="flex items-center gap-1 text-gray-400 dark:text-gray-400 light:text-gray-600 hover:text-white dark:hover:text-white light:hover:text-black transition-colors"
            >
              <User className="w-3 h-3" />
              <span className="font-semibold text-white dark:text-white light:text-gray-900">{author}</span>
              <span className="underline text-gray-500">(change)</span>
            </button>
          ) : (
            <button onClick={() => setShowNameModal(true)} className="text-[#C30D12] underline font-semibold">
              Set name to comment
            </button>
          )}
          <span className={inputText.length > MAX_COMMENT_LENGTH - 20 ? 'text-[#C30D12]' : ''}>
            {inputText.length}/{MAX_COMMENT_LENGTH}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            maxLength={MAX_COMMENT_LENGTH}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={cooldown > 0 ? `Wait ${cooldown}s...` : 'Share your thoughts...'}
            disabled={cooldown > 0 || posting}
            className="flex-1 bg-[#1A1A22] dark:bg-[#1A1A22] light:bg-white text-white dark:text-white light:text-gray-900 placeholder-gray-500 dark:placeholder-gray-500 light:placeholder-gray-400 text-xs px-3 py-2 rounded-xl border border-[#2B2B38] dark:border-[#2B2B38] light:border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#C30D12] disabled:opacity-50 min-w-0"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || cooldown > 0 || posting}
            className="shrink-0 w-9 h-9 rounded-xl bg-[#C30D12] hover:bg-[#A0090E] text-white flex items-center justify-center transition-all disabled:opacity-40 active:scale-95"
            aria-label="Post comment"
          >
            {posting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : cooldown > 0 ? (
              <span className="text-[10px] font-mono">{cooldown}</span>
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
          </button>
        </form>
      </div>

      {/* Name modal */}
      {showNameModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-xs bg-[#16161D] dark:bg-[#16161D] light:bg-white border border-[#2B2B38] dark:border-[#2B2B38] light:border-gray-200 rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-heading font-extrabold text-base uppercase text-white dark:text-white light:text-gray-900">Your Name</h3>
              <button onClick={() => setShowNameModal(false)} className="text-gray-400 hover:text-white dark:hover:text-white light:hover:text-black">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveName} className="space-y-3">
              <input
                type="text"
                required
                minLength={2}
                maxLength={24}
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                placeholder="e.g. Wanjiku, Omondi"
                className="w-full bg-[#1F1F2A] dark:bg-[#1F1F2A] light:bg-gray-100 text-white dark:text-white light:text-gray-900 text-sm px-3 py-2.5 rounded-xl border border-[#313142] dark:border-[#313142] light:border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#C30D12]"
                autoFocus
              />
              <p className="text-[11px] text-gray-500">Keep it respectful. No spam.</p>
              <div className="flex gap-2 justify-end pt-1">
                <button type="button" onClick={() => setShowNameModal(false)} className="px-3 py-1.5 rounded-xl text-xs text-gray-400 hover:text-white dark:hover:text-white light:hover:text-black">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={tempName.trim().length < 2}
                  className="px-4 py-1.5 rounded-xl bg-[#C30D12] hover:bg-[#A0090E] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-40"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveChat;
