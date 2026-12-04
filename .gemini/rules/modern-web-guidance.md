# Modern Web Guidance (Vouchcart Standard)

Apply these standards to every UI, backend, and database change in this repository:

## 1. Design System & UI
- Reuse existing CSS tokens (`public/css/tokens.css`, `public/css/retailer.css`) and fonts; never introduce unstyled default framework colours.
- Keep UI restrained: no gradient text, glowing buttons, glassmorphism, neon, or decorative blobs.
- Ensure responsive layouts across `1440px`, `1024px`, `768px`, and `390px` with no horizontal page scroll and `>= 44px` tap targets on mobile.

## 2. Accessibility (WCAG 2.1 AA)
- Maintain at least `4.5:1` contrast for text and `3:1` for UI borders/icons; never rely on colour alone for status.
- Use semantic landmarks (`<nav>`, `<main>`), visible `:focus-visible` rings, `aria-label` on icon-only buttons, and `alt` text on all images.
- Wrap all animations and transitions in `@media (prefers-reduced-motion: reduce)`.

## 3. Performance
- Set explicit `width` and `height` on images to prevent layout shift (CLS).
- Lazy-load below-the-fold images; use `fetchpriority="high"` only on the primary above-the-fold image.

## 4. Security & Data Integrity
- Never put database access, secrets, or business logic in frontend code.
- Use `httpOnly` + `SameSite` session cookies, CSRF protection on all state-changing requests, and rate-limiting on auth/order endpoints.
- Keep all stock and order mutations inside atomic SQLite transactions.
