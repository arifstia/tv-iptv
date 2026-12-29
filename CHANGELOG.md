# Changelog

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
