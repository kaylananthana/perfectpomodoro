// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SpotifyEmbed from './SpotifyEmbed';
import MusicPlayer from './MusicPlayer';
import { loadSpotifyAPI, type SpotifyAPI, type SpotifyController, type SpotifyEvent } from './spotify';

vi.mock('./spotify', async importOriginal => ({ ...await importOriginal<typeof import('./spotify')>(), loadSpotifyAPI: vi.fn() }));
const url = 'https://open.spotify.com/playlist/abcdefghijklmnopqrstuv';
let root: Root, container: HTMLDivElement;
let listeners: Record<string, (event: SpotifyEvent) => void>;
let controller: SpotifyController;
let createController: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.clear(); listeners = {};
  controller = { resume: vi.fn(), pause: vi.fn(), destroy: vi.fn(), addListener: vi.fn((name, listener) => { listeners[name] = listener; }) };
  createController = vi.fn((_element, _options, callback) => callback(controller));
  vi.mocked(loadSpotifyAPI).mockResolvedValue({ createController } as SpotifyAPI);
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

async function render(focusRunning = false, auto = true, online = true) {
  await act(async () => root.render(<SpotifyEmbed url={url} focusRunning={focusRunning} auto={auto} muted={false} online={online} />));
}
async function ready() { await act(async () => listeners.ready({ data: {} })); }

describe('Spotify controller integration', () => {
  it('requests compact music content, resumes on focus, pauses with the timer, and destroys on unmount', async () => {
    await render(); await ready();
    expect(createController.mock.calls[0][1]).toEqual({ uri: 'spotify:playlist:abcdefghijklmnopqrstuv', width: '100%', height: 152 });
    expect(controller.pause).toHaveBeenCalled();
    await render(true); expect(controller.resume).toHaveBeenCalled();
    await render(false); expect(controller.pause).toHaveBeenCalledTimes(3);
    await act(async () => root.render(null)); expect(controller.destroy).toHaveBeenCalledOnce();
  });
  it('uses the latest timer state when the asynchronous player becomes ready', async () => {
    await render(true); await render(false); await ready();
    expect(controller.resume).not.toHaveBeenCalled(); expect(controller.pause).toHaveBeenCalled();
  });
  it('does not cancel manual Spotify Play while the timer is stopped', async () => {
    await render(); await ready();
    vi.mocked(controller.pause).mockClear();
    await act(async () => listeners.playback_update({ data: { isPaused: false, isBuffering: false } }));
    expect(controller.pause).not.toHaveBeenCalled();
    await render(true); expect(controller.resume).toHaveBeenCalled();
    await render(false); expect(controller.pause).toHaveBeenCalledOnce();
  });
  it('shows an autoplay hint, then clears it on confirmed playback', async () => {
    await render(true); await ready();
    await act(async () => vi.advanceTimersByTime(5001));
    expect(container.textContent).toContain('tap Play');
    await act(async () => listeners.playback_update({ data: { isPaused: false, isBuffering: false } }));
    expect(container.textContent).not.toContain('tap Play');
  });
  it('handles load timeout and offline transitions without throwing', async () => {
    await render();
    await act(async () => vi.advanceTimersByTime(18001));
    expect(container.textContent).toContain('Spotify couldn’t load');
    await render(false, true, false);
    expect(container.textContent).toContain('You’re offline'); expect(controller.destroy).toHaveBeenCalled();
  });
  it('destroys a controller delivered after its component unmounts', async () => {
    let deliver: ((value: SpotifyController) => void) | undefined;
    createController.mockImplementation((_el, _options, callback) => { deliver = callback; });
    await render(); await act(async () => root.render(null));
    await act(async () => deliver!(controller));
    expect(controller.destroy).toHaveBeenCalledOnce(); expect(controller.addListener).not.toHaveBeenCalled();
  });
  it('recovers from an API script failure with the retry button', async () => {
    vi.mocked(loadSpotifyAPI).mockRejectedValueOnce(new Error('Network error'));
    await render(); expect(container.textContent).toContain('Spotify couldn’t load');
    await act(async () => container.querySelector<HTMLButtonElement>('button')!.click());
    await ready(); expect(container.textContent).not.toContain('Spotify couldn’t load');
  });
});

describe('music panel persistence and favorites', () => {
  const props = { volume: .5, setVolume: vi.fn(), muted: false, onBreak: false, duck: true, focusRunning: false };
  async function field(selector: string, value: string) {
    const element = container.querySelector<HTMLInputElement>(selector)!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  it('starts with a search link, accepts no search embed, and keeps invalid URLs inline', async () => {
    await act(async () => root.render(<MusicPlayer {...props} />));
    expect(container.querySelector<HTMLInputElement>('#spotify-url')!.value).toBe('https://open.spotify.com/search/focus');
    expect(createController).not.toHaveBeenCalled();
    await act(async () => container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(container.textContent).toContain('Search links are just a starting point'); expect(createController).not.toHaveBeenCalled();
  });
  it('saves a named favorite, restores it after remount, and switches it with one click', async () => {
    await act(async () => root.render(<MusicPlayer {...props} />));
    await field('#spotify-url', url); await field('[aria-label="Favorite name"]', 'Quiet desk');
    const saveButton = Array.from(container.querySelectorAll('button')).find(button => button.textContent?.includes('Save favorite'))!;
    await act(async () => saveButton.click());
    expect(JSON.parse(localStorage.getItem('moments-spotify-favorites')!)).toEqual([{ name: 'Quiet desk', url }]);
    expect(JSON.parse(localStorage.getItem('moments-spotify-url')!)).toBe(url);
    await act(async () => root.render(null));
    await act(async () => root.render(<MusicPlayer {...props} />));
    expect(container.querySelector<HTMLInputElement>('#spotify-url')!.value).toBe(url);
    expect(container.querySelector('.favorite-chip')!.textContent).toContain('Quiet desk');
    await field('#spotify-url', 'https://open.spotify.com/track/zyxwvutsrqponmlkjihgfe');
    await act(async () => container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    await act(async () => container.querySelector<HTMLButtonElement>('.favorite-chip button')!.click());
    expect(container.querySelector<HTMLInputElement>('#spotify-url')!.value).toBe(url);
    expect(createController.mock.lastCall?.[1].uri).toBe('spotify:playlist:abcdefghijklmnopqrstuv');
  });
});
