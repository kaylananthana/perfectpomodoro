export const SPOTIFY_SEARCH_URL = 'https://open.spotify.com/search/focus';
export const SPOTIFY_API_URL = 'https://open.spotify.com/embed/iframe-api/v1';

export function parseSpotifyUrl(raw: string) {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' || url.hostname !== 'open.spotify.com' || url.port || url.username || url.password) return null;
    const match = url.pathname.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(playlist|album|track)\/([a-zA-Z0-9]{22})\/?$/);
    if (!match) return null;
    const [, type, id] = match;
    return { url: `https://open.spotify.com/${type}/${id}`, uri: `spotify:${type}:${id}`, type };
  } catch { return null; }
}

export interface SpotifyEvent { data: { isPaused?: boolean; isBuffering?: boolean; playingURI?: string; duration?: number; position?: number } }
export interface SpotifyController {
  resume(): void;
  pause(): void;
  destroy(): void;
  addListener(event: 'ready' | 'playback_update', callback: (event: SpotifyEvent) => void): void;
}
export interface SpotifyAPI {
  createController(element: HTMLElement, options: { uri: string; width: string; height: number }, callback: (controller: SpotifyController) => void): void;
}
declare global { interface Window { onSpotifyIframeApiReady?: (api: SpotifyAPI) => void } }

let api: SpotifyAPI | undefined;
let loading: Promise<SpotifyAPI> | undefined;

/** Load only after a valid selection, sharing a single script across React remounts. */
export function loadSpotifyAPI(): Promise<SpotifyAPI> {
  if (api) return Promise.resolve(api);
  if (loading) return loading;
  loading = new Promise<SpotifyAPI>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SPOTIFY_API_URL;
    script.async = true;
    const previousCallback = window.onSpotifyIframeApiReady;
    const timeout = window.setTimeout(() => fail(), 12000);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      if (window.onSpotifyIframeApiReady === ready) window.onSpotifyIframeApiReady = previousCallback;
      loading = undefined;
      reject(new Error('Spotify could not be reached.'));
    }
    function ready(value: SpotifyAPI) {
      clearTimeout(timeout);
      api = value;
      script.onerror = null;
      resolve(value);
    }
    window.onSpotifyIframeApiReady = ready;
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}

/** The embed has no volume API. Mute safely pauses it instead. */
export function syncSpotify(controller: SpotifyController, focusRunning: boolean, auto: boolean, muted: boolean) {
  if (muted || (auto && !focusRunning)) controller.pause();
  else if (auto && focusRunning) controller.resume();
}
