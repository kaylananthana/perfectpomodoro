// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import LocalAudioPlayer from './LocalAudioPlayer';
import { getFile, putFile } from './storage';

vi.mock('./storage', () => ({ getFile: vi.fn(), putFile: vi.fn() }));
let root: Root, container: HTMLDivElement;
let play: ReturnType<typeof vi.spyOn>, pause: ReturnType<typeof vi.spyOn>;
const file = new File(['test audio fixture'], 'Soft rain.wav', { type: 'audio/wav' });
const props = { volume: .6, setVolume: vi.fn(), muted: false, onBreak: false, duck: true, auto: true, focusRunning: false };
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.mocked(getFile).mockResolvedValue([{ name: 'Soft rain', file }]);
  vi.mocked(putFile).mockResolvedValue();
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:local-test'), revokeObjectURL: vi.fn() }));
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it('restores IndexedDB tracks, plays during focus, pauses during breaks, and releases audio on unmount', async () => {
  await act(async () => root.render(<LocalAudioPlayer {...props} />));
  expect(getFile).toHaveBeenCalledWith('playlist'); expect(container.textContent).toContain('Soft rain');
  expect(play).not.toHaveBeenCalled();
  await act(async () => root.render(<LocalAudioPlayer {...props} focusRunning />));
  expect(play).toHaveBeenCalledOnce(); expect(container.querySelector('audio')!.volume).toBe(.6);
  await act(async () => root.render(<LocalAudioPlayer {...props} onBreak />));
  expect(pause).toHaveBeenCalled(); expect(container.querySelector('audio')!.volume).toBeCloseTo(.108);
  await act(async () => root.render(null)); expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local-test');
});

it('stores uploaded files in IndexedDB and offers manual playback with sync disabled', async () => {
  vi.mocked(getFile).mockResolvedValue([]);
  await act(async () => root.render(<LocalAudioPlayer {...props} auto={false} />));
  const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
  await act(async () => { Object.defineProperty(input, 'files', { configurable: true, value: [file] }); input.dispatchEvent(new Event('change', { bubbles: true })); });
  expect(putFile).toHaveBeenCalledWith('playlist', [{ name: 'Soft rain', file }]);
  expect(container.textContent).toContain('1 of 1');
  await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Play music"]')!.click());
  expect(play).toHaveBeenCalled();
});
