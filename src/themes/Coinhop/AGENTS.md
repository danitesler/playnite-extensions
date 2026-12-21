# Coinhop — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0), one light variant: a mashup of the Super Mario platformer series. Unofficial, with original art only (`info/NOTICE-Coinhop.txt`). Never add Nintendo characters, sprites, logos or official names to assets or titles.

Shared anatomy: **`../AGENTS.md`**. Loading rules: **`docs/themes/reference.md`**.

## Sources

[`RESEARCH.md`](RESEARCH.md) (captures and colors), [`BRIEF.md`](BRIEF.md) (which surface borrows what).

## Tokens

`src/tokens.css` (`--ch-*`). Token names describe the role in the chrome: `walnut*` is the dark chrome (pipe rail, black bar), `parchment*` the sky and cyan panels, `meadow*` the gold Play block, `sky-*` the purple running state. Fonts: Silkscreen headings (bundled), Segoe UI body.

## Implementation

- Behavioral XAML wiring started from another theme's templates; the visible parts listed in `BRIEF.md` were redrawn. Buttons, checkboxes, fields, sliders, tabs and the settings tree still share their bevel structure with it and differ mainly in color.
- Game overviews are edited directly in `src/Views/` (no generator).
- Scenery and ledge masks come from `art/sprites.py`; UI icons from `art/icons.py`; menu icons from `art/menu-icons.json`.

## Previews

`art/preview-details.html` and `art/preview-settings.html` are hand-written and use sample games.

## Not verified yet

Nothing has run in Playnite (built on Linux). Check live: map route alignment, ledge position across banner heights, coin pop clipping, menu board, contrast of top bar glyphs, and the WPF tests in `tests/wpf/`.
