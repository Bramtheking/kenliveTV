/**
 * KenLive TV - Live Stream Configuration
 * ========================================
 * The stream at ken.amiasradio.co.ke does not send CORS headers, so browsers
 * block direct HLS requests (VLC works because it ignores CORS).
 *
 * Solution:
 * - In development: Vite proxies /stream-proxy/* → ken.amiasradio.co.ke/*
 *   with injected CORS headers (see vite.config.ts).
 * - In production: deploy behind a reverse proxy (Nginx/Caddy) on the same
 *   origin that forwards /stream-proxy/* and adds the CORS header, OR ask
 *   the AmiasRadio server admin to add `Access-Control-Allow-Origin: *` to
 *   the Caddy config for the HLS endpoint.
 */

export interface StreamConfig {
  STREAM_URL: string;
  YOUTUBE_FALLBACK_ID: string;
  RADIO_STREAM_URL: string;
  CHANNEL_NAME: string;
  DEFAULT_STREAM_TITLE: string;
}

// In dev the Vite proxy rewrites this to the real origin server.
// In production, change this to your own CORS-enabled proxy path or the
// direct URL once the stream server has CORS headers.
const RAW_STREAM = 'https://ken.amiasradio.co.ke/public/1/live/stream.m3u8';
const PROXY_PATH = '/stream-proxy/public/1/live/stream.m3u8';

export const STREAM_CONFIG: StreamConfig = {
  // Use the Vite dev proxy during development; fall back to raw URL in prod
  // (replace PROXY_PATH with a production proxy URL when deploying).
  STREAM_URL: import.meta.env.DEV ? PROXY_PATH : RAW_STREAM,

  YOUTUBE_FALLBACK_ID: "dQw4w9WgXcQ",

  RADIO_STREAM_URL: "https://radio.amiasradio.co.ke/listen/kenlive/radio.mp3",

  CHANNEL_NAME: "KenLive TV",
  DEFAULT_STREAM_TITLE: "KenLive TV Live Stream - Tazama Moja kwa Moja",
};

export default STREAM_CONFIG;

