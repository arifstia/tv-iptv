# WORKPLAN — TV IPTV for Samsung Tizen

**English** · [Bahasa Indonesia](WORKPLAN.id.md)

## Environment status
- Node.js v22 / Python 3 available
- Tizen CLI/Tizen Studio not used; WGT is built with `tools/sign-wgt.py`
- Native `sdb` available for install/launch on the TV
- Headless Chromium + a local server used for UI tests and screenshots
- Test TV: **Samsung UA50UE100FKXXD**, Tizen 10.0, Chromium 130, 1920×1080
- Test TV: `192.168.1.5:26101` (sdb), app id `TvIptv2026.tvapp`
- Current app version: **2.3.2**

## Phases (execution order)
- [x] PHASE 1 — RESEARCH: environment, API capability, sample data
- [x] PHASE 2 — PROJECT ARCHITECTURE: folder structure, config.xml, index.html
- [x] PHASE 3 — UI DEVELOPMENT: dark theme, sidebar, layout, component CSS
- [x] PHASE 4 — PLAYLIST ENGINE: M3U parser, multi-playlist manager
- [x] PHASE 5 — EPG ENGINE: XMLTV parser, mapping, Asia/Jakarta timezone
- [x] PHASE 6 — VIDEO PLAYER: AVPlay (Tizen) + HTML5 fallback, fullscreen, controls, error handling
- [x] PHASE 7 — REMOTE CONTROL: key registration, focus management, navigation
- [x] PHASE 8 — ADVANCED FEATURES: favourites, search, parental control, backup/restore, settings
- [x] PHASE 9 — INTEGRATION: router, wiring between modules
- [x] PHASE 10 — TESTING: physical Samsung UA50UE100FKXXD TV (Tizen 10 / Chromium 130)
- [x] PHASE 11 — BUILD: `dist/TV-IPTV.wgt` signed by author + distributor
- [x] PHASE 12 — DOCUMENTATION: README + screenshots
- [x] PHASE 13 — URL PRIVACY: playlist/EPG URLs hidden, errors redacted, Change URL option
- [x] PHASE 14 — PERFORMANCE: focus cache, grid index navigation, staged rendering, fewer blur/animation effects
- [x] PHASE 15 — EPG REMINDERS: programme marker, 5-minute toast, Watch now/Later prompt
- [x] PHASE 16 — STREAM INFO + CLOCK: resolution/codec/bitrate/buffer/frame-drop card, 24-hour digital clock
- [x] PHASE 17 — PERSONALISATION: 6 colour themes, 4 text sizes, Indonesian/English, new icon
- [x] PHASE 18 — QA & 2.2.1 RELEASE: headless tests, build, TV install, README screenshots
- [x] PHASE 19 — LICENSE: GPL-3.0 license + license section in the ID/EN README
- [x] PHASE 20 — 2.2.x POLISH: Settings EPG & Data sections, spatial focus fixes, modern flat UI, EXIT key confirmation, faster XMLTV parser
- [x] PHASE 21 — 2.3.x FEATURES: recently watched zap list, EPG programme preview, category/group filtering fixes
- [x] PHASE 22 — 2.3.2 PERFORMANCE: bounded playlist concurrency, staged EPG/channel rendering, indexed EPG mapping, older-WebView compatibility

## Test results (headless Chromium + demo data)
- All views render without errors: Home, Live, Movies, Series, Categories, Favourites,
  EPG, Search, Playlists, EPG Sources, Settings, Manage Channels.
- Remote focus: LEFT/RIGHT moves between player buttons without changing channels;
  CH+/− and the channel list still change channels.
- EPG: automatic `tvg-id` mapping, now/next schedule, previous/now/next buttons.
- Reminders: Remind me/Cancel reminder buttons, programme block marker, 5-minute
  toast, start prompt.
- Stream info: card appears and updates every second (resolution, buffer, frame
  drops, backend).
- Themes: all 6 palettes apply instantly and persist after reload.
- Text size: 4 levels, no layout overflow at 1920×1080.
- Language: all main UI text switches ID/EN; channel, programme and group names
  are untouched.
- Page headers are no longer sticky, so they never cover category chips or
  settings rows.
- Privacy: no URL/token appears in playlist lists, EPG sources, toasts or errors.

## Test results (physical Samsung UA50UE100FKXXD TV, Tizen 10.0)
| Feature | Result | Notes |
|---------|--------|-------|
| Boot & render all views | ✅ | Every view shows up without exceptions |
| Remote focus (sidebar ↔ content) | ✅ | LEFT enters the sidebar, RIGHT returns, UP/DOWN, ENTER activates |
| Add playlist via remote | ✅ | Text input, arrows to Save/Cancel, OK saves |
| Large M3U (327+ channels) | ✅ | Fast download + parse, groups and duplicates detected |
| XMLTV (12,000+ programmes) | ✅ | Automatic mapping, accurate now/next |
| AVPlay HLS | ✅ | Video shows, PLAYING state, time advances, channel switching works |
| Video vs audio | ⚠️ | `<object type="application/avplayer">` is required for the picture to appear |
| Custom HTTP header (UA/Referer) | ❌ | AVPlay limitation; streams that require custom headers cannot play |
| Digital clock | ✅ | Shown top-right while watching |
| Stream info | ✅ | Info button / BLUE key |
| EPG reminders | ✅ | 5-minute toast + start prompt (while the app is open) |
| Themes, text size, language | ✅ | Saved and restored after the app is closed |
| App icon | ✅ | 512×512 icon with the word IPTV |
| WGT install/update | ✅ | `sdb push` to `/home/owner/share/tmp/sdk_tools/` then `vd_appinstall` |

## Technical notes
- Focus: the app runs for real on Tizen TV, not a static prototype.
- No external dependencies (vanilla JS + Tizen Web API).
- Remote: `tizen.tvinputdevice` for media keys, `keydown` for navigation.
- Storage: localStorage + IndexedDB (`db.js`) with a localStorage fallback.
- Video plane: `<object type="application/avplayer">` must exist for the picture
  to appear behind the web layer.
- `sdb install` is only for `.tpk`; for `.wgt` use `vd_appinstall` with a path that
  already exists on the TV.
- Reminders only run while the app is open (Tizen web app limitation).
- Playlist/EPG URLs are stored on the TV but never rendered to the screen.

## Release history
- **2.3.2** — playlist/EPG/channel rendering optimizations, direct EXIT, single AVPlay stop during teardown, and fast-start Live TV buffering. Physical-TV performance profiling remains pending.
- **2.3.1** — category/group filtering fixes (group chips, exact group match, hidden channels).
- **2.3.0** — recently watched channels in the zap list, EPG programme preview.
- **2.2.2–2.2.9** — Settings EPG & Data sections, spatial focus fixes, modern flat UI preset, EXIT key confirmation, faster XMLTV parser.
- **2.2.1** — EPG reminders, stream info, 6 themes, 4 text sizes, ID/EN, IPTV icon,
  headers that no longer cover content, README screenshots.
- **2.2.0** — foundation for personalisation features + stream info.
- **2.1.0** — Noir Aurora theme, schedule in the channel list, lighter performance.
- **2.0.x** — Xtream, parental control, backup/restore, app name + `by ar_sep` credit.
