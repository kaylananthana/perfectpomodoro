import { describe, expect, it, vi } from 'vitest';
import { parseSpotifyUrl, syncSpotify, type SpotifyController } from './spotify';

const id = 'abcdefghijklmnopqrstuv';
describe('Spotify URL validation', () => {
  it.each(['playlist', 'album', 'track'])('normalizes a %s share link', type => {
    expect(parseSpotifyUrl(` https://open.spotify.com/${type}/${id}?si=test `)).toEqual({ url: `https://open.spotify.com/${type}/${id}`, uri: `spotify:${type}:${id}`, type });
  });
  it('accepts localized and embedded URLs', () => {
    expect(parseSpotifyUrl(`https://open.spotify.com/intl-fr/album/${id}`)?.uri).toBe(`spotify:album:${id}`);
    expect(parseSpotifyUrl(`https://open.spotify.com/embed/track/${id}`)?.uri).toBe(`spotify:track:${id}`);
  });
  it.each(['https://open.spotify.com/search/focus', 'https://evil.example/playlist/abcdefghijklmnopqrstuv', 'https://open.spotify.com.evil.example/track/abcdefghijklmnopqrstuv', 'javascript:alert(1)', 'https://open.spotify.com/playlist/short', `https://user:password@open.spotify.com/track/${id}`, `https://open.spotify.com/track/${id}/extra`, `http://open.spotify.com/track/${id}`])('rejects unsupported input %s', raw => {
    expect(parseSpotifyUrl(raw)).toBeNull();
  });
});

describe('timer music policy', () => {
  const controller = () => ({ resume: vi.fn(), pause: vi.fn(), destroy: vi.fn(), addListener: vi.fn() }) satisfies SpotifyController;
  it('resumes for focus and pauses for timer pause or breaks', () => {
    const embed = controller();
    syncSpotify(embed, true, true, false); expect(embed.resume).toHaveBeenCalledOnce();
    syncSpotify(embed, false, true, false); expect(embed.pause).toHaveBeenCalledOnce();
    syncSpotify(embed, true, true, true); expect(embed.pause).toHaveBeenCalledTimes(2);
  });
  it('leaves manual playback alone when sync is off, while respecting mute', () => {
    const embed = controller();
    syncSpotify(embed, false, false, false); expect(embed.resume).not.toHaveBeenCalled(); expect(embed.pause).not.toHaveBeenCalled();
    syncSpotify(embed, true, false, true); expect(embed.pause).toHaveBeenCalledOnce();
  });
});
