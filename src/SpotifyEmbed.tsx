import { useEffect, useRef, useState } from 'react';
import { loadSpotifyAPI, parseSpotifyUrl, syncSpotify, type SpotifyController } from './spotify';

interface Props { url: string; focusRunning: boolean; auto: boolean; muted: boolean; online: boolean }

export default function SpotifyEmbed({ url, focusRunning, auto, muted, online }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<SpotifyController | null>(null);
  const latest = useRef({ focusRunning, auto, muted });
  latest.current = { focusRunning, auto, muted };
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [playHint, setPlayHint] = useState(false);
  const [retry, setRetry] = useState(0);
  const playbackTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const element = host.current;
    const parsed = parseSpotifyUrl(url);
    setPlayHint(false);
    setStatus('loading');
    if (!element || !parsed || !online) return;
    let disposed = false;
    let instance: SpotifyController | undefined;
    const mount = document.createElement('div');
    element.replaceChildren(mount);
    const failed = () => { if (!disposed) { setStatus('error'); clearTimeout(playbackTimer.current); } };
    const timeout = window.setTimeout(failed, 18000);
    loadSpotifyAPI().then(api => {
      if (disposed) return;
      api.createController(mount, { uri: parsed.uri, width: '100%', height: 152 }, created => {
        if (disposed) { created.destroy(); return; }
        instance = created;
        controller.current = created;
        created.addListener('ready', () => {
          if (disposed) return;
          clearTimeout(timeout);
          setStatus('ready');
          const frame = element.querySelector('iframe');
          if (frame) { frame.title = 'Spotify music player'; frame.addEventListener('error', failed); }
          try {
            const { focusRunning, auto, muted } = latest.current;
            syncSpotify(created, focusRunning, auto, muted);
            if (focusRunning && auto && !muted) playbackTimer.current = window.setTimeout(() => setPlayHint(true), 5000);
          } catch { failed(); }
        });
        created.addListener('playback_update', event => {
          if (disposed) return;
          if (!event.data.isPaused && !event.data.isBuffering) {
            clearTimeout(playbackTimer.current);
            setPlayHint(false);
            // Timer transitions control playback; don't cancel an explicit Play click
            // just because the timer is currently stopped. Mute still takes priority.
            if (latest.current.muted) { try { created.pause(); } catch { failed(); } }
          }
        });
      });
    }).catch(failed);
    return () => {
      disposed = true;
      clearTimeout(timeout);
      clearTimeout(playbackTimer.current);
      if (controller.current === instance) controller.current = null;
      try { instance?.destroy(); } catch { /* The frame may already have been removed. */ }
      element.replaceChildren();
    };
  }, [url, online, retry]);

  useEffect(() => {
    clearTimeout(playbackTimer.current);
    if (status !== 'ready' || !controller.current) return;
    try {
      syncSpotify(controller.current, focusRunning, auto, muted);
      if (auto && focusRunning && !muted) playbackTimer.current = window.setTimeout(() => setPlayHint(true), 5000);
      else setPlayHint(false);
    } catch { setStatus('error'); }
    return () => clearTimeout(playbackTimer.current);
  }, [focusRunning, auto, muted, status]);

  return <div className="spotify-embed">
    <div ref={host} className={online && status !== 'error' ? 'spotify-frame' : 'spotify-frame unavailable'} />
    {!online ? <p className="music-message" role="status">You’re offline. Your timer is still here. Spotify will reconnect when you’re back online.</p>
      : status === 'error' ? <div className="music-message" role="status">Spotify couldn’t load this time. Check your connection and playlist link, then try again. <button className="text-button" onClick={() => setRetry(n => n + 1)}>Try again</button></div>
        : status === 'loading' ? <p className="music-message" role="status">Getting your Spotify player ready…</p> : null}
    {playHint && <p className="music-message" role="status">If the music hasn’t started, tap Play in the Spotify player once. Your browser may need that first click.</p>}
  </div>;
}
