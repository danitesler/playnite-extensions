# Updraft — research & sources

## What was asked, and what this is

A theme with the general look of most Sonic games. The first version (pale aqua, orange, lime, pinwheels) missed that and was rejected; this one is built on what the user asked for: **blue first, plus pixelated rings**.

It follows the conventions people associate with the series and the wider 16-bit mascot platformer genre, and draws every shape itself. It uses no sprite, character, emblem, zone art, HUD, logo or font from a game, and no color was sampled from one. The repo's capture-and-measure step was skipped for that reason, so the hues are judged by eye, not measured.

## Conventions and how they are drawn

| Convention | In Updraft |
|------------|------------|
| Royal blue lead color | The page, list, cards and rail are four steps of one blue |
| Gold rings | A 12x12 pixel ring drawn for this theme: menu button, Play, progress, empty page, and rows of five on the banner and title band |
| Red and white | Play: a red plate with a white strap; red speed lines on gold plates |
| Checkerboard ground | 8px squares under a green turf line at the foot of the banner, and along the title band |
| Sprite animation | The ring turns through four hard-stepped frames, never a smooth spin |
| Speed | Leaning Exo 2 titles, speed lines behind Play and the selected row |

## Palette and contrast

Ratios computed from `src/tokens.css` (WCAG 2.x). Body text needs 4.5.

| Pair | Ratio | Use |
|------|-------|-----|
| `up-white` on `up-blue` | 7.4 | Body text on the page |
| `up-soft` on `up-blue` | 5.4 | Captions on the page |
| `up-soft` on `up-blue-deep` | 7.2 | Games that are not installed |
| `up-white` on `up-navy` | 14.0 | Text on cards and menus |
| `up-soft` on `up-navy` | 10.1 | Metadata captions |
| `up-gold` on `up-blue` | 4.9 | Links and tabs on the page |
| `up-gold` on `up-navy` | 9.2 | Metadata links |
| `up-navy-deep` on `up-gold` | 11.1 | Selected rows, buttons and menu rows |
| `up-white` on `up-red` | 5.1 | Play |
| `up-navy-deep` on `up-green` | 8.3 | Running game |
| `up-coral` on `up-navy` | 6.2 | Exit, low scores |
| `up-navy-deep` on `up-coral` | 7.4 | Highlighted Exit, badges |
| `up-green` on `up-navy` | 6.9 | High scores |
| `up-amber` on `up-navy` | 7.7 | Middling scores |

## Sources

| What | Where |
|------|-------|
| Palette, ring, checkerboard, menu icons, preview landscapes | Drawn for this theme |
| Exo 2 (ExtraBold Italic) | github.com/google/fonts, `ofl/exo2`, SIL OFL 1.1 |
| Rubik (Regular, SemiBold) | github.com/google/fonts, `ofl/rubik`, SIL OFL 1.1 |
| UI icons | Lucide, ISC (`info/LICENSE-lucide.txt`) |
| Behavior wiring (part names, triggers, breakpoints) | This repo's Slipstream theme |
