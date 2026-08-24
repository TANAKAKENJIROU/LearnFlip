# Quy?t ??nh k? thu?t ? LearnFlip

> C?c quy?t ??nh d??i ??y ???c ch?t ?? t?i ?u **offline, t?c ?? file, UI m??t**, v? **s?n s?ng m? r?ng mobile** sau n?y.  
> Ch? h?i user khi thay ??i l?n v? **UI** ho?c **security**.

## 1. Stack desktop (ch?t)

| L?p | Ch?n | L? do |
|-----|------|-------|
| Shell | **Tauri 2** | Nh? RAM/disk h?n Electron; native window; ph? h?p app ch?y l?u |
| UI | **React 18 + TypeScript** | Ecosystem l?n; t?i s? d?ng skill cho mobile (RN) |
| Build | **Vite** | HMR nhanh |
| State | **Zustand** | Nh?, ?t boilerplate |
| Styling | **Tailwind CSS** | Nh?t qu?n desktop/mobile sau n?y |
| DB | **SQLite** (plugin Tauri / rusqlite) | Offline, query nhanh, portable |
| ORM | **Drizzle** | Schema-as-code, d? port sang mobile |
| CSV | **Papa Parse** (stream) | Quoted fields, UTF-8, file l?n |
| ?nh cover | **File tr?n disk** + thumbnail cache | Kh?ng BLOB trong DB |
| Search | **SQLite FTS5** | 10k+ t? < 100ms; Fuse.js ch? b? tr? UI nh? |
| i18n | **i18next** | VI / EN / JA |

**Kh?ng ch?n Electron** l?m m?c ??nh (n?ng h?n). C? th? xem x?t l?i ch? n?u Tauri ch?n tr?n m?i tr??ng build.

## 2. H??ng mobile (t??ng lai)

| Giai ?o?n | H??ng |
|-----------|-------|
| B?y gi? | **`packages/core`** ? logic thu?n TypeScript, kh?ng ph? thu?c DOM/Electron |
| Mobile v1 | **Expo + React Native** + `@learnflip/core` + `expo-sqlite` / op-sqlite |
| UI mobile | T?i s? d?ng pattern 2 panel; gesture pause thay click |

**Kh?ng** nh?t logic business v?o React component ? m?i th? qua interface trong `core`.

## 3. Ki?n tr?c module

```
packages/core     ¨ Deck, Entry, PlaylistBuilder, PlaybackController, ImportParser
packages/db       ¨ Schema Drizzle, migrations (sau)
apps/desktop      ¨ Tauri commands, React UI, Presentation window
apps/mobile       ¨ (placeholder) Expo app
```

Presentation window **ch?** ph? thu?c `PlaybackController` + settings font/theme.

## 4. Playback (kh?p ? t??ng g?c)

- Playlist = union file ?? tick ¨ ch? `visible=true` ¨ th? t? file r?i th? t? d?ng
- Loop v? h?n; interval 0.5?60s
- Click ¨ pause/resume (**kh?ng icon**)
- Double-click text ¨ edit; **Enter** ¨ l?u + resume; **Esc** ¨ h?y + **gi? pause**
- Snapshot playlist l?c Run; c?p nh?t DB realtime khi edit

## 5. Presentation window

- C?a s? ri?ng sau Run
- **Ch? 2 h?nh ch? nh?t** ? kh?ng progress, kh?ng hint m?c ??nh
- Fullscreen t?y ch?n trong settings (kh?ng b?t bu?c MVP)

## 6. Storage

```
userData/
  learnflip.db
  media/{deckId}/cover.jpg
  cache/thumbnails/
```

## 7. Version

- B?t ??u **`0.1.0`** ? xem `VERSIONING.md`
- UI hi?n th? **`0.1`** (?n patch pre-1.0)

## 8. Icon app

- Source: `assets/icon/learnflip-icon.svg` (1024~1024)
- Hai panel: tr?n **Lear**, d??i **Flip**
- Export PNG: 512, 256, 128, 64, 32, 16 (Windows); icns / Play Store sau

## 9. Quy tr?nh quy?t ??nh v?i user

| T? quy?t (agent) | H?i user |
|------------------|----------|
| Stack, DB, CSV parser, search, perf | Thay ??i layout/UI l?n |
| Module boundaries, versioning | Security (sync cloud, auth, encryption) |
| Animation nh?, keyboard shortcuts | Branding / m?u s?c ch? ??o m?i |
| Phase roadmap | |

## 10. Phase tri?n khai

1. **0.1.x** ? Scaffold monorepo + core playback + DB schema  
2. **0.2.x** ? Desktop MVP: CSV, Run window, pause, eye  
3. **0.3.x** ? Search, edit, cover, i18n  
4. **1.0.0** ? Desktop stable  
5. **1.x** ? Mobile (Expo) d?ng `@learnflip/core`
