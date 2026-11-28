# Payload — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0) inspired by the **Overwatch 2** menus (Blizzard Entertainment, 2022 to 2025 interface; the February 2026 relaunch reworked the lobby and is not modeled). The game's menus are light: a blue-grey gradient behind white plates. Payload is the dark side of the same system. The career profile's navy tab bar and stat tiles become the shell. Selection is the game's solid cyan fill with black text. The call to action is the OW2 orange, slanted 15 degrees like the VS-screen plates. Headings use the oblique display face, and scores take the team colors.

**Unofficial fan theme.** No Blizzard assets. The tile mark (a slanted plate with a forward chevron) and the slanted plates are original. The icons are Google's Material Symbols. The game's display face (BigNoodleTooOblique) and menu face (Config) are not shipped. Display text uses the bundled Barlow Condensed Bold Italic (`src/Typography/`); body text names Config first and falls back to Bahnschrift and Segoe UI. Overwatch is a trademark of Blizzard Entertainment.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md).

## Tokens (`src/tokens.css`)

`ow-color-*` are Blizzard's tokens verbatim. `ow-*` are sampled from captures or derived (marked in the file).

| Token | Key | Used for |
|-------|-----|----------|
| `ow-color-neutral-dark-blue` 0e1425 | `WindowBackgourndBrush`, `ContentBackgroundBrush`, `ScrimBrush`, `InputBackgroundBrush`, `TooltipBackgroundBrush`, `CheckBoxCheckMarkBkBrush`, `TopPanelSearchBoxBackgroundBrush` | Page, wells, tooltip |
| `ow-color-neutral-medium-blue` 1d253a | `MainColorDark` (`NormalBrushDark`), `PopupBackgroundColor` | Popups, side panels, metadata stat panel |
| `ow-tab-bar` 191d2f | `ShellBackgroundBrush`, `TopPanelBackgroundBrush` (70%), `BackgroundToneColor`, `InputHoverBackgroundBrush` | Rail, top bar |
| `ow-item` 363c4a | `MainColor`, `ButtonBackgroundBrush` | Buttons, group box header strip |
| `ow-header` 4f5864 / `ow-tile` 323a4b | `ButtonHoverBackgroundBrush`, `PropertyItemHoverBackgroundBrush` / `ButtonPressedBackgroundBrush`, `ExpanderBackgroundBrush`, `PropertyItemBackgroundBrush` | Hover, pressed, cards, chips |
| `ow-band` 3b486d | `MenuItemHoverBrush`, `ScrollBarThumbBrush`, `ThumbBrush` | Menu highlight, thumbs |
| `ow-cyan` 1defef | `GlyphColor`, `SelectedBrush`, `TopPanelItemCheckedBackgroundBrush`, `ToggleButtonCheckedBackgroundBrush`, `TabItemIndicatorBrush`, `FocusBrush`, `SliderThumbHoverBorderBrush` | Selection, checks, focus |
| `ow-cyan-wash` 12485a | `ListItemSelectedBrush` | Selected list rows (plus a 3px cyan edge) |
| `ow-on-accent` 0e1425 | `TextColorDark`, `SidebarItemSelectedForegroundBrush` | Black text on cyan |
| `ow-text` e5ebf4 / `ow-text-muted` a1aec5 | `TextColor`, `SelectedForegroundBrush`, `ButtonForegroundBrush`, `HeadingForegroundBrush` / `TextColorDarker`, `SidebarItemForegroundBrush`, `CheckBoxBorderBrush`, `ButtonBorderBrush` | Text ramp |
| `ow-color-orange-150` ed6516 / `-100` ff7926 / `ow2-…-orange-150` c04e0c | `PrimaryButton*`, `MainMenuButtonBackgroundBrush`, `ProgressBarForegroundBrush`, `SliderHoverForegroundBrush` | Play, main menu, progress, slider fill, heading rule tips |
| `ow-color-neutral-light-blue` 33528f | `NormalBorderBrush`, `InputBorderBrush`, `InputUnderlineBrush` | Control edges |
| `ow-edge` 2c3550 | `PopupBorderColor`, `WindowPanelSeparatorColor`, `PanelSeparatorColor`, `TopPanelSeparatorBrush`, `MenuSeparatorBrush` | Hairlines |
| `ow-color-neutral-navy` 1b1f4f | `ArtTintBrush` | Wash over library and banner art |
| `ow-ally` / `ow-color-yellow-100` / `ow-enemy` | `PositiveRatingBrush` / `MixedRatingBrush`, `WarningBrush` / `NegativeRatingBrush`, `DangerBrush` | Scores, warnings, close hover |
| `ow-glow` ff943c | `GridViewItemSelectedBorderBrush` | Selected cover frame |

Radii: `CornerRadiusSmall` and `ControlCornerRadius` 2, `Large` 4, `XLarge` 6, `Full` 9999 (only for 1:1 marks). `FrameThickness` 2. Fonts: `FontFamily` "Config, Bahnschrift, Segoe UI"; `HeadingFontFamily` "./Typography/#Barlow Condensed, BigNoodleTooOblique, …, Bahnschrift SemiBold Condensed, Bahnschrift, Impact". Hosts set `FontStyle="Oblique"` on display text.

## Component spacing (`src/Common.xaml`)

1080p capture sizes scaled by 2/3: `ButtonPadding` 18,8 (36 tall), `InputPadding` 10,7 (34), menu and dropdown rows 30, `ListBoxItemPadding` 10,6 (32), `GroupBoxPadding` 12,10,12,12 with a 12,6 header band, `GroupBoxHeaderFontSize` 20, `IconSize` 18, `GameBannerHeight` 360, `GameDetailsPaneWidth` 300, `GridDetailsPaneWidth` 300.

## Shell

| File | What it draws |
|------|---------------|
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px tab-bar navy rail with a 1px edge. The main menu button is an orange 32 x 28 parallelogram (glyph counter-skewed upright) in a 44 x 56 cell. Items are 44 x 40, 16px glyphs in blue-grey. The current item is a cyan slanted plate with a black glyph and a short orange tick below it. Main menu mark: `LocalPayloadMenuMarkTemplate`, a payload cart on its track (counter-skewed upright in the slanted plate); hover bumps the cart 3px forward, open fills the track progress bar on a 2s loop until the menu closes. |
| `Views/TopPanel.xaml`, `CustomControls/TopPanelItem.xaml` | 56px bar in tab-bar navy at 70% with a 1px rule. The search field is a dark well with a light blue edge. Glyph buttons show a faint slanted plate on hover and the cyan slanted plate when toggled. The notification count is an orange pip. Progress is a 200x40 dark-well capsule at the right (shuttling cyan slanted plate, orange n/m, 3px foot meter, square cancel key). |
| `DerivedStyles/MainWindowStyle.xaml`, `WindowBarButton.xaml` | Flat window buttons. Hover uses the header strip, and close hovers enemy red. |
| `Views/Library.xaml` | Game art behind the top bar and the views only while Playnite's "Use game background image as window background" is on, at full strength: Playnite's darken and blur are the only treatment (no theme scrim, tint or mask). The top bar, side panels and game pages go see-through then; the banner collapses (repo rule "Window background"). |
| `Views/FilterPanelView.xaml`, `Views/ExplorerPanel.xaml` | Medium blue side panels. Filter labels use the oblique display face. |

**Settings chrome** (`DefaultControls/TreeView.xaml`, `DerivedStyles/StandardWindowStyle.xaml`, `WindowBarButton.xaml`): the Settings section list takes the rail's slanted plates, 30px rows in the body face. Hover is a faint 15-degree plate with a 40% orange tick; selected is the solid cyan slanted plate with a black label and the orange tick fully lit. The title band is 40px on the tab-bar navy: the orange slanted plate of the main menu button leads into the oblique display title, three slanted stripes (cyan, orange, cyan) are ghosted into the right end, and a 1px edge closes the band with a 120px cyan segment under the title; caption buttons are 44x40.

## Game page

Skeleton and metadata pane follow `../AGENTS.md`: Steam screenshots sit in the left column above the description, and the banner spacer scales with `HeroArt` through `MathConverter` (110/360 details, 76/360 grid). Differences from the skeleton:

- **Banner:** it gets the navy wash (`ArtTintBrush` at 40%) before the fade.
- **Title:** the oblique display face in white, like a hero name.
- **Section headings:** the oblique display face over a 2px hairline whose first 40px are orange.
- **Metadata pane:** a stat panel (medium blue, 1px hairline, 2px corners, 16px padding).
- **Play:** the slanted orange plate.

## Components

| Playnite file | Overwatch 2 element |
|---------------|---------------------|
| Button, ToggleButton, RepeatButton, GridTileButton | Menu button plate (363c4a); a checked toggle is the cyan tab fill; a default button is orange |
| TextBox, PasswordBox, SearchBox, ComboBox | Dark well with a 1px light-blue edge that turns cyan on focus |
| ListBox, DetailsViewItemStyle | Career profile list: cyan wash with a 3px cyan edge |
| ContextMenu, Menu, ComboBox(Item), ComboBoxList, FilterSelectionBox | Every menu and dropdown list is one career profile panel (`LocalMenuPanelTemplate`: medium blue, hairline, a top band led by a 40px slanted orange tab), 30px rows with a fixed 30px icon column; highlight is the solid cyan 15-degree plate led by an orange sliver, sliding in 10px (label black); shortcuts in slanted outline chips; group break a hairline led by a slanted orange sliver; Exit on an enemy-red plate with a white label; checked and chosen rows a slanted cyan chip with a black tick (docs/themes/menus.md) |
| CheckBox, RadioButton | Square with 2px corners or a ring; checked is cyan with a black tick |
| Slider | 4px rail with an orange fill; the thumb is an 8 x 18 light slanted plate |
| ProgressBar | Battle Pass bar: orange on a navy rail, 6px |
| ScrollViewer | 6px band-blue thumb, no visible track |
| TabControl | Profile tab bar: bold labels; the current tab is a cyan fill with black text |
| GroupBox | Collapsible profile section: header strip with an orange tick, then a framed body |
| GridViewItemStyle | Hero gallery card: selected = static orange frame; hover = the off-white frame fading in (0.2s) while closing from 0.97 to 1 |
| GridViewItemTemplate (+ GridTileButton) | Cover hover: a slanted light slash crosses the cover once, a 60% shade fades in, two slanted 52 x 40 plates (`IconPlay` / `IconInfo` / `IconDownload`; Play orange, Info on the item plate) rise 10px and scale 0.86 to 1, Info 60ms later; hover fades the plate lighter and lights the glyph (0.2s) |
| PlayButton | PLAY: orange plate slanted 15 degrees; hover fades the lighter orange in (0.2s) and sends one slanted slash across the plate; pressed is its own deep-orange layer with a 1px label nudge |
| Empty game page (`DetailsViewGameOverview`, `GridViewGameOverview`) | content hidden; the mark's slanted plate with three forward chevrons lighting in turn (1.5s loop, only while shown) above `LOCErrorNoGameSelected` in the oblique display face |
| PropertyItemButton | Links turn cyan; chips are stat-tile plates |
| Running game (`RunningIndicatorBrush` = `ow-status` 3DDC84) | The payload moving, in status green `ow-status`. **Launching** (1.4s loop, 0.9s travel, snappy ease-out): a double bar, skewed 15 degrees like the plate, crosses the row, cover or Play slab; a marching-dash foot (`StrokeDashOffset`) fills in step under a growing mask (rows and covers at the foot, slab at its foot, ahead of the chevrons) and the three ultimate-charge chevrons light in turn as the bars land. **Running:** frame, tint and chevrons breathe 0.72 to 1 over 3.2s, the chevrons push in turn and the dashes keep marching slowly (one period per 3.2s); the foot stays full. Slab: skewed green plate with a light `RunningBreath` scrim (0.08-0.2) and dark ink label (7.2:1 worst); Cancel only on RUNNING + hover of the button (`Self`), hover plate and slash off while launching or running. Details row and list row frames keep their radii; the cover's chevron plate sits right of the foot. |

## Deviations

- **Motion is partly inferred**: Blizzard's motion tokens were found by name but not by value, and the slash and chevrons are interpretations of the slanted-plate language (`RESEARCH.md` -> Motion).
- **Banner and library art fade through plain gradients, not `OpacityMask`**: Play and the cover buttons animate over them (reference.md). The banner fades to the scrim brush at 70%, so its foot against the library art is soft but not seamless by construction.
- **Dark, not light:** the game's menus are light. Payload carries the career profile's dark bands across the whole window. The light f4f5f8 plate only survives as the slider thumb.
- **Dark dropdowns:** OW2 dropdowns are light with black text, but here they are dark wells. Playnite's unrestyled filter boxes and grids read `TextBrush` (light), and a light field would leave their text unreadable.
- **Selected list rows:** these use a cyan wash plus an edge instead of the game's solid cyan, so long multi-select lists stay readable. Tabs, the rail and the top bar keep the solid fill.
- **Slant:** the 15-degree slant comes from OW1-era VS plates, which OW2 still uses on its VS and hero-select screens. The OW2 menus themselves are rectangular.
- **No uppercase:** WPF has no text-transform. Display text keeps the case it is typed in: the bundled Barlow Condensed Bold Italic has lowercase (BigNoodleTooOblique is caps-only).
- **Unverified controls:** see Sources. No settings-menu capture was available.

## Previews

`art/preview-details.html` and `art/preview-settings.html` are HTML replicas (same tokens, sizes, icons and shell), rendered to `art/screenshot-details.png` and `art/screenshot-settings.png` by `.\scripts\take-screenshots.ps1 -Extension payload`. Barlow and Barlow Condensed italic (Google Fonts) stand in for Config and BigNoodleTooOblique. They are not Playnite captures.

## Not verified yet

- Motion in Playnite: Play hover (fade, slash), press and leave-while-pressed, the cover frame and slash, the cover buttons at 125% and 150%, the empty page in both overviews, the banner foot and library art against a real game, ThemeModifier recolour of plates, frame and slash.
- Nothing has been checked in a real Playnite. Build and validation pass, but the theme was built on Linux with no Windows available.
- The skewed plates: overhang clipping inside the 40px top bar items and the 44px rail, and the counter-skewed main menu glyph.
- The Material Symbols 960 grid (negative y origin) shifted with `Canvas.Top` in `IconTemplate`.
- `Bahnschrift SemiBold Condensed` resolving as a WPF family name on Windows 10/11, and synthetic oblique on it.
- Sidebar at Right, Top and Bottom.
