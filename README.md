# perfectpomodoro

A calm, fully browser-based Pomodoro companion built with React, Vite, TypeScript, and plain CSS.

## Run

```sh
npm install
npm run dev
```

`npm run build` creates the production site in `dist/`. `npm test` checks timer deadline/cycle logic, Spotify URL validation, controller lifecycle, timer playback sync, URL persistence, and graceful failures. Serve over localhost or HTTPS for audio and optional notifications.

Focus defaults to 25 minutes and breaks to 5. The two editable duration fields accept 25–60 minutes for Focus and 5–10 minutes for Break. The shared Break setting applies to every break, including the break at the end of a focus cycle. Changing the current duration resets and pauses the timer. Space starts/pauses, R resets, S skips. Shortcuts are disabled in settings and form controls. Skipping a focus session advances the cycle and session counter. The counter is an all-time total for this browser, not a daily metric. Reloading starts a fresh paused five-minute prep timer; settings and session count persist.

The timer computes remaining seconds from a `Date.now()` deadline, including on tab visibility changes. Completion is processed on the next available browser callback; browsers may defer sounds and notifications while backgrounded or suspended. Auto-start begins the next session when completion is processed.

## Add a character

Add `src/characters/<name>/index.ts` with a config containing `id`, `name`, `species`, `background`, `accent`, `pale`, `fur`, `patch`, and `kind`. Import it and add it to `characters` in `src/characters/index.tsx`. `characterConfigs` resolves SVGs for idle, focusing, break, and celebrating. For new silhouettes, extend `Doodle.tsx` or supply a custom state renderer through `Mascot`. All supplied drawings are original inline SVG pen doodles with flat paper fills and hand-drawn contours. Typography uses Chewy for headings and the timer, and Patrick Hand for handwritten labels.

Users can also upload a separate image for each state from Settings. Custom character images are stored in IndexedDB, with settings and the last Spotify URL in localStorage. No media is sent to a server. Clearing site data removes uploads. Storage availability and quota depend on the browser. Audio is unlocked by the first pointer or keyboard interaction; alert volume is adjustable in Settings. Spotify embeds require internet access and use their own volume controls. The app mute button pauses Spotify because the iFrame API does not expose volume control. Fonts use Google Fonts with system fallbacks; timer functionality works offline after loading.


## Spotify music

The Music panel uses Spotify’s official [iFrame API](https://developer.spotify.com/documentation/embeds/references/iframe-api), loaded from `https://open.spotify.com/embed/iframe-api/v1` only after a valid Spotify URL is selected. It accepts HTTPS Spotify **playlist, album, or track** share links (including localized links), converts them to Spotify URIs, and creates a compact 152px player inside the current character’s theme. There are no bundled or hardcoded playlists: the initial field contains a placeholder Spotify search link, which must be replaced with a result’s share link before it can be embedded.

The last loaded URL and timer-sync preference are saved in localStorage. “Play music during focus / pause on breaks” defaults on. Starting/resuming focus requests playback; pausing, resetting, skipping to a break, or starting any break pauses it. Timer sync reacts to timer transitions; explicitly clicking Play inside Spotify is allowed even while the timer is stopped. The next timer pause or break transition pauses it again. Turning sync off permits fully independent playback with the embed’s controls. Changing character themes does not reload the player.

Full playback needs the user logged into Spotify in the same browser; otherwise tracks are 30-second previews. Actual playback also depends on Spotify availability, account/region eligibility, browser cookie policies, and autoplay restrictions. The first playback may require clicking Play inside the Spotify embed, especially in Safari. No Spotify OAuth, access token, Web Playback SDK, or backend is used in v1.

Invalid links, offline state, API script failures, and player initialization timeouts display inline messages. The timer remains independent. A Retry button reloads a failed player; reconnecting recreates it automatically. Playback status events clear the first-click hint once playback is confirmed. Spotify does not expose every cross-origin content error to the host; an unavailable or private item may show its error inside Spotify’s player instead.

Validation uses mocked Spotify controllers; it does not log into Spotify or guarantee account-specific full-track playback.

## Session quotes

The headline rotates through 16 original focus quotes and 8 break reminders, following the saved session count. Each new focus session and break gets its own reminder; pausing, resuming, resetting, and changing durations keep the same quote. Add entries to `focusQuotes` or `breakQuotes` in `src/quotes.ts` to expand the bank. Each entry has `text` plus an `emphasis` phrase shown in the character’s accent color.


## Prep and hatchable companion

Each full cycle begins with one five-minute prep countdown. Intermediate focus sessions go directly from break to focus, without prep. After the final break, a new cycle begins with prep. Pausing, resetting a focus timer, or changing its duration does not reintroduce prep. The configured number of focus sessions is counted from the start of the current cycle, independently of the saved lifetime count. Press Start prep to begin; at zero, the focus countdown starts automatically even when auto-start-next-session is off. Prep supports pause/resume and Reset. Skip during prep goes directly to focus without incrementing session count. Spotify timer sync waits until focus actually starts. The prep deadline is timestamp-based; a background callback arriving late subtracts that elapsed time from focus.

Focus and Break use number fields instead of dropdowns (25–60 minutes and 5–10 minutes). Values commit on blur or Enter and clamp to the allowed range; blank input restores the previous value.

Choose the fourth companion, Sprout, in Settings. It stays an intact egg during prep, develops cracks as focus progresses, and gradually reveals a chick near the end. It is fully hatched during the following break. Reset or the next focus prep starts a fresh egg. Hatch progress comes directly from elapsed focus time, so pausing also pauses the hatch and backgrounding preserves its accuracy.


## Persistent local music

The Music panel offers Local music and Spotify. Local uploads, track metadata, saved folder handles, and excluded folder paths are stored under `music-library-v2` in IndexedDB. The first supported upload calls `navigator.storage.persist()`. A denial is informational: files still save, but the browser can evict best-effort storage. Keep your originals; clearing site data removes the library. The selected track, shuffle preference, volume, and music source restore from localStorage. Reload restores the selected track paused unless an active focus session requests playback.

In supporting Chromium browsers on HTTPS or localhost, Choose music folder requests read-only access. Its handle is saved in IndexedDB. On reload the app checks permission and recursively rescans the folder without prompting. If permission needs renewal, Reconnect music folder requests it only from a user click. Safari/Firefox and other browsers without `showDirectoryPicker` use IndexedDB uploads instead. Folder tracks are references, not copied audio; the displayed total includes their file sizes. Browser/OS permissions and moved or deleted source files can require reconnection or rescanning.

Remove track deletes the uploaded copy from the saved library, or excludes a folder path from subsequent scans. Clear library removes saved audio and folder linkage. Neither operation deletes the user's original files. Changing folders resets exclusions. Unsupported files, quota failures, permission problems, and playback/codec errors display inline. Local playback supports play/pause, next, shuffle, volume, and the same optional focus/break sync as Spotify.

Local music tests cover restoring tracks/preferences, first-upload persistence requests, quota failure without losing existing tracks, unsupported files, folder permission/reconnection, rescanning, removal, and clearing. File System Access permissions are mocked for automated tests; granting a real folder requires the browser picker.
