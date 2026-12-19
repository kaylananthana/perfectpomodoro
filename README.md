# Little Moments

A calm, fully browser-based Pomodoro companion built with React, Vite, TypeScript, and plain CSS.

## Run

```sh
npm install
npm run dev
```

`npm run build` creates the production site in `dist/`. `npm test` checks timer deadline/cycle logic, Spotify URL validation, controller lifecycle, timer playback sync, favorites, and graceful failures. Serve over localhost or HTTPS for audio and optional notifications.

Focus defaults to 25 minutes and breaks to 5. The two duration dropdowns offer 25–60 minutes for Focus and 5–10 minutes for Break. The shared Break setting applies to every break, including the break at the end of a focus cycle. Changing the current duration resets and pauses the timer. Space starts/pauses, R resets, S skips. Shortcuts are disabled in settings and form controls. Skipping a focus session advances the cycle and session counter. The counter is an all-time total for this browser, not a daily metric. Reloading starts a fresh paused timer; settings and session count persist.

The timer computes remaining seconds from a `Date.now()` deadline, including on tab visibility changes. Completion is processed on the next available browser callback; browsers may defer sounds and notifications while backgrounded or suspended. Auto-start begins the next session when completion is processed.

## Add a character

Add `src/characters/<name>/index.ts` with a config containing `id`, `name`, `species`, `background`, `accent`, `pale`, `fur`, `patch`, and `kind`. Import it and add it to `characters` in `src/characters/index.tsx`. `characterConfigs` resolves SVGs for idle, focusing, break, and celebrating. For new silhouettes, extend `Doodle.tsx` or supply a custom state renderer through `Mascot`. All supplied drawings are original inline SVG pen doodles with flat paper fills and hand-drawn contours. Typography uses Chewy for headings and the timer, and Patrick Hand for handwritten labels.

Users can also upload a separate image for each state from Settings. Images and uploaded music files are stored in IndexedDB, with settings in localStorage. No media is sent to a server. Clearing site data removes uploads. Storage availability and quota depend on the browser. Audio is unlocked by the first pointer or keyboard interaction; alert and local music controls are independent. Break ducking lowers local music to 18% of the selected volume and restores it during focus. Spotify embeds require internet access and use their own volume controls. The app mute button pauses Spotify because the iFrame API does not expose volume control. Fonts use Google Fonts with system fallbacks; timer functionality works offline after loading.


## Spotify music

The Music panel uses Spotify’s official [iFrame API](https://developer.spotify.com/documentation/embeds/references/iframe-api), loaded from `https://open.spotify.com/embed/iframe-api/v1` only after a valid Spotify URL is selected. It accepts HTTPS Spotify **playlist, album, or track** share links (including localized links), converts them to Spotify URIs, and creates a compact 152px player inside the current character’s theme. There are no bundled or hardcoded playlists: the initial field contains a placeholder Spotify search link, which must be replaced with a result’s share link before it can be embedded.

The last loaded URL, up to five named favorites, selected source, and timer-sync preference are saved in localStorage. “Play music during focus / pause on breaks” defaults on. Starting/resuming focus requests playback; pausing, resetting, skipping to a break, or starting any break pauses it. Timer sync reacts to timer transitions; explicitly clicking Play inside Spotify is allowed even while the timer is stopped. The next timer pause or break transition pauses it again. Turning sync off permits fully independent playback with the embed’s controls. Switching music sources destroys the old Spotify controller or pauses/removes the local audio player, preventing overlapping playback. Changing character themes does not reload the player.

Full playback needs the user logged into Spotify in the same browser; otherwise tracks are 30-second previews. Actual playback also depends on Spotify availability, account/region eligibility, browser cookie policies, and autoplay restrictions. The first playback may require clicking Play inside the Spotify embed, especially in Safari. No Spotify OAuth, access token, Web Playback SDK, or backend is used in v1.

Invalid links, offline state, API script failures, and player initialization timeouts display inline messages. The timer remains independent. A Retry button reloads a failed player; reconnecting recreates it automatically. Playback status events clear the first-click hint once playback is confirmed. Spotify does not expose every cross-origin content error to the host; an unavailable or private item may show its error inside Spotify’s player instead.

“Upload local audio files” switches to an offline-capable fallback with play/pause, next, shuffle, loop, playlist selection, and volume. MP3/M4A/WAV support depends on the browser’s codecs. Files persist in IndexedDB and never leave the device. Timer sync also applies to local files; disable it to play independently. The existing “Soften music during breaks” preference applies to local playback when timer sync is off. Spotify volume is controlled inside the embed.

Validation uses mocked Spotify controllers; it does not log into Spotify or guarantee account-specific full-track playback.
