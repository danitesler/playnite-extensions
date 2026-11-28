# Mann Co — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0) inspired by the interface of **Team Fortress 2**: dark brown pages, tan paper plates for whatever you press or select, rust on hover, a thin RED and BLU rule under the top bar. Square-ish corners (2px), flat fills, bold Trebuchet headings, no gradients except the banner fade.

**Unofficial fan theme.** No Valve assets: the mark, every icon and the screenshots' mock game are original. The game's fonts (TF2 Build, TF2 Secondary) are proprietary and not shipped; the theme uses Verdana and Trebuchet MS, which Valve's own scheme lists as fallbacks. Team Fortress, TF2, RED, BLU and Mann Co. are trademarks of Valve Corporation (`info/NOTICE-MannCo.txt`).

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Full list, values and gaps: **`RESEARCH.md`**. Summary:

| What | Where |
|------|-------|
| Palette, borders, fonts | Default TF2 HUD `resource/clientscheme.res` (mirror: Hypnootize/TF2-Default-HUD; TanLight, TanDark, TanDarker cross-checked against Jofre-Problem/OGHUD) |
| Main menu layout | Default `resource/ui/mainmenuoverride.res` (left column of 250 x 26 buttons, 5px gap, tan plate with dark text, hover swaps the plate) |
| Quality colors | wiki.teamfortress.com Item quality (only Unique gold, for mixed scores) |
| Background browns | CriticalFlaw TF2HUD.Editor `docs/resources/teamfortress.css` (community-measured) |
| RED and BLU | Team Spirit paint values `#B8383B` and `#5885A2` (mannterface `resource/paint_colors.res`), not the HUD scheme's own team colors, which read muddy next to the browns |
| Icons, add-on tile | Original: `src/Media.xaml` on a 24 grid, `art/mark.svg` (a supply crate seen from the front) |

Not found in any source: exact pixel colors and corner radii of the main menu bitmaps, the tan-versus-dark fill of the tooltip, and the look of the tabs in the options dialog. Those are design calls here.

## Tokens (`src/tokens.css`)

Tokens keep the scheme's names (`tan-light` = TanLight, `tan-dark` = TanDark, `tan-darker` = TanDarker, `rust` = TFOrange, `red-solid` = RedSolid, `gray` = Gray).

| Token | Key | Used for |
|-------|-----|----------|
| `brown-darkest` | `WindowBackgourndBrush`, `GameOverviewBackgroundBrush` | Page |
| `brown-dark` | `ShellBackgroundBrush`, `TopPanelBackgroundBrush`, `PopupBackgroundBrush`, `NormalBrushDark` | Rail, top bar, menus, header strips |
| `brown-mid` | `NormalBrush`, `PropertyItemBackgroundBrush`, `PanelSeparatorBrush` | Control fill, chips |
| `brown-lighter` | `ExpanderBackgroundBrush`, `BackgroundToneColor` | Cards and the metadata pane |
| `tan-light` | `TextBrush`, `SelectedBrush`, `ListItemSelectedBrush`, `MenuItemHoverBrush`, `ButtonPressedBackgroundBrush`, `TooltipBackgroundBrush`, `FocusBrush` | Text, paper plates (current item, selected row, lit menu row, pressed button, tooltip) |
| `tan-darker` | `TextBrushDark`, `SelectedForegroundBrush`, `TooltipForegroundBrush`, `ButtonBorderBrush` | Ink on paper, button edge |
| `tan-dark` | `ButtonBackgroundBrush`, `NormalBorderBrush`, `InputBorderBrush`, `PopupBorderBrush`, `ScrollBarThumbBrush`, `ThumbBrush` | Resting button plate, edges, thumbs |
| `gray` | `TextBrushDarker` | Muted text |
| `rust` | `HoverBrush`, `ButtonHoverBackgroundBrush`, `ListItemHoverBrush`, `ProgressBarForegroundBrush`, `PropertyItemHoverBackgroundBrush` | Hover and fills |
| `orange` | `GlyphBrush`, `HighlightGlyphBrush`, `GridViewItemHoverBorderBrush`, `CheckBoxHoverBorderBrush` | Accent: links, hovered tile outline, hovered check |
| `team-red` | `PrimaryButtonBackgroundBrush`, `TabItemIndicatorBrush`, `TopPanelRuleStartBrush` | Play, current tab tick, left half of the top rule |
| `team-blu` | `TopPanelRuleEndBrush` | Right half of the top rule |
| `rust-bright` | `PrimaryButtonHoverBackgroundBrush`, `SliderHoverForegroundBrush` | Play hover |
| `red-solid` | `DangerBrush` | Close hover, notification badge, plugin items without an icon |
| `red-bright`, `success`, `quality-unique` | `NegativeRatingBrush`, `PositiveRatingBrush`, `MixedRatingBrush` | Score colors |
| `amber` | `WarningBrush`, `DataChangeNotifBrush` | Warnings, unsaved marker |
| `transparent-black`, `black-wash` | `CheckBoxCheckMarkBkBrush`, `InputBackgroundBrush`, `ScrollBarTrackBrush` | S1 CheckButton background; `black-wash` (black at 45%) is derived for entry boxes |
| `slider-track`, `slider-knob` | `SliderTrackBrush`, `SliderThumbBackgroundBrush` | S1 Slider colors |

Palette decisions that differ from the Default meaning of a key (unrestyled Playnite views read them too): `ButtonBackgroundBrush` is TanDark, not a dark fill, so a stray default button still shows tan text on a mid plate; `TextBrushDarker` is the neutral Gray; `GlyphBrush` is the orange, and `TextBrushDark` is ink, which reads on orange as well as on tan.

Radii: `ControlCornerRadius` 2, `CornerRadiusSmall` 1, Large 4, XLarge 6; `CornerRadiusFull` is 9999 and used on no control. Fonts: Verdana body (13px), Trebuchet MS bold for headings, buttons, tabs and captions (`HeadingFontFamily`).

## Component spacing (`src/Common.xaml`)

| Key | Value | Source |
|-----|-------|--------|
| `ButtonPadding` | 14,6 | Main menu button is 26 tall with 14px bold text; 14,6 around 13px text gives 31 |
| `InputPadding` | 8,5 | Entry box about 30 tall |
| `MenuPadding` / `MenuItemPadding` | 3 / 10,6 | Popup edge to row, row of one text line + 12 |
| `ComboBoxDropDownPadding` / `ComboBoxItemPadding` | 3 / 10,6 | Same as menus |
| `ListBoxItemPadding` | 10,6 | Same rhythm |
| `GroupBoxPadding` | 12 | Cards |
| `TooltipPadding` | 10,6 | |
| `IconSize` | 18 | |
| `GameBannerHeight` | 340 | Spacer 180 of 340 on the details view, 80 of 340 on the grid panel |
| `GameDetailsPaneWidth` / `GridDetailsPaneWidth` | 300 / 300 | Metadata pane beside the text (both defined in `Constants.template.xaml`, ThemeModifier edits them) |

## Shell

| File | What it draws |
|------|---------------|
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px compact rail on the left, `ShellBackgroundBrush`, 1px edge. Main menu button: a 32px tan plate (`MainMenuButton`) holding `LocalMannCoMenuMarkTemplate` (Common.xaml, also the top bar button): an ink supply crate (lid, body, two straps) drawn in the plate's Foreground so it turns tan on the rust hover; hover cracks the lid open 14 degrees on its left hinge, open swings the lid up to 60 degrees and a RED over BLU team tab rises out of the crate (BackEase) and bobs until the menu closes. Items 44 x 40 with a 32px square plate and a 16px glyph: empty at rest, rust on hover, tan paper with an ink glyph when current. |
| `Views/TopPanel.xaml`, `CustomControls/TopPanelItem.xaml`, `CustomControls/SearchBox.xaml` | 52px bar on `TopPanelBackgroundBrush` ending in a 3px rule, left half RED and right half BLU (hidden with the "panel separators" setting). 36 x 32 plates: `NormalBrush` at rest, rust on hover, tan with an ink glyph when on. Search box is a black-washed 28px strip. View switches are icons only. 128px kept free on the right for the window buttons. Progress is a 200x29 black-washed capsule at the right (RED/BLU halves trading, tan n/m, 3px rust foot, square cancel key). |
| `DerivedStyles/MainWindowStyle.xaml` | 1px `PopupBorderBrush` frame, 28px caption, three 40 x 28 square buttons (`MainWindowButton`); close lights `DangerBrush`, the others rust. |
| `DerivedStyles/WindowBarButton.xaml` | Dialog caption buttons: Marlett glyphs on a square plate that turns rust. |

**Settings chrome.** `DefaultControls/TreeView.xaml`: the main menu's items, 30px rows with 2px corners in the body face; hover is the rust plate with the RED-over-BLU team tab (4px, at the right edge) at half strength, selected is the tan paper plate with the ink label and the full team tab; children under a 1px tan-dark guide; Settings width 250. `DerivedStyles/StandardWindowStyle.xaml`: 40px band on the dark brown, the title on a tan paper plate (ink, bold Trebuchet), closed by the 3px RED | BLU rule that ends the top bar; `WindowBarButton` keeps Marlett glyphs on a 40x30 plate.

## Game page

Follows the skeleton in `../AGENTS.md`. Details view: 340 banner (`HeroArt`) fading into the page, spacer `x * 180 / 340` (24 when the banner is off), header with a 28px bold title, a RED Play button and the cover on the right with a 2px ink frame, then the left column (Steam screenshots with the 12 s pulsing skeleton, notes, description) and a metadata pane with 300px of usable content on the right. Grid panel: spacer `x * 80 / 340` (40 when off), 20px side padding, two columns like the details view with a `GridDetailsPaneWidth` (280) pane on the right and a 24px gap, captions beside values, close button over the top left. The pane is an `ExpanderBackgroundBrush` card with a 1px edge, 16px side padding, groups separated by a 1px `WindowPanelSeparatorBrush` rule (the first rule is clipped by a `-1` top margin), captions in bold 11px `HeadingFontFamily` at 120px (details) and tags as 2px-radius chips. A caption is a `TextBlock` with `Tag="Caption"`; a trigger in the pane's resources styles it, so no extra keys are defined. The description `HtmlTextView` takes brushes (`TextBrush`, `GlyphBrush`) and reads their `Color` through bindings.

## Components

| Playnite file | Mann Co |
|---------------|---------|
| `DefaultControls/Button`, `ToggleButton`, `RepeatButton`, `DerivedStyles/PlayButton` | Main menu button: tan-dark plate, ink edge, bold Trebuchet; rust hover; tan flash with ink text while pressed. On = tan paper. Play is RED. |
| `DefaultControls/TextBox`, `PasswordBox`, `ComboBox`, `CustomControls/SearchBox` | TF2 text entry: black-washed box, tan-dark edge that turns tan on hover and keyboard focus (`IsKeyboardFocusWithin`). Combo arrow is a solid triangle; popup dark with a tan-dark edge. `LocalTeamRuleFieldTemplate` overlay: a 2px RED/BLU split rule along the bottom (dim at rest, full on hover, 3px on focus) and a tan paper dog-ear that folds down at the top-right on keyboard focus. Editable dropdown now uses `BareTextBox`; value room 30 = 16 arrow + 6 margin + 8 inset. See `docs/themes/fields.md`. |
| `DefaultControls/CheckBox`, `RadioButton` | S1 CheckButton: 18px TransparentBlack box, Yellow edge and check; orange edge on hover. |
| `DefaultControls/Slider`, `CustomControls/SliderEx`, `ProgressBar` | S1 Slider: 6px near-black track, 4px rust fill, grey 10 x 16 knob that gets a tan edge. Progress: black wash with a rust fill. |
| `DefaultControls/ScrollViewer`, `Thumb` | 12px black-wash rail, flat 8px tan-dark thumb, tan when hot. |
| `DefaultControls/Menu`, `ContextMenu`, `CustomControls/GameMenu`, `GameGroupMenu`, `TrayContextMenu` | Menus, submenus (`TopPanelMenu` plain `BasedOn`), ComboBox and multi-select lists wear the TF2 supply-crate panel (`LocalMannCoMenuTemplate`: dark brown, 2px corners, tan-dark rim, 3px RED \| BLU top rule); 30px rows with tan paper plate + sliding 4px RED-over-BLU team tab + bold ink text, 9px RED/BLU-capped rules, bold Trebuchet stamp shortcuts, RedSolid Exit plate, S1 yellow-rimmed check boxes |
| `DefaultControls/ToolTip` | A paper note: tan fill, ink text, 1px ink edge. |
| `DefaultControls/TabControl`, `GroupBox`, `ListBox` | Paper tabs (current = tan with ink text and a 3px RED base, hover = rust); cards on `ExpanderBackgroundBrush`; list rows rust on hover and tan when selected. |
| `DerivedStyles/DetailsViewItemStyle`, `GridViewItemStyle`, `PropertyItemButton`, `HighlightBorder` | Library rows like the server browser (rust hover, tan selected row with ink text); cover tiles get a 3px orange outline on hover and tan when selected; tags are small square chips. |
| Running game (`RunningIndicatorBrush` = `team-blu` 5885a2) | the payload cart on its track: two parallel rail bars (a hard-edged double block, `RunningScan`) cross details rows, list rows, covers and the plate, a tie-marked foot (4px ties) fills behind them and the cart (`RunningIndicatorCartShift`) rolls along its own short track. **Launching:** the bars take 1.15s (1.8s loop) and the cart reaches the end of its track as they land. **Running:** the foot stays full, the frame breathes 0.72 to 1 and the cart idles with a slow 3px roll (3.4s). The plate holds a 0.88 scrim over the plate while launching and breathes 0.55 to 0.68 while running under a light label; hover on RUNNING (button only, `Self`) swaps the label for Cancel, and the idle hover fill is off while launching or running. |

## Deviations

- **Sidebar icons keep Playnite's glyphs.** `SidebarLibraryIcon` and `SidebarStatisticsIcon` are font glyphs Playnite copies; `IconLibrary` and `IconStatistics` are defined for the vocabulary and drawn in the preview rail, not by the live sidebar.
- **Menu icons** (`AddGameIcon`, `PlayIcon`, ...) stay Playnite's glyph font, recolored by `TextBrush`.
- **Fonts**: Verdana and Trebuchet MS stand in for TF2 Build and TF2 Secondary; the originals have no Windows equivalent and are not redistributable. In previews Verdana is drawn with DejaVu Sans and Trebuchet MS with Selawik. Uppercase headings are not possible on a plain `TextBlock`, so labels keep their localized case.
- **No bitmap chrome**: TF2 draws its plates from textured bitmaps with torn paper edges. Plates here are flat fills with a 1px edge, as the repo rules forbid bitmap textures and shadow effects on tiles.

## Previews

`art/preview-details.html` and `art/preview-settings.html` render to 1280x720 (`screenshot-details.png`, `screenshot-settings.png`) per `docs/themes/previews.md`: the details preview draws the 44px rail, the 52px top bar in the order of `Views/TopPanel.xaml` (search, icon-only view switches / group / sort / view settings / filter presets, filter, notifications), the game list on the left and the game page (340 banner, left column, 340px metadata pane); the settings preview is Playnite's Settings window (section tree, page, bottom bar with Save then Cancel) at 920x680 on a dark backdrop. Colors are `var(--token)` from `src/tokens.css`; art placeholders (banner gradient, screenshot thumbnails) use literal colors.

Signature motifs drawn:

1. Tan paper plates for whatever is current or selected (menu plate, current rail item, current view switch, selected list row, selected tree node) with ink text; rust on hover.
2. The 3px RED | BLU rule along the foot of the top bar.
3. Bold Trebuchet captions and headings over Verdana text.
4. Black-washed entry strips with a tan-dark edge and S1 CheckButton boxes (18px, yellow edge and check), 6px slider track with rust fill.
5. Two blocky team forts (RED and BLU) on the banner, original shapes.

Fonts: Verdana is drawn with DejaVu Sans, Trebuchet MS with Selawik (alias added in `scripts/data/fonts.json`). Sample game: Team Fortress 2 as the selected library entry (developer, release date and library are real; play time, score, notes, description, the other list rows, banner and thumbnails are invented sample data). Footer note: unofficial fan theme, no Valve assets. The settings preview shows plain and hover (rust) buttons; Mann Co's only red button is `PlayButton`, which the Settings window does not use.

## Not verified yet

This theme was written in a container without Playnite, so nothing below has run:

- `build-theme.ps1` and loading in Playnite 10.60: every restyled file, the game page with a game that has many fields and one with few, banner height 0 and 600 in ThemeModifier, the collapsing metadata groups, the Steam Screenshots skeleton, the two-column grid panel at narrow widths, the sidebar at each position and an add-on sidebar item.
- `validate-extension.ps1` (default and Package) passes under PowerShell on Linux; the HTML previews are checked with `preview-layout.mjs` and rendered with Chromium, not compared with a live Playnite window.
- Contrast of tan text on the TanDark button plate (about 4:1) and on the rust hover plate.
- That `HighlightGlyphColor` at 55% reads on tan and rust.
