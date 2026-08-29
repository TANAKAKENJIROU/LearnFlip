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

macOS: [GitHub Releases](https://github.com/TANAKAKENJIROU/LearnFlip/releases) (`.dmg` / `.zip` for Apple Silicon and Intel).

### macOS: “Apple could not verify LearnFlip…”

LearnFlip is **not notarized** with Apple (no paid Developer ID certificate yet). macOS shows this for any downloaded app that Apple has not reviewed. The app is built from this open-source repo on GitHub Actions.

**To open the first time:**

1. Open the `.dmg`, drag **LearnFlip** to **Applications**.
2. In **Finder → Applications**, **right-click** `LearnFlip.app` → **Open** (do not double-click the first time).
3. In the dialog, click **Open** again.

If it still blocks, run in **Terminal** (you may be prompted for your Mac password):

```bash
sudo xattr -cr /Applications/LearnFlip.app
sudo chmod -R u+rwX /Applications/LearnFlip.app
open /Applications/LearnFlip.app
```

After the first successful launch, you can open it normally. To remove this step entirely, the project would need Apple Developer Program signing + notarization in CI.

## Versioning

[Semantic Versioning 2.0.0](https://semver.org/) ? see [`docs/VERSIONING.md`](docs/VERSIONING.md).

Current: **2.0.4** (desktop MVP)

## Features (0.2.0)

- Import CSV / manual decks
- Multi-deck selection, visibility per entry (eye)
- Presentation window: 2 panels, auto-flip, click pause, double-click edit
- Search (FTS5), cover image, i18n EN / VI / JA
- Shared `@learnflip/core` for future mobile

## Repository

https://github.com/TANAKAKENJIROU/LearnFlip
