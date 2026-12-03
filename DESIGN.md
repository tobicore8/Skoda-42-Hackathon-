# DESIGN.md — Visual identity for the New Leader Onboarding prototype

Source: `Hackathon_New_leader_onboarding_Intro.pptx` (ŠKODA CI theme, Hackathon 3.–4.12.2026).
Everything below is taken from that deck: theme colours, fonts, shape geometry and recurring components. Where the deck is silent (web interactions, game states), the rule is an extension in the same spirit and is marked **[ext]**.

> **For Claude Code:** treat this file as the source of truth for all UI work. Use only the tokens defined here — no ad-hoc hex values, no extra colours, no rounded corners unless listed. If a component isn't covered, compose it from the existing tokens and components and stay flat, rectangular and green-on-dark / dark-on-light.

---

## 1. Character in one paragraph

Dark emerald surfaces, one electric-green accent, white space and hard rectangular edges. Layouts are calm and grid-based: a bold headline plus a regular subline, then content in square-cornered cards with a soft drop shadow. Icons always sit inside a solid electric-green circle. Highlights are flat green bands with dark bold text. Nothing glossy, no gradients in the UI, no rounded "app-y" pills. It should feel like an automotive brand that is precise but approachable.

---

## 2. Colour

### 2.1 Core palette (≈95 % of all colour on the slides)

| Token | Hex | Role in the deck | Use in the app |
|---|---|---|---|
| `--emerald` | `#0E3A2F` | Dominant colour (≈490 uses): dark cards, headings in cards, icon glyphs, table headers | Primary surface for hero/feature areas, primary text on light, primary buttons |
| `--electric` | `#78FAAE` | Accent (≈115 uses): claim bands, icon circles, titles on dark cards, bullets | Highlights, active/current state, progress fill, icon badges, CTAs on dark |
| `--white` | `#FFFFFF` | Page background, body text on emerald | Page background, text on emerald |
| `--black` | `#000000` | Slide titles, body text on light | Headlines and body text on light backgrounds |
| `--surface` | `#F4F5F5` | Light card fill (accent4 tinted to 20 %) | Default card / list-row background on white |
| `--surface-2` | `#EEF0F0` | Alternate light fill | Table zebra rows, input backgrounds |
| `--mint-grey` | `#E5EBE8` | Greenish light fill | Hover on light cards, subtle section backgrounds |
| `--grey` | `#6F797A` | Secondary text | Meta text, captions, disabled text (≥ 4.5:1 on white only) |
| `--grey-light` | `#CACECF` | Lines, neutral fills | Borders, dividers, locked states |

### 2.2 Secondary palette (defined in the theme, **not used on any slide**)

| Token | Hex | Use only for |
|---|---|---|
| `--red` | `#F15252` | Errors, destructive actions |
| `--yellow` | `#FAEB67` | Warnings, "streak at risk" |
| `--orange` | `#F7B046` | Rewards / rare badges [ext] |
| `--cyan` | `#1ED4DF` | Info, AI-assistant marker [ext] |

These are signal colours. Never use them for large surfaces or decoration.

### 2.3 Contrast rules (WCAG, computed)

| Pair | Ratio | Verdict |
|---|---|---|
| electric on emerald | 9.7:1 | ✅ any size |
| white on emerald | 12.6:1 | ✅ any size |
| emerald on electric | 9.7:1 | ✅ any size |
| emerald on surface | 11.6:1 | ✅ any size |
| grey on white | 4.5:1 | ⚠️ borderline, body text only, not on `--surface` |
| **electric on white** | **1.3:1** | ❌ **never use electric as text or thin lines on light backgrounds** |
| cyan on white | 1.8:1 | ❌ never as text on light |
| red on white | 3.5:1 | ⚠️ large/bold text or icon + label only |

Rule of thumb: **electric green lives on emerald, or as a fill with emerald on top.** On white it appears only as a filled shape (band, circle, progress bar), never as text.

### 2.4 Proportions

Light pages: ~70 % white/surface, ~25 % emerald, ~5 % electric.
Dark pages (hero, level map): ~80 % emerald, ~15 % white text, ~5 % electric.

---

## 3. Typography

**Brand font:** `SKODA Next` (both headings and body — the theme uses it for major and minor fonts).
It is a proprietary corporate font. Use it only if the organisers provide the files; otherwise fall back. Do not download it from unofficial sources.

```css
--font-sans: "SKODA Next", "Inter", "Segoe UI", Arial, sans-serif;
--font-mono: "JetBrains Mono", "Courier New", monospace; /* deck uses Courier New for the repo tree */
```

Inter is the closest freely available match (it is also what the deck falls back to when SKODA Next is missing). The font must cover Czech diacritics (Š, Č, Ř, Ž, ě, ů …) — Inter does.

### Scale (derived from the slides' 11–14 pt body / 28 pt title ratio)

| Token | Size / line height | Weight | Colour | Deck equivalent |
|---|---|---|---|---|
| `display` | 48 / 52 | 400 | electric on emerald | Title slide "Hackathon" / "New Leader…" |
| `h1` | 28 / 34 | 700 | black | Slide title ("New leader gamified onboarding journey") |
| `h1-sub` | 28 / 34 | 400 | black | Subline directly under h1, same size, regular |
| `h2` | 20 / 26 | 700 | emerald (light) / electric (dark) | Card titles on dark cards ("Gamified journey") |
| `h3` | 17 / 22 | 700 | emerald | List-card titles ("Leadership & team") |
| `body` | 16 / 24 | 400 | black (light) / white (dark) | Body text |
| `body-sm` | 14 / 20 | 400 | black / white | Card descriptions |
| `label` | 12 / 16 | 700, uppercase, `letter-spacing: .04em` | electric (dark) / emerald (light) | "WHY IT MATTERS", "YOUR CHALLENGE" |
| `caption` | 12 / 16 | 400 | grey | Footer, meta |
| `quote` | 18 / 26 | 400 italic | emerald | Lightbulb callout line |

Rules:
- Headline pattern is always **bold line + regular line** stacked, same size. Use it for page headers.
- Sentence case everywhere except `label` (uppercase).
- Left-aligned. Centre only inside feature cards (icon + title stacked).
- Czech strings run ~20–30 % longer than English — no fixed-height text containers; let cards grow.

---

## 4. Shape, spacing, depth

- **Corners: square.** 282 rectangles vs. 6 rounded ones in the deck. `--radius: 0`. Exception: icon badges and avatars are perfect circles (`border-radius: 50%`). Buttons may use `--radius-sm: 2px` at most [ext].
- **Shadow:** one soft drop shadow, straight down. `--shadow: 0 2px 4px rgba(0,0,0,.30);` Used on all cards and claim bands. No other elevation levels; on hover use `0 4px 10px rgba(0,0,0,.25)` [ext].
- **Borders:** cards have no border. Dividers use `1px solid var(--grey-light)`.
- **Spacing:** 8 px grid. Card padding 24 px; gap between cards 16–24 px; page margin 48 px desktop / 16 px mobile. Generous top whitespace between header and content (≈ 48 px).
- **Grid:** content laid out in 2 columns (list cards) or 4 columns (feature cards) on desktop; 1 column on mobile.

```css
:root {
  --emerald:#0E3A2F; --electric:#78FAAE; --white:#FFFFFF; --black:#000000;
  --surface:#F4F5F5; --surface-2:#EEF0F0; --mint-grey:#E5EBE8;
  --grey:#6F797A; --grey-light:#CACECF;
  --red:#F15252; --yellow:#FAEB67; --orange:#F7B046; --cyan:#1ED4DF;
  --radius:0; --radius-sm:2px;
  --shadow:0 2px 4px rgba(0,0,0,.30); --shadow-hover:0 4px 10px rgba(0,0,0,.25);
  --space-1:8px; --space-2:16px; --space-3:24px; --space-4:32px; --space-6:48px;
}
```

---

## 5. Components (as they appear in the deck)

### 5.1 Claim band
Full-width flat `--electric` bar, `--shadow`, padding 16/32 px, text `h3`–`h2` bold `--emerald`. Used once per screen for the key statement ("A functional prototype of…", "Missions can draw on these areas:").
In the app: mission goal, level intro, "Golden rule"-style tips. Optional icon badge on the left — then the badge inverts: `--emerald` circle with electric glyph.

### 5.2 Icon badge
Circle, 48 px (list) / 64 px (feature card), fill `--electric`, glyph `--emerald`, 24/32 px, filled or bold-outline style (Material Symbols Rounded "filled" is a close match). Carries `--shadow`. Never use a bare icon without the circle, except the lightbulb in the callout (5.6).

### 5.3 List card (light)
`--surface` background, `--shadow`, square corners, height ~72 px, padding 16/24 px. Icon badge left, then `h3` title in `--emerald` + `body-sm` description in black. Used for topic areas → in the app: mission list items, content-type items, settings rows.

### 5.4 Feature card (dark)
`--emerald` background, `--shadow`, padding 24 px, content centred at top: 64 px icon badge, `h2` title in `--electric`, then left-aligned bullet list in white `body-sm` with **electric bullet dots**. Used in rows of 4. In the app: level cards, journey overview, onboarding pillars.

### 5.5 Info panel (dark, text-heavy)
`--emerald` background, `label` in `--electric` at top ("WHY IT MATTERS"), `h2` white headline, white body text, key phrases **bold**. Icon badge top-right. Used for explanatory blocks → mission briefing, scenario setup.

### 5.6 Callout
No background. Lightbulb icon (emerald, unboxed) + one line of `quote` style (italic, emerald). For tips, reflections, "did you know".

### 5.7 Table / schedule
Header row `--emerald` with white bold text. Rows alternate `--surface` / `--surface-2`, 1 px white gap between rows. First column (time, key) bold `--emerald`. Important rows (START/STOP) in bold. → In the app: leaderboard, agenda, admin content tables.

### 5.8 Score block
Big number `display` size in `--electric` on `--emerald`, `body` label beneath ("main criteria for evaluation"). → XP total, level number, streak count.

### 5.9 Code / repo block
`--emerald` background, monospace, white tree text, comments in `--electric`. Use for any technical/admin view.

### 5.10 Footer
Bottom bar on white: page number (bold) + context line `caption` left, ŠKODA wordmark right. In the app, use the same pattern for the app footer / admin area.

---

## 6. Game layer [ext — built from the tokens above]

| Element | Spec |
|---|---|
| **Level map / journey path** | `--emerald` background. Nodes are icon badges. **Completed** = emerald-filled circle with electric check + 3 px electric ring. **Current** = electric circle, emerald glyph, soft pulse (scale 1 → 1.06, 1.6 s). **Locked** = `--grey-light` circle, grey glyph, no shadow. Path line 4 px: electric for done, `rgba(255,255,255,.2)` dashed for upcoming. |
| **XP / progress bar** | Track `rgba(255,255,255,.15)` on dark or `--grey-light` on light; fill `--electric`; 8 px high, square ends. Label `label` style above. |
| **Badges** | Circle 72 px, `--emerald` fill, electric glyph, electric 3 px ring. Rare badge: `--orange` ring. Unearned: grey outline only. |
| **Streak** | Flame/bolt glyph in electric badge + score-block number. "At risk" uses `--yellow`. |
| **Celebration** | Full-screen `--emerald` overlay, `display` text in electric, confetti in electric/white/mint only. ≤ 1.5 s, skippable. |
| **Mission type tags** | Small `label` chips, square corners, `--mint-grey` bg, emerald text, with the content-type icon (article, video, podcast, quiz, scenario, reflect, module, AI, real-life, discovery). |
| **AI assistant** | Panel uses 5.5 info panel style; assistant avatar = icon badge; optional `--cyan` dot as "AI" marker. |
| **Buttons** | Primary on light: `--emerald` bg, white bold text. Primary on dark: `--electric` bg, emerald bold text. Secondary: 2 px emerald border, emerald text, transparent. Height 44 px, padding 0 24 px, `--radius-sm`. Hover: lighten via `--shadow-hover`, no colour shift. |
| **Focus** | 3 px `--electric` outline + 2 px emerald offset (visible on both light and dark). |

Motion: short and purposeful — 150–250 ms ease-out for UI, unlocks and level-ups up to 600 ms. Respect `prefers-reduced-motion`.

---

## 7. Imagery and logo

- **Wordmark:** use the supplied SVGs (`skoda-wordmark-dark.svg` = black for light backgrounds, `skoda-wordmark-electric.svg` = electric for dark backgrounds), taken unchanged from the deck. Do not redraw, recolour beyond these two variants, stretch or add effects. Height 16–20 px in UI chrome, placed bottom-right (footer) or top-left (app header). Keep clear space ≥ the wordmark's height on all sides.
- **Photography:** the title slide uses a moody, low-key car photo with an emerald/green colour grade. If you use images, keep them dark, desaturated toward green, and overlay text only on the emerald side. Prefer no imagery over generic stock.
- **People:** round avatar crops on `--surface` cards (as in the jury/team slides).
- Use synthetic mock content only. No real Škoda or personal data (hackathon rule).

---

## 8. Tailwind config (if the stack uses Tailwind)

```js
// tailwind.config.js
export default {
  theme: {
    extend: {
      colors: {
        emerald: { DEFAULT: '#0E3A2F' },
        electric: { DEFAULT: '#78FAAE' },
        surface: { DEFAULT: '#F4F5F5', 2: '#EEF0F0', mint: '#E5EBE8' },
        grey: { DEFAULT: '#6F797A', light: '#CACECF' },
        signal: { red: '#F15252', yellow: '#FAEB67', orange: '#F7B046', cyan: '#1ED4DF' },
      },
      fontFamily: {
        sans: ['"SKODA Next"', 'Inter', '"Segoe UI"', 'Arial', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Courier New"', 'monospace'],
      },
      borderRadius: { none: '0', sm: '2px', full: '9999px', DEFAULT: '0' },
      boxShadow: { card: '0 2px 4px rgba(0,0,0,.30)', 'card-hover': '0 4px 10px rgba(0,0,0,.25)' },
    },
  },
};
```

Note: overriding `emerald` replaces Tailwind's built-in emerald scale — intentional, so nobody accidentally uses `emerald-500`.

---

## 9. Do / Don't

**Do**
- Pair every icon with an electric circle.
- Put the single most important statement of a screen in a claim band.
- Use the bold + regular stacked header on every page.
- Keep corners square and shadows soft and downward.
- Test every screen in Czech and English and at 375 px width.

**Don't**
- Use electric green as text or a thin line on white.
- Introduce gradients, glassmorphism, neon glows or rounded pill cards.
- Use the signal colours (red, yellow, orange, cyan) decoratively.
- Use more than one claim band per screen.
- Mix in other greens (Tailwind green/emerald scales, #00FF…).
