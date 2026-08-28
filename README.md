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

Artifacts in `apps/desktop/release/` (Windows):

- `LearnFlip.exe` ? portable single-file (no install)
- `LearnFlip Setup x.y.z.exe` ? Windows installer

macOS: `apps/desktop/release-mac/` (`pnpm --filter @learnflip/desktop package:mac:download`) or [GitHub Releases v1.0.17](https://github.com/TANAKAKENJIROU/LearnFlip/releases/tag/v1.0.17).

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
