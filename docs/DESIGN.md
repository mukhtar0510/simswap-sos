# Design system

Tokens live in `src/app/globals.css` (Tailwind v4 `@theme`). Use only these.

## Decisions
- **User and job:** someone who thinks their number was taken over, under stress. Each screen has one next step.
- **Character:** calm, exact, accountable. Not an alarmist security dashboard, not a trading terminal.
- **Type:** IBM Plex Sans for everything; IBM Plex Mono for case IDs, references, dates and model IDs. Scale 12 / 14 / 16 / 20 / 28 / 40.
- **Colour:** slate-navy neutral ramp (`ink-*`), one accent (`signal-*`), semantic `danger` (urgent), `warning` (uncertain, needs review), `success` (done).
- **Radius by role:** controls 6px, cards 10px, sheets and dialogs 14px.
- **Icons:** lucide-react only, one stroke weight.
- **Motion:** 150–250ms ease-out on state changes only. Reduced motion is respected globally.

## Signature details
1. **Provenance tags.** Every fact or piece of guidance says where it came from: Reported (by you), Extracted (needs review), Official source, AI suggestion. Colour plus a text label, never colour alone.
2. **Case-file header.** Mono case ID (e.g. `SOS-7F3A`), status, confirmation label and opened date, with the line "This report is based on the information you provided. It does not independently confirm a SIM replacement."

## Not allowed
Gradients, glassmorphism, glows, emoji as icons, sparkles for AI, the generic three-card feature grid, "Supercharge / Unlock" hero copy, fake stats or testimonials, and any wording that claims detection, reversal, securing accounts or guaranteed recovery.

## Accessibility
WCAG AA contrast, visible focus ring (`signal-400`), 44px tap targets, works at 360px wide.
