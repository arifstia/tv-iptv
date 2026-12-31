# Changelog

All notable updates to TV IPTV are listed here in plain language.

## [2.3.5] - 2026-12-31

### Fixed
- **Long-session Live TV stability**: Aligned the TV video player setup with the lighter, proven v2.2 behavior to stop recurring loading and reconnect loops (`1/5`) during long viewing sessions.
- **Let the TV handle quality and timeouts naturally**: Default starting quality is back to **Auto** without forcing `STARTBITRATE`, and custom buffering timeouts are no longer forced on the TV player.
- **Fixed Full HD video display sizing**: Video playback now uses the standard `1920x1080` screen area consistently and applies player settings in a cleaner order before playback starts.

## [2.3.4] - 2026-12-31

### Fixed
- **Long-session Live TV disconnects**: Live TV now uses your chosen buffer setting in Settings (defaulting to the TV's built-in buffer) instead of forcing a tiny 3-second buffer that could run empty during long viewing sessions.
- **Safer Fast buffer option**: Increased the "Fast" buffer setting to a safer 4 seconds to start and 10 seconds to resume, with a longer wait before timing out, so channels stall less often.
- **Smoother auto-reconnect**: The player no longer flashes the full control bar on every quick reconnect, waits a little longer between retries, and only resets the retry counter after 30 seconds of steady playback so you don't stay stuck seeing "1/5" repeatedly.
- **Automatic recovery on brief drops**: Live TV tries up to 5 quiet reconnects before showing a `stream-ended` error popup.
- **Easier-to-read buttons**: Improved text contrast on the focused **Try again** button and bottom player controls.

## [2.3.3] - 2026-12-30

### Faster & Lighter
- Removed heavy visual effects (shadows, blurs, fades, and background animations) so menus and scrolling feel snappier on Samsung Smart TVs.
- Large channel lists now keep only a small window of channels loaded at a time, reducing memory use when browsing.
- Channel logos load more efficiently as you scroll.
- Shortened the TV guide (EPG) storage window from 72 hours to 24 hours so it uses less memory and refreshes faster.
- Combined the app's scripts into a single file so it opens faster on the TV.
- Live TV starts at a lower video quality first and steps up automatically for quicker channel switching.

### Added
- **Phone QR Login / Send**: Send your playlist (M3U or Xtream Codes), TV guide URL, and basic settings straight from your phone using a 6-digit code. Found under **Playlist → QR Phone** and **+ Add**.
- **In-player Group Switcher**: Replaced the on-screen Mute button with a **Groups** button (your TV remote's Mute button still works). Switch groups while watching without cutting off the current channel.
- **Channel Group Label**: The player bar now shows the current channel's group name next to its number.
- **Player Clock Toggle**: Added an option in **Settings → Display** to show or hide the clock in the top-right corner while watching.

### Improved
- Cleaned up the TV logo in the sidebar and made sidebar menu icons larger and easier to see.
- Made the sidebar clock, date, connection status, and version info clearly visible again.
- Simplified the **Color Theme** cards in Settings to clean, centered text buttons.
- Combined the player info bar and control buttons into one compact bottom bar, and made the top-right player clock smaller.

## [2.3.2] - 2026-12-29

### Performance
- Limited playlist downloads and refreshes to two at a time so the TV stays responsive.
- Loaded the TV guide in smaller batches of 24 rows instead of all at once.
- Reduced the channel list batch size and improved favorites scrolling.
- Improved TV guide channel matching and cleaned up playback stop handling.

### Fixed
- Pressing **EXIT** on the remote now closes the app right away and stops playback cleanly.
- When a Live TV stream drops and reconnects, it stays on the same channel instead of jumping to another one.
- Setting retry count to `0` now properly turns off automatic retries.
- Playlists and TV guides with unusual characters no longer cause the import to fail.
- Pop-up dialogs now close cleanly in order without accidentally dismissing newer pop-ups.

### Compatibility
- Lowered the minimum supported Tizen version from 5.5 to 5.0 for older Samsung Smart TVs.

## [2.3.1] - 2026-12-22

### Fixed
- Group and category filters now open the exact matching group and hide channels you chose to hide.

## [2.3.0] - 2026-12-22

### Added
- Recently watched channels now appear in the player's quick channel list.
- Focusing a show in the TV guide now shows a preview of its details.

## [2.2.9] - 2026-12-22

### Fixed
- Left and right remote navigation now stays on the same row instead of accidentally jumping back to the sidebar.

## [2.2.8] - 2026-12-22

### Added
- New **EPG** section in Settings to manage guide sources, refreshes, timeline range, and channel matching.
- New **Data** section in Settings for backup export/import, storage usage, and clearing cache.

### Fixed
- Improved scrolling when focusing items near the top banner and bottom edge.

## [2.2.7] - 2026-12-22

### Fixed
- More reliable scrolling inside Settings.
- Fixed the version number shown on the About page.

## [2.2.5] - 2026-12-22

### Changed
- Hid stray scrollbars and switched to instant scrolling for a cleaner feel on TV.

## [2.2.4] - 2026-12-22

### Changed
- Added a flat, lightweight visual style without heavy shadows or blur effects.

## [2.2.3] - 2026-12-22

### Fixed
- Added support for the remote **EXIT** button to close the player and ask before exiting the app.

## [2.2.2] - 2026-12-22

### Changed
- Removed blur effects, sped up TV guide loading, and reduced the app icon size.
- Raised the minimum supported Tizen version to 5.5.
