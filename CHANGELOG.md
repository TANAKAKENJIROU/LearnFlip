# Changelog

All notable changes to **LearnFlip** follow [Keep a Changelog](https://keepachangelog.com/) and [Semantic Versioning 2.0.0](https://semver.org/).

## [2.0.4] - 2026-08-29

### Fixed

- macOS launch failure (`Launch failed` / error 111): replace broken `codesign --deep` with per-binary ad-hoc signing and let electron-builder sign normally

## [2.0.3] - 2026-08-29

### Fixed

- macOS builds are ad-hoc code signed with Electron entitlements so the app opens on Gatekeeper without showing as damaged or blocked

## [1.0.17] - 2026-08-28

### Fixed

- Two pages meet flush on the center axis so the flip lands aligned with no end-of-animation snap
- Transparent spine fade at the binding seam (top and bottom) for a see-through gutter effect

## [1.0.16] - 2026-08-24

### Added

- macOS packaging (`.dmg` + `.zip` for Apple Silicon and Intel)
- GitHub Actions workflow to build macOS artifacts and publish a GitHub Release

## [1.0.15] - 2026-08-24

### Fixed

- Short intervals (e.g. 0.5s) no longer stop after one flip: the playlist timer pauses for the flip animation, then resumes
- Windows taskbar / jump list branding uses LearnFlip name and icon (app.setName, AUMID, exe metadata, asar package name)

## [1.0.14] - 2026-08-24

### Fixed

- Flip no longer loses half the binder rings at the end: rings stay fully visible and fixed on the center axis above every page
- Flipping paper is inset 2px from the hinge so it lands flush on the bottom sheet (no post-flip snap)
- Windows exe metadata / AppUserModelId so the taskbar jump list shows LearnFlip instead of Electron

## [1.0.13] - 2026-08-24

### Fixed

- Flip axis is the exact vertical center (binder rings): top page and top half of the rings turn together and land flush on the bottom half

## [1.0.12] - 2026-08-24

### Fixed

- Windows executable, installer, and window icons use the LearnFlip logo instead of the default Electron icon
- Page flip axis is the binder rings at the center of the two pages so the top sheet lands on the bottom sheet

### Changed

- Release output keeps two artifacts: portable `win-unpacked` and the NSIS installer

## [1.0.11] - 2026-08-24

### Added

- Light / dark theme (dark sheets use white text; light keeps the current colors)

### Changed

- Window drag follows the cursor smoothly and never changes size
- Minimum presentation size is 70% of the previous minimum (~294px)
- Presentation window edges match the paper sheet edges
- Bottom-page text updates as the top sheet turns, so the landing face already shows the new meaning

## [1.0.10] - 2026-08-24

### Fixed

- Presentation stays square: resizing any edge scales width and height together
- Dragging the center only moves the window (OS resize disabled; edges/corners only)
- Top and bottom sheets are equal halves so the flip lands aligned on the center seam
- Binder rings overlay the center line without shifting sheet geometry
- Sheet shadows no longer create a mismatched Ågextra pageÅh behind the cards

## [1.0.9] - 2026-08-24

### Changed

- Page flip is continuous: the next card appears under the turning sheet instead of popping in after the animation
- Presentation window keeps its size while dragging; only the 8 window edges/corners resize
- Interval and card content can be updated from the main window while playback is running

## [1.0.8] - 2026-08-24

### Added

- Cover image upload when creating a deck (+ Th?m file modal)

### Changed

- Presentation: horizontal binder rings across the page divider
- Page flip pivots on the center seam; back of top sheet shows bottom content
- Text scales proportionally when resizing the presentation window
- Drag anywhere on the presentation window to move it; click (no drag) toggles play/pause
- Main window shows immediately on launch; data loads after DB init (`app:ready`)

## [1.0.7] - 2026-08-24

### Fixed

- Cover image replace now writes a new file path so thumbnails refresh
- Modal close button encoding (SVG icon instead of broken Å~)

### Changed

- Presentation is square (1:1), resizable with locked aspect ratio
- Only floating paper sheets + spiral rings (no backdrop overlay)
- Top sheet flips downward like turning a paper page
- More binder rings along the full spine height

## [1.0.6] - 2026-08-24

### Changed

- Presentation window: 50% transparent backdrop so calendar sheets stand out
- Two separate paper sheets with metal binder rings between them
- Clear top-to-bottom calendar page-flip animation when advancing cards

## [1.0.5] - 2026-08-24

### Fixed

- CSV import failed for `Term,Definition` columns and UTF-8 BOM files
- Supports Term/Definition, front/back, term/meaning, and headerless 2-column CSV

### Changed

- Added `pnpm --filter @learnflip/desktop test:csv` regression test
- Cleaned gitignore for local build artifacts

## [1.0.4] - 2026-08-24

### Fixed

- Blank white screen: preload must use `.cjs` extension when package.json has `"type": "module"`
- CJS preload saved as `.js` caused `ReferenceError: module is not defined`
- Added startup error UI if desktop bridge fails to load

## [1.0.3] - 2026-08-24

### Fixed

- App blank on startup: preload script must be CommonJS (not ESM)
- `window.learnflip` was undefined, breaking all UI IPC calls

## [1.0.2] - 2026-08-24

### Changed

- App icon: Learn / Flip stretched to fill the two calendar panels
- Presentation window matches calendar spec: two panels, page-flip motion, auto-fit text
- Eye toggle uses icons; Run button uses play icon
- Hide default Electron menu; detect system UI language

### Fixed

- Cover images load in packaged app
- Broken placeholder characters in Main UI

## [1.0.1] - 2026-08-24

### Fixed

- App failed to start: sql.js does not support FTS5 (removed FTS, use LIKE search)
- sql.js bundled incorrectly causing `Dynamic require of node:fs` error (external module)
- Renderer failed to load in production (custom `app://` protocol for Vite ES modules)
- Windows file URL loading issues

### Added

- Custom app icon (Lear/Flip two-panel design) generated from SVG
- Vietnamese locale with proper diacritics (Unicode escapes)
- System locale detection for UI language (vi / ja / en)
- Localized language selector labels

## [1.0.0] - 2026-08-24

### Added

- Windows portable executable via electron-builder (dir + portable, no code signing)
- sql.js database (Electron Node 20 compatible)

### Fixed

- Replaced node:sqlite with sql.js for runtime compatibility

## [0.2.0] - 2026-08-24

### Added

- Electron desktop app (Windows) with React + Vite UI
- SQLite storage: decks, entries, settings, FTS5 search
- CSV import (term/meaning or front/back columns)
- Manual deck creation and entry editor with visibility toggle (eye)
- Cover image per deck (file copy to app data)
- Presentation window: two panels, auto-flip loop, click pause/resume
- Double-click inline edit in presentation; Enter saves and resumes
- i18n: Vietnamese, English, Japanese
- Shared `@learnflip/core` playback engine with unit tests

### Changed

- Desktop shell: Electron (Rust/Tauri not available on dev machine)
- Version policy aligned to SemVer 2.0.0

## [0.1.0] - 2026-08-24

### Added

- Monorepo scaffold, architecture docs, app icon SVG
- Core playlist builder and playback controller

[0.2.0]: https://github.com/TANAKAKENJIROU/LearnFlip/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/TANAKAKENJIROU/LearnFlip/releases/tag/v0.1.0
