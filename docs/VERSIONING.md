# Quy ??c Version ? LearnFlip

## Nguy?n t?c: nh?n version **kh?ng qu? l?n**, d? hi?u

D?ng **Semantic Versioning (SemVer)**: `MAJOR.MINOR.PATCH`

| Ph?n | ? ngh?a | V? d? |
|------|---------|-------|
| **MAJOR** | Thay ??i l?n, c? th? kh?ng t??ng th?ch | `1.0.0` Å® `2.0.0` |
| **MINOR** | T?nh n?ng m?i, t??ng th?ch ng??c | `0.1.0` Å® `0.2.0` |
| **PATCH** | S?a l?i nh? | `0.1.0` Å® `0.1.1` |

## Version hi?n t?i

**`0.1.0`** ? giai ?o?n pre-release (ch?a 1.0)

- `0.x.y` = ?ang ph?t tri?n, API/UI c? th? ??i
- **`1.0.0`** = MVP ?n ??nh, s?n s?ng d?ng h?ng ng?y

## Hi?n th? trong app (g?n h?n file package)

| N?i b? (git tag) | Hi?n th? UI | Khi n?o |
|------------------|-------------|---------|
| `0.1.0` | **0.1** | Pre-1.0: ?n patch |
| `0.1.3` | **0.1** ho?c **0.1.3** n?u c?n hotfix | T?y setting |
| `1.0.0` | **1.0** | Release ch?nh th?c |
| `1.2.0` | **1.2** | B?n ?n ??nh |

**Kh?ng d?ng:** `2026.8.24`, `v1.0.0.0`, `100.0.0` ? tr?ng Ågversion inflationÅh.

## L? tr?nh version g?i ?

```
0.1.0  Å® Scaffold + spec + icon
0.2.0  Å® MVP desktop: CSV, playback, pause, eye
0.3.0  Å® Search, inline edit, cover image, i18n ?? 3 ng?n ng?
0.9.0  Å® Beta polish (performance, a11y)
1.0.0  Å® Desktop release ch?nh th?c
1.1.0  Å® Mobile preview (Expo) ? package core t?i s? d?ng
2.0.0  Å® Mobile + desktop sync (n?u c?) ho?c breaking API
```

## Git tags

```bash
git tag -a v0.1.0 -m "Initial scaffold"
git push origin v0.1.0
```

Prefix **`v`** cho tag git; trong `package.json` kh?ng c?n prefix `v`.

## Build number (t?y ch?n, ?n v?i user)

Ch? d?ng n?i b? CI, **kh?ng hi?n** tr?n UI m?c ??nh:

```
0.1.0+build.42
```

Format: `{semver}+build.{CI_RUN}`
