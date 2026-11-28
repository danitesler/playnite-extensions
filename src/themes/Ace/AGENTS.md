# Ace — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, Playnite 10.60 Default files) in the style of **Counter-Strike 1.6's VGUI menus** and the Steam / GoldSrc olive skin of the same era. One dark variant. Unofficial fan theme: no Valve assets, original pixel icons and mark (`info/NOTICE-Ace.txt`).

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

[`RESEARCH.md`](RESEARCH.md): `ClientScheme.res` values (read from a published copy), HUD color, fonts, border construction. The seven Steam olive values are from memory and flagged unverified there.

## Tokens

Two tones, as the game shipped it: **olive Steam chrome** (frame, rail, top bar, buttons, scroll bars, tabs, dialog title bands) around **black panels with amber text** (lists, inputs, game page, menus). Scheme alpha colors are stored flattened onto the dark map haze.

| Token | Key | Used for |
|-------|-----|----------|
| `--cs-base-text` `#FFB000` | `TextColor`, `GlyphColor`, `FocusBrush`, `SidebarItemSelectedForegroundBrush` | amber text, accent, focus, current sidebar glyph |
| `--cs-dim-text` `#B3AC9F` | `TextColorDarker` | captions, secondary text |
| `--cs-void` `#080906` | `TextColorDark`, `PrimaryButtonForegroundBrush`, `ScrimBrush` | black ink on amber, scrims |
| `--steam-olive` `#4C5844` | `MainColor`, `ButtonBackgroundBrush`, `TopPanelBackgroundBrush`, `ScrollBarThumbBrush`, `WindowTitleBackgroundBrush` | olive body |
| `--steam-olive-dark` `#3E4637` | `ShellBackgroundBrush`, `ButtonPressedBackgroundBrush` | rail, pressed |
| `--steam-olive-deep` / `-light` | `BevelShadowBrush` / `BevelLightBrush` | 1px bevel edges |
| `--steam-olive-hover` | `HoverColor`, `ButtonHoverBackgroundBrush` | hover |
| `--steam-olive-text` | `ButtonForegroundBrush`, `SidebarItemForegroundBrush` | pale text on olive |
| `--steam-olive-gold` | `HeadingForegroundBrush` | headings, selected tab |
| `--cs-window-bg` `#0F100B` | `MainColorDark`, `WindowBackgourndBrush`, `PopupBackgroundColor`, `ContentBackgroundBrush` | content and popups |
| `--cs-list-bg` `#070805` | `InputBackgroundBrush`, `CheckBoxCheckMarkBkBrush` | sunken fields |
| `--cs-control-dark` | `ExpanderBackgroundBrush`, `ScrollBarTrackBrush` | cards, tracks |
| `--cs-selection` / `-soft` | `SelectedBrush`, `MenuItemHoverBrush` / `ListItemHoverBrush` | buy-menu pale bar (white text) / hover |
| `--cs-hud` `#FFA000` | `ProgressBarForegroundBrush` | HUD amber fills |
| `--cs-team-t` / `--cs-team-ct` | `DangerBrush`, `NegativeRatingBrush` | T red; CT blue is available, unused |

Radii: the whole scale (`ControlCornerRadius`, `CornerRadiusSmall`..`Full`) is **0**, so nothing can become an oval. Fonts: **Verdana** (the scheme's face), sizes 11 / 12 / 14 / 18 / 24, headings bold. No fonts are bundled.

## Component spacing (`src/Common.xaml`)

| Key | Value | From |
|-----|-------|------|
| `ButtonPadding` | `14,4.5` | 24px VGUI button |
| `InputPadding` | `6,3.5` | 22px field |
| `MenuItemPadding` | `8,3.5,14,3.5` | 22px buy-menu rows |
| `GroupBoxPadding` | `10,8,10,10` | etched frame |
| `IconSize` | 16 | compact rail glyphs |
| `GameBannerHeight` | 320 | spacer scaled `x * 180 / 320` (details), `x * 90 / 320` (grid) |

`BevelTemplate` (raised) and `BevelInsetTemplate` (sunken, added to `theme-keys.json` for this theme) draw the VGUI 1px bevel behind a control.

## Shell

| File | What it draws |
|------|---------------|
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px olive-dark rail, raised edge; 44x40 items with 16px glyphs (no `IconPadding`); current item a sunken plate with an amber glyph Main menu mark: `LocalAceMenuMarkTemplate`, a C4 charge with a two digit display and an LED; hover sweeps a scan cursor across the display in stepped moves, open blinks the amber LED and ticks the second digit on a 1s loop until the menu closes (the bomb is planted). |
| `Views/TopPanel.xaml`, `CustomControls/TopPanelItem.xaml` | 40px olive strip, 28px bevelled buttons, 260x24 sunken search box; Default order, all left; 110px kept clear for window buttons; progress is a 200x28 sunken-bevel capsule at the right (two amber squares alternating, mono n/m, 3px foot meter, square cancel key) |
| `Views/MainWindow.xaml`, `DerivedStyles/MainWindowStyle.xaml` | black content layer; 26x22 bevelled caption buttons, close hover `DangerBrush` |
| `DerivedStyles/StandardWindowStyle.xaml` | dialogs: 25px olive title band, black body, raised 1px frame |

## Game page

Skeleton as in `../AGENTS.md`. Black page, amber bold title, gold captions over 1px rules, black metadata box with a 1px edge, dim beige captions and amber values. Both views keep a 20px minimum top gutter when banners are short, off or hidden. Metadata rows use 4px top/bottom margins; sections use 8px top margin and padding, with the first divider trimmed by 21px. Grid panel has no `PART_ElemRecentActivity` (the Default grid file has none). Link color in descriptions is gold (`Tag`), because the accent equals the text color.

## Components

| Playnite file | Ace component |
|---------------|------------------|
| `Button`, `RepeatButton`, `ToggleButton` | olive bevelled button, pressed = sunken, checked toggle = sunken |
| `TextBox`, `PasswordBox`, `ComboBox`, `HighlightBorder` | sunken black field, edge turns `FocusBrush` on keyboard focus |
| `CheckBox`, `RadioButton` | 13px sunken box, amber pixel check / dot |
| `Slider`, `ProgressBar` | 4px / 8px sunken track, HUD-amber fill, olive bevelled thumb |
| `ScrollViewer` | 12px track, olive bevelled thumb (no arrow buttons: Default has none) |
| `TabControl` | VGUI property sheet: raised selected tab, gold text, 2px amber line |
| `GroupBox` | etched 1px frame, gold bold title |
| `Menu`, `ContextMenu`, `ComboBox`, `CustomControls/ComboBoxList`, `FilterSelectionBox` (menus) | every menu and dropdown list is the CS 1.6 buy menu (`LocalBuyMenuPanelTemplate`, `TopPanelMenu` plain `BasedOn`): black panel in the raised VGUI bevel under a 6px olive title band with an amber tick; 28px rows, the pale SelectionBG bar and an amber console block cursor stepping in over three 50ms frames, `[F4]` bracketed shortcuts, dotted VGUI group breaks, the pixel triangle for submenus, amber pixel check on checked and chosen rows, Exit on a T-red bar with black ink (docs/themes/menus.md) |
| `ToolTip` | olive-deep tooltip |
| `PlayButton` | the only amber fill, black ink; hover is a stepped frame swap (hover plate 0, 0.5, 1 in two 50ms frames, no fade: VGUI states do not ease), pressed the instant sunken bevel |
| `GridViewItemStyle` | selected = static 2px frame; hover = the amber frame popping on as two 1px rings 50ms apart, leaving the same way |
| `GridViewItemTemplate` (+ `GridTileButton`) | cover hover controls as 36px bevelled VGUI plates with the pixel glyphs `IconPlay` / `IconInfo` / `IconDownload`; the shade pops in at half then full strength, the buttons step up 8, 4, 0px in 40ms frames, no scaling (it would blur the pixel glyphs); hover and press swap the plate in steps like Play |
| Empty game page (`EmptyGameTemplate` in `Common.xaml`, used by `DetailsViewGameOverview` and `GridViewGameOverview`) | content hidden; a CS 1.6 radar in a sunken box (340x236): a sweep arm with a fading wedge turns every 6s (linear), three blips light as it passes, a ping ring spreads from the centre, the crosshair breathes; the GoldSrc console prompt (`]`, `LOCErrorNoGameSelected`, block cursor blinking in whole frames) below. Named transforms started from `ControlTemplate.Triggers`; stops with the page |
| `PropertyItemButton` | amber link; square chip when the list has `Tag="Chip"` |
| Running game (`RunningIndicatorBrush` = `--cs-team-ct`) | CS 1.6 radar, square VGUI, no easing (linear). **Launching** (1.6s loop): a narrow radar needle (symmetric mask, 0.07 each side) bounces out to the far edge in 0.7s and back, across the row, plate or (vertically) the cover; a flat 2px foot bar fills in step and the square blip (bevelled, bottom-right of the cover, far end of rows and the plate) lights as the needle reaches it. **Running:** the foot stays full, the blip drops to 45% and back in whole-frame ramps over 3.2s and frame and tint breathe 0.72 to 1. Plate: CT-blue Bevel plate under a faint `RunningBreath` scrim (0.05-0.15), dark label (9:1 worst); Cancel only on RUNNING + hover of the button (`Self`), hover plate lifted while launching or running. |

## Previews

`art/preview-details.html` and `art/preview-settings.html` follow the XAML sizes above. Motifs drawn: bevelled olive chrome, amber-on-black panels with the pale selection bar, dotted focus rectangle, HUD-style amber numerals and crosshair on the banner, gold group titles. Stand-in fonts: Verdana and Tahoma are drawn with DejaVu Sans (`scripts/data/fonts.json`). Sample game and studio are fictional.

## Deviations

- WPF has no per-side border colors, so bevels are stacked 1px rectangles (`BevelTemplate`), not borders.
- Selected-but-unfocused list rows are not dimmed (`Selector.IsSelectionActive` is not used by any Default file).
- Scheme translucency (`WindowBG` alpha 227) is flattened to opaque brushes; popups do not show the game behind them.
- Motion is frame swaps, not fades, because VGUI has no transitions (`RESEARCH.md` -> Motion). The 0.5 steps blend the plate colour, they are not pixel-pure.
- The banner no longer uses an `OpacityMask` or `BitmapCache`: the Play button animates over it, and masked art repainted in part left dark seams on scaled displays (reference.md). Scrim and fade into the black page are plain gradients ending in the page brush.
- Radio buttons are true circles (1:1); everything else is square.

## Not verified yet

- **Nothing has been loaded in Playnite.** The theme was built and validated on Linux (`build-theme.ps1`, `validate-extension.ps1`), which checks keys and XML but not property names or runtime behavior. First run needs the full list in `../AGENTS.md` plus: sidebar icon of an add-on is visible, dotted focus on buttons, caption buttons hover, ThemeModifier recolors.
- Motion in Playnite: Play hover and press, the stepped cover frame and cover buttons at 125% and 150%, the console empty page in both overviews (blink stops once a game is selected), banner bottom edge against the page, ThemeModifier recolour.
- Steam olive digits (`RESEARCH.md`) are from memory.
- `SelectionBrush` / `SelectionOpacity` on text inputs are standard `TextBoxBase` members but are not in any Default file: if Playnite logs `unknown member`, drop them.
