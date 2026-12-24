# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.3.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.3.0] - 2026-12-05

### Fixed

- The widget refresh button and the scene action no longer query the City more than once every 5 minutes per key: within that delay they republish the last known state.
- After a long outage, the incremental read never asks for changes further back than 7 days.

## [1.2.0] - 2026-12-05

### Fixed

- The integration now reads the City's current snow removal API (REST v1.1, `apikey`): the former SOAP service (v1.0, end of life on 15 April 2026) refuses the keys issued for the 2026-2027 season.
- The pages of the answer are read until the street side shows up, then each read only asks for the changes since the previous one and keeps the last known state.
- Status labels follow the City's v1.1 table (3 to be rescheduled, 4 rescheduled, 9 awaiting information, 10 none); a street side to be rescheduled or rescheduled only asks to move the car when it has new dates.

### Changed

- The refresh interval is at least 5 minutes, the limit set by the City per key (a lower saved value is raised).
- Configuration and documentation: "API key" instead of "API token" (the ConsumerID is not needed), street side id taken from the static double GÉOBASE, link to it, data credit (CC BY 4.0).

## [1.1.0] - 2026-12-05

### Added

- First version of the Info-Neige Montréal integration, created from the Gladys JavaScript template.
- Street side device with "Move the car" and snow removal status values, read from the City of Montreal Planif-Neige service (cloud, Canada).
- Scene triggers `move_car_required` and `snow_removal_status_changed`, fired on transitions only.
- Scene action `refresh_status`, "Test the connection" button and the `street_status` dashboard widget.
- Manifest texts, messages and documentation in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The template demo devices and the Open-Meteo weather example.

[Unreleased]: https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/compare/v1.3.1...HEAD
[1.3.1]: https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/releases/tag/v1.1.0
