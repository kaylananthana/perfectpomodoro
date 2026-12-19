import { getFile, putFile, read, save } from './storage';

export interface MusicFileHandle { kind: 'file'; name: string; getFile(): Promise<File> }
export interface MusicDirectory {
  kind: 'directory'; name: string;
  values(): AsyncIterable<MusicFileHandle | MusicDirectory>;
  queryPermission(options: { mode: 'read' }): Promise<PermissionState>;
  requestPermission(options: { mode: 'read' }): Promise<PermissionState>;
}
export interface LibraryTrack {
  id: string; name: string; size: number; modified: number; source: 'upload' | 'folder';
  file?: File; handle?: MusicFileHandle; path?: string;
}
export interface Library { tracks: LibraryTrack[]; folder?: MusicDirectory; excluded: string[] }
export const emptyLibrary = (): Library => ({ tracks: [], excluded: [] });
export const directoryPicker = () => (window as unknown as { showDirectoryPicker?: (options: { mode: 'read' }) => Promise<MusicDirectory> }).showDirectoryPicker?.bind(window);
export const supportedAudio = (file: { name: string; type?: string }) => /\.(mp3|m4a|wav|ogg|oga|flac|aac|opus|webm)$/i.test(file.name) || !!file.type?.startsWith('audio/');
export const formatSize = (bytes: number) => bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
export const loadLibrary = async () => (await getFile<Library>('music-library-v2')) || emptyLibrary();
export const saveLibrary = (library: Library) => putFile('music-library-v2', library);

export async function requestPersistentMusic() {
  if (read('moments-music-persist-requested', false)) return '';
  save('moments-music-persist-requested', true);
  try {
    if (navigator.storage?.persist && await navigator.storage.persist()) return '';
    return 'Music is saved on this device. Your browser didn’t reserve permanent storage, so keep your original files.';
  } catch { return 'Music can still be saved, but your browser couldn’t reserve permanent storage. Keep your original files.'; }
}

export async function scanFolder(folder: MusicDirectory, excluded: string[] = []): Promise<LibraryTrack[]> {
  const tracks: LibraryTrack[] = [];
  async function visit(directory: MusicDirectory, prefix = '') {
    for await (const entry of directory.values()) {
      const path = `${prefix}${entry.name}`;
      if (entry.kind === 'directory') { await visit(entry, `${path}/`); continue; }
      if (!supportedAudio(entry) || excluded.includes(path)) continue;
      const file = await entry.getFile();
      tracks.push({ id: `folder:${path}`, name: file.name, size: file.size, modified: file.lastModified, source: 'folder', handle: entry, path });
    }
  }
  await visit(folder);
  return tracks.sort((a, b) => (a.path || '').localeCompare(b.path || ''));
}

export function musicError(error: unknown) {
  const name = (error as { name?: string })?.name;
  if (name === 'QuotaExceededError') return 'Your music storage is full. Remove a few tracks or choose a music folder, which doesn’t copy the audio.';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Folder access wasn’t granted. Use Reconnect music folder to try again, or upload audio files instead.';
  if (name === 'NotFoundError') return 'A music file moved or disappeared. Rescan your folder or upload the file again.';
  return 'Your browser couldn’t save or read the music. Try again, or check that site storage is enabled.';
}
