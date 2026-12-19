import { useEffect, useRef, useState } from 'react';
import { FolderOpen, Upload, Play, Pause, SkipForward, Shuffle, Volume2, X } from 'lucide-react';
import { read, save } from './storage';
import { directoryPicker, emptyLibrary, formatSize, loadLibrary, musicError, requestPersistentMusic, saveLibrary, scanFolder, supportedAudio, type Library, type LibraryTrack } from './musicLibrary';

export default function LocalMusic({ muted, focusRunning, auto }: { muted: boolean; focusRunning: boolean; auto: boolean }) {
  const [library, setLibrary] = useState<Library>(emptyLibrary);
  const [current, setCurrent] = useState(() => read('moments-local-track', ''));
  const [shuffle, setShuffle] = useState(() => read('moments-local-shuffle', false));
  const [volume, setVolume] = useState(() => Math.min(1, Math.max(0, read('moments-local-volume', .5))));
  const [ready, setReady] = useState(false), [busy, setBusy] = useState(false), [reconnect, setReconnect] = useState(false);
  const [message, setMessage] = useState(''), [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null), uploadInput = useRef<HTMLInputElement>(null), locked = useRef(false);
  const wantsPlay = useRef(false), latestPlayback = useRef({ auto, focusRunning, muted, volume }); latestPlayback.current = { auto, focusRunning, muted, volume };
  const libraryRef = useRef(library); libraryRef.current = library;
  const available = library.tracks.filter(track => track.source === 'upload' || !reconnect);
  const track = available.find(track => track.id === current) || available[0];

  useEffect(() => {
    let cancelled = false;
    async function restore() {
      try {
        let restored = await loadLibrary();
        if (restored.folder) {
          try {
            if (directoryPicker() && await restored.folder.queryPermission({ mode: 'read' }) === 'granted') {
              restored = { ...restored, tracks: [...restored.tracks.filter(t => t.source === 'upload'), ...await scanFolder(restored.folder, restored.excluded)] };
              await saveLibrary(restored);
            } else if (!cancelled) setReconnect(true);
          } catch (error) { if (!cancelled) { setReconnect(true); setMessage(musicError(error)); } }
        }
        if (!cancelled) setLibrary(restored);
      } catch (error) { if (!cancelled) setMessage(musicError(error)); }
      finally { if (!cancelled) setReady(true); }
    }
    void restore(); return () => { cancelled = true; };
  }, []);
  useEffect(() => { if (ready && track && !library.tracks.some(t => t.id === current)) setCurrent(track.id); }, [ready, track, current, library.tracks]);
  useEffect(() => { save('moments-local-track', current); }, [current]);
  useEffect(() => { save('moments-local-shuffle', shuffle); }, [shuffle]);
  useEffect(() => { save('moments-local-volume', volume); if (audio.current) audio.current.volume = muted ? 0 : volume; }, [volume, muted]);

  useEffect(() => {
    const player = audio.current;
    if (!player || !track) return;
    let cancelled = false, objectUrl: string | undefined;
    async function attach() {
      try {
        const file = track!.file || await track!.handle!.getFile();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(file); player!.src = objectUrl;
        const latest = latestPlayback.current;
        player!.volume = latest.muted ? 0 : latest.volume;
        if (wantsPlay.current || (latest.auto && latest.focusRunning)) {
          try { await player!.play(); } catch { if (!cancelled) setMessage('Tap Play once to start the music. If it still won’t play, try another audio format.'); }
        }
      } catch (error) {
        if (!cancelled) {
          if ((error as { name?: string }).name === 'NotAllowedError' && track!.source === 'folder') setReconnect(true);
          setMessage((error as { name?: string }).name === 'NotAllowedError' ? 'Tap Play to start, or reconnect your music folder if access expired.' : 'This track couldn’t play. Its format may not be supported, or the file may have moved.');
        }
      }
    }
    void attach();
    return () => { cancelled = true; player.pause(); player.removeAttribute('src'); player.load(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [track]);
  useEffect(() => {
    if (!auto) return;
    wantsPlay.current = focusRunning;
    if (focusRunning && audio.current?.src) void audio.current.play().catch(() => setMessage('Tap Play once to let your browser start the music.'));
    else audio.current?.pause();
  }, [auto, focusRunning]);

  async function commit(next: Library) { await saveLibrary(next); libraryRef.current = next; setLibrary(next); }
  async function operation(action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true; setBusy(true); setMessage('');
    try { await action(); } catch (error) { if (libraryRef.current.folder && ['NotAllowedError','SecurityError'].includes((error as {name?:string}).name || '')) setReconnect(true); setMessage(musicError(error)); }
    finally { locked.current = false; setBusy(false); }
  }
  async function upload(files: File[]) {
    await operation(async () => {
      const accepted = files.filter(supportedAudio);
      if (!accepted.length) { setMessage('Choose audio files such as MP3, M4A, WAV, OGG, or FLAC. Other file types aren’t supported.'); return; }
      const persistence = await requestPersistentMusic();
      const existing = libraryRef.current;
      const additions: LibraryTrack[] = accepted.filter(file => !existing.tracks.some(t => t.source === 'upload' && t.name === file.name && t.size === file.size && t.modified === file.lastModified)).map(file => ({ id: crypto.randomUUID(), name: file.name, size: file.size, modified: file.lastModified, source: 'upload', file }));
      await commit({ ...existing, tracks: [...existing.tracks, ...additions] });
      if (!current && additions[0]) setCurrent(additions[0].id);
      setMessage([persistence, accepted.length < files.length ? 'Some unsupported files were skipped.' : '', !additions.length ? 'Those tracks are already in your library.' : ''].filter(Boolean).join(' '));
    });
  }
  async function chooseFolder() {
    // The picker must run immediately within the button's user gesture.
    const picker = directoryPicker(); if (!picker) return;
    try {
      const folder = await picker({ mode: 'read' });
      await operation(async () => {
        const tracks = await scanFolder(folder);
        await commit({ tracks: [...libraryRef.current.tracks.filter(t => t.source === 'upload'), ...tracks], folder, excluded: [] });
        setReconnect(false); if (!tracks.length) setMessage('No supported audio files were found in that folder.');
      });
    } catch (error) { if ((error as { name?: string }).name !== 'AbortError') setMessage(musicError(error)); }
  }
  async function rescan(request: boolean) {
    const folder = libraryRef.current.folder; if (!folder) return;
    // Call permission request synchronously from the Reconnect click, never on load.
    let permission: Promise<PermissionState>;
    try { permission = request ? folder.requestPermission({ mode: 'read' }) : folder.queryPermission({ mode: 'read' }); } catch (error) { setReconnect(true); setMessage(musicError(error)); return; }
    await operation(async () => {
      if (await permission !== 'granted') { setReconnect(true); setMessage('Folder access is still unavailable. You can reconnect later or upload files instead.'); return; }
      await commit({ ...libraryRef.current, tracks: [...libraryRef.current.tracks.filter(t => t.source === 'upload'), ...await scanFolder(folder, libraryRef.current.excluded)] });
      setReconnect(false);
    });
  }
  function next() {
    if (!available.length) return;
    const i = available.findIndex(t => t.id === track?.id);
    const nextIndex = shuffle && available.length > 1 ? (i + 1 + Math.floor(Math.random() * (available.length - 1))) % available.length : (i + 1) % available.length;
    if (available[nextIndex].id === track?.id) { if (audio.current) { audio.current.currentTime = 0; if (wantsPlay.current) void audio.current.play().catch(() => setMessage('Tap Play to start the track again.')); } }
    else setCurrent(available[nextIndex].id);
  }
  const disabled = !ready || busy;
  return <div className="local-library">
    <div className="library-actions"><button className="text-button" disabled={disabled} onClick={() => uploadInput.current?.click()}><Upload size={15} /> Upload audio files</button>{directoryPicker() && <button className="text-button" disabled={disabled} onClick={() => void chooseFolder()}><FolderOpen size={16} /> Choose music folder</button>}</div>
    <input ref={uploadInput} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus" multiple hidden aria-label="Upload local audio files" onChange={event => { const files = Array.from(event.target.files || []); event.target.value = ''; void upload(files); }} />
    {library.folder && <div className="folder-status"><span>Folder: {library.folder.name}</span>{reconnect ? <button className="small-button" disabled={disabled || !directoryPicker()} onClick={() => void rescan(true)}>Reconnect music folder</button> : <button className="text-button" disabled={disabled} onClick={() => void rescan(false)}>Rescan folder</button>}</div>}
    <div className="player"><div className="track-info"><strong>{track?.name || 'Your music, right here.'}</strong><span>{playing ? 'Playing' : 'Paused'} · files stay on your device</span></div><div className="player-controls"><button className={`icon-button ${shuffle ? 'active' : ''}`} aria-label="Shuffle local music" aria-pressed={shuffle} onClick={() => setShuffle(!shuffle)}><Shuffle size={17} /></button><button className="music-play" aria-label={playing ? 'Pause local music' : 'Play local music'} disabled={!track || disabled} onClick={() => { if (!audio.current) return; wantsPlay.current = !playing; if (playing) audio.current.pause(); else void audio.current.play().catch(() => setMessage('This audio couldn’t play. Try another format or reconnect the folder.')); }}>{playing ? <Pause size={17} /> : <Play size={17} />}</button><button className="icon-button" aria-label="Next local track" disabled={!track || disabled} onClick={next}><SkipForward size={17} /></button></div></div>
    <label className="local-volume"><Volume2 size={16} /><span>Music volume</span><input aria-label="Local music volume" type="range" min="0" max="1" step=".01" value={volume} onChange={event => setVolume(+event.target.value)} /></label>
    <div className="library-summary"><span>{library.tracks.length} {library.tracks.length === 1 ? 'track' : 'tracks'} · {formatSize(library.tracks.reduce((sum, t) => sum + t.size, 0))}</span><button className="text-button" disabled={disabled || (!library.tracks.length && !library.folder)} onClick={() => void operation(async () => { await commit(emptyLibrary()); setReconnect(false); setCurrent(''); wantsPlay.current = false; })}>Clear library</button></div>
    {!ready ? <p className="music-message">Opening your saved music…</p> : !library.tracks.length ? <p className="music-message">Add your own audio to build a library that’s here when you come back.</p> : <ul className="library-tracks">{library.tracks.map(t => <li key={t.id}><button className={t.id === track?.id ? 'selected-track' : ''} disabled={reconnect && t.source === 'folder'} aria-current={t.id === track?.id ? 'true' : undefined} onClick={() => setCurrent(t.id)}><span>{t.name}</span><small>{formatSize(t.size)} · {t.source === 'upload' ? 'Saved upload' : 'Music folder'}</small></button><button className="icon-button" aria-label={`Remove track ${t.name}`} disabled={disabled} onClick={() => void operation(async () => { const nextLibrary = { ...libraryRef.current, tracks: libraryRef.current.tracks.filter(item => item.id !== t.id), excluded: t.path ? [...libraryRef.current.excluded, t.path] : libraryRef.current.excluded }; await commit(nextLibrary); if (t.id === current) setCurrent(nextLibrary.tracks.find(item => item.source === 'upload' || !reconnect)?.id || ''); })}><X size={16} /></button></li>)}</ul>}
    {message && <p className="music-message" role="status">{message}</p>}
    <p className="spotify-footnote">Uploads are saved in this browser. Folder tracks stay in their original folder; removing a track here never deletes your original file.</p>
    <audio ref={audio} onPlay={() => { setPlaying(true); wantsPlay.current = true; }} onPause={() => setPlaying(false)} onEnded={next} onError={() => {setPlaying(false); wantsPlay.current=false; setMessage('This file’s audio format couldn’t be played. Try MP3 or WAV.');}} />
  </div>;
}
