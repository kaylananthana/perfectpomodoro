import { useEffect, useState } from 'react';
import { ExternalLink, Music2, Star, Upload, X } from 'lucide-react';
import { read, save } from './storage';
import { parseSpotifyUrl, SPOTIFY_SEARCH_URL } from './spotify';
import SpotifyEmbed from './SpotifyEmbed';
import LocalAudioPlayer from './LocalAudioPlayer';

interface Favorite { name: string; url: string }
function initialUrl() {
  const saved = read('moments-spotify-url', read('moments-embed', ''));
  return parseSpotifyUrl(saved)?.url || '';
}
function initialFavorites() {
  const saved = read<Favorite[]>('moments-spotify-favorites', []);
  return Array.isArray(saved) ? saved.filter(f => typeof f?.name === 'string' && typeof f?.url === 'string' && parseSpotifyUrl(f.url)).slice(0, 5) : [];
}

export default function MusicPlayer({ volume, setVolume, muted, onBreak, duck, focusRunning }: {
  volume: number; setVolume: (v: number) => void; muted: boolean;
  onBreak: boolean; duck: boolean; focusRunning: boolean;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [input, setInput] = useState(() => initialUrl() || SPOTIFY_SEARCH_URL);
  const [favorites, setFavorites] = useState<Favorite[]>(initialFavorites);
  const [name, setName] = useState('');
  const [auto, setAuto] = useState(() => read('moments-music-auto', true));
  const [source, setSource] = useState<'spotify' | 'local'>(() => read('moments-music-source', 'spotify'));
  const [online, setOnline] = useState(navigator.onLine);
  const [error, setError] = useState('');

  useEffect(() => { save('moments-spotify-url', url); }, [url]);
  useEffect(() => { save('moments-spotify-favorites', favorites); }, [favorites]);
  useEffect(() => { save('moments-music-auto', auto); }, [auto]);
  useEffect(() => { save('moments-music-source', source); }, [source]);
  useEffect(() => {
    const connected = () => setOnline(true), disconnected = () => setOnline(false);
    window.addEventListener('online', connected); window.addEventListener('offline', disconnected);
    return () => { window.removeEventListener('online', connected); window.removeEventListener('offline', disconnected); };
  }, []);

  function select(raw: string) {
    const parsed = parseSpotifyUrl(raw);
    if (!parsed) {
      setError('Paste a Spotify playlist, album, or track link. Search links are just a starting point — open a result in Spotify and copy its link.');
      return;
    }
    setError(''); setUrl(parsed.url); setInput(parsed.url); setSource('spotify');
  }
  function favorite() {
    const parsed = parseSpotifyUrl(input);
    if (!parsed) { setError('Add a valid Spotify playlist, album, or track link before saving it.'); return; }
    if (!name.trim()) { setError('Give your favorite a little name first.'); return; }
    if (favorites.some(f => f.url === parsed.url)) { setError('That link is already in your favorites.'); return; }
    if (favorites.length >= 5) { setError('You can keep five favorites. Remove one to make a little room.'); return; }
    setFavorites(f => [...f, { name: name.trim().slice(0, 40), url: parsed.url }]);
    setName(''); select(parsed.url);
  }

  return <section className="music-card music-panel" aria-labelledby="music-title">
    <div className="section-heading"><span id="music-title"><Music2 size={18} /> Music</span><span className="small-tag">A LITTLE BACKGROUND COMPANY</span></div>
    <div className="music-source" role="group" aria-label="Music source">
      <button aria-pressed={source === 'spotify'} onClick={() => setSource('spotify')}>Spotify</button>
      <button aria-pressed={source === 'local'} onClick={() => setSource('local')}><Upload size={14} /> Upload local audio files</button>
    </div>
    <label className="setting-row music-auto"><span>Play music during focus / pause on breaks</span><input className="toggle" type="checkbox" checked={auto} onChange={e => setAuto(e.target.checked)} /></label>
    {source === 'spotify' ? <>
      <form className="spotify-url-form" onSubmit={e => { e.preventDefault(); select(input); }}>
        <label htmlFor="spotify-url">Your Spotify playlist, album, or track</label>
        <div><input id="spotify-url" type="url" placeholder={SPOTIFY_SEARCH_URL} value={input} onChange={e => { setInput(e.target.value); setError(''); }} aria-describedby="spotify-help" required /><button className="small-button" type="submit">Load music</button></div>
      </form>
      <p id="spotify-help" className="spotify-help"><a href={SPOTIFY_SEARCH_URL} target="_blank" rel="noreferrer">Find something on Spotify <ExternalLink size={12} /></a><span>Then paste its share link here.</span></p>
      {error && <p className="music-message error" role="status">{error}</p>}
      {url ? <SpotifyEmbed url={url} focusRunning={focusRunning} auto={auto} muted={muted} online={online} />
        : <div className="spotify-empty"><Music2 size={25} /><p>{online ? 'A soundtrack of your own choosing.' : 'You’re offline. Try your uploaded music instead.'}</p><span>{online ? 'Paste a Spotify link above to make yourself at home.' : 'Your timer keeps working while Spotify is away.'}</span></div>}
      {muted && url && <p className="music-message">Sound is muted, so Spotify is paused. Unmute to listen.</p>}
      <div className="favorite-form"><input aria-label="Favorite name" placeholder="Name this favorite…" value={name} maxLength={40} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); favorite(); } }} /><button className="text-button" onClick={favorite}><Star size={15} /> Save favorite</button></div>
      {favorites.length > 0 && <div className="spotify-favorites" aria-label="Saved Spotify favorites">{favorites.map(f => <div className={`favorite-chip ${f.url === url ? 'chosen' : ''}`} key={f.url}><button onClick={() => select(f.url)} aria-pressed={f.url === url} title={f.name}><Star size={12} />{f.name}</button><button aria-label={`Remove favorite ${f.name}`} onClick={() => setFavorites(items => items.filter(item => item.url !== f.url))}><X size={13} /></button></div>)}</div>}
      <p className="spotify-footnote">Spotify uses its own playback and volume controls. Log into Spotify in this browser for full playback; otherwise you may hear previews.</p>
      <button className="text-button local-fallback" onClick={() => setSource('local')}><Upload size={14} /> Prefer your own files? Upload local audio</button>
    </> : <LocalAudioPlayer volume={volume} setVolume={setVolume} muted={muted} onBreak={onBreak} duck={duck} auto={auto} focusRunning={focusRunning} />}
  </section>;
}
