# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-14

### Added

- First version of the Brunt Blind Engine integration, created from the Gladys JavaScript template.
- One device per blind engine of the Brunt account (cloud): position, open/close/stop and battery level.
- Scene triggers `battery_low` and `blind_moved`, scene actions `set_blind_position` and `refresh_blinds`, and the `blinds_status` dashboard widget.
- "Test the connection" button, translations in English, French, German and Spanish, cover image.

### Changed

- Checked the SDK: `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The template demo devices, weather example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-brunt-blind-engine/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-brunt-blind-engine/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-brunt-blind-engine/releases/tag/v1.1.0
