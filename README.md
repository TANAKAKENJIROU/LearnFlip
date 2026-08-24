# LearnFlip

?ng d?ng h?c t? v?ng offline d?ng **quy?n l?ch 2 trang** ? t? l?t theo th?i gian, loop li?n t?c, t?i gi?n khi h?c.

## T?nh n?ng c?t l?i

- Hai panel: **t? v?ng** (tr?n) / **ngh?a** (d??i)
- T? chuy?n t? sau m?i X gi?y, l?p v? h?n
- C?a s? h?c ri?ng (ch? 2 trang tr?n) sau khi b?m **Ch?y / Run / é¿çs**
- Import CSV, ?n t? ?? thu?c (m?t), s?a inline, t?m ki?m
- UI: Ti?ng Vi?t / English / ì˙ñ{åÍ
- Offline 100%

## Monorepo

```
LearnFlip/
Ñ•ÑüÑü apps/
Ñ†   Ñ§ÑüÑü desktop/          # Tauri 2 + React (Windows/Mac/Linux)
Ñ•ÑüÑü packages/
Ñ†   Ñ§ÑüÑü core/             # Domain logic d?ng chung (desktop + mobile sau n?y)
Ñ•ÑüÑü assets/
Ñ†   Ñ§ÑüÑü icon/             # App icon source (SVG)
Ñ§ÑüÑü docs/                 # Spec, ki?n tr?c, versioning
```

## Phi?n b?n

D?ng [Semantic Versioning](https://semver.org/) ? b?t ??u **`0.1.0`**.  
Chi ti?t: [`docs/VERSIONING.md`](docs/VERSIONING.md)

## Ph?t tri?n

```bash
pnpm install
pnpm dev
```

## T?i li?u

- [`docs/DECISIONS.md`](docs/DECISIONS.md) ? quy?t ??nh k? thu?t
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) ? ki?n tr?c module
- [`docs/VERSIONING.md`](docs/VERSIONING.md) ? quy ??c version

## License

MIT
