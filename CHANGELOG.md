# Changelog

## [2.3.3] - 2026-12-30

### Performance

- Disable heavy CSS effects globally in `css/app.css`: active `box-shadow` (75 → 0), `filter` (8 → 0), `transition` (24 → 0), `backdrop-filter` (0), and infinite/entrance animations (15 → 2, keeping only loading `spin`). Use a lightweight `#facc15` focus outline.
- Replace progressive-only channel grid appending with bounded sliding-window rendering (`MAX_DOM_CARDS = 72`, batch 24) in `js/views/common.js` (`appendBatch` / `prependBatch`).
- Remove global `MutationObserver` on `document.documentElement` in `js/core/lazy.js`; switch to explicit `LazyLogos.scan(host)` invoked only after `mount()`, `appendBatch()`, and `prependBatch()`.
- Narrow default XMLTV EPG retention in `js/data/xmltv.js`: `futureHours` 72h → 24h, `maxPrograms` 120,000 → 40,000, and programme `desc` cap 600 → 240 characters.
- Optimize spatial focus in `js/core/focus.js`: fast-path `visible()` via `offsetParent` before `getComputedStyle`, and enable index-based `moveByGrid()` for any `[data-grid-host]` with ≥ 8 items.
- Bundle all 32 modular JavaScript files into a single `js/bundle.js` via `tools/build-bundle.py` (33/33 JS files pass `node --check`).

### Playback (Fast-Zapping)

- Lower Live TV `BUFFER_PROFILES.fast` from `4s / 6s` to **`2s / 2s`** (`timeout: 12s`, `prepareMs: 12000`) for faster channel switching. Movies/Series keep the user's configured buffer profile.
- Set default `startQuality` in `js/core/store.js` from `'average'` to `'lowest'` so the first segment renders quickly and scales up automatically.
- Defer non-critical post-play tasks (`scheduleTrackPrefs()` and `App.renderPlayerContext()`) by `800 ms` (guarded by `gen === playGen`) to avoid CPU contention during first-frame decode.
- Apply `setVolume()` / `setMuted()` once per player session instead of on every channel zap.

### Added

- **Login / Kirim via QR Ponsel** (`js/data/qr.js`), accessible from **Playlist → QR Ponsel** and **+ Tambah → Login / Kirim via QR Ponsel**. Supports 6-digit pairing code, configurable Cloudflare Worker URL (`https://tv-iptv-sync.arifstia90.workers.dev`), Xtream Codes login, M3U URL import, XMLTV EPG URL import, and buffer/aspect preferences. Polling runs only while the modal is open.
- **In-player Group Switcher** (`#btn-groups` / `openGroups()`): replaces the `Bisu` button in the player bar (hardware remote Mute remains active). Switches active group (`Semua channel`, `Favorit`, and all live categories) **without auto-playing** a new channel, keeping the current stream running while opening the group's channel list.
- **Channel Group Badge** (`#pi-group`) inside the player info bar alongside channel number and backend badge.
- **Player Wall Clock Toggle** (`Jam layar (kanan atas)`) in **Settings → Tampilan** (`showClock` in `Store`).
- `tools/build-bundle.py` helper script to rebuild `js/bundle.js` from modular source files.

### Fixed & UI Polish

- Remove overlapping white play triangle (`.brand-mark::after`) on top of the sidebar `TV` brand mark.
- Convert **Tema warna** cards in Settings to clean centered **text-only** buttons (removed `.theme-dot` dark swatch box).
- Restore invisible sidebar clock text (`.clock-time`) caused by `-webkit-background-clip: text; color: transparent;` and ensure `.sidebar-foot` (clock, date, connection status, channel count, version) is crisp and visible below **Kelola channel**.
- Enlarge sidebar navigation icons (`.nav-ico` `34px → 44px`, SVG `19/17px → 26/24px`).
- Shrink top-right player wall clock (`.player-clock` `1.5rem → 1.05rem`).
- Merge `#player-info` and `#player-controls` into one compact unified bottom dock and restore visible accent color on `#pi-progress-bar`.

### Changed

- Bump widget manifest version in `config.xml` from `2.3.2` to `2.3.3`.

## [2.3.2] - 2026-12-29

### Performance

- Limit playlist downloads and refreshes to two concurrent workers.
- Render the EPG guide in batches of 24 rows instead of creating the full view at once.
- Add a trigram index to narrow EPG fuzzy-mapping candidates while preserving source order.
- Reduce the default channel-list batch from 60 to 36 items.
- Use the batch renderer for the favourites list.
- Remove duplicate AVPlay stop calls during playback teardown.
- Use the fast-start buffer profile for Live TV; Movies and Series retain the user's configured buffer profile.

### Fixed

- Remote EXIT now closes the application immediately and stops the player session first, without leaving an active player behind an exit confirmation.
- Live stream completion/reconnect keeps the selected channel instead of automatically zapping to another channel.
- Retry count `0` now disables automatic retries as labelled in Settings.
- Invalid percent-encoding in M3U stream headers no longer aborts the entire playlist parser.
- Invalid numeric Unicode entities in XMLTV no longer crash EPG parsing.
- Modal dialogs now advance their queue regardless of whether they close through an action button, Enter, BACK, or backdrop; stale double events cannot close a newer dialog.
- XHR download progress callbacks are no longer incorrectly gated on `xhr.upload` support.

### Verification

- Added dependency-free Node smoke tests for M3U, XMLTV and utility parsing.
- Added a UI regression test for modal queue progression.
- Run with `node tests/smoke.js && node tests/ui-queue.js`.
- All JavaScript files pass `node --check`; XML manifest and ZIP archives are validated.
- Physical-TV playback, remote-control and long-duration stability tests are still required.

### Compatibility

- Lower the declared minimum Tizen version from 5.5 to 5.0; device and firmware compatibility still requires physical testing.
- Replace `Object.fromEntries` with `reduce` for older WebView compatibility.

### Verification

- All JavaScript files pass `node --check`.
- The unsigned WGT archive passes ZIP integrity validation.
- Physical-TV performance profiling has not yet been completed.

## [2.3.1] - 2026-12-22

### Fixed

- Category/group filtering: group chips open the matching group page, channels are filtered by their exact group, and hidden channels are excluded.

## [2.3.0] - 2026-12-22

### Added

- Recently watched channels in the player zap list.
- Programme preview in the EPG guide when a programme is focused.

## [2.2.9] - 2026-12-22

### Fixed

- Spatial focus for LEFT/RIGHT now only considers elements in the same row, so small chips in another row no longer steal focus back to the sidebar.

## [2.2.8] - 2026-12-22

### Added

- EPG section in Settings: sources, refresh, timeline window and channel mapping.
- Data section in Settings: backup export/import, storage usage and clear cache.

### Fixed

- Focus scrolling in the hero area and the top/bottom snap thresholds.

## [2.2.7] - 2026-12-22

### Fixed

- More reliable scroll-into-view in Settings (56 px padding, top/bottom snapping).
- Version label on the About page.

## [2.2.5] - 2026-12-22

### Changed

- Hide scrollbar artifacts and use instant scrolling instead of smooth scrolling.

## [2.2.4] - 2026-12-22

### Changed

- Add the "Modern Flat Light-GPU" CSS preset with flat colours, no shadows and no blur.

## [2.2.3] - 2026-12-22

### Fixed

- Handle the EXIT remote key (`keyCode 10182`), close the UI/player and ask for confirmation.

## [2.2.2] - 2026-12-22

### Changed

- Remove backdrop filters, optimise the XMLTV parser (precompiled regular expressions and schedule pruning), and reduce the icon size.
- Raise the declared minimum Tizen version to 5.5.
