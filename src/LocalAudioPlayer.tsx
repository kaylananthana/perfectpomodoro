import { useEffect, useRef, useState } from 'react';
import { Music2, Play, Pause, SkipForward, Shuffle, Repeat, Upload, Volume2 } from 'lucide-react';
import { getFile, putFile } from './storage';

interface Track { name: string; file: File }
export default function LocalAudioPlayer({ volume, setVolume, muted, onBreak, duck, auto, focusRunning }: {
  volume: number; setVolume: (v: number) => void; muted: boolean;
  onBreak: boolean; duck: boolean; auto: boolean; focusRunning: boolean;
}) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [index, setIndex] = useState(0), [playing, setPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false), [loop, setLoop] = useState(false), [error, setError] = useState('');
  const audio = useRef<HTMLAudioElement>(null), input = useRef<HTMLInputElement>(null);
  const wantsPlay = useRef(false);

  useEffect(() => {
    let mounted = true;
    getFile<Track[]>('playlist').then(t => { if (mounted && t) setTracks(t); }).catch(() => { if (mounted) setError('Your browser could not restore the playlist. You can still upload files for this visit.'); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    if (!tracks[index] || !audio.current) return;
    const player = audio.current;
    const url = URL.createObjectURL(tracks[index].file);
    player.src = url;
    return () => { player.pause(); player.removeAttribute('src'); player.load(); URL.revokeObjectURL(url); };
  }, [tracks, index]);
  useEffect(() => {
    if (audio.current) audio.current.volume = muted ? 0 : volume * (onBreak && duck ? .18 : 1);
  }, [volume, muted, onBreak, duck]);
  useEffect(() => {
    if (!audio.current || !tracks.length) return;
    if (auto) wantsPlay.current = focusRunning;
    if (wantsPlay.current) void audio.current.play().catch(() => { setPlaying(false); setError('Tap Play to start your music. Your browser may need a click first.'); });
    else audio.current.pause();
  }, [auto, focusRunning, tracks, index]);

  function next() {
    if (!tracks.length) return;
    if (tracks.length === 1) { audio.current!.currentTime = 0; if (wantsPlay.current) void audio.current!.play().catch(() => setError('Tap Play to start again.')); return; }
    setIndex(i => shuffle ? (i + 1 + Math.floor(Math.random() * (tracks.length - 1))) % tracks.length : (i + 1) % tracks.length);
  }
  async function upload(files: FileList | null) {
    if (!files) return;
    const added = Array.from(files).filter(f => f.type.startsWith('audio/') || /\.(mp3|m4a|wav)$/i.test(f.name)).map(file => ({ name: file.name.replace(/\.[^.]+$/, ''), file }));
    if (!added.length) { setError('Choose an MP3, M4A, WAV, or another browser-supported audio file.'); return; }
    const updated = [...tracks, ...added];
    setTracks(updated); setError('');
    try { await putFile('playlist', updated); } catch { setError('Your music works this visit, but storage is full or unavailable.'); }
  }

  return <div className="local-player">
    <div className="player"><div className="album-art"><Music2 size={25} /></div><div className="track-info"><strong>{tracks[index]?.name || 'Set the mood'}</strong><span>{tracks.length ? `${index + 1} of ${tracks.length} · Local playlist` : 'Add your favorite focus tunes'}</span></div>
      <div className="player-controls"><button className={`icon-button ${shuffle ? 'active' : ''}`} aria-label="Shuffle" aria-pressed={shuffle} onClick={() => setShuffle(!shuffle)}><Shuffle size={16} /></button><button className="music-play" aria-label={playing ? 'Pause music' : 'Play music'} disabled={!tracks.length || (auto && !focusRunning)} onClick={() => {
        if (!audio.current) return;
        wantsPlay.current = !playing;
        if (playing) audio.current.pause(); else void audio.current.play().then(() => setError('')).catch(() => setError('Choose an audio file your browser can play.'));
      }}>{playing ? <Pause size={17} /> : <Play size={17} />}</button><button className="icon-button" aria-label="Next track" disabled={!tracks.length} onClick={next}><SkipForward size={17} /></button><button className={`icon-button ${loop ? 'active' : ''}`} aria-label="Loop playlist" aria-pressed={loop} onClick={() => setLoop(!loop)}><Repeat size={16} /></button></div>
    </div>
    <label className="local-volume"><Volume2 size={16} /><span>Local music volume</span><input aria-label="Music volume" type="range" min="0" max="1" step=".01" value={volume} onChange={e => setVolume(+e.target.value)} /></label>
    <div className="music-actions"><button className="text-button" onClick={() => input.current?.click()}><Upload size={14} /> Upload local audio files</button><input ref={input} aria-label="Local audio files" type="file" accept="audio/*,.mp3,.m4a,.wav" multiple hidden onChange={e => { void upload(e.target.files); e.target.value = ''; }} /><span className="file-note">MP3, M4A, WAV · stays on your device</span></div>
    {tracks.length > 0 && <ol className="local-track-list" aria-label="Uploaded playlist">{tracks.map((track, i) => <li key={`${track.name}-${i}`}><button className={i === index ? 'current-track' : ''} aria-current={i === index ? 'true' : undefined} onClick={() => setIndex(i)}>{track.name}</button></li>)}</ol>}
    {auto && !focusRunning && <p className="music-message">Music will start with your next focus session. Turn off the toggle above to listen anytime.</p>}
    {error && <p role="status" className="music-message error">{error}</p>}
    <audio ref={audio} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setError('This file could not be played. Try another audio format.')} onEnded={() => { if (index === tracks.length - 1 && !loop && !shuffle) { wantsPlay.current = false; setPlaying(false); } else next(); }} />
  </div>;
}
