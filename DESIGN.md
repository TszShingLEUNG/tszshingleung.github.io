# 日宅 — Design System (`DESIGN.md`)

## 1. Visual Theme & Atmosphere

**日宅** is the personal web suite and portfolio hub for Jack Leung (`tszshingleung.github.io`). Following a **"Same Family, Distinct Personalities" (同家族・各具性格)** philosophy drawn from `Vercel`, `Linear`, and `Claude`:

- **Personal Hub (`/`):** A quiet, high-craft neutral canvas (warm alabaster in light mode; four-step deep charcoal-slate in dark mode) that steps back so each product card's signature visual personality shines.
- **Public-First, Personal-Ready:** First-time visitors immediately see a polished Bento showcase of live web apps without login friction. An optional workspace sign-in unlocks a compact **Today at a Glance** strip powered by the shared Supabase backend.
- **Scalable Suite Foundation:** Every app in the family inherits shared typography (`Inter` + `Noto Sans TC`), spacing scale, radius scale, ≥44px touch targets, focus rings, and the top-bar **日宅 App Switcher**, while preserving its own domain accent color.

---

## 2. Color Palette & Roles

### Hub Light Mode (Warm Editorial Neutral)
| Token | Hex | Functional Role |
| :--- | :--- | :--- |
| `--bg` | `#faf9f7` | Primary page canvas (warm alabaster, never harsh pure white) |
| `--surface` | `#ffffff` | Elevated cards, top navigation, modal dialogs |
| `--surface-soft` | `#f3f1ec` | Secondary pills, subtle button fills, inset preview wells |
| `--border` | `#e6e2da` | Default 1px card and divider hairlines |
| `--border-strong` | `#cfc9be` | Hover borders, interactive input borders |
| `--ink` | `#18181b` | Primary headlines, high-contrast body text |
| `--ink-muted` | `#57534e` | Secondary copy, metadata, captions |
| `--primary` | `#18181b` | Primary CTA background in light mode |
| `--on-primary` | `#ffffff` | Primary CTA label text |
| `--focus-ring` | `#5e6ad2` | Accessible 2px keyboard focus ring |

### Hub Dark Mode (Linear-Inspired 4-Step Surface Ladder)
| Token | Hex | Functional Role |
| :--- | :--- | :--- |
| `--bg` | `#0b0d11` | Deep charcoal-slate canvas (also bound to `html` to prevent bottom white gaps) |
| `--surface` | `#13161d` | Level-1 elevated Bento cards and sticky header |
| `--surface-soft` | `#1b202b` | Level-2 interactive controls, pills, inset panels |
| `--surface-elevated` | `#232938` | Level-3 hover surfaces and active popover items |
| `--border` | `#262c3a` | Crisp 1px dark hairline borders |
| `--border-strong` | `#3a4356` | Hover and input borders |
| `--ink` | `#f4f5f7` | High-contrast primary text |
| `--ink-muted` | `#9ca3b4` | Secondary descriptions and captions |
| `--primary` | `#f4f5f7` | High-contrast inverted primary CTA in dark mode |
| `--on-primary` | `#0b0d11` | Primary CTA label text in dark mode |

### Family App Accent Registry
| App | Primary Accent | Soft Tint | Semantic Role |
| :--- | :--- | :--- | :--- |
| **eTravel** | `#a56d4d` (Terracotta) | `#f5efe5` (Warm Sand) | Travel journal, routes, expenses |
| **Study Flow** | `#5e6ad2` (Linear Indigo) | `#eef0ff` (Soft Indigo) | Active recall, exam readiness |
| **Anime Merch Radar** | `#e11d48` (Crimson Rose) | `#fff1f2` (Rose Mist) | Merch alerts, pre-order deadlines |

---

## 3. Typography Rules

- **Primary UI Sans:** `'Inter', 'Noto Sans TC', system-ui, -apple-system, 'Segoe UI', sans-serif`
- **Editorial Display Serif (Brand & Accents):** `'Noto Serif TC', Georgia, serif`

| Role | Size | Weight | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- |
| Brand Wordmark (`日宅`) | `1.25rem` (20px) | 700 | 1.1 | `-0.02em` |
| Hero Display (`h1`) | `clamp(2rem, 4.6vw, 3.35rem)` | 700 | 1.12 | `-0.035em` |
| Section Heading (`h2`) | `1.375rem` (22px) | 650 | 1.25 | `-0.025em` |
| Card Title (`h3`) | `1.25rem` (20px) | 650 | 1.3 | `-0.015em` |
| Body Copy | `0.95rem` (15.2px) | 400 | 1.65 | `0` |
| Eyebrow / Overline | `0.7rem` (11.2px) | 700 | 1.2 | `0.14em` (uppercase) |
| Badge / Tech Pill | `0.75rem` (12px) | 550 | 1.2 | `0` |

---

## 4. Component Stylings

- **Topbar (`64px`):** Sticky surface with 1px bottom hairline; left holds `日宅` brand seal + subtle tagline; right holds Language Toggle (`繁 / EN`), Theme Toggle, Optional Workspace Sign-In pill, and the `Suite App Switcher` grid button.
- **Suite App Switcher Popover:** Triggered by a `40×40px` bordered icon button (`min-height: 44px` on touch). Displays a Home link to `日宅` plus every app in `/shared/apps.json` with its accent dot, localized title, category, and `Live` / `Soon` badge.
- **Bento App Cards:** `18px` radius, `1px solid var(--border)`, smooth `border-color` & subtle lift on hover. Each card leads with a **stylized miniature UI preview** reflecting that app's real visual identity, followed by category eyebrow, title, description, highlights, tech pills, and clear primary + secondary CTAs.
- **Coming Soon Slot (`Anime Merch Radar`):** Uses a `1.5px dashed var(--border-strong)` frame and muted rose badge so future expansion feels intentional rather than empty.
- **Today-at-a-Glance Strip (Authenticated Only):** Compact 2–3 column live summary bar directly beneath the Hero, rendering read-only cards from shared Supabase tables (`travel_trips`, `revision_courses` / `revision_pages` gated by `rpc('revision_is_authorized')`).

---

## 5. Layout Principles

- Max content width: `1120px`, horizontal gutter `24px` desktop / `16px` mobile.
- Hero spacing kept disciplined (`40px` desktop, `24px` mobile) so the first row of Bento App cards always appears above the fold.
- Bento Grid: 2-column primary showcase (`repeat(2, minmax(0, 1fr))`) for live apps + full-width or balanced horizontal slot for the upcoming 3rd app; scales cleanly to 3 columns once 3 apps are live.

---

## 6. Depth & Elevation

- Default cards rely on crisp `1px` surface contrast + `1px` hairline borders (minimal shadows in light mode, zero muddy shadows in dark mode).
- Popovers (`App Switcher`) and `<dialog>` modals use a clean elevated surface with `0 16px 40px rgba(15, 23, 42, 0.14)` (light) or `0 20px 50px rgba(0, 0, 0, 0.55)` (dark).

---

## 7. Do's and Don'ts

### Do
- Bind `background: var(--bg)` on both `html` and `body` with `min-height: 100dvh`.
- Keep all suite app metadata inside `/shared/apps.json` so adding a new app never requires editing multiple HTML files.
- Ensure every interactive button has visible contrast in both light and dark modes (`≥ 4.5:1`).
- Keep personal email addresses out of public source files (`config.js` / `index.html`).

### Don't
- Don't hide native scrollbars globally (`scrollbar-width: none`).
- Don't mix multiple bright accents on the Hub chrome; let each app card own its accent.
- Don't block public portfolio visitors with a login wall.
- Don't hardcode `Travel-planner`; always use the unified brand name **`eTravel`**.

---

## 8. Responsive Behavior

| Breakpoint | Width | Key Adjustments |
| :--- | :--- | :--- |
| Desktop | `≥ 1024px` | 2-col Bento live grid + horizontal expansion card; inline header labels visible |
| Tablet | `720px – 1023px` | 2-col Bento grid with tighter padding (`20px`); summary strip 2-col |
| Mobile | `< 720px` | Single-column stack, compact `60px` header, tagline hidden to prevent wrap, all interactive controls `≥ 44px` tall |

---

## 9. Agent Prompt Guide

- **Add a 3rd or 4th app:** Append an entry to `shared/apps.json` with `id`, localized `name`, `category`, `status` (`live` or `coming_soon`), `url`, `accent`, `summary`, `highlights`, and `stack`.
- **Keep visual consistency:** Reuse `--suite-*` tokens from `shared/suite-tokens.css` and never override `.suite-switcher*` colors without verifying both light and dark themes.
