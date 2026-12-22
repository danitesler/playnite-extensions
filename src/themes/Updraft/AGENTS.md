# Updraft — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0): the general look of classic Sonic-style platformers. Royal blue, gold pixel rings, red and white Play, checkerboard ground. One dark theme, no variant. All art is original; never add game sprites, characters, logos or fonts.

Shared anatomy: **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md). Creative brief (ambition, source DNA, game element map, signature moments, motion language, branding): [`BRIEF.md`](BRIEF.md).

## Tokens

| Token | Key | Used for |
|-------|-----|----------|
| `up-blue` | `WindowBackgourndBrush` | The page |
| `up-navy` | `MainColor`, `ExpanderBackgroundBrush`, `PopupBackgroundColor` | Cards and menus |
| `up-navy-deep` | `ShellBackgroundBrush`, `ButtonBackgroundBrush`, `InputBackgroundBrush`, `SelectedForegroundBrush` | Rail, title band, buttons, fields, text on gold |
| `up-blue-hi` | `NormalBorderBrush`, `InputBorderBrush`, `ProgressBarTrackBrush` | Rims, tracks, light checker squares |
| `up-gold` | `GlyphColor`, `SelectedBrush`, `StripeBrush` | Selection, links, rings |
| `up-gold-deep` | `LocalRingShadeBrush` | Ring shade pixels |
| `up-red` | `PrimaryButtonBackgroundBrush`, `StripeAccentBrush` | Play, speed lines on gold |
| `up-white` | `TextColor`, `StripeAltBrush` | Text, ring glint, Play's strap |
| `up-green` | `RunningIndicatorBrush`, `LocalTurfBrush` | Running game, grass |
| `up-green-hi`, `up-green-deep` | `LocalTurfShineBrush`, `LocalTurfShadeBrush` | Lit and shaded grass pixels |
| `up-coral` | `DangerBrush`, `NegativeRatingBrush` | Exit, count badge, low scores |

Text on gold, green and coral is always `SelectedForegroundBrush` (navy); white fails there. Radii: 4, small 3, large 6. Fonts: Exo 2 ExtraBold Italic (headings, always `FontStyle="Italic"`) and Rubik, both bundled.

## ThemeModifier

ThemeModifier's Edit constants list puts configuration and sizing sections first (`Game page`, `Top bar`, `Spacing`), followed right after by `Colors` (auto-generated from `scripts/data/theme-keys.json` with layout-aware labels, or a `# custom` `src/thememodifier.yaml` in the same order). Colors has one picker per color family (`colorFamilies` in `scripts/data/theme-keys.json`), shown when the theme paints that master opaque. Every other surface of a family (hover, pressed, checked, light/deep steps, title bars, search boxes, chips, tooltips, Local faces and gloss) is the master itself or a translucent `#AARRGGBB` white/black overlay drawn over it, so one picker moves every shade of its zone. Check with `pwsh scripts/theme-color-shades.ps1 -Extension <key>`; `validate-extension.ps1` fails an unreachable surface. Keep `PopupBackgroundBrush`, `TooltipBackgroundBrush`, and light-theme controls opaque, and bind `WindowArtSwatch` / `PageRoot` fade stops to opaque `WindowBackgourndBrush`.

## Component spacing (`src/Common.xaml`)

Slipstream's spacing scale, unchanged, except `GameBannerHeight` 280 and `GroupBoxHeaderFontSize` 17. The bottom 64px of the banner is solid page color under the 32px ground (`LocalGroundTemplate`); the header spacer (`x * 228 / 280` in details, `226` in grid) lines the title up with it.

## Shell

| File | What it draws |
|------|---------------|
| `Common.xaml` | `LocalRing{A,B,C}Geometry` (body, glint, shade), `LocalRingRow*Geometry`, `LocalRingRowTemplate`, `LocalRingSpinTemplate` (turns while visible), `LocalCheckerTemplate`, `LocalUpdraftMenuMarkTemplate`, plus the detail pieces: `LocalRingTemplate` (12px heading ring), `LocalGroundTemplate` (grass over checkerboard), `LocalSkylineTemplate` (two rows of hills), `LocalStudsTemplate` (card corners), `LocalBevelTemplate` (light top edge, dark lip) |
| `Views/Library.xaml` | The skyline, drawn once behind list and page; hidden while game art fills the window. `PageRoot` is transparent and the list is a translucent shade so it shows through both |
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px navy rail, ring menu button, gold current item with a red edge bar, ground at the foot of vertical rails |
| `Views/TopPanel.xaml` | Transparent bar, gold checked buttons, progress capsule with a turning ring |
| `DerivedStyles/StandardWindowStyle.xaml` | Navy title band with a ring, five rings and a checker foot |

## Components

Both game overview files must include a designed empty state using `LOCErrorNoGameSelected`. Keep the details `PART_ScrollViewHost` explicitly `Visibility="Visible"` so the inherited `DetailsScrollViewer` style cannot hide it on a null DataContext. Verify an initially empty selection, selected game -> grid -> details with selection cleared, and selecting a game again. See the theme-development reference's Interactive layer.

`GameDetailsMaxWidth` defaults to 1200 (ThemeModifier `600,3000`) and centers the details view hero header and `DetailsOverviewBody` over the full-width `HeroArt` while keeping every responsive breakpoint active (written by `scripts/game-page-breakpoints.mjs`). `TopPanelItemsPosition` defaults to `Left` (ThemeModifier `Left`, `Center`, `Right`) and aligns the top bar's search box, filter toggle, main toolbar items, and addon buttons together inside `TopPanelMainAndPluginHost` while keeping main menu left (when shown) and update/progress/notifications right.

`GameDetailsPaneWidth` and `GridDetailsPaneWidth` both default to 300px of usable metadata content. Apply them inside horizontal padding and borders so the outer frame can size to content without shrinking the labels and properties. Preserve the exterior column gap and dynamic resizing through ThemeModifier.

Apply the responsive game-page breakpoints in both overview files. Keep metadata at the side when the body fits the preferred pane width, the theme's gap and 400px for content. Below that, use the full width under the content with three metadata columns at 900px+ of usable inner width, two columns at 560–899px, and one below 560px. See the theme-development reference's Responsive game pages section.

Both overview views honour `GameDetailsPanePosition` (ThemeModifier dropdown: Left, Center/Stretch, Right; default Right). Left puts metadata left of screenshots and description; Center and Stretch stretch it full-width above them and hide group dividers so every visible metadata item flows sequentially in 3 / 2 / 1 columns without blank space. On narrow pages Left, Center and Stretch stack metadata first, then screenshots and description. `scripts/game-page-breakpoints.mjs` writes this; never hard-code the pane to one place.

Both overview views honour `GameActionButtonsPosition` (ThemeModifier integer slider `0,3`, snapped in `DefaultControls/Slider.xaml`; `0` = Bottom under title, `1` = Left of title, `2` = Right of title default, `3` = Top above title) via `{prefix}HeroHeaderLayout`, `{prefix}HeroTitleHost`, and `{prefix}HeroActionsHost`. `scripts/game-action-buttons-position.mjs` writes this; never hard-code Play/More/Edit to one side.

| Playnite file | Updraft component |
|---------------|-------------------|
| `DerivedStyles/PlayButton.xaml` | Red plate, white strap, ring turning twice on hover, three white speed lines |
| `DerivedStyles/DetailsViewItemStyle.xaml` | Gold selected plate with speed lines at its left; green frame and three bars while running |
| `DerivedStyles/GridViewItemStyle.xaml` | White hover edge, gold selected edge, white / gold / red dashes at the foot |
| `DefaultControls/Menu.xaml`, `ContextMenu.xaml` | Navy sheet, gold row plate, red speed lines |
| `DefaultControls/TextBox.xaml` | `LocalDashFieldTemplate`: a gold line runs along the foot on focus |

## Previews

`node src/themes/Updraft/art/gen-previews.mjs` (from the repo root) writes both preview pages and `art/mark.svg`; edit the generator, not the HTML. It reads the ring geometry from `src/Common.xaml`. Landscapes and game icons are generated pixel art. Fonts are the bundled ones.

## Deviations

- No capture-and-measure pass (see `RESEARCH.md`): the look is original, not a replica.

## Not verified yet

- The `OpacityMask` tiles (grass, hills): check for seams while scrolling and resizing.
- Never loaded in Playnite: built and linted on Linux. Run `build-theme.ps1 -Extension updraft -Launch` and `tests/wpf/*.ps1` on Windows.
- Look first at: the ring's stepped animation, checkerboard squares at 125% / 175% scaling, title alignment on the banner's page-color strip, and metadata caption alignment (`MetadataAlignmentRegressionTests.ps1`, offsets inherited from Slipstream's fonts).
