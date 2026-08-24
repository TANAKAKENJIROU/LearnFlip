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
pnpm --filter @learnflip/desktop package   # Windows: portable + installer
```

Artifacts in `apps/desktop/release/`:

- `win-unpacked/LearnFlip.exe` ? run without installing
- `LearnFlip Setup x.y.z.exe` ? install on the PC

## Versioning

[Semantic Versioning 2.0.0](https://semver.org/) ? see [`docs/VERSIONING.md`](docs/VERSIONING.md).

Current: **1.0.14** (desktop MVP)

## Features (0.2.0)

- Import CSV / manual decks
- Multi-deck selection, visibility per entry (eye)
- Presentation window: 2 panels, auto-flip, click pause, double-click edit
- Search (FTS5), cover image, i18n EN / VI / JA
- Shared `@learnflip/core` for future mobile

## Repository

https://github.com/TANAKAKENJIROU/LearnFlip
