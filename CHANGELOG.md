# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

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

[Unreleased]: https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-info-neige-montreal-snow-removal/releases/tag/v1.1.0
