# Hero Redesign Plan & Shared Contract

## 1. Audit Findings
- **Framework & Templating**: Node.js + Express (`server/app.js`) with EJS (`views/public/home.ejs`, `views/layouts/base.ejs`).
- **Design Tokens (`public/css/tokens.css`)**:
  - Primary accent: `--color-primary: #B68F40` (hover `#9C782F`, tint `#FBF4E2`)
  - Neutrals: `--color-ink`, `--color-ink-soft`, `--color-bg`, `--color-surface`, `--color-border`
  - Fonts: `--font-sans`
  - Header height: ~68px sticky header (`scroll-margin-top: 84px` for target sections)
- **Existing Section IDs on `home.ejs`**:
  - `#services` (line 228) — contains the service cards
  - `#brands` (line 351)
  - `#faq` (line 440)
  - `#contact` (line 509)
  - Note: `#travel`, `#gift-cards`, `#utility-bills` do not exist as separate sections on `home.ejs` (Gift Cards has `/gift-cards`). We will map:
    1. Travel Packages -> `#services` (or `/enquiry?type=travel` if separate) — using `#services` with smooth scroll
    2. Gift Cards & Vouchers -> `/gift-cards` (existing route)
    3. Utility Bill Payments -> `#services` (existing section on `home.ejs`)

## 2. Shared Contract
- **Data file**: `data/heroTiles.js`
- **Hero partial**: `views/partials/hero-tiles.ejs` (included at top of `views/public/home.ejs`)
- **Stylesheet**: `public/css/hero-tiles.css` (linked in `views/layouts/base.ejs` or `home.ejs`)
- **Interaction script**: `public/js/hero-tiles.js`
- **Breakpoints**:
  - Desktop: `>= 1100px` (3 tiles in 1 row, flex-grow hover expansion `1.4x`, image zoom `1.00 -> 1.06`)
  - Tablet: `768px - 1099px` (3 equal tiles, no expansion, first 2 chips visible)
  - Mobile: `< 768px` (stacked vertical tiles `240px` high, horizontally scrollable chips)
- **CSS Variables**: `--hero-accent: var(--color-primary, #B68F40)`, `--hero-ink: #141414`, `--hero-radius: 18px`
