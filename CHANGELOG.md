# Changelog

All notable changes to TV IPTV are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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

- Scrollbar artifacts are hidden and scrolling is instant instead of smooth.

## [2.2.4] - 2026-12-22

### Changed

- New "Modern Flat Light-GPU" CSS preset: flat colours, no shadows, no blur.

## [2.2.3] - 2026-12-22

### Fixed

- The EXIT remote key (keyCode 10182) is handled: closes the UI/player and asks for confirmation.

## [2.2.2] - 2026-12-22

### Changed

- Performance work: removed backdrop filters, optimised the XMLTV parser (precompiled regexes, schedule pruning) and shrank the icon.
- Minimum Tizen version raised to 5.5.
