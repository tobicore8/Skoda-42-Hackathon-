# Interface Design System — Škoda HR Operations Cockpit

> Persistent craft memory for `.hr-cockpit` ("Warm Editorial Operations — Škoda Edition").
> Read this file before modifying any HR Operations Cockpit component. Keep every spacing value, token, typography step, and depth decision consistent with this specification.

---

## 1. Intent & Domain Exploration

### Who & What
- **Human:** A Škoda HR Business Partner opening the cockpit at 8:30 AM before a cohort sync, overseeing 42 newly promoted leaders across Units A, B, and C.
- **Primary verbs:** Triage stuck leaders and send a supportive nudge; inspect cohort completion across levels; spot quiz friction and missing topics; open a leader's profile drawer to adjust experience/work-environment targeting without losing cohort context.
- **Feel:** **Warm Editorial Operations** — calm like a well-typeset executive ledger on warm archival paper, grounded by deep Škoda Emerald (`#0E3A2F`) and crisp monospace precision for every count, ratio, and timestamp. Zero startup-dashboard neon, zero visual noise, immediate scannability.

### Product World
- **Domain vocabulary:** Cohort, journey, unit (production shop floor vs. office), first-time vs. experienced leader, level test pass rate, open 1:1 meetings, nudge/reminder, content friction, missing topics.
- **Color world:** Warm parchment paper (`#F8F7F4`), crisp index cards (`#FFFFFF`), linen desk tray (`#F2F0EB`), charcoal ink (`#18181B`), stone graphite (`#575651`), Škoda heritage emerald (`#0E3A2F`), muted botanical sage (`#E8F5EE`), warm amber caution (`#FEF3C7` / `#92400E`).
- **Signature elements (5 concrete places):**
  1. **Editorial Serif Hero + Tabular Mono Metrics:** `Instrument Serif` (`32px`) for the single workspace heading contrasted against `JetBrains Mono` (`28px` `tabular-nums`) KPI figures.
  2. **Gliding Emerald Nav Indicator:** Collapsible `240px` / `68px` canvas-matched sidebar with a smoothly translating emerald pill indicator and live attention count badge.
  3. **Interactive KPI Filter Cards with Cursor Spotlight:** 4 equal-height hairline cards that act both as headline metrics and one-click cohort filters, responding to pointer movement with a whisper-quiet radial emerald sheen (`rgba(14, 58, 47, 0.06)`).
  4. **Inline Triage Queue + Positive Micro-Burst:** Stuck leaders rendered as an actionable editorial queue with initials avatars, clickable names, and a tactile Remind button that celebrates confirmation with an 8-particle zero-CLS emerald burst.
  5. **Contextual Slide-Over Leader Drawer:** Clicking any leader opens a spring-animated right drawer (`560px` desktop / bottom sheet mobile) preserving scroll position and isolating individual profile settings from cohort-level `MissingTopicsPanel`.
- **Rejected defaults:**
  - Single-column 960px "receipt" card stacking 7 blocks to 3814px → 12-column `1440px` cockpit with collapsible sidebar and sticky `64px` topbar.
  - Generic blue/indigo SaaS cards with tinted icon circles & sparklines → Flat hairline white cards on warm linen canvas with Škoda emerald as the single brand hue.
  - Full-page swap for Leader Detail that leaks cohort-wide Missing Topics → Right slide-over drawer scoped strictly to one leader.
  - Electric green (`#78FAAE`) lines/borders on white (`1.3:1`) → Strictly confined to `#0E3A2F` dark surfaces; hairline `#E6E4DF` and deep emerald `#0E3A2F` carry all light-surface structure.

---

## 2. Token Architecture (`.hr-cockpit` Scoped)

All HR cockpit tokens live in `src/web/src/hr/hrCockpit.css` scoped to `.hr-cockpit, .hr-drawer-portal, .hr-burst-layer`. Never leak these tokens into `:root` or alter `src/web/src/theme.css` tokens used by Leader, Manager, or Admin screens.

### Palette & Measured Contrast (WCAG 2.2 AA)

| Token | Value | Purpose | Contrast |
|---|---|---|---|
| `--hr-canvas` | `#F8F7F4` | Page canvas & sidebar ground | Base |
| `--hr-surface` | `#FFFFFF` | Cards, table surface, slide-over drawer | +1 elevation |
| `--hr-recess` | `#F2F0EB` | Table headers, inputs, segmented tracks, recessed summary | -1 recess |
| `--hr-hover` | `#F6F5F1` | Subtle table row & list item hover | Hover |
| `--hr-border` | `#E6E4DF` | Default 1px hairline border & divider | Structure |
| `--hr-border-strong` | `#D5D2CA` | Hover border, form outline, button outline | Emphasis |
| `--hr-ink` | `#18181B` | Primary charcoal ink | `17.72:1` on `#FFF` · `16.54:1` on `#F8F7F4` |
| `--hr-ink-secondary` | `#575651` | Secondary stone ink (labels, table meta) | `7.36:1` on `#FFF` · `6.87:1` on `#F8F7F4` · `6.46:1` on `#F2F0EB` |
| `--hr-ink-tertiary` | `#6B6A65` | Captions, subtle helper copy, muted dates | `5.42:1` on `#FFF` · `5.06:1` on `#F8F7F4` |
| `--hr-emerald` | `#0E3A2F` | Signature Škoda accent: primary CTAs, active nav, progress fills, focus ring | `12.61:1` on `#FFF` · `11.77:1` on `#F8F7F4` |
| `--hr-emerald-hover` | `#145344` | Primary button hover | `8.93:1` with `#FFF` |
| `--hr-emerald-tint` | `rgba(14, 58, 47, 0.06)` | Cursor radial spotlight & selected row tint | Subtle tint |
| `--hr-emerald-tint-strong` | `rgba(14, 58, 47, 0.11)` | Active soft emerald surface highlight | Soft tint |
| `--hr-electric` | `#78FAAE` | Micro-accent **ONLY** on `#0E3A2F` surfaces | `9.66:1` on `#0E3A2F` |

### Semantic Status Pills

| Variant | Background | Foreground | Border | Contrast |
|---|---|---|---|---|
| `.is-finished` / `.is-reminded` | `#E8F5EE` | `#0E3A2F` | `#B7DFC8` | `11.25:1` |
| `.is-stuck` / Warning | `#FEF3C7` | `#92400E` | `#F6D88C` | `6.37:1` |
| `.is-alert` / Error | `#FEE2E2` | `#991B1B` | `#F5B8B8` | `6.80:1` |
| `.is-active` / Neutral | `#EFECE6` | `#44403C` | `#DDD8CE` | `8.71:1` |

---

## 3. Typography (Offline Self-Hosted `@fontsource`)

Imported in `src/web/src/main.tsx` (zero external network calls):
- `@fontsource/plus-jakarta-sans` (`400`, `500`, `600`, `700`) → `--hr-font-sans`
- `@fontsource/instrument-serif` (`400`, `400-italic`) → `--hr-font-serif`
- `@fontsource/jetbrains-mono` (`400`, `500`, `600`) → `--hr-font-mono`

### Strict 6-Step Scale (No Fractional Rem Drift)

| Token | Size / Leading | Family & Weight | Tracking | Use |
|---|---|---|---|---|
| `--hr-text-hero` | `32px / 38px` | `Instrument Serif` `400` | `-0.015em` | Workspace hero title ONLY |
| `--hr-text-kpi` | `28px / 32px` | `JetBrains Mono` `600` (`tabular-nums`) | `-0.02em` | KPI figures |
| `--hr-text-section` | `18px / 24px` | `Plus Jakarta Sans` `600` | `-0.01em` | Section titles |
| `--hr-text-card` | `15px / 22px` | `Plus Jakarta Sans` `600` | `0` | Card headers, drawer subheadings |
| `--hr-text-body` | `14px / 20px` | `Plus Jakarta Sans` `400` / `500` | `0` | Body copy, table cells, controls |
| `--hr-text-meta` | `12px / 16px` | `Plus Jakarta Sans` `500–600` / `JetBrains Mono` `500` | `0.02em` | Eyebrows, badges, table `th`, dates, captions |

---

## 4. Depth, Borders & Spatial Rhythm

### Depth Strategy: Hairlines + Whisper Elevation
- **Single committed strategy:** `1px solid var(--hr-border)` defines every card and panel boundary, backed by a whisper two-layer shadow (`0 1px 2px rgba(24,24,27,0.04), 0 1px 1px rgba(24,24,27,0.02)`).
- **Sidebar shares canvas ground** (`#F8F7F4`) separated by a single `1px solid var(--hr-border)` vertical rule — never a heavy contrasting sidebar slab.
- **Zero card-in-card nesting:** Inside a `.hr-card`, group items with spacing, hairline dividers (`1px solid var(--hr-border)`), or soft recessed strips (`--hr-recess`), never another bordered shadow card.
- **Concentric radius scale:** `--hr-radius-sm: 6px` (buttons, inputs, compact chips), `--hr-radius-md: 10px` (cards, nav pills, table frame), `--hr-radius-lg: 14px` (drawer / mobile sheet), `--hr-radius-pill: 999px` (status pills, avatars, progress tracks).

### 8pt Spatial Rhythm & Grid Arithmetic
- **Scale:** `4 / 8 / 12 / 16 / 20 / 24 / 32 / 48px`.
- **Desktop (`1440px`):** `240px` sidebar + `1200px` main column (`32px` left/right padding → `1136px` inner grid; 12 columns × `73px` + 11 gutters × `24px` = `1140px` fluid). Max content container capped at `1440px`.
- **Laptop (`1024px`):** Sidebar collapses to drawer (`<= 1024px`) or `68px` rail; KPI strip shifts to 2×2 grid; Content Quality stacks cleanly to 1 column if width `< 960px` so metric pills never wrap awkwardly.
- **Mobile (`390px`):** Sticky topbar stays strictly `64px` high (hamburger menu + compact brand + language/logout); sidebar slides in as overlay drawer; KPI strip stacks 1-col; cohort table sits inside `.hr-table-scroll` with explicit scroll hint and zero viewport overflow.

---

## 5. Key Component Patterns & Measurements

| Component | Key Measurements & Rules |
|---|---|
| **Sidebar (`.hr-sidebar`)** | `240px` expanded / `68px` collapsed · `#F8F7F4` ground · `1px` right border · `36px` nav items (`44px` on mobile) · gliding active pill (`.hr-nav-indicator`) · Škoda dark wordmark (`16px` tall) at top |
| **Sticky Topbar (`.hr-topbar`)** | `64px` fixed height at all viewports · `rgba(248,247,244,0.92)` + `8px` blur · search input (`36px` h, `#F2F0EB` recessed fill), Journey/Unit filters, EN/CS toggle, QR & Logout buttons |
| **KPI Card (`.hr-kpi-card`)** | 4-col desktop / 2-col tablet / 1-col mobile · `padding: 20px` · equal stretch height · `12px` label → `28px` mono value → `12px` sublabel / mini track · radial cursor spotlight (`::before`) · `-1px` hover lift · clickable filter toggle |
| **Triage Queue Row (`.hr-triage-row`)** | `padding: 12px 0` · `36px` initials avatar · clickable leader name + unit chip + mono last-active date · inline primary `36px` Remind CTA (`44px` on touch) with `scale(0.98)` press + 8-particle burst → emerald Reminded pill |
| **Level Progress Row (`.hr-level-row`)** | Title + right-aligned mono `%` · `8px` pill track (`#F2F0EB` track, `#0E3A2F` fill) · hover/focus popover showing passed ratio and failed attempts |
| **Ranked Question Row (`.hr-ranked-row`)** | CSS Grid `28px minmax(0,1fr) auto` (no `float: right`) · `24×24` rank chip · question + muted mission subtitle · right-aligned `tabular-nums` count badge |
| **Content Quality Card (`.hr-quality-card`)** | 3-col equal-height grid · each item is CSS Grid `minmax(0,1fr) auto` · right-aligned `white-space: nowrap` mono metric pill (`+119 % over plan` stays cleanly on one line) |
| **Cohort Table (`.hr-cohort-table`)** | `52px` row height · sticky `#F2F0EB` header (`12px/600`) · right-aligned `.hr-col-num` (`tabular-nums`) for Missions done, Levels passed, Open meetings · `56px` inline mini progress bar · explicit status pill (dot + label) · hover-revealed inline "View" button |
| **Slide-Over Drawer (`.hr-drawer`)** | `min(560px, 100vw)` right panel (`280ms` spring `translateX`) · mobile bottom sheet (`92dvh`) · `44×44` close button · recessed summary bar · selectable 2-col radio cards for `ProfileForm` · tight `4px` heading-to-hint spacing |
| **Missing Topics (`.hr-cockpit .missing-topics`)** | Shown on Overview / Topics view ONLY (never in Leader Detail) · clean hairline editorial cards · emerald dot + mono ask count + unified `en-GB`/`cs-CZ` date |

---

## 6. Motion & Micro-Interactions ("A Little Juice")

- **Allowed animated properties:** `transform` and `opacity` only.
- **Curves:** `--hr-ease-spring: cubic-bezier(0.22, 1, 0.36, 1)` (entrances, drawer, indicator), `--hr-ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (hovers, popovers).
- **Staggered mount:** `40ms` per element via `staggerStyle(index)` (`translateY(8px)` + `opacity: 0` → resting, capped at 12 steps).
- **Tactile feedback:** `-1px` hover lift on interactive cards; `scale(0.98)` press on buttons (`110ms`); `requestAnimationFrame` cursor spotlight updating `--spot-x` / `--spot-y` with zero React re-renders.
- **Celebration micro-burst:** `triggerParticleBurst(el)` spawns 8 tiny emerald/mint particles in a fixed-position `.hr-burst-layer` portal (`~420ms`, zero CLS, zero scrollbars) on positive HR actions (Remind sent, Profile saved).
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` and `usePrefersReducedMotion()` disable all travel, count-up transitions, spotlights, and particle bursts while preserving instant state feedback.

---

## 7. Anti-Patterns Checklist

- [ ] Zero `#78FAAE` electric green text, borders, or underlines on light surfaces.
- [ ] Zero card-in-card nesting.
- [ ] Zero `float: right` rules in HR views.
- [ ] Zero left-aligned numeric table columns (`th` and `td` both right-aligned with `tabular-nums`).
- [ ] Zero awkward 2-line value breaks in 3-column Content Quality cards at `1024px` or `1440px`.
- [ ] Mobile top bar height `<= 64px` at `390×844`.
- [ ] Zero horizontal page overflow at `390px`, `1024px`, `1440px`.
- [ ] Unified date formatting (`en-GB` / `cs-CZ`) across all HR components including `MissingTopicsPanel`.
- [ ] Every status indicator includes text (never colour alone).
- [ ] `MissingTopicsPanel` never appears inside individual leader detail.
