# Biome — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, Playnite 10.45+) in the style of the **Terraria 1.4.4 main menu** and its menu screens (character and world select, character creation). Dark only: the window is the title screen's night sky. Translucent blue panels with 2px black edges, white text, menu words that go from white at 60% to gold, the gold edge of a hovered menu button, inventory-slot covers and pixel-art icons. Kept minimal: no textures, no parallax, no ornaments.

**Unofficial fan theme.** Not affiliated with or endorsed by Re-Logic. No Re-Logic logos, icons, fonts, textures or game files are included (see `info/NOTICE-Biome.txt`). The tree mark is hand-drawn (`art/mark.svg`).

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md).

## Tokens

Type: 12 / 14 / 16 / 22 / 35. New vocabulary entries added for this theme: `TextOutlineBrush`, `OutlinedTextTemplate` (`scripts/data/theme-keys.json`).

**Bordered text.** The game draws menu words four times in black, 2px off, then once on top (`Utils.DrawBorderString`). `OutlinedTextTemplate` (Common.xaml) does the same for a `ContentControl` (1.5px at Playnite's sizes); the game title repeats `PART_TextDisplayName` as four black copies bound to its `Text`. Used for the Play label, section headings and the game title only (view switches are icons only per repo rule).

*(Full token-to-key mapping: see `src/Constants.template.xaml`)*

## Component spacing (`src/Common.xaml`)

Pixel icons are drawn aliased (`IconTemplate`) and only at 24px or 12px (whole or half scale) so pixels stay square; menu PNGs are 48px shown at 24.

*(Control padding and dimensions: see `src/Common.xaml`)*

## Shell

| File | What it draws |
|------|---------------|
| `Views/MainWindow.xaml`, `Views/Library.xaml` | Night sky: window color at the top, `ContentBackgroundBrush` rising from the bottom (masked, cached) hosted on the window behind all content. Library: game art only while Playnite's window background setting is on, at full strength with Playnite's own darken and blur (repo rule "Window background"); top bar, side panels and game pages see-through then. The library layer has no fill. |
| `Views/TopPanel.xaml` | The title screen: 64px, no fill. Search bar panel at the left; icon view switches in the middle (idle white 60%, hover/current gold), grouping/sort/random glyphs beside them, Playnite's two separators as plain gaps; filters, notifications (Hardcore red badge), a 200x40 hotbar-slot progress capsule on the right (swapping pixel checker, n/m, 4px XP foot, square cancel key); 150px clear for caption buttons. 48px when the sidebar is at the top. |
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px compact rail with transparent background (showing the window's night sky gradient) and a 2px black edge; tree mark in a 44x64 cell, 44x40 items; items are 36px hotbar slots (hover: panel + black edge; current: hover blue + gold edge). Top/bottom: a 64px strip, views as outlined words. Main menu mark: `LocalBiomeMenuMarkTemplate`, a pixel tree; hover swells the canopy in three discrete steps (the foreground turns gold), open drops a gold pixel star into the canopy in stepped falls (1.8s loop) until the menu closes. |
| `CustomControls/TopPanelItem.xaml` | No plate; muted, gold on hover or toggled. |
| `DerivedStyles/MainWindowStyle.xaml` | 44x32 caption buttons, 24px pixel glyphs, hover panel with gold edge, red close; black window edge; caption height 64. |

**Settings chrome.** The title screen as a 44px band: night-sky window color with the horizon blue rising to the bottom edge, ten pixel stars, the title in the character-select "Select Player" panel (blue plate, 2px black edge, 6px corners, Patrick Hand), closed by the separator blue over a 2px black line; 38x32 caption buttons. Section list (`DefaultControls/TreeView.xaml`): 30px rows, body font, no outline text; hover = panel blue with a black edge and a half-lit stepped pixel cursor, selected = lighter blue with the gold edge, gold word and the cursor at full strength; children under a 2px separator line; width 256 (Settings), 280 (Add-ons).

## Game page

Follows the shared skeleton. Differences: the page sits on the list panel blue; the name is outlined (35px heading font, `FontSizeLargest`); Play is the title panel blue with the gold edge and an outlined gold label; Options and edit are 48px square menu buttons; section titles are outlined bold words over a 2px separator rule; the metadata pane is a menu panel (blue at 70%, 2px black edge, 6px corners) with 1px separator rules between groups (12px around rules, 6px around fields, caption column 128px in the details view). The banner fades into the sky color.

**Empty page** (`LocalBiomeEmptyTemplate`, Common.xaml, both views): a floating island under a Terraria night, drawn straight on the page: tree, torch, chest, green slime, moon, the `fx` starfield. Sprites are original, from `art/empty.py` (`src/Images/empty/`, review sheet `art/empty-sheet.png`), shown at 3x NearestNeighbor; the whole scene scales down in narrow panels. Idle: the island bobs, the torch flickers, the slime breathes, a star falls every 11s. Easter eggs: hovering the chest opens it and throws coins, hovering the slime makes it hop with a heart, and after 20s a great eye descends with the green line "You feel an evil presence watching you..." (44s loop; hard-coded English, themes ship no strings). The creatures are a deliberate exception to `docs/themes/empty-states.md` (no mascots), asked for by the owner.

## Components

*(Standard control mapping follows `../AGENTS.md`; see `src/DefaultControls/` and `src/DerivedStyles/`)*

| Playnite file | Drawn as |
|---------------|----------|
| Running game (`RunningIndicatorBrush` = `--rarity-green`) | Terraria's rarity green in pixels. Every surface carries a 0.16 tint, a 2px frame with a dark keyline in the item's own shape (rows square, covers in `CornerRadiusSmall`, the plate in `ControlCornerRadius`; the gold bar and blue selection stay under it), a chain of 6px pixel blocks as the foot line and the buff cross as the mark. **Launching (1.5s loop, 0.95s travel):** a hard block of pixels (`RunningScanBand`: a 6px cell mask under a short-tailed band, so the sweep steps like a bar of blocks) crosses rows and the plate and rises from the foot of a cover, the chain fills in step, and as the block lands the cross flares and pings an expanding copy. The plate is solid green under a `ScrimBrush` layer held at 0.5. **Running:** chain full, frame breathes 0.72 to 1 and the cross idles with a faint ping every 3.2s; the plate's scrim breathes 0.22 to 0.42 (black label on green: 6.0:1 launching, 7.1:1 running at worst). **Hover on RUNNING:** the label turns to Cancel and a 0.3 scrim fades in; the gold hover plate and glint are off while launching or running, and the hover binding is `Self`. |
| Menus (`ContextMenu.xaml`, `Menu.xaml`, `ComboBox.xaml`, `ComboBoxList.xaml`, `FilterSelectionBox.xaml`) | Terraria UIPanel (`LocalUIPanelTemplate`: navy + panel blue, inner light-blue rim, 2px black edge, 6px corners), 30px rows with 20px inventory-slot icon wells, hover blue + 2px gold edge plate with stepped pixel cursor, 6px gold pip + 2px rule group breaks, hotbar-slot key badges, Hardcore crimson Exit plate with white text, gold-rimmed checked slot. |

## Deviations

- **No textures.** The game's 9-slice panel, slot and scroll bar textures become flat fills with a 2px edge and 6px corners.
- **Menu word scaling.** The game grows a hovered word from 0.8 to 1.0; here words keep their size so the bar does not shift.
- **Fonts.** Andy Bold is not bundled; Segoe UI Black / Segoe UI stand in. Playnite also applies the user's font setting over `FontFamily`.
- **Sky.** The animated parallax sky is a static night gradient.
- **Outline** is drawn with offset copies, so very long names cost five text layouts; used only for short headline text.

## Not verified yet

Nothing has been seen running in Playnite yet (built and statically checked in a cloud session). To check on Windows: everything in the shared first-run list, plus the outline alignment at 100%/150% DPI, Andy fallback, the pixel icons' crispness at non-100% DPI, and the sky gradient behind the details view.

## Preview and screenshots

Screenshots in `art/` (`screenshot-details.png` and `screenshot-settings.png`) are rendered from `art/preview-details.html` and `art/preview-settings.html` via `take-screenshots.ps1`.

## Regenerating art

From the repo root, `.\scripts\render-icons.ps1 -Extension biome` refreshes the Pixelarticons geometries in `src/Media.xaml` and the token-colored menu images in `src/Images/Pixel/` using `icons.json`. `python art/empty.py` redraws the empty page's sprites (`art/fx.py` the effect masks). The original tree lives in `art/mark.svg` (add-on tile source) and `IconMainMenu` in `src/Media.xaml`.
