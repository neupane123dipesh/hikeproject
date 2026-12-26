# TrailAtlas Design System — Field Guide

## Direction
TrailAtlas is a working field guide and expedition notebook for Nepal's trails, not a generic travel dashboard. The interface should feel assembled by people who walk the routes: dense with useful detail, calm, legible, and rooted in print wayfinding. Paper, ruled tables, survey marks, route numbers, hard borders, and condensed headlines carry the identity. Photography is documentary, never decoration.

## Typography
- Display: `Barlow Condensed` (600/700). Uppercase for major headings, section titles, and large numerals. Tight leading, never italic or outlined.
- Body: `Source Sans 3` (400/500/600/700). Comfortable reading sizes, minimum 14px for secondary copy and 15px for interface text.
- Labels and data: `IBM Plex Mono` (400/500/600). Small uppercase with 0.08–0.12em tracking for overlines, coordinates, units, metadata labels, and counts. Never use mono for paragraphs.
- Hero headline: `clamp(3.8rem, 8.8vw, 7.5rem)`, uppercase, line-height `0.88`.
- Page title: `clamp(2.8rem, 6vw, 4.8rem)`, uppercase, line-height `0.9`.
- Section heading: `clamp(2rem, 4vw, 3.4rem)`, uppercase, line-height `0.95`.
- Card title: `1.45–1.9rem`, Barlow Condensed 600, sentence case.
- Body copy: `0.95–1.05rem`, line-height `1.6–1.7`, max 68ch.
- Data labels: `0.7–0.76rem` mono uppercase, minimum 11.2px; never below that.

## Color Tokens
### Light (survey paper)
- `--paper`: `#f4f1e7` (page background)
- `--paper-2`: `#ece8da` (secondary surface / image placeholder)
- `--surface`: `#fcfaf3` (cards and panels)
- `--ink`: `#172019`
- `--ink-2`: `#2d382f`
- `--muted`: `#5d675d`
- `--line`: `#c9c5b4`
- `--line-strong`: `#979686`
- `--pine`: `#153d30`
- `--pine-deep`: `#0a251c`
- `--pine-soft`: `#dfe8dc`
- `--vermillion`: `#c8492c`
- `--vermillion-dark`: `#a6381f`
- `--ochre`: `#b9781f`
- `--ochre-soft`: `#f0e2c5`
- `--danger`: `#a52d21`
- `--danger-soft`: `#f3ded7`

### Dark (night navigation)
- `--paper`: `#121712`
- `--paper-2`: `#1b231c`
- `--surface`: `#181f19`
- `--ink`: `#eee9da`
- `--muted`: `#a9b0a3`
- `--line`: `#354036`
- `--line-strong`: `#566255`
- `--pine`: `#8dbfa5`
- `--pine-deep`: `#0a1812`
- `--pine-soft`: `#1d2d24`
- `--vermillion`: `#ee7657`
- `--vermillion-dark`: `#d65f42`
- `--ochre`: `#d6a04a`
- `--danger`: `#f08a79`
- `--danger-soft`: `#3a211d`

### Usage
- Pine is the primary structural/action color. Vermillion is a stamp accent for emphasis, focus, active rules, and rare primary calls to action. Ochre is reserved for ratings/achievement highlights.
- Avoid decorative gradients and colored glows. Gradients are allowed only as functional image scrims for text contrast.
- Never stack multiple accent colors on one component.

## Shape and Surface
- Radius: `0` for cards, panels, images, inputs, buttons, chips, filters, modals, tabs, tables, and avatars. A `2px` radius is the maximum for controls. No pills or circles except small live-status dots and rating stars.
- Borders: `1px solid var(--line)` for structure; `2px solid var(--ink)` or `3px solid var(--pine)` for section/feature emphasis. Rules replace heavy shadows.
- Shadows: none on cards, buttons, forms, and most panels. A single hard offset (`4px 4px 0 var(--ink)`) is allowed only on the hero field-note card. Overlays/sheets may use a functional shadow for depth.
- Surfaces alternate between `--paper`, `--surface`, `--paper-2`, and `--pine-deep` bands. Avoid floating a rounded card inside another rounded card.
- Images: sharp rectangles, full-bleed within their frame, with a flat `--paper-2` fallback using a mountain icon. Never use circular or heavily rounded photos.

## Layout
- Page container: `min(1240px, calc(100% - 48px))`, mobile `calc(100% - 32px)`.
- Rhythm: 8px base; major sections `64–88px` vertical padding on desktop, `44–56px` mobile.
- Use asymmetry deliberately: hero 58/42 split, lead trail card wider than secondary cards, editorial detail header with image above ruled data.
- Every section needs a clear anchor: index number + mono overline, rule, or large condensed heading. Avoid repeating the same three-column card row down a page.
- Header height `72px` desktop / `60px` mobile, sticky, opaque paper, 1px bottom border.
- Grids collapse cleanly at `1040px`, `880px`, `760px`, and `520px`.

## Components
### Buttons
- Rectangular, `min-height: 44px`, padding `12px 20px`, Barlow Condensed 600 or Source Sans 3 700, uppercase optional for primary actions.
- Primary: pine fill, paper text, no shadow. Hover darkens to pine-deep.
- Accent: vermillion fill, white text.
- Outline: transparent/surface fill, 1px `--line-strong`, ink text; hover uses pine border and pine-soft fill.
- Ghost: no border/background; underline or pine-soft hover.
- Small buttons `36–38px`; icon-only buttons square `36–40px`.

### Header
- Flat paper, no blur/glass. Logo mark is a sharp pine square with mountain glyph and condensed uppercase wordmark. Active nav gets a 2px pine underline, not a pill background. Theme toggle and menu buttons square with 1px border.

### Hero
- Split panel inside container: left paper editorial block, right documentary photo, one 1px border around the pair, no rounded corners.
- Overline is a small mono label with a vermillion rule/square, not a pill.
- Headline uppercase condensed with one vermillion word/line accent. Search is a square bordered bar with an attached pine button. Popular links are plain mono/underlined links separated by dots or small square tags.
- Below: solid pine statistics band with four ruled cells and paper text.
- No decorative radial dots/grids, no glow blobs, no floating rounded photo card. One offset field-note card is permitted on the photo.

### Trail cards
- Flat `--surface` card, 1px border, zero radius/shadow. Media on top with square difficulty stamp and square favourite button.
- Body: mono location overline, condensed title, 2-line summary, 3-column ruled spec row (distance/ascent/time), tag list, footer rating + text link.
- Lead variant on home is larger and wider; secondary variants show concise spec data.

### Explore
- Filter sidebar: flat bordered surface, mono section labels, square inputs/selects, square chips with pine active state. Near-me box uses `--paper-2` and a top rule, not a mint gradient.
- Toolbar: ruled bottom border, result count in condensed type, square sort select and segmented view toggle.

### Route detail
- Image is a sharp 21/9 editorial plate with a small mono caption stamp, followed by a paper title block: location overline, badges/tags, huge condensed title, summary, and a ruled rating block on the right.
- Stats are a connected five-column ruled ledger, not floating rounded cards.
- Main content sections use top rules over paper instead of rounded white boxes. Sidebar is a flat bordered field card with pine top rule, square actions, ruled facts list.
- Mobile action bar is a square paper strip with 1px top border.

### Dashboard
- Level banner is solid pine with a square outlined level stamp and ruled progress bar; achievement count sits in a divided right cell, no gradient/glow.
- Stat cards become a single connected four-column ledger strip.
- Badges are flat ruled cards with a square icon box; unlocked state uses pine-soft fill and pine rule.
- Activity and published-trail rows are ruled lists, not nested rounded cards.

### Trek Mode
- Top bar is solid pine-deep with a square timer block; controls are rectangular.
- Map/sections are flat lined panels. Stat tiles form a ruled 4-column strip with plain icons (no colored icon tiles). Progress bars are square-ended, single-color pine/vermillion.
- SOS sheet is a sharp-cornered paper panel with a solid vermillion SOS action. Completion screen is a flat pine-deep plate with ruled stats, not a gradient orb.

### Auth, Profile, Forms
- Auth is an edge-to-edge split: left documentary photo under a pine scrim with large condensed uppercase copy; right paper form column with square inputs and no floating card shadow.
- Profile avatar is a square pine stamp. Summary stats are a ruled 2x2 table.
- Forms use square inputs/selects/textareas, mono field labels, clear focus ring (`2px vermillion` or pine outline), generous vertical spacing.

## Content Voice
- Specific, practical, local. Name real places and concrete details.
- Avoid hype phrases such as "zero doom-scrolling", "mini adventure", "next good story", "drag your friends along", and generic AI slogans.
- Labels should be plain: "Distance", "Elevation gain", "Bucket list", "Trail conditions".
- Buttons state the action: "Start Trek Mode", "Log a hike", "Save trek", "Publish a trail".

## Accessibility
- Body text contrast at least 4.5:1 against its surface; large condensed display text at least 3:1.
- Never place body copy over busy photography without a functional dark scrim.
- Visible focus styles on every interactive control, rectangular and high contrast.
- Minimum touch target 44px; mobile tab bar labels at least 11px.
- Respect `prefers-reduced-motion`; hover transforms limited to 1–2px.
