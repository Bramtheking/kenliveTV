import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize, 
  Settings, 
  Wifi, 
  Radio, 
  Clock,
  Tv,
  Check,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { STREAM_CONFIG } from '../config/stream';
import { getCurrentAndNextShow } from '../lib/time';
import { SITE_CONFIG } from '../config/site';

interface PlayerProps {
  onRegisterIntersection?: (el: HTMLElement | null) => void;
  isTheatreMode?: boolean;
}

type PlayerState = 'loading' | 'playing' | 'paused' | 'error' | 'no-stream';

export const Player: React.FC<PlayerProps> = ({ onRegisterIntersection, isTheatreMode = false }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);

  const [playerState, setPlayerState] = useState<PlayerState>('loading');
  const [isMuted, setIsMuted] = useState<boolean>(true); // Start muted for mobile autoplay policy
  const [volume, setVolume] = useState<number>(0.8);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [qualityLevels, setQualityLevels] = useState<{ id: number; name: string }[]>([]);
  const [currentQuality, setCurrentQuality] = useState<number>(-1);
  const [isDataSaver, setIsDataSaver] = useState<boolean>(false);
  const [showQualityMenu, setShowQualityMenu] = useState<boolean>(false);
  const [showControls, setShowControls] = useState<boolean>(true);
  const [showYouTubeFallback, setShowYouTubeFallback] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Schedule / countdown state
  const [scheduleState, setScheduleState] = useState(getCurrentAndNextShow());
  const [countdownString, setCountdownString] = useState<string>('00:00:00');

  useEffect(() => {
    const updateTime = () => {
      const state = getCurrentAndNextShow();
      setScheduleState(state);
      const remainingSeconds = state.timeRemainingMinutes * 60;
      const h = Math.floor(remainingSeconds / 3600);
      const m = Math.floor((remainingSeconds % 3600) / 60);
      const s = remainingSeconds % 60;
      setCountdownString(
        `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
      );
    };
    updateTime();
    const iv = setInterval(updateTime, 1000);
    return () => clearInterval(iv);
  }, []);

  // Pass container to parent for IntersectionObserver (Mini-player)
  useEffect(() => {
    if (onRegisterIntersection && containerRef.current) {
      onRegisterIntersection(containerRef.current);
    }
  }, [onRegisterIntersection]);

  const hasStreamUrl = Boolean(STREAM_CONFIG.STREAM_URL && STREAM_CONFIG.STREAM_URL.trim().length > 0);

  // ── HLS init ──────────────────────────────────────────────────────────────
  const initHls = useCallback(() => {
    if (!hasStreamUrl || showYouTubeFallback) return;

    const video = videoRef.current;
    if (!video) return;

    // Destroy previous instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setPlayerState('loading');
    setErrorMessage('');

    if (Hls.isSupported()) {
      const hls = new Hls({
        capLevelToPlayerSize: true,
        startLevel: isDataSaver ? 0 : -1,
        // Aggressive reconnect settings
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 10,
        enableWorker: true,
        lowLatencyMode: false,
      });
      hlsRef.current = hls;

      hls.loadSource(STREAM_CONFIG.STREAM_URL);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        retryCountRef.current = 0;
        const levels = data.levels.map((lvl, index) => ({
          id: index,
          name: lvl.height ? `${lvl.height}p` : `${Math.round(lvl.bitrate / 1000)}k`,
        }));
        setQualityLevels(levels);
        // Try autoplay (muted first so browsers allow it)
        video.muted = true;
        video.play()
          .then(() => {
            setPlayerState('playing');
            setIsMuted(true);
          })
          .catch((err) => {
            console.warn('Autoplay blocked:', err);
            setPlayerState('paused');
          });
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          console.warn('HLS fatal error:', data.type, data.details);
          if (retryCountRef.current < 4) {
            retryCountRef.current += 1;
            const delay = Math.min(3000 * retryCountRef.current, 15000);
            setErrorMessage(`Reconnecting… (attempt ${retryCountRef.current})`);
            setPlayerState('loading');
            retryTimerRef.current = setTimeout(() => {
              hls.destroy();
              hlsRef.current = null;
              initHls();
            }, delay);
          } else {
            setPlayerState('error');
            setErrorMessage('Stream unavailable. Try YouTube below or reload.');
          }
        }
      });

      hls.on(Hls.Events.FRAG_LOADED, () => {
        // Stream is definitely working
        if (playerState !== 'playing' && !video.paused) {
          setPlayerState('playing');
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS (Safari / iOS)
      video.src = STREAM_CONFIG.STREAM_URL;
      video.muted = true;
      video.addEventListener('loadedmetadata', () => {
        video.play()
          .then(() => { setPlayerState('playing'); setIsMuted(true); })
          .catch(() => setPlayerState('paused'));
      });
      video.addEventListener('error', () => {
        setPlayerState('error');
        setErrorMessage('Stream unavailable. Try YouTube below.');
      });
    } else {
      setPlayerState('error');
      setErrorMessage('Your browser does not support HLS streams.');
    }
  }, [hasStreamUrl, showYouTubeFallback, isDataSaver]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!hasStreamUrl) {
      setPlayerState('no-stream');
      return;
    }
    const cleanup = initHls();
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      cleanup?.();
    };
  }, [hasStreamUrl, showYouTubeFallback, isDataSaver]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Controls ───────────────────────────────────────────────────────────────
  const toggleDataSaver = () => {
    const next = !isDataSaver;
    setIsDataSaver(next);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = next ? 0 : -1;
      setCurrentQuality(next ? 0 : -1);
    }
  };

  const handleSelectQuality = (levelId: number) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelId;
      setCurrentQuality(levelId);
      if (levelId !== 0) setIsDataSaver(false);
    }
    setShowQualityMenu(false);
  };

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (playerState === 'playing') {
      video.pause();
      setPlayerState('paused');
    } else {
      video.play()
        .then(() => setPlayerState('playing'))
        .catch(console.error);
    }
  };

  const handleToggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isMuted) {
      video.muted = false;
      video.volume = volume || 0.8;
      setIsMuted(false);
    } else {
      video.muted = true;
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    const video = videoRef.current;
    if (video) {
      video.volume = val;
      if (val === 0) { video.muted = true; setIsMuted(true); }
      else if (isMuted) { video.muted = false; setIsMuted(false); }
    }
  };

  const handleToggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen().then(() => setIsFullscreen(true)).catch(console.error);
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(console.error);
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (playerState === 'playing') setShowControls(false);
    }, 3500);
  };

  // ── Derived flags ──────────────────────────────────────────────────────────
  const isLoading = playerState === 'loading';
  const isError = playerState === 'error';
  const isNoStream = playerState === 'no-stream';
  const isPlaying = playerState === 'playing';
  // Show the video element whenever there's a stream URL (even during load/error — video tag stays mounted)
  const showVideo = hasStreamUrl && !showYouTubeFallback;
  // Show standby slate only when there's genuinely no stream URL
  const showStandbySalte = isNoStream && !showYouTubeFallback;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className={`relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-[#242430] shadow-2xl group select-none ${
        isTheatreMode ? 'max-h-[75vh]' : ''
      }`}
      aria-label="KenLive TV Broadcast Player"
    >

      {/* ── YouTube Fallback ───────────────────────────────────────────── */}
      {showYouTubeFallback && (
        <div className="relative w-full h-full bg-black">
          <iframe
            className="w-full h-full"
            src={`https://www.youtube.com/embed/${STREAM_CONFIG.YOUTUBE_FALLBACK_ID}?autoplay=1&mute=0&rel=0&modestbranding=1`}
            title="KenLive Live Broadcast"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
          <button
            onClick={() => { setShowYouTubeFallback(false); retryCountRef.current = 0; }}
            className="absolute top-3 right-3 z-30 px-3 py-1.5 rounded-lg bg-black/80 hover:bg-black text-white text-xs font-bold border border-white/20 backdrop-blur-md transition-all"
          >
            ← Back
          </button>
        </div>
      )}

      {/* ── Standby slate (only when NO stream URL is configured) ─────── */}
      {showStandbySalte && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-between p-4 sm:p-8 bg-gradient-to-b from-[#141418] via-[#0E0E12] to-[#08080A] text-white">
          <div className="absolute inset-0 test-bars-pattern pointer-events-none" />

          {/* Top banner */}
          <div className="w-full flex items-center justify-between z-10">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-[#C30D12] text-[11px] sm:text-xs font-heading font-extrabold tracking-widest uppercase flex items-center gap-1.5 shadow-md">
                <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                TRANSMITTER STANDBY
              </span>
              <span className="hidden sm:inline-block text-xs font-mono text-gray-400">
                CH-01 NAIROBI • {scheduleState.eatTimeString}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[11px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider block">
                Up Next / Inayofuata:
              </span>
              <span className="text-xs sm:text-sm font-heading font-bold text-amber-400">
                {scheduleState.nextShow.title} ({scheduleState.nextShow.startTime} EAT)
              </span>
            </div>
          </div>

          {/* Centre */}
          <div className="flex flex-col items-center text-center my-auto z-10 max-w-lg px-2">
            <div className="bg-white p-3 sm:p-4 rounded-2xl shadow-2xl border-2 border-white/20 mb-4">
              <img src="/kenlive_logo.png" alt="KenLive TV" className="h-14 sm:h-20 w-auto object-contain" />
            </div>
            <h2 className="font-heading text-2xl sm:text-4xl font-extrabold uppercase tracking-tight text-white mb-1">
              WE'RE BACK <span className="text-[#C30D12]">SOON</span>
            </h2>
            <p className="text-gray-300 text-xs sm:text-sm max-w-md font-sans mb-4">
              Matangazo ya moja kwa moja ya <strong className="text-white">KenLive TV</strong> yanarejea hivi punde.
            </p>
            <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10 mb-5 shadow-lg">
              <Clock className="w-4 h-4 text-[#C30D12] animate-pulse" />
              <div className="text-left">
                <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Show Starts In:</div>
                <div className="font-mono text-base sm:text-lg font-bold text-white tracking-widest">{countdownString}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 w-full">
              <button
                onClick={() => setShowYouTubeFallback(true)}
                className="px-4 py-2.5 rounded-xl bg-[#C30D12] hover:bg-[#A0090E] active:scale-95 text-white font-heading font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 shadow-lg transition-all"
              >
                <Tv className="w-4 h-4" />
                Watch on YouTube
              </button>
              <a
                href={SITE_CONFIG.network.radio}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-[#0B5CAB] hover:bg-[#094887] active:scale-95 text-white font-heading font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 shadow-lg transition-all"
              >
                <Radio className="w-4 h-4" />
                Listen to KenLive Radio
              </a>
            </div>
          </div>

          {/* Bottom */}
          <div className="w-full flex items-center justify-between text-[11px] text-gray-400 border-t border-white/10 pt-3 z-10">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Direct Feed: <code className="text-gray-300 font-mono text-[10px]">tv.kenlive.co.ke/watch</code>
            </span>
            <span className="hidden sm:inline font-mono text-gray-400">KenLive Media Group © 2026</span>
          </div>
        </div>
      )}

      {/* ── Main video element — always mounted when stream URL is set ── */}
      {showVideo && (
        <>
          <video
            ref={videoRef}
            playsInline
            muted={isMuted}
            className="w-full h-full object-contain bg-black cursor-pointer"
            onClick={handleTogglePlay}
          />

          {/* Loading spinner overlay */}
          {isLoading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm gap-3">
              <Loader2 className="w-10 h-10 text-[#C30D12] animate-spin" />
              <span className="text-white text-sm font-medium">
                {errorMessage || 'Connecting to live stream…'}
              </span>
            </div>
          )}

          {/* Error overlay — stream failed after retries */}
          {isError && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/85 backdrop-blur-sm gap-4 p-6 text-center">
              <div className="bg-[#C30D12]/20 border border-[#C30D12]/40 rounded-2xl p-6 max-w-sm w-full flex flex-col items-center gap-3">
                <span className="text-4xl">📡</span>
                <h3 className="font-heading text-xl font-bold text-white uppercase">Stream Unavailable</h3>
                <p className="text-gray-300 text-sm">{errorMessage}</p>
                <div className="flex flex-wrap gap-2 justify-center mt-1">
                  <button
                    onClick={() => { retryCountRef.current = 0; initHls(); }}
                    className="px-4 py-2 rounded-xl bg-[#C30D12] hover:bg-[#A0090E] text-white font-bold text-sm flex items-center gap-2 transition-all"
                  >
                    <RefreshCw className="w-4 h-4" /> Retry
                  </button>
                  <button
                    onClick={() => setShowYouTubeFallback(true)}
                    className="px-4 py-2 rounded-xl bg-[#0B5CAB] hover:bg-[#094887] text-white font-bold text-sm flex items-center gap-2 transition-all"
                  >
                    <Tv className="w-4 h-4" /> Watch on YouTube
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Top overlay: logo + LIVE pill + current show */}
          <div className={`absolute top-0 left-0 right-0 p-4 flex items-center justify-between z-10 transition-opacity duration-300 ${
            showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}>
            <div className="flex items-center gap-2">
              <div className="bg-white/95 px-2 py-1 rounded-md shadow flex items-center gap-1.5">
                <img src="/kenlive_logo.png" alt="KenLive TV" className="h-5 w-auto object-contain" />
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C30D12] text-white font-heading font-extrabold text-xs tracking-wider uppercase shadow-md">
                <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                LIVE
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 bg-black/70 backdrop-blur-md px-3 py-1 rounded-lg border border-white/10 text-xs text-white">
              <span className="text-gray-400">NOW:</span>
              <span className="font-bold font-heading">{scheduleState.currentShow.title}</span>
            </div>
          </div>

          {/* Bottom controls bar */}
          <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3 sm:p-4 z-10 transition-opacity duration-300 ${
            showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}>
            <div className="flex items-center justify-between gap-3">
              {/* Play/Pause + Volume */}
              <div className="flex items-center gap-3">
                <button
                  onClick={handleTogglePlay}
                  className="p-2 rounded-full bg-white/20 hover:bg-white text-white hover:text-black transition-all focus:outline-none"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying
                    ? <Pause className="w-5 h-5" />
                    : <Play className="w-5 h-5 fill-current ml-0.5" />
                  }
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleToggleMute}
                    className="p-1.5 text-gray-200 hover:text-white transition-colors"
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                  >
                    {isMuted || volume === 0
                      ? <VolumeX className="w-5 h-5 text-red-400" />
                      : <Volume2 className="w-5 h-5" />
                    }
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-16 sm:w-24 h-1.5 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-[#C30D12]"
                    aria-label="Volume"
                  />
                </div>
              </div>

              {/* Right: Data Saver, Quality, Fullscreen */}
              <div className="flex items-center gap-2 sm:gap-3 relative">
                <button
                  onClick={toggleDataSaver}
                  className={`px-2.5 py-1 rounded-lg text-xs font-heading font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                    isDataSaver
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'bg-white/10 hover:bg-white/20 text-gray-300'
                  }`}
                  title="Data Saver mode — uses less bandwidth"
                >
                  <Wifi className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Data Saver</span>
                  <span className="sm:hidden">Saver</span>
                  {isDataSaver && <Check className="w-3 h-3 text-white" />}
                </button>

                <div className="relative">
                  <button
                    onClick={() => setShowQualityMenu(!showQualityMenu)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-200 hover:text-white transition-all flex items-center gap-1 text-xs font-mono"
                    aria-label="Video Quality"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {currentQuality === -1 ? 'AUTO' : (qualityLevels.find(q => q.id === currentQuality)?.name ?? 'HD')}
                    </span>
                  </button>
                  {showQualityMenu && (
                    <div className="absolute bottom-full right-0 mb-2 w-36 bg-[#16161D] border border-[#2B2B38] rounded-xl shadow-2xl py-1 z-30">
                      <div className="px-3 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-[#2B2B38]">
                        Quality
                      </div>
                      <button
                        onClick={() => handleSelectQuality(-1)}
                        className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-white/10 ${
                          currentQuality === -1 ? 'text-[#C30D12] font-bold' : 'text-gray-300'
                        }`}
                      >
                        Auto <span>{currentQuality === -1 && <Check className="w-3 h-3" />}</span>
                      </button>
                      {qualityLevels.map((lvl) => (
                        <button
                          key={lvl.id}
                          onClick={() => handleSelectQuality(lvl.id)}
                          className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-white/10 ${
                            currentQuality === lvl.id ? 'text-[#C30D12] font-bold' : 'text-gray-300'
                          }`}
                        >
                          {lvl.name} <span>{currentQuality === lvl.id && <Check className="w-3 h-3" />}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={handleToggleFullscreen}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-200 hover:text-white transition-all"
                  aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                >
                  {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Player;
