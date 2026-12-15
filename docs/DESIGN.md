# Design system

Tokens live in `src/app/globals.css` (Tailwind v4 `@theme`). Use only the semantic names below, never raw hex in components. Changing the look means changing a value in `:root`, nothing else.

## Decisions
- **User and job:** someone who thinks their number was taken over, under stress. Each screen has one next step.
- **Character:** calm, exact, accountable. Not an alarmist security dashboard, not a trading terminal.
- **Theme:** light. White page, bluish-black ink and primary buttons, one green accent. `color-scheme: light`.
- **Type:** IBM Plex Sans for everything; IBM Plex Mono for case IDs, references, dates and model IDs. Scale 12 / 14 / 16 / 20 / 28 / 40.
- **Radius by role:** controls 6px, cards 10px, sheets and dialogs 14px.
- **Shadow by role (sparing):** cards `shadow-card`, menus `shadow-menu`, dialogs `shadow-dialog`. Nothing else casts a shadow.
- **Icons:** lucide-react only, one stroke weight (1.75). The brand mark is a SIM-card outline (`components/Brand.tsx`).
- **Motion:** 150-250ms ease-out on state changes only. Reduced motion is respected globally.

## Tokens
Utility names follow Tailwind v4: `--color-surface` gives `bg-surface`, `border-surface`, `text-surface`.

| Token | Value | Use |
|---|---|---|
| `bg` | `#ffffff` | Page background, cards, menus |
| `surface` | `#f7f8fa` | Sidebar, quiet panels |
| `surface-2` | `#f1f3f7` | Hover fill, progress track, counters |
| `border` | `#e4e7ee` | Hairlines, card borders |
| `border-strong` | `#c3c9d6` | Secondary button and tag borders, dashed empty states |
| `control-border` | `#7f8899` | Input borders (3.57:1 on white) |
| `text` | `#0e1626` | Headings and body |
| `text-muted` | `#4a5568` | Secondary text |
| `text-subtle` | `#5f6779` | Placeholders, captions, mono metadata |
| `primary` / `primary-hover` / `on-primary` | `#111a2e` / `#1f2d4d` / `#ffffff` | Primary button |
| `accent` | `#0c7d46` | Focus ring, progress fill, active nav bar, checkmarks, brand mark, text on white and `surface` |
| `accent-strong` | `#0a6a3a` | Links, text on `accent-soft` |
| `accent-soft` / `accent-border` | `#e8f6ee` / `#a9d8bd` | Active nav fill, selected option, info chips |
| `danger` / `danger-soft` / `danger-border` | `#b42318` / `#fdeceb` / `#f1b7b2` | Urgent, destructive, errors |
| `warning` / `warning-soft` / `warning-border` | `#8a5a00` / `#fdf4e3` / `#ecd29a` | Uncertain, needs review |
| `success` / `success-soft` / `success-border` | green family (`accent-strong`, `accent-soft`, `accent-border`) | Done, saved |
| `prov-reported` (+ `-soft`) | `#3d4757` on `#eceff4` | Provenance: Reported |
| `prov-extracted` (+ `-soft`) | `#8a5a00` on `#fdf4e3` | Provenance: Extracted |
| `prov-official` (+ `-soft`) | `#0a6a3a` on `#e8f6ee` | Provenance: Official source |
| `prov-ai` (+ `-soft`) | `#3a4a80` on `#eceffa` | Provenance: AI suggestion |
| `overlay` | ink at 45% | Dialog backdrop |

Green is the only accent. There is no blue.

## Buttons
- **Primary:** `primary` fill, `on-primary` text. One per screen.
- **Secondary:** white, `border-strong` border, `text`.
- **Ghost:** text only, `surface-2` on hover.
- **Danger:** white, `danger` border and text. Destructive actions always ask for confirmation; account deletion needs `DELETE` typed.

## Contrast (WCAG AA, text 4.5:1, UI boundaries 3:1)
`text` on white 18.1; `text-muted` on white 7.5, on `surface-2` 6.8; `text-subtle` on white 5.7, on `surface-2` 5.1; `on-primary` on `primary` 17.3, on `primary-hover` 14.2; `accent` on white 5.2, on `surface` 4.9, on `accent-soft` 4.7; `accent-strong` on `accent-soft` 6.0; `danger` on white 6.6, on `danger-soft` 5.8; `warning` on `warning-soft` 5.4; provenance text on its soft fill 5.4 to 8.1; `control-border` on white 3.57.

## Signature details
1. **Provenance tags.** Every fact or piece of guidance says where it came from: Reported (by you), Extracted (needs review), Official source, AI suggestion. Colour plus an icon plus a text label, never colour alone. AI is a restrained slate-indigo, not a highlight.
2. **Case-file header.** Mono case ID (e.g. `SOS-7F3A`), status, confirmation label and opened date, with the line "This report is based on the information you provided. It does not independently confirm a SIM replacement."

## Depth, glass and motion (restrained)
- **Ambient background:** fixed, decorative wash (green/ink tints at low alpha), masked grid, slow colour orbs and rotating signal rings (`components/AmbientBackground.tsx`). Must stay subtle so text keeps AA contrast.
- **Glass is an accent, never the main surface:** `.glass` / `.glass-strong` for the shell (sidebar, header, mobile nav), hero, dialogs, tabs and quiet panels; content cards use `.surface-card` (white, hairline, layered shadow). `.glass-ink` is the one dark contrast panel.
- **3D:** `components/TiltCard.tsx` tilts cards under the pointer with a soft glare (mouse only, disabled for reduced motion). The landing case-file hero uses a layered CSS 3D stack.
- **2D motion:** `animate-rise` entrance (with short stagger), `progress-fill` shimmer, floating chips, pulsing status dot. 150–300 ms ease-out; all disabled under `prefers-reduced-motion`.
- **Surfaces still use semantic tokens**, one green accent, lucide icons only.

## Not allowed
Purple-to-blue or pink gradients, glass as the main content surface, neon glows, "aurora" blobs behind text, emoji as icons, sparkles for AI, the generic three-card feature grid, "Supercharge / Unlock" hero copy, fake stats or testimonials, and any wording that claims detection, reversal, securing accounts or guaranteed recovery.

## Accessibility
WCAG AA contrast, visible focus ring (`accent`, 2px, 2px offset), 44px tap targets, works at 360px wide. Form errors use `role="alert"` and are tied to fields with `aria-describedby`. Strength hints and status use text, not colour alone.
