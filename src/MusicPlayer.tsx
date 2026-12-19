import { useEffect, useState } from 'react';
import { ExternalLink, Music2 } from 'lucide-react';
import { read, save } from './storage';
import { parseSpotifyUrl, SPOTIFY_SEARCH_URL } from './spotify';
import SpotifyEmbed from './SpotifyEmbed';
import LocalMusic from './LocalMusic';

function initialUrl() {
  const saved = read('moments-spotify-url', read('moments-embed', ''));
  return parseSpotifyUrl(saved)?.url || '';
}
export default function MusicPlayer({ muted, focusRunning }: { muted: boolean; focusRunning: boolean }) {
  const [source,setSource]=useState<'spotify'|'local'>(()=>read('moments-music-source','local'));
  useEffect(()=>save('moments-music-source',source),[source]);
  const [url, setUrl] = useState(initialUrl);
  const [input, setInput] = useState(() => initialUrl() || SPOTIFY_SEARCH_URL);
  const [auto, setAuto] = useState(() => read('moments-music-auto', true));
  const [online, setOnline] = useState(navigator.onLine);
  const [error, setError] = useState('');

  useEffect(() => { save('moments-spotify-url', url); }, [url]);
  useEffect(() => { save('moments-music-auto', auto); }, [auto]);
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
    setError('');
    setUrl(parsed.url);
    setInput(parsed.url);
  }
  return <section className="music-card music-panel" aria-labelledby="music-title">
    <div className="section-heading"><span id="music-title"><Music2 size={18} /> Music</span><span className="small-tag">A LITTLE BACKGROUND COMPANY</span></div>
    <div className="music-source" role="group" aria-label="Music source"><button aria-pressed={source==='local'} onClick={()=>setSource('local')}>Local music</button><button aria-pressed={source==='spotify'} onClick={()=>setSource('spotify')}>Spotify</button></div>
    <label className="setting-row music-auto"><span>Play music during focus / pause on breaks</span><input className="toggle" type="checkbox" checked={auto} onChange={e => setAuto(e.target.checked)} /></label>
    {source==='local'?<LocalMusic muted={muted} focusRunning={focusRunning} auto={auto}/>:<>
      <form className="spotify-url-form" onSubmit={e => { e.preventDefault(); select(input); }}>
        <label htmlFor="spotify-url">Your Spotify playlist, album, or track</label>
        <div><input id="spotify-url" type="url" placeholder={SPOTIFY_SEARCH_URL} value={input} onChange={e => { setInput(e.target.value); setError(''); }} aria-describedby="spotify-help" required /><button className="small-button" type="submit">Load music</button></div>
      </form>
      <p id="spotify-help" className="spotify-help"><a href={SPOTIFY_SEARCH_URL} target="_blank" rel="noreferrer">Find something on Spotify <ExternalLink size={12} /></a><span>Then paste its share link here.</span></p>
      {error && <p className="music-message error" role="status">{error}</p>}
      {url ? <SpotifyEmbed url={url} focusRunning={focusRunning} auto={auto} muted={muted} online={online} />
        : <div className="spotify-empty"><Music2 size={25} /><p>{online ? 'A soundtrack of your own choosing.' : 'You’re offline. Spotify will be available when you reconnect.'}</p><span>{online ? 'Paste a Spotify link above to make yourself at home.' : 'Your timer keeps working while Spotify is away.'}</span></div>}
      {muted && url && <p className="music-message">Sound is muted, so Spotify is paused. Unmute to listen.</p>}
      <p className="spotify-footnote">Spotify uses its own playback and volume controls. Log into Spotify in this browser for full playback; otherwise you may hear previews.</p>
    </>}
  </section>;
}
