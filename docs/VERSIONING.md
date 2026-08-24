# Versioning ? LearnFlip

LearnFlip follows **[Semantic Versioning 2.0.0](https://semver.org/)** (international standard).

## Format

```
MAJOR.MINOR.PATCH[-PRERELEASE][+BUILD]
```

| Segment | When to increment |
|---------|-------------------|
| **MAJOR** | Incompatible API or data-format changes |
| **MINOR** | Backward-compatible new features |
| **PATCH** | Backward-compatible bug fixes |

Examples: `0.1.0`, `0.2.0`, `1.0.0`, `1.0.1`, `1.1.0-beta.1`

## Pre-1.0 rule (SemVer)

While `0.y.z`, the public API may change. Treat **`1.0.0`** as the first stable desktop release.

## Pre-release & build metadata (optional)

| Tag | Meaning | Example |
|-----|---------|---------|
| `-alpha.N` | Early internal | `0.3.0-alpha.1` |
| `-beta.N` | Feature-complete testing | `0.9.0-beta.2` |
| `-rc.N` | Release candidate | `1.0.0-rc.1` |
| `+build.N` | CI build (not shown in UI) | `1.0.0+build.42` |

## Git tags

Always tag releases as `v` + version:

```bash
git tag -a v1.0.0 -m "LearnFlip 1.0.0 ? stable desktop release"
git push origin v1.0.0
```

## Single source of truth

- Root `package.json` Å® `"version"`
- Workspace packages mirror the same version on release
- `CHANGELOG.md` Å® human-readable notes per version

## Release roadmap

| Version | Scope |
|---------|-------|
| `0.1.0` | Scaffold, docs, core engine |
| `0.2.0` | Desktop MVP (Electron) |
| `0.3.0` | Search, cover image, polish |
| `1.0.0` | Stable desktop ? all core features, tested build |

## UI display

Show **`MAJOR.MINOR`** in About/settings during `0.x` (e.g. `0.2`).  
From **`1.0.0`**, show full **`1.0.0`** or **`1.0`** per platform convention.
