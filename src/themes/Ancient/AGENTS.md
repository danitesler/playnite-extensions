# Ancient — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, Playnite 10.45+) after the **Dota 2 main menu** (the dashboard of the Panorama UI, Reborn and later): a near-black slate top bar with uppercase tabs, a black secondary strip under it, bevelled grey buttons, black tick boxes that fill pale teal, and the big green PLAY DOTA button, all over the game's background art. Dark only. Minimal on purpose: no hero renders, no textures, no animated scenes; the marks that make the dashboard recognisable are kept, the rest is flat. Unofficial and standalone: every file it ships lives in this folder, no Valve asset is in it (`info/NOTICE-Ancient.txt`). Resource keys are the shared vocabulary; the game's own names stay in `tokens.css`.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

**Intended layout: the sidebar on the left** (Playnite's default; repo rule): the dashboard's top bar turned into a 44px compact rail. Right mirrors it; top and bottom still draw the game's horizontal bar with uppercase tabs as a fallback.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md).

## Tokens

Type: body `Radiance, Segoe UI`; `HeadingFontFamily` `Reaver, Trajan Pro, Cinzel, Georgia` (tabs, titles, captions). Nothing is bundled; most machines get Segoe UI and Georgia. Sizes 12 / 14 / 16 / 20 / 28. Corners are square (`ControlCornerRadius` 0).

Keys this theme added to `scripts/data/theme-keys.json`: **`BevelLightBrush`**, **`BevelShadowBrush`** (the bevel's edges and the shade over gradient fills), **`SidebarItemSelectedGlowBrush`** (glow behind the current tab), **`BevelTemplate`** (ControlTemplate for a plain `Control`: host `Background` shaded toward the top, lit top/left and dark bottom/right edges).

*(Full token-to-key mapping: see `src/Constants.template.xaml`)*

## Component spacing (`src/Common.xaml`)

*(Control padding and dimensions: see `src/Common.xaml`)*

## Shell

| File | Behavior |
|------|----------|
| `Views/Sidebar.xaml` | **Left (intended):** a 44px compact rail in the top bar's slate, shaded darker toward the window edge, paired rule on the library side; home button at the top, the paired separator under it, then the items. **Right:** mirrored. **Top (fallback):** the top bar, 64px, slate shaded darker at the top, paired rule under it (black then faint light); home button (`MainMenuButton`, keystone glyph in the gear grey, lighter on hover), the game's paired vertical separator, then the tabs; 146px clear for caption buttons. **Bottom:** strip. Main menu mark: `LocalAncientMenuMarkTemplate`, an obelisk with a levitating capstone and a relic gem; hover floats the capstone up 2px and lights the gem, open lights the obelisk runes and pulses the gem until the menu closes. |
| `CustomControls/SidebarItem.xaml` | **Rails (intended):** icon only, 44x40 with 16px glyphs, muted at rest, white on hover, white over the blue glow when current; title as tooltip. **Top/bottom (fallback):** title only, uppercase via `StringToUpperCaseConverter`, title font 18px semibold, min 140px wide, 24px either side; muted at rest, white on hover, white over a radial `#3382ff` glow when current. No dividers or underline, like the game. |
| `Views/TopPanel.xaml` | The black secondary strip, 52px, fading from full to 40% at the right; view, group, sort and filter icons at the left in the muted grey (white on hover and when on, a faint teal-grey glow behind toggled ones); notifications and a 350px search box at the right. Keeps 146px clear for the caption buttons when it is the topmost bar (the intended left-rail layout). Progress is a 200x36 slate capsule at the right (pulsing Animus triangle, heading n/m, 2px foot line, square cancel key). |
| `Views/Library.xaml` | Game art behind the top bar and the views only while Playnite's "Use game background image as window background" is on, at full strength: Playnite's darken and blur are the only treatment (no theme scrim, tint or mask). The top bar, side panels and game pages go see-through then; the banner collapses (repo rule "Window background"). |
| `DerivedStyles/MainWindowStyle.xaml` | Caption buttons 46x40 in the gear grey, centred on the 52px strip (12px from the top in the top-bar fallback), red close hover. |
| `Views/FilterPanelView.xaml`, `ExplorerPanel.xaml` | Playnite's panels on the chat-panel slate so they read over the art. |
| `DefaultControls/TreeView.xaml` | The Settings and Add-ons section list as the dashboard's tab list laid vertically: 260px (Settings) / 280px (Add-ons) wide, 30px full-width plate rows in the body face. Hover: a veil plate, white label, the blue bar at 50%. Selected: the bevelled slate plate under the blue nav wash, white label, a full 3px blue bar. Children under a 1px guide, caret expanders (blue when open). |
| `DerivedStyles/StandardWindowStyle.xaml`, `WindowBarButton.xaml` | Dialog title band, 44px: slate shaded toward the top, keystone mark before the title in small caps, the keystone outline ghosted into the right end at 7%, the game's paired rule (black over faint light) with a 220px blue glow segment lit under the title. Caption buttons 46x44. |

## Game page

Follows the shared skeleton, generated by `art/gen-overviews.mjs` (edit it, then rerun; the two views stay identical in their pane). Details view: 150px of art above the title, title in the title font at `FontSizeLargest` (42px) white small caps with no rule under it, PLAY 220x48 under it beside the icon-only 48x48 More and Edit bevels (tooltips). The metadata pane draws no card: transparent with no edge, fields flush with the Game details caption; groups split by 1px dark lines, captions beside values (112px). Grid panel: transparent like the details view with the same banner scrim and gradient transition, 1px edge on the grid side, title at `FontSizeLargest`, PLAY 44px tall, captions beside values, close button in the gear grey.

## Components

Standard control mapping follows `../AGENTS.md`; see `src/DefaultControls/` and `src/DerivedStyles/`. The interactive layer is measured from the game's Panorama CSS (`RESEARCH.md` -> Motion):

| Playnite file | Game component |
|---------------|----------------|
| `Menu`, `ContextMenu`, `ComboBox`, `CustomControls/ComboBoxList`, `FilterSelectionBox` (menus) | every menu and dropdown list is the dashboard's DropDownMenu (`LocalDropDownMenuPanelTemplate`; `TopPanelMenu` plain `BasedOn`): the `#3d4448` slate sinking to a darker foot inside a 1px black edge, the blue nav glow as a 2px line along the top fading right; 30px rows edge to edge, highlight = the `#585e62` fill with the blue wash from the left and a 3px blue bar opening from its centre (0.15s in, 0.2s out), the paired rule (black over faint light) as group break, pale teal shortcuts, the line chevron for submenus, the teal tick box on checked and chosen rows, Exit on the GC red fill (docs/themes/menus.md) |
| `PlayButton` | PLAY DOTA: hover (0.2s ease-in-out both ways) lifts the light green from the bottom, thins the shade and raises the box-shadow glow (`GlowFrameTemplate`, green) 0 to 0.3 (hover only; no resting glow); pressed is its own deep-green layer with a 1px label nudge |
| `GridViewItemStyle` | hero card: selected = static 2px frame and the blue glow; hover (0.3s) lifts the veil, fades a 1px light edge in and blooms the blue nav glow around the card |
| `GridViewItemTemplate` (+ `GridTileButton`) | cover hover controls as ButtonBevel squares (40px, `BevelTemplate`, line glyphs `IconPlay` / `IconInfo` / `IconDownload`); the cover zooms 1 to 1.03 (clipped), a 55% shade fades in, the buttons rise 10px and scale 0.9 to 1, Info 60ms later; hover fills the plate (0.08s) and lights the glyph (0.2s); Play in the PLAY greens |
| Empty game page (`EmptyGameTemplate` in `Common.xaml`, placed by `art/gen-overviews.mjs`) | content hidden; the keystone scene (340x250): the outline floats over a breathing blue glow, two dashed rune rings sway against each other, a ghost keystone spreads and fades, three motes rise, and the game's SearchingAnimation (white outline fading in and out over the muted one, 2s) stays on the mark; `LOCErrorNoGameSelected` in the title face below. Named transforms from `ControlTemplate.Triggers`; stops with the page |
| Running game (`RunningIndicatorBrush` = `win` `#88ff88`, the friends list's "in game" green) | the Dota menu's forward arrow in the "in game" green: a long wake behind a hard head (`RunningScan`, 0.7 of the width) crosses details rows, list rows, covers and the bevelled plate, a ruler foot (1px ticks every 5px) fills behind it, and three chevrons chase to the right as the head lands. **Launching:** the head takes 1.2s (1.8s loop). **Running:** the ruler stays full, the frame breathes 0.72 to 1 and the chevrons chase slowly (3s). The plate keeps its bevel and holds a 0.88 scrim over the green while launching, breathing 0.55 to 0.68 while running under a bright label; hover on RUNNING (button only, `Self`) swaps the label for Cancel, and the lift and bloom are off while launching or running. |

## Effects (`src/Images/fx`, `art/fx.py`)

| Sprite | Size | Used by |
|--------|------|---------|
| `glow-frame.png` | 128, 9-slice 44 / 40 / 44, white mask | `GlowFrameTemplate` (`Common.xaml`): PLAY hover glow (green) and the cover hover glow (`SidebarItemSelectedGlowBrush`). The host sits at Margin -32; the visible bloom is about 24px. Rerun `python art/fx.py`; review sheet `art/fx-sheet.png` |

## Deviations

- **Uppercase:** WPF has no text-transform. Tabs and string button labels go through `StringToUpperCaseConverter`; LOC captions and data-bound text use `Typography.Capitals="AllSmallCaps"`, which shows them as typed with fonts that lack small caps (Georgia, Segoe UI).
- **The banner fades through plain gradients, not `OpacityMask`**: PLAY, the top bar items and the cover hover animate over them, and masked art repainted in part left dark seams on scaled displays. Two stacked ramps end fully in the page brush at the bottom (from 0.4 and 0.68) and the side vignette is full strength where the banner meets the game list, so neither edge shows.
- **Regular-weight metadata captions** (`LocalMetaCaptionTextBlock`): Georgia draws SemiBold as full bold, too heavy for a column of labels; section titles keep `HeadingTextBlock`.
- **Players-in-game badge** (both overviews and grid tiles): near-black plate (`WindowBackgourndBrush`), white count, `TextBrush` suffix. The plugin rollout in `scripts/lib/theme-plugins.mjs` rewrites the overview pills from its own palette, so recheck after rerunning it.
- **Cover hover has no saturation lift or 1.25 pop**: WPF has no saturation, and the pop is too big for a tile; the veil lifts and the cover zooms 3% instead.
- **No letter-spacing, no text glow, no blur, no saturation:** the game's tracked capitals, text-shadow glows, blurred popups and desaturated hero cards are not possible; glows are radial gradient masks on a brush, dimming is a black veil.
- **Not the game's fonts** unless Radiance and Reaver are installed.
- **No textures, no hero renders, no 3D scene:** the top bar image, the PLAY button texture and the dashboard scene are game art; the library shows each game's own background art instead.
- **Focus:** the game has no keyboard focus visual; this theme draws a 1px pale teal outline.
- Playnite templates this theme does not replace (DataGrid, DatePicker, notification panel, add-on views) take the colors only.

## Not verified yet

Screenshots in `art/` (`screenshot-details.png` and `screenshot-settings.png`) are rendered from `art/preview-details.html` and `art/preview-settings.html` via `take-screenshots.ps1`.

Motion, not checked in Playnite yet: PLAY hover, press and leave-while-pressed, the cover hover glow and zoom, the cover buttons (entrance, exit, no leftovers) at 125% and 150%, the empty page in both overviews, the banner's bottom edge and the library art fade against a real game, and ThemeModifier recolour of the glows (they follow `PrimaryButtonBackgroundBrush` and `SidebarItemSelectedGlowBrush`).

First run, most likely to need a fix: the rail glow behind the current item; the uppercase converter and tab glow in the top/bottom fallback; the black strip over the art (Library puts `TopPanel` inside the art grid); caption buttons over the 64px bar; `BevelTemplate` shading at small heights; the checked tick box ring and halo; and every `[eye]` value in `tokens.css`.
