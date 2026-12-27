---
version: alpha
name: ReelMax listings
description: Repertory-cinema programme sheet. Film titles and posters carry the identity.
colors:
  primary: "#161410"
  on-primary: "#f3efe6"
  secondary: "#3a342c"
  accent: "#9c2f1a"
  on-accent: "#f3efe6"
  neutral: "#f3efe6"
  surface: "#f3efe6"
  ink: "#161410"
  rule: "#c9c0b2"
  dark-surface: "#12110f"
  dark-ink: "#f4f0e8"
  dark-accent: "#e07a62"
typography:
  display:
    fontFamily: Newsreader
    fontSize: 4.25rem
    fontWeight: 560
    lineHeight: 0.95
    letterSpacing: -0.03em
  title:
    fontFamily: Newsreader
    fontSize: 2.35rem
    fontWeight: 560
    lineHeight: 0.95
  body:
    fontFamily: Newsreader
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.45
  figure:
    fontFamily: IBM Plex Mono
    fontSize: 0.875rem
    fontWeight: 400
    fontFeature: tnum
rounded:
  none: 0px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.none}"
    height: 44px
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.none}"
    height: 44px
---

## Overview

ReelMax is a repertory-cinema listings sheet. The page reads like a printed programme: ruled lines, large film titles, tabular figures for year, runtime and scores, and posters as the only imagery. Mood is a typographic row, not an icon grid.

Light paper is the default. Dark is available through `prefers-color-scheme` and a header toggle. Dark body text is near-white.

## Colors

- **Ink (#161410):** Headlines, body, primary buttons on paper.
- **Paper (#f3efe6):** Default ground.
- **Rule (#c9c0b2):** Hairlines between listings.
- **Ticket red (#9c2f1a):** The only accent. Selected moods, focus, rare emphasis.
- **Dark ink (#f4f0e8) on #12110f:** Dark theme. Secondary text stays near-white, never grey.

## Typography

One text family: Newsreader, self-hosted. IBM Plex Mono is only for figures.

Scale: display 4.25rem, film titles ~2.35rem, body 1.125rem, figures 0.875rem tabular.

Do not mix a second display face into a headline. Do not set body in a geometric sans.

## Layout

Home opens on **Tonight**, a mood word-row, Fine-tune, Find films, then the programme of posters. No eyebrow, no hero subtitle, no empty “lands here” panel.

Home features tonight’s top film with a large poster and a large title. The rest of the programme is a tighter listing. Results, watchlist and for-you use a larger poster column than a thumbnail.

## Elevation & Depth

No shadows, no glow, no glass. Separation is a 1px rule.

## Shapes

Corners are square. Posters are unrounded.

## Motion & Micro-interaction

Motion is purposeful: a short staggered programme reveal, layout animation when the listing changes, a sliding mood underline, poster hover scale ≤1.03, bookmark fill, and a quick route fade. Animate transform and opacity only. Respect `prefers-reduced-motion`: keep opacity, drop movement. No parallax, looping, or bounce.

## Voice & Content Strategy

Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.

Keep functional labels: Sign in, Find films, Fine-tune, Import. Drop mood captions, “Tonight’s pick”, and repeated default summaries.

## Components

- **Mood row:** radio group, 44px, sliding accent underline when selected.
- **Find films:** ink button, one primary action.
- **Feature film:** large poster, large title, match meter, grouped actions.
- **Listing row:** larger poster + title + labelled scores + action row.
- **Theme toggle:** moon/sun icon with an accessible label.
- **Sign in:** quiet bordered action in the header.

## Do's and Don'ts

- Do keep the existing popcorn logo.
- Do keep ranking, APIs and schema untouched.
- Don't use gradients, emoji, gold pills, or Cormorant/Karla.
- Don't invent stats, testimonials or badges.
- Don't restore the empty home form; the programme should show films.
