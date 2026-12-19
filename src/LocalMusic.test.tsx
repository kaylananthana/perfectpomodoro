// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import LocalMusic from './LocalMusic';
import { getFile, putFile } from './storage';
import { emptyLibrary, scanFolder, type Library, type MusicDirectory } from './musicLibrary';

vi.mock('./storage', async original => ({ ...await original<typeof import('./storage')>(), getFile: vi.fn(), putFile: vi.fn() }));
let root: Root, container: HTMLDivElement, stored: Library;
let persist: ReturnType<typeof vi.fn>;
const first = new File(['1234'], 'Rain.mp3', { type: 'audio/mpeg', lastModified: 1 });
const second = new File(['123456'], 'Piano.wav', { type: 'audio/wav', lastModified: 2 });
const props = { muted: false, focusRunning: false, auto: false };
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); localStorage.clear(); stored = emptyLibrary();
  vi.mocked(getFile).mockImplementation(async () => stored);
  vi.mocked(putFile).mockImplementation(async (_key, value) => { stored = value as Library; });
  persist = vi.fn().mockResolvedValue(true);
  Object.defineProperty(navigator, 'storage', { configurable: true, value: { persist } });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(); vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {}); vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  URL.createObjectURL = vi.fn(() => 'blob:music-test'); URL.revokeObjectURL = vi.fn();
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); delete (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker; vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
async function mount() { await act(async () => root.render(<LocalMusic {...props} />)); }
async function click(label: string) { const button = Array.from(container.querySelectorAll('button')).find(b => b.getAttribute('aria-label') === label || b.textContent === label)!; expect(button).toBeTruthy(); await act(async () => button.click()); }
async function upload(files: File[]) { const input = container.querySelector('input[type=file]')!; await act(async () => { Object.defineProperty(input, 'files', { configurable: true, value: files }); input.dispatchEvent(new Event('change', { bubbles: true })); }); }

it('persists uploads and metadata, requests persistent storage once, and restores preferences', async () => {
  localStorage.setItem('moments-local-volume', '0.7'); localStorage.setItem('moments-local-shuffle', 'true');
  await mount(); await upload([first]); await upload([second]);
  expect(persist).toHaveBeenCalledOnce(); expect(stored.tracks.map(t => t.name)).toEqual(['Rain.mp3', 'Piano.wav']); expect(stored.tracks[0].file).toBe(first);
  expect(container.textContent).toContain('2 tracks');
  await click('Next local track'); const lastId = JSON.parse(localStorage.getItem('moments-local-track')!); expect(lastId).toBe(stored.tracks[1].id);
  await act(async () => root.render(null)); await mount();
  expect(container.querySelector('.selected-track')!.textContent).toContain('Piano.wav');
  expect(container.querySelector('audio')!.volume).toBe(.7);
  expect(container.querySelector('[aria-label="Shuffle local music"]')!.getAttribute('aria-pressed')).toBe('true');
});
it('keeps the existing library intact on quota errors and rejects unsupported uploads', async () => {
  await mount(); await upload([first]);
  vi.mocked(putFile).mockRejectedValueOnce(new DOMException('Full', 'QuotaExceededError'));
  await upload([second]); expect(container.textContent).toContain('storage is full'); expect(stored.tracks).toHaveLength(1);
  await upload([new File(['x'], 'notes.txt', { type: 'text/plain' })]); expect(container.textContent).toContain('Other file types aren’t supported');
});
it('requests folder permission only from one reconnect button and rescans after grant', async () => {
  const request = vi.fn().mockResolvedValue('granted');
  const folder: MusicDirectory = { kind: 'directory', name: 'My music', queryPermission: vi.fn().mockResolvedValue('prompt'), requestPermission: request, async *values() { yield { kind: 'file' as const, name: first.name, getFile: async () => first }; } };
  Object.assign(window, { showDirectoryPicker: vi.fn() }); stored = { tracks: [], excluded: [], folder };
  await mount(); expect(request).not.toHaveBeenCalled();
  expect(Array.from(container.querySelectorAll('button')).filter(b => b.textContent === 'Reconnect music folder')).toHaveLength(1);
  await click('Reconnect music folder'); expect(request).toHaveBeenCalledOnce(); expect(container.textContent).toContain('Rain.mp3'); expect(stored.tracks[0].source).toBe('folder');
  await click('Remove track Rain.mp3'); expect(stored.excluded).toEqual(['Rain.mp3']);
  expect(await scanFolder(folder, stored.excluded)).toEqual([]);
  await click('Clear library'); expect(stored).toEqual(emptyLibrary());
});
it('rescans permitted folders on load, detects new files, and supports upload-only browsers', async () => {
  const request = vi.fn();
  const folder: MusicDirectory = { kind: 'directory', name: 'Tunes', queryPermission: vi.fn().mockResolvedValue('granted'), requestPermission: request, async *values() { yield { kind: 'file' as const, name: second.name, getFile: async () => second }; yield { kind: 'file' as const, name: 'readme.txt', getFile: vi.fn() }; } };
  Object.assign(window, { showDirectoryPicker: vi.fn() }); stored = { tracks: [], excluded: [], folder };
  await mount(); expect(stored.tracks.map(t => t.name)).toEqual(['Piano.wav']); expect(request).not.toHaveBeenCalled();
  await act(async () => root.render(null)); stored = emptyLibrary(); delete (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker;
  await mount(); expect(container.textContent).not.toContain('Choose music folder'); await upload([first]); expect(stored.tracks).toHaveLength(1);
});
