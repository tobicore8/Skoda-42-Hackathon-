# DESIGN.md — Visual identity for the New Leader Onboarding prototype

Version 2 (3 Dec 2026). Two sources:

1. **The organizer deck** `Hackathon_New_leader_onboarding_Intro.pptx` (ŠKODA CI theme): colours, brand surfaces, cards, claim bands, icon badges.
2. **ŠKODA Flow**, Škoda's digital design system (`@skodaflow/web-tokens` 3.2.0, read as a reference only). It covers what a slide deck cannot: interactive controls, focus, form fields, signal colours and text greys.

Rule of precedence: **brand surfaces follow the deck, interactive controls and accessibility follow Flow.** Where neither says anything, the rule is our extension in the same spirit, marked **[ext]**. Rules taken from Flow are marked **[flow]**. Every colour pair used for text or controls below was measured against WCAG 2.2 (section 2.3).

> **For Claude Code:** treat this file as the source of truth for all UI work. Use only the tokens defined here: no ad-hoc hex values, no extra colours, no radii other than those in section 4. **One scoped exception:** the HR dashboard (`.hr-cockpit`) uses its own tokens, fonts and motion from section 10; use those there and nowhere else. If a component isn't covered, compose it from the existing tokens and components and stay flat, green-on-dark / dark-on-light.

> **Licence note:** the Flow package and the SKODA Next font files are licensed only for Škoda products (SKODA AUTO Library EULA). Never install, copy or commit them in this public repo. We only reuse colour values and rules, which are documented here.

---

## 1. Character in one paragraph

Dark emerald surfaces, one electric-green accent, white space and clean edges. Layouts are calm and grid-based: a bold headline plus a regular subline, then content in square-cornered cards with a soft drop shadow. Icons always sit inside a solid electric-green circle. Highlights are flat green bands with dark bold text. Buttons are electric-green pills, as on Škoda's own digital products. Nothing glossy, no gradients, no glass. It should feel like an automotive brand that is precise but approachable.

---

## 2. Colour

### 2.1 Core palette

| Token | Hex | Source | Use in the app |
|---|---|---|---|
| `--emerald` | `#0E3A2F` | deck, Flow brand-tertiary | Dark surfaces (hero, path, info panels), headings and text on light, focus ring |
| `--electric` | `#78FAAE` | deck, Flow brand-secondary | Primary buttons, highlights, current state, progress fill on dark, icon badges, claim bands. **Fill only on light** |
| `--electric-hover` | `#72E3A1` | Flow brand-hover-secondary | Hover/pressed state of electric buttons |
| `--green` | `#31694B` | Flow brand-primary / positive | Links, success text and icons, selected input border, small green text on light (6.5:1) |
| `--mint` | `#E8FFF1` | Flow brand-quarternary | Success and "selected" backgrounds with emerald text |
| `--white` | `#FFFFFF` | deck | Page background, text on emerald |
| `--black` | `#000000` | deck | Headlines and body text on light, text on electric buttons |
| `--surface` | `#F4F5F5` | deck | Default card / list-row background on white |
| `--surface-2` | `#EEF0F0` | deck | Table zebra rows, input backgrounds |
| `--mint-grey` | `#E5EBE8` | deck | Hover on light cards, chips, subtle section backgrounds |
| `--grey` | `#5A6466` | [ext] darkened deck grey | Secondary text: meta, captions, helper text. Passes AA on white and `--surface` |
| `--grey-light` | `#CACECF` | deck | Dividers, locked states, progress track on light. **Never text** |

Changed from v1: `--grey` was `#6F797A`, which measures 4.48:1 on white and 4.10:1 on `--surface` and fails AA for body text.

### 2.2 Signal colours

| Token | Hex | Source | Use only for |
|---|---|---|---|
| `--red` | `#DC1111` | Flow semantic-alert | Error text, error icons, invalid field borders, destructive buttons (5.1:1 on white) |
| `--warning` | `#A85A00` | Flow warning-secondary | Warning text and icons (5.1:1 on white) |
| `--yellow` | `#FAEB67` | deck | Warning / "streak at risk" **fill** with emerald text. Never text |
| `--orange` | `#F7B046` | deck | Rare badge ring and reward fills on emerald. Never text on light |
| `--cyan` | `#1ED4DF` | deck | The "AI" marker dot, always next to a text label. Never text |

Changed from v1: the deck red `#F15252` measures 3.46:1 on white, too low for error text, so it is replaced by Flow's alert red.

These are signal colours. Never use them for large surfaces or decoration.

### 2.3 Contrast (WCAG 2.2, measured)

| Pair | Ratio | Verdict |
|---|---|---|
| black on electric | 16.1:1 | ✅ button text (13.2:1 on hover) |
| white on emerald | 12.6:1 | ✅ any size |
| emerald on white | 12.6:1 | ✅ any size |
| emerald on mint | 12.0:1 | ✅ any size |
| emerald on surface | 11.6:1 | ✅ any size |
| electric on emerald | 9.7:1 | ✅ any size |
| emerald on yellow | 10.3:1 | ✅ any size |
| green on white | 6.5:1 | ✅ text |
| grey on white / on surface | 6.1:1 / 5.6:1 | ✅ text |
| red on white | 5.1:1 | ✅ text |
| warning on white | 5.1:1 | ✅ text |
| **electric on white** | **1.3:1** | ❌ **never as text, line, border or focus ring on light** |
| grey-light on white | 1.6:1 | ❌ decoration and dividers only |
| cyan on white | 1.8:1 | ❌ dot with a label only |
| yellow on white | 1.2:1 | ❌ fill with emerald text only |

Rule of thumb: **electric green lives on emerald, or as a fill with black or emerald on top.** On white it appears only as a filled shape (button, band, circle), never as text or a thin line.

### 2.4 Proportions

Light pages: ~70 % white/surface, ~25 % emerald, ~5 % electric.
Dark pages (hero, level map): ~80 % emerald, ~15 % white text, ~5 % electric.

---

## 3. Typography

**Brand font:** `SKODA Next`. It is proprietary and licensed only for Škoda products, so we do **not** ship it. The app uses **Inter**, the closest free match (SIL Open Font License), with full Czech diacritics.

```css
--font-sans: "Inter", "Segoe UI", Arial, sans-serif;
--font-mono: "JetBrains Mono", "Courier New", monospace;
```

- Self-host Inter from a pinned npm package (for example `@fontsource-variable/inter`). **No Google Fonts or other CDN**: the app must work offline for the judges, and a CDN sends visitors' IP addresses to a third party.
- If the organizers later provide SKODA Next for this project in writing, put it first in `--font-sans` and keep it out of git unless they allow that.

### Scale

| Token | Size / line height | Weight | Colour | Notes |
|---|---|---|---|---|
| `display` | 48 / 52 | 400 | electric on emerald | Title screens, score blocks |
| `h1` | 32 / 40 desktop, 28 / 34 mobile | 700, `letter-spacing: .02em` | black | Page title [flow: 33/40] |
| `h1-sub` | same as `h1` | 400 | black | Subline directly under h1 |
| `h2` | 20 / 26 | 700 | emerald (light) / electric (dark) | Card titles |
| `h3` | 17 / 22 | 700 | emerald | List-card titles |
| `body` | 16 / 24 | 400 | black (light) / white (dark) | Body text |
| `body-sm` | 14 / 20 | 400 | black / white | Card descriptions |
| `button` | 16 / 16 | 700, `letter-spacing: .05em` | see buttons | [flow] |
| `label` | 12 / 16 | 700, uppercase, `letter-spacing: .04em` | electric (dark) / emerald (light) | "WHY IT MATTERS" |
| `caption` | 12 / 16 | 400 | grey | Footer, meta |
| `quote` | 18 / 26 | 400 italic | emerald | Lightbulb callout line |

Rules:
- Headline pattern is always **bold line + regular line** stacked, same size. Use it for page headers.
- Sentence case everywhere except `label` (uppercase).
- Left-aligned. Centre only inside feature cards (icon + title stacked).
- Czech strings run ~20–30 % longer than English. No fixed-height text containers; let cards grow.

---

## 4. Shape, spacing, depth

| Element | Radius | Source |
|---|---|---|
| Cards, panels, claim bands, tables, chips, overlays | `0` (square) | deck |
| Buttons | `999px` (pill) | [flow] |
| Text inputs, selects, text areas | `4px` | [flow] |
| Icon badges, path nodes, avatars, badges | `50%` (circle) | deck |

- **Shadow:** one soft drop shadow, straight down: `--shadow: 0 2px 4px rgba(0,0,0,.30)` on cards and claim bands. Hover: `--shadow-hover: 0 4px 10px rgba(0,0,0,.25)`. Dialogs and menus: `--shadow-overlay: 0 8px 32px rgba(0,0,0,.15)` [flow].
- **Borders:** cards have no border. Dividers use `1px solid var(--grey-light)`. Form fields use `1px solid var(--grey)` (6.1:1, visible as required by WCAG 1.4.11).
- **Spacing:** 8 px grid. Card padding 24 px; gap between cards 16–24 px; page margin 48 px desktop / 16 px mobile. About 48 px between header and content.
- **Grid:** 2 columns (list cards) or 4 columns (feature cards) on desktop; 1 column on mobile. Max content width 1440 px [flow].
- **Touch targets:** every control at least 44 × 44 px.

```css
:root {
  --emerald:#0E3A2F; --electric:#78FAAE; --electric-hover:#72E3A1; --green:#31694B; --mint:#E8FFF1;
  --white:#FFFFFF; --black:#000000;
  --surface:#F4F5F5; --surface-2:#EEF0F0; --mint-grey:#E5EBE8;
  --grey:#5A6466; --grey-light:#CACECF;
  --red:#DC1111; --warning:#A85A00; --yellow:#FAEB67; --orange:#F7B046; --cyan:#1ED4DF;
  --radius:0; --radius-field:4px; --radius-pill:999px;
  --shadow:0 2px 4px rgba(0,0,0,.30); --shadow-hover:0 4px 10px rgba(0,0,0,.25); --shadow-overlay:0 8px 32px rgba(0,0,0,.15);
  --focus-ring:0 0 0 2px var(--white), 0 0 0 5px var(--emerald);
  --space-1:8px; --space-2:16px; --space-3:24px; --space-4:32px; --space-6:48px;
  --font-sans:"Inter","Segoe UI",Arial,sans-serif;
  --font-mono:"JetBrains Mono","Courier New",monospace;
}
```

---

## 5. Components

### 5.1 Claim band
Full-width flat `--electric` bar, `--shadow`, padding 16/32 px, text `h3`–`h2` bold `--emerald`. Once per screen for the key statement. In the app: mission goal, level intro, tips. Optional icon badge on the left; it then inverts to an `--emerald` circle with an electric glyph.

### 5.2 Icon badge
Circle, 48 px (list) / 64 px (feature card), fill `--electric`, glyph `--emerald`, 24/32 px, filled or bold-outline style (Material Symbols Rounded "filled" is a close match). Carries `--shadow`. Never a bare icon without the circle, except the lightbulb in the callout (5.6). On white the circle itself is low-contrast (1.3:1), so the glyph must carry the meaning.

### 5.3 List card (light)
`--surface` background, `--shadow`, square corners, min-height ~72 px, padding 16/24 px. Icon badge left, `h3` title in `--emerald`, `body-sm` description in black. For mission list items, content-type items, settings rows.

### 5.4 Feature card (dark)
`--emerald` background, `--shadow`, padding 24 px, centred at top: 64 px icon badge, `h2` title in `--electric`, then a left-aligned bullet list in white `body-sm` with **electric bullet dots**. Rows of 4. For level cards, journey overview, onboarding pillars.

### 5.5 Info panel (dark, text-heavy)
`--emerald` background, `label` in `--electric` at the top, `h2` white headline, white body text, key phrases **bold**. Icon badge top-right. For mission briefings, scenario setup and the assistant.

### 5.6 Callout
No background. Lightbulb icon (emerald, unboxed) + one line of `quote` style. For tips, reflections, "did you know".

### 5.7 Table
Header row `--emerald` with white bold text. Rows alternate `--surface` / `--surface-2`, 1 px white gap between rows. First column bold `--emerald`. For leaderboard, agenda, admin content tables, dashboards.

### 5.8 Score block
Big number in `display` size, `--electric` on `--emerald`, `body` label beneath. For XP total, level number, streak count.

### 5.9 Code / admin block
`--emerald` background, monospace, white text, comments in `--electric`. For technical and admin views.

### 5.10 Footer
Bottom bar on white: context line `caption` left, ŠKODA wordmark right. Same pattern for the app footer and the admin area.

### 5.11 Buttons [flow]
Height 44 px, padding 14/24 px, `--radius-pill`, `button` text style, transitions 0.3 s ease.

| Variant | Light background | Dark (emerald) background |
|---|---|---|
| Primary | `--electric` fill, black text; hover `--electric-hover` | same |
| Secondary | transparent, 2 px `--emerald` border, emerald text; hover `--mint-grey` fill | transparent, 2 px white border, white text; hover `rgba(255,255,255,.12)` fill |
| Destructive | `--red` fill, white text | – |
| Disabled | `--grey-light` border or fill, `--grey` text, no hover | `rgba(255,255,255,.3)` border, same text |
| Compact | 36 px high on desktop only, padding 8/14 px, 14 px text; 44 px on touch screens | same |

One primary button per view. On narrow screens (< 360 px) buttons take the full width [flow].

### 5.12 Form fields [flow]
`--white` or `--surface-2` fill, `1px solid var(--grey)` border, `--radius-field`, 44 px high, label above in `body-sm` bold. Focus: border `--green` plus the focus ring. Error: border and helper text `--red`, with an icon and a message, never colour alone.

### 5.13 Focus indicator [flow pattern, our colours]
One rule everywhere: `:focus-visible { outline: 2px solid transparent; box-shadow: var(--focus-ring); }`. This is a 2 px white halo inside a 3 px emerald ring. It is visible on white (emerald 12.6:1), on emerald (white 12.6:1) and on electric buttons (emerald 9.7:1), so no element needs its own focus colour. The transparent outline keeps a visible focus in Windows high-contrast mode. Flow uses the same ring-plus-halo pattern with blue; blue fails on emerald (2.5:1), so we use emerald.

Changed from v1: the electric outline measured 1.3:1 on white and was nearly invisible.

---

## 6. Game layer [ext — built from the tokens above]

| Element | Spec |
|---|---|
| **Level map / journey path** | `--emerald` background. Nodes are icon badges. **Completed** = emerald circle with electric check + 3 px electric ring. **Current** = electric circle, emerald glyph, soft pulse (scale 1 → 1.06, 1.6 s). **Locked** = `--grey-light` circle, `--grey` glyph, no shadow, plus a lock glyph (state is never colour-only). Path line 4 px: electric for done, `rgba(255,255,255,.2)` dashed for upcoming. |
| **XP / progress bar** | 8 px high, square ends, `label` above. **On dark:** track `rgba(255,255,255,.15)`, fill `--electric` (6.4:1). **On light:** track `--grey-light`, fill `--emerald` (8:1). Never electric on a light track (1.2:1, the fill would be invisible). |
| **Badges** | Circle 72 px, `--emerald` fill, electric glyph, electric 3 px ring. Rare badge: `--orange` ring. Unearned: `--grey` outline only and a "locked" label for screen readers. |
| **Streak** | Flame/bolt glyph in an electric badge + score-block number. "At risk" uses a `--yellow` fill with emerald text. |
| **Celebration** | Full-screen `--emerald` overlay, `display` text in electric, confetti in electric/white/mint only. ≤ 1.5 s, skippable, off under `prefers-reduced-motion`. |
| **Mission type tags** | Small `label` chips, square corners, `--mint-grey` background, emerald text, with the type icon. One per mission type: article, video, podcast, quiz, scenario, reflect, action, discovery, assistant, minigame, meeting. |
| **Right / wrong feedback** | Right: `--mint` background, `--green` border and check icon, emerald text. Wrong: `--red` border and cross icon, text label ("Your answer"). Never colour alone. |
| **AI assistant** | 5.5 info-panel style; avatar = icon badge; "AI answer" label with a `--cyan` dot; source line in `caption` style under every answer. |

Motion: 150–300 ms ease-out for UI (Flow uses 0.3 s ease); unlocks and level-ups up to 600 ms. Respect `prefers-reduced-motion`.

---

## 7. Imagery and logo

- **Wordmark:** use the supplied SVGs unchanged: `skoda-wordmark-dark.svg` (black, for light backgrounds) and `skoda-wordmark-electric.svg` (electric, for dark backgrounds). Do not redraw, recolour beyond these two variants, stretch or add effects. Height 16–20 px in UI chrome, bottom-right (footer) or top-left (app header). Keep clear space ≥ the wordmark's height on all sides. Copy them to `src/web/public/` to use them in the app.
- **Photography:** dark, desaturated toward green; overlay text only on the emerald side. Prefer no imagery over generic stock.
- **People:** round avatar crops on `--surface` cards. Invented people only.

### 7.1 Illustrations [ext]

Flat illustrations make the journey feel like a game, but the users are managers. Use them **only at moments with emotion**, never as decoration on every screen.

**Where (and nowhere else)**

| Place | Illustration | Size |
|---|---|---|
| Login / welcome | One hero scene (abstract team, road to a plant, first day) | up to 320 px high, beside or above the form |
| Level intro and level passed | One per level, reused in the celebration overlay | up to 240 px |
| Empty states (no journeys, no assistant answer, dashboard without data) | Small spot drawing above the message | up to 160 px |
| Mascot (optional): the rubber duck | Small flat duck in the footer next to "the rubber duck has approved this message", and in the celebration | up to 48 px in the footer |

That is 5–6 illustrations in total. Never inside a lesson, quiz or form, where they distract from the task.

**Style**
- Flat vector: solid shapes, no outlines, no gradients, no shadows inside the drawing, no 3D, no texture.
- Geometric and calm, matching the square brand surfaces: simple shapes, few details, generous empty space.
- Palette only: `--emerald`, `--electric`, `--mint`, `--mint-grey`, `--white`, plus `--grey-light` for ground lines. At most 3 colours plus white per drawing. Electric only on emerald or as a filled shape, as everywhere else.
- People are abstract and faceless (no eyes, no mouth), with a mix of genders, ages and body types. Shop-floor scenes show safety gear (helmet, vest). No real people, no recognisable Škoda cars, plants or logos inside the drawing; the wordmark stays in the header and footer.
- The mascot duck: flat, emerald body or electric body on emerald, no outline, no face beyond one dot eye. It never talks and never appears in lessons.

**Files and licence**
- SVG only, in `src/web/public/illustrations/`, named after the place (`login-hero.svg`, `level-passed.svg`, `empty-journeys.svg`). Under 30 kB each, with `viewBox` and no embedded bitmaps or fonts.
- Recolour every drawing to the tokens above before committing, so no other hex values come in.
- Decorative illustrations get `alt=""`. If a drawing carries meaning, put that meaning in the text next to it.
- Allowed sources: self-made (Figma, Inkscape); [unDraw](https://undraw.co/license) (free in our app without attribution; its licence forbids redistributing them as a pack and using them for AI training); an AI image tool only if its terms allow commercial use. Note the source of every file in the README.
- Under `prefers-reduced-motion`, illustrations do not animate. Otherwise they may fade in (≤ 300 ms), nothing more.
- Synthetic mock content only. No real Škoda or personal data (hackathon rule).

---

## 8. Implementation

- The stack is plain CSS. All tokens live in **one** block at the top of `src/web/src/theme.css`, named exactly as in section 4. Other CSS files use `var(--…)` only.
- Check: `grep -n '#[0-9a-fA-F]\{3,6\}' src/web --include=*.css --include=*.tsx` finds hex values only in that token block.
- Every screen is checked at 375 px and on desktop, in EN and CS, with the keyboard (focus visible on light and dark).

---

## 9. Do / Don't

**Do**
- Pair every icon with an electric circle.
- Keep illustrations to the moments in 7.1: welcome, level intro and passed, empty states.
- Put the single most important statement of a screen in a claim band.
- Use the bold + regular stacked header on every page.
- Keep cards and bands square; make buttons pills and fields 4 px.
- Show every state with an icon or text as well as colour.
- Test every screen in Czech and English and at 375 px width.

**Don't**
- Use electric green as text, a thin line, a border or a focus ring on white.
- Introduce gradients, glassmorphism, neon glows or rounded cards.
- Use the signal colours (red, warning, yellow, orange, cyan) decoratively.
- Use more than one claim band or more than one primary button per screen.
- Mix in other greens (framework green scales, #00FF…).
- Load fonts from a CDN, or commit the Flow package or SKODA Next font files.
- Put illustrations inside lessons, quizzes or forms, or give people faces, real names or Škoda logos.

---

## 10. HR Operations Cockpit (Warm Editorial Operations — Škoda Edition)

Scoped strictly to `.hr-cockpit` (and its overlay portals `.hr-drawer-portal`, `.hr-burst-layer`). Sections 1–9 remain the source of truth for Leader, Manager, Admin, Login, and SVG illustrations.

### 10.0 Why HR has its own section

HR works in this screen for hours, scanning tables of 40+ leaders. The dark-emerald, big-card game look from sections 1–9 is right for leaders but tiring for dense data, so HR gets a calmer light workspace: warm neutral canvas, hairline cards, monospace figures. It keeps the brand anchors (emerald for actions and focus, electric green only on emerald) so it still reads as the same product. Everything below applies **only inside `.hr-cockpit`**; the leader, manager, admin and login screens stay on sections 1–9. Fonts are self-hosted from pinned `@fontsource` packages (section 3 rule: no CDN still holds).

### 10.1 Character & Intent

The HR Operations Cockpit is a daily working surface for Škoda HR Business Partners overseeing cohorts of new leaders. Rather than a marketing landing screen or a stacked single-column receipt, it pairs **warm editorial calm** (linen-warm canvas, crisp white hairline cards, generous whitespace, editorial serif titles) with **Škoda emerald authority** (`#0E3A2F`) and **tabular monospace precision** for every metric, ratio, and date.

### 10.2 Scoped Colour Tokens (`.hr-cockpit`)

All values are measured against WCAG 2.2 AA (`>= 4.5:1` for body text, `>= 3:1` for UI boundaries).

| Token | Hex / Value | Role | Measured Contrast |
|---|---|---|---|
| `--hr-canvas` | `#F8F7F4` | Page canvas & sidebar ground (warm editorial off-white) | — |
| `--hr-surface` | `#FFFFFF` | Elevated cards, table surface, slide-over drawer | — |
| `--hr-recess` | `#F2F0EB` | Table headers, segmented tracks, recessed summaries, inputs | — |
| `--hr-hover` | `#F6F5F1` | Subtle row / surface hover state | — |
| `--hr-border` | `#E6E4DF` | Default 1 px hairline divider & card boundary | — |
| `--hr-border-strong` | `#D5D2CA` | Emphasised / hover border and form outlines | — |
| `--hr-ink` | `#18181B` | Primary charcoal ink | `17.7:1` on white · `16.5:1` on canvas |
| `--hr-ink-secondary` | `#575651` | Secondary muted stone ink (labels, table metadata) | `7.4:1` on white · `6.9:1` on canvas · `6.5:1` on recess |
| `--hr-ink-tertiary` | `#6B6A65` | Captions, placeholders, subtle helper text | `5.4:1` on white · `5.1:1` on canvas |
| `--hr-emerald` | `#0E3A2F` | Signature Škoda Emerald — primary CTAs, active nav pill, progress fills, focus ring | `12.6:1` on white · `11.8:1` on canvas |
| `--hr-emerald-hover` | `#145344` | Primary button hover fill | `8.9:1` with white text |
| `--hr-emerald-tint` | `rgba(14, 58, 47, 0.06)` | Cursor radial spotlight & subtle selected row fill | — |
| `--hr-electric` | `#78FAAE` | Micro-accent **strictly on `#0E3A2F` dark emerald surfaces only** | `9.7:1` on `#0E3A2F` · **Never on light** |

#### Semantic Status Pills (text + icon/dot, never colour alone)

| Status | Background | Text | Border | Contrast |
|---|---|---|---|---|
| Success / Finished | `#E8F5EE` | `#0E3A2F` | `#B7DFC8` | `11.3:1` |
| Warning / Needs Nudge | `#FEF3C7` | `#92400E` | `#F6D88C` | `6.4:1` |
| Alert / Attention | `#FEE2E2` | `#991B1B` | `#F5B8B8` | `6.8:1` |
| Neutral / Active | `#EFECE6` | `#44403C` | `#DDD8CE` | `8.7:1` |

### 10.3 Offline Self-Hosted Typography & Strict 6-Step Scale

Bundled locally from pinned `@fontsource/*` packages (zero CDN requests):

- `--hr-font-sans`: `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` — UI copy, labels, navigation, tables
- `--hr-font-serif`: `'Instrument Serif', Georgia, serif` — Hero editorial heading ONLY (one focal display moment)
- `--hr-font-mono`: `'JetBrains Mono', ui-monospace, monospace` — All KPI figures, percentages, ratios, counts, dates (`font-variant-numeric: tabular-nums`)

| Step | Size / Line-Height | Weight | Tracking | Role |
|---|---|---|---|---|
| Hero | `32px / 38px` | `400` (`Instrument Serif`) | `-0.015em` | Editorial page title |
| KPI Figure | `28px / 32px` | `600` (`JetBrains Mono`) | `-0.02em` | Headline cohort metrics |
| Section Heading | `18px / 24px` | `600` (`Plus Jakarta Sans`) | `-0.01em` | Section headers |
| Card Title | `15px / 22px` | `600` (`Plus Jakarta Sans`) | `0` | Panel & card titles |
| Body / Table Cell | `14px / 20px` | `400` / `500` (`Plus Jakarta Sans`) | `0` | Paragraphs, table cells, controls |
| Eyebrow / Badge / Caption | `12px / 16px` | `500` / `600` | `0.02em–0.04em` | Table headers, pills, timestamps, eyebrows |

### 10.4 Spatial Rhythm & Layout Architecture

- **8pt spatial scale:** Strictly `4 / 8 / 12 / 16 / 20 / 24 / 32 / 48px`.
- **Workspace chrome:** Collapsible `240px` expanded / `68px` collapsed sidebar on the same warm canvas ground (`1px` right hairline divider), `64px` sticky single-row top utility bar (never stacking taller than `64px` on mobile), `max-width: 1440px` fluid content frame, 12-column CSS grid with `24px` gutters.
- **Cards:** Uniform `20–24px` internal padding, `10px` radius, hairline `1px solid var(--hr-border)` border, whisper elevation. **Zero card-in-card nesting.**
- **Touch targets:** `>= 44×44px` on mobile / coarse pointers for all interactive controls.

### 10.5 Motion & Tactile Feedback

- **GPU-composited properties only:** `transform` and `opacity` (never animate `width`, `height`, `top`, `left`, or `margin`).
- **Spring curve:** `--hr-ease-spring: cubic-bezier(0.22, 1, 0.36, 1)`.
- **Micro-interactions:** `40ms` staggered mount reveal (`8px` Y-translate + fade), `-1px` hover lift on interactive cards, `scale(0.98)` tactile press on buttons, cursor-tracking radial emerald spotlight (`rgba(14, 58, 47, 0.06)` via `requestAnimationFrame`), gliding sidebar active indicator pill, subtle `7%` opacity ambient dot-grid canvas, and a zero-CLS 8-particle emerald burst (`~420ms`) on positive HR actions (sending a reminder, saving a leader profile).
- **Reduced motion:** Full `@media (prefers-reduced-motion: reduce)` parity — instant final states, zero travel, zero particle bursts, static progress fills.

### 10.6 HR Cockpit Anti-Patterns (Forbidden)

- Never place electric green (`#78FAAE`) as text, borders, underlines, or focus rings on light surfaces (`1.3:1` contrast).
- Never nest cards inside cards.
- Never use `float: right` for list counters or badges — use CSS Grid (`minmax(0, 1fr) auto`).
- Never left-align numeric table columns (`Missions done`, `Levels passed`, `Open meetings`) — always right-align with `tabular-nums`.
- Never let metric pills in 3-column Content Quality cards wrap awkwardly onto a second line at `1024px` or `1440px`.
- Never allow the mobile top bar to stack over `64px` or leak cohort-wide panels (`MissingTopicsPanel`) onto individual leader detail drawers.
- Never encode status with colour alone (every state carries a text badge and/or icon).

