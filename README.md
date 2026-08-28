# LearnFlip

Offline vocabulary learning app ? **calendar-style two-panel flip**, continuous loop.

## Quick start

```bash
pnpm install
cd apps/desktop && node ../../node_modules/electron/install.js   # if Electron binary missing
pnpm dev
```

## Build

```bash
pnpm build
pnpm --filter @learnflip/desktop package:win   # Windows: portable + installer
pnpm --filter @learnflip/desktop package:mac   # macOS: .dmg + .zip (run on a Mac)
```

Artifacts in `apps/desktop/release/`:

- Windows: `win-unpacked/LearnFlip.exe`, `LearnFlip Setup x.y.z.exe`
- macOS: `LearnFlip-x.y.z-arm64.dmg`, `LearnFlip-x.y.z-x64.dmg` (+ zip)

macOS builds are also produced by GitHub Actions (workflow **Release macOS**) and attached to the GitHub Release.

## Versioning

[Semantic Versioning 2.0.0](https://semver.org/) ? see [`docs/VERSIONING.md`](docs/VERSIONING.md).

Current: **1.0.17** (desktop MVP)

## Features (0.2.0)

- Import CSV / manual decks
- Multi-deck selection, visibility per entry (eye)
- Presentation window: 2 panels, auto-flip, click pause, double-click edit
- Search (FTS5), cover image, i18n EN / VI / JA
- Shared `@learnflip/core` for future mobile

## Repository

https://github.com/TANAKAKENJIROU/LearnFlip
