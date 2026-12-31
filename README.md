<div align="center">

<img src="icon.png" alt="TV IPTV icon" width="120" height="120">

# TV IPTV

**Bring your own IPTV to the big screen.**
A remote-friendly IPTV player for Samsung Tizen TVs: playlists, EPG, reminders, themes and a player that just works.

by [ar_sep](https://github.com/arifstia) · GPL-3.0 · © 2026

[![Release](https://img.shields.io/github/v/release/arifstia/tv-iptv?style=for-the-badge&color=e11d48)](https://github.com/arifstia/tv-iptv/releases/latest)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=for-the-badge)](LICENSE)
[![Tizen tv-samsung](https://img.shields.io/badge/Tizen-tv--samsung-1428a0?style=for-the-badge)](config.xml)

[English](README.md) · [Bahasa Indonesia](README.id.md) · [Changelog](CHANGELOG.md)

![TV IPTV home screen](docs/screenshots/en/home.jpg)

</div>

## ✨ What it does

- 📺 Plays your IPTV live streams through **AVPlay** on TV and HTML5 in the browser.
- 📚 **M3U/M3U8 playlists** from a URL: add, edit, delete, enable/disable, refresh.
- 🔑 **Xtream Codes** support (API login).
- 🗓️ **EPG via XMLTV**: multiple sources, `tvg-id` mapping, now/next programmes.
- ⏰ **Programme reminders**: a nudge before your show starts, then jump straight in.
- 🎛️ **Real-time stream info**: resolution, bitrate, buffer, frame drops.
- 🔎 Channel search, favourites, watch history and last played.
- 🎨 6 colour themes, text sizes and Indonesian/English UI.
- 🔒 Player and app settings, including a parental control PIN.
- 💾 Backup and restore your configuration.
- 🕹️ Full Samsung remote support: arrows, OK, Back/Return, Play/Pause, CH/Vol, Mute and colour keys.
- 🌑 Dark theme with clear focus, tuned for Full HD and 4K screens.

## 📸 Screenshots

| Home | EPG Guide |
| --- | --- |
| ![Home](docs/screenshots/en/home.jpg) | ![EPG Guide](docs/screenshots/en/epg.jpg) |

| Player + stream info | Programme reminder |
| --- | --- |
| ![Stream info](docs/screenshots/en/player-info.jpg) | ![Programme reminder](docs/screenshots/en/reminder.jpg) |

| Settings | Colour themes |
| --- | --- |
| ![Settings](docs/screenshots/en/settings.jpg) | ![Colour themes](docs/screenshots/en/themes.jpg) |

## 🆕 What's new in 2.3.x

- **2.3.5** - aligned the TV player setup with the lighter, proven v2.2 behavior for smooth long-session Live TV playback (default **Auto** starting quality without forcing `STARTBITRATE`, no forced buffering timeout, fixed `1920x1080` video area, and cleaner setup order). Removed unused archived docs from the repo.
- **2.3.4** - Live TV now follows your chosen Buffer Profile in Settings (default **Normal** = TV built-in buffer; safer `4s / 10s` **Fast** profile), quieter auto-reconnect (up to 5 retries, resets after 30s steady playback), and improved focused button contrast.
- **2.3.3** - lite mode (heavy CSS effects disabled, 72-card sliding-window grid, 24h EPG window, single `js/bundle.js`), QR Phone Login, compact unified player dock with **Groups** switcher (no auto-play), and top-right player clock toggle.
- **2.3.2** - faster playlist, EPG, and channel rendering; remote **EXIT** closes the app right away; cleaner AVPlay stop handling; initial fast-start buffer option for Live TV while Movies and Series follow your buffer setting.
- **2.3.1** - category/group filtering fixes (group chips, exact group match, hidden channels).
- **2.3.0** - recently watched channels in the zap list and a programme preview in the EPG guide.
- **2.2.9** - sidebar/row focus fix, EPG & Data sections in Settings, modern flat UI preset, hidden scrollbars, EXIT key confirmation and a faster XMLTV parser.
- **EPG programme reminders** - a *Remind me* button in the programme details, a marker on the schedule block, a toast 5 minutes before the programme starts, then a **Watch now / Later** prompt when it begins. Reminders stay active while the app is open.
- **Stream info** - the **Info** button on the player bar or the **BLUE** key on the remote. Shows resolution, codec, bitrate, FPS, buffer and frame drops.
- **6 colour themes** - Aurora, Ocean, Emerald, Violet, Sunset and Graphite. Switch them straight from Settings.
- **Text size** - Small, Normal, Large and Extra large.
- **Indonesian / English UI** - pick the display language in Settings.
- **New app icon** - a TV screen with a play button, aurora glow and the word **IPTV**.
- **Headers no longer cover content** - page titles and EPG/settings buttons stay in the normal page flow.
- **Digital clock** on the playback screen (24-hour, no seconds).
- **URLs stay private** - playlist and EPG URLs are hidden in lists, error messages are redacted, and a **Change URL** option opens an empty field.
- **Lighter navigation** - remote focus uses a cached list and a grid index, so moving between channels stays fast even with thousands of channels.

## 🚀 Install

First enable **Developer Mode** on the TV (a Samsung Account must be signed in).
On newer TVs: Apps → *App Settings* → type `12345` → turn on Developer Mode →
enter the IP of the computer that will install the app → restart the TV. Keep the
TV and the computer on the same network.

### Option A - Apps2Samsung (one click, recommended)

[Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) is a one-click
sideloader for Samsung Tizen TVs, projectors and smart monitors. It finds the
TV, creates the signing certificate, signs and installs the `.wgt` - no Tizen
Studio needed. It runs on Windows, Linux, macOS, Android and iPhone, and ships a
CLI.

1. **Install Apps2Samsung** on the device that will do the install:
   - **Windows** - `winget install Apps2Samsung.Apps2Samsung`, or the
     `-win-x64.zip` from [Releases](https://github.com/Apps2Samsung/Apps2Samsung/releases)
   - **Linux** - `.deb`, `.rpm`, AppImage or `.tar.gz` from Releases (x64 / ARM64)
   - **macOS** - `-macos-arm64.dmg` or `-macos-x64.dmg` from Releases
   - **Android** - [Obtainium](https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/Apps2Samsung/Apps2Samsung),
     the F-Droid repo `https://apps2samsung.com/fdroid/repo`, or the APK from Releases
   - **iPhone** - via [SideStore](https://docs.sidestore.io), source
     `https://apps2samsung.com/sidestore/apps.json`
   - **Terminal** - `apps2samsung-cli` from Releases
2. **Get the widget** - `TV-IPTV.wgt` from the
   [latest release](https://github.com/arifstia/tv-iptv/releases/latest), or build
   it yourself with the signing script below.
3. **Open Apps2Samsung**, pick your TV, choose **your own `.wgt`** and press
   **Install**. The first install signs you in to Samsung once to create the
   signing certificate; it is reused for every install after that.

Prefer the terminal? The CLI does the same thing:

```bash
apps2samsung-cli scan
apps2samsung-cli install TV-IPTV.wgt --tv 192.168.1.50
```

### Option B - Manual (SDB / Tizen CLI)

```bash
sdb connect <TV_IP>:26101

# The WGT must be copied to the TV's temporary folder first
sdb push dist/TV-IPTV.wgt /home/owner/share/tmp/sdk_tools/TV-IPTV.wgt
sdb shell "0 vd_appinstall TvIptv2026.tvapp /home/owner/share/tmp/sdk_tools/TV-IPTV.wgt"

# Launch the app
sdb shell "0 was_execute TvIptv2026.tvapp"
```

> `sdb install` only handles `.tpk` packages. For `.wgt`, use `vd_appinstall`
> as shown above.

Finally, launch the app from the TV's home screen.

## 🎬 First run

### M3U playlist

Open **Settings → Manage playlists → Add playlist**, then fill in a name and the
M3U/M3U8 URL (HTTP/HTTPS). After saving, the URL is hidden in the list for
security. Use **Change URL** when you need to update it.

### Xtream

Enter the Xtream server, username and password in the provided menu.

### EPG (XMLTV)

Open **Settings → Manage EPG sources** and add an XMLTV URL. `tvg-id` mapping can
be automatic or manual. Default timezone: **Asia/Jakarta**.

### Programme reminders

Open **EPG**, select an upcoming programme and press **Remind me**. A toast
appears 5 minutes before it starts, and when it begins you can jump straight into
the channel. Reminders only run while the app is open.

## 🧑‍💻 Build it yourself

A `.wgt` package is a ZIP with `config.xml` at its root.

The quick way, using the signing script in this repo:

```bash
mkdir -p /tmp/clean_src
cp config.xml index.html icon.png /tmp/clean_src/
cp -r css js /tmp/clean_src/

python3 tools/sign-wgt.py \
  --src /tmp/clean_src \
  --out dist/TV-IPTV.wgt \
  --author tools/certs/author.p12 \
  --dist tools/certs/distributor.p12 \
  --password-file tools/certs/password.txt \
  --dist-password "$(cat tools/certs/password.txt)"
```

> Signing requires author/distributor certificates that match your TV.

## 🗂️ Project structure

```text
TV-IPTV/
├── config.xml          # Tizen manifest (wgt)
├── index.html          # Entry point
├── icon.png
├── LICENSE             # GPL-3.0 license
├── README.md           # English docs
├── README.id.md        # Indonesian docs
├── CHANGELOG.md        # Release history (Keep a Changelog)
├── OPTIMIZATION_NOTES.md # Performance changes and verification limits
├── assets/             # SVG icon source
├── css/
│   └── app.css
├── docs/
│   └── screenshots/    # README screenshots (en/ for English UI)
├── js/
│   ├── app.js
│   ├── player.js
│   ├── reminder.js     # EPG programme reminders
│   ├── core/           # store, db, keys, focus, ui, util, hash, theme, i18n
│   ├── data/           # m3u, xtream, epg, playlists, library, net, backup, xmltv
│   └── views/          # home, browse, search, epg, settings, manage, etc.
├── tools/              # signing and helper scripts
├── dist/               # .wgt build output
└── release/            # ready-to-install .wgt files
```

## ⚡ Performance notes

- Playlist refresh uses at most two concurrent downloads to avoid overwhelming older TVs.
- The EPG guide and channel lists are rendered in batches to reduce large synchronous DOM updates.
- EPG fuzzy mapping uses a candidate index to reduce repeated full-list comparisons.
- The WGT declares Tizen 5.0 as its minimum version. This does not guarantee compatibility with every Tizen 5.x model or firmware.
- Performance improvements still need profiling on physical older TVs; the project does not claim a measured FPS or memory reduction.

## 📝 Good to know

- Not every stream format/codec is supported by every Tizen TV model.
- Use legitimate/licensed IPTV sources.
- The parental PIN is stored as a hash, never as plain text.

## 📄 License

Released under the [GNU General Public License v3.0](LICENSE) © 2026 ar_sep.

You may use, study, modify and redistribute the code, including commercially,
but **any modified version you distribute must stay open source under the same
license**. Closed-source forks are not allowed. The copyright notice and license
text must be kept.

The license covers the application code only. IPTV streams, playlists, logos and
programme data belong to their respective providers - use only sources you are
allowed to access.

## Latest Highlights (v2.3.5)

- **Stable Long-Session Live TV (v2.3.5):** AVPlay setup now mirrors the lighter, proven v2.2 behavior — default **Auto** starting quality without forcing `STARTBITRATE`, no forced buffering timeout, fixed `1920x1080` display sizing, and settings applied cleanly before listeners.
- **Buffer & Auto-Reconnect (v2.3.4–v2.3.5):** Live TV respects your chosen **Buffer Profile** in Settings (default **Normal** = TV built-in buffer; **Fast** uses a safe `4s / 10s` profile). Automatic reconnect stays quiet (up to 5 retries) and resets the retry counter after 30 seconds of steady playback.
- **Lite Performance & Single Bundle (v2.3.3):** Heavy CSS effects disabled globally, bounded **72-card sliding-window** grid rendering, explicit logo loading (`LazyLogos.scan`), **24h / 40,000-programme** EPG window, index-based grid navigation, and all 32 JS modules bundled into `js/bundle.js`:
  ```bash
  python3 tools/build-bundle.py
  ```
- **QR Phone Login:** Open **Playlists → QR Phone** (or **+ Add → Login / Send via QR Phone**) to send Xtream credentials, M3U URLs, XMLTV EPG URLs, and player preferences from your phone.
- **Compact Player Dock:** Unified bottom bar with channel group badge, in-player **Groups** switcher (switches groups without auto-playing a new channel), text-only theme picker, and top-right player clock toggle in Settings.
