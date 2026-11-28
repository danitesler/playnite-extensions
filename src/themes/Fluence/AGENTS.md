# Fluence — theme notes

## What this is

Playnite **Desktop** theme named **Fluence** (`ThemeApiVersion` 2.9.0, Playnite 10.45+), in the style of Microsoft's **Fluent 2** design system (Fluent UI React v9, `@fluentui/react-theme` 9.2.2), dark variant only (`webDarkTheme` tokens), with a Windows 11 style app shell. The Id `Fluence_3EA906E4`, key `fluent2` and folder `Fluent2` keep the original name so released installs keep updating; only the display name changed.

Unofficial: not affiliated with, endorsed by or sponsored by Microsoft Corporation. Fluent, Windows and Microsoft are named only as the look's inspiration. No Microsoft logo, Windows logo, font or artwork ships; the icons are the open-licensed Fluent UI System Icons (MIT, `info/LICENSE-fluentui-system-icons.txt`), see `info/NOTICE-Fluence.txt`. Never use the Windows logo or any Microsoft mark in the icon, previews or listing, and never put "Microsoft", "Windows" or "Fluent 2" alone as the theme's name.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md).

## Tokens

Keys are the shared vocabulary; the template names the Fluent token behind each one (`borderRadiusMedium` is `ControlCornerRadius`, `strokeWidthThin` is `ControlBorderThickness`).

Fluent has two blues: `colorBrandBackground` (dark, white text) fills primary buttons; the lighter compound brand (dark text) marks state. Font: `fontFamilyBase` (Segoe UI); the Playnite size ramp follows Fluent's (12 / 14 / 16 / 20 / 28).

Siblings: `createDarkTheme(brandVariants)` gives any brand ramp, and `teamsDarkTheme` uses the same names; swap the values in `tokens.css`.

*(Full token-to-key mapping: see `src/Constants.template.xaml`)*

## Component spacing (`src/Common.xaml`)

*(Control padding and dimensions: see `src/Common.xaml`)*

## Shell

Windows 11 layering: the window is the base layer (`colorNeutralBackground2`, standing in for Mica) holding the title-bar row and the navigation rail; the library sits on a lighter content layer.

| File | Fluent behavior |
|------|-----------------|
| `Views/MainWindow.xaml` | Flat base layer. |
| `DerivedStyles/MainWindowStyle.xaml` | Windows 11 caption buttons (`MainWindowButton`): 46x32, square, flush with the top-right corner; subtle fill on hover, red for close. |
| `Views/Sidebar.xaml` | NavigationView, LeftCompact, narrowed to the repo's 44px compact rail, no border; the pane toggle (`MainMenuButton`, `PART_ElemMainMenu`, a 32x32 plate with a 16px glyph) in the title-bar row; 44x40 items, no gutter. Main menu mark: `LocalFluenceMenuMarkTemplate`, a fan of three acrylic cards; hover opens the fan 9 degrees wider (BackEase 0.22s), open folds the outer cards onto the front one, which fills with the accent. |
| `CustomControls/SidebarItem.xaml` | NavigationViewItem: 44x40 item with a 32x32 borderRadiusMedium plate, 16px icons, subtle hover fill; selected = subtle fill + 3x16 compound-brand pill on the plate's left edge; 2px brand progress bar along the plate's bottom. |
| `Views/TopPanel.xaml` | 48px title-bar row: search (`TopPanelSearchBox`) centered, up to 468px; subtle 32px icon buttons on the right; brand CounterBadge for notifications. Progress sits in a 200x32 TextBox-layer capsule at the right (accent pill that stretches, mono n/m, 3px accent foot, subtle cancel key). |
| `CustomControls/TopPanelItem.xaml` | Button subtle, icon only: 32px; hover and checked = subtle fill + brand icon. |
| `CustomControls/SearchBox.xaml` | SearchBox (outline): Input chrome with a 20px search icon and a dismiss icon. |
| `Views/Library.xaml` | Game art across the whole window (under the top bar and the icon rail too) only while Playnite's "Use game background image as window background" is on, at full strength: Playnite's darken and blur are the only treatment (no theme scrim, tint or mask). Side panels and game pages go see-through then; the banner collapses (repo rule "Window background"). Content layer on `colorNeutralBackground1`, top-left corner rounded 8px where it meets the rail. |
| `Views/FilterPanelView.xaml`, `Views/ExplorerPanel.xaml` | Playnite's panels on Fluent's spacing ramp without separators. |
| `Views/DetailsViewGameOverview.xaml`, `Views/GridViewGameOverview.xaml` | Microsoft Store product page: hero art 320px fading into the content layer (hidden without art); box art tile (borderRadiusLarge, 1px `colorNeutralStroke2`), title at 28px semibold, large primary Play, secondary More, subtle icon Edit. Below, two columns under 20px semibold headings, no cards: the main column holds Steam screenshots, Description and Notes; the 320px column on the right holds every metadata field Playnite can show, each a Caption 1 (12px) `colorNeutralForeground3` label over its Body 1 value, in six groups split by 1px `colorNeutralStroke2` Dividers (progress, scores, about, tags as small outline InteractionTags, library, links; see `docs/themes/reference.md`). A group whose fields are all hidden collapses with its Divider. The grid panel uses the same two columns after its header: Steam screenshots, Description and Notes on the left (16px headings), Game details on the right (320px). Fields left out are parts Playnite skips. |

**Settings chrome.** `DefaultControls/TreeView.xaml`: Fluent NavItem rows, 30px plates with 4px corners in the body face; hover is the subtle hover fill with a 6px brand pill at the left edge, selected is the subtle selected fill with the full 16px brand pill; children under a 1px stroke guide; Settings width 240. `DerivedStyles/StandardWindowStyle.xaml`: Windows 11 title bar on the base layer, 40px, a 24px brand tile with the settings glyph as the app icon, semibold title, a settings glyph ghosted into the right end, closed by a 1px stroke; `WindowBarButton` is 46x40, square, flush, red close.

## Components

*(Standard control mapping follows `../AGENTS.md`; see `src/DefaultControls/` and `src/DerivedStyles/`)*

Interactive layer, on Fluent's tokens (durationFaster 100ms, curveEasyEase for state, DecelerateMid / AccelerateMid for entering and leaving; details and assumptions in `RESEARCH.md` -> Motion):

| File | What it does |
|------|--------------|
| `DerivedStyles/PlayButton.xaml` | Primary button: hover and pressed are separate layers (`colorBrandBackgroundHover`, `colorBrandBackgroundPressed`) fading in 100ms. No press scale (Fluent 2 has none). |
| `DerivedStyles/GridViewItemStyle.xaml` | Ring on hover is its own layer fading in and out in 100ms; selected stays static. |
| `DefaultControls/ContextMenu.xaml`, `Menu.xaml`, `ComboBox.xaml`, `CustomControls/ComboBoxList.xaml`, `FilterSelectionBox.xaml` | Menus (every popup menu, `TopPanelMenu`, ComboBox and multi-select lists): one Windows 11 flyout (`LocalFlyoutTemplate`: borderRadiusLarge, stroke2 edge with a stroke1 light on top); 30px MenuItems whose hover fill fades in (100ms easy-ease) while the 3x16 NavigationView pill grows from its centre (150ms decelerate) and the PNG icon goes from 0.8 to full; Caption 1 shortcuts that brighten with the row; full-bleed MenuDivider; Exit with a red pill and a red edge on its fill (a red fill would swallow the red sign-out icon); brand checkmark. Recipe `docs/themes/menus.md`. |
| Running game (`RunningIndicatorBrush` = `colorStatusSuccessForeground1`) | Fluent 2 progress in success green, never the compound brand: every surface carries a tint, a frame (2px; 1px on the button) in the control radius (covers square), a 2px rounded ProgressBar along the foot and a 12px ProgressRing arc at the far end (covers: a dark tape at the foot holds both). **Launching:** a soft reveal spot (`RunningScan`, a radial gradient mask in the Windows 11 reveal style, on the easy-ease curve) glides across the item while a short rounded bar glides along the foot a beat behind it (an indeterminate ProgressBar); as they land the ring comes up and completes one turn (1.9s loop, 0.6s rest). The slab holds a page-colour scrim (0.18) with a pale reveal spot (`TextBrush`, 0.3) on it. **Running:** the bar is full, the ring makes one eased turn per 4s breath and the layer breathes 0.72 to 1; the slab scrim breathes 0.12 to 0, page-colour ink on the green plate (above 4.5:1). **Hover on RUNNING:** the plate darkens (second scrim 0.5), the label reads Cancel in the light text colour; the brand hover and pressed plates are off while launching or running; hover binding is `Self`. Levers: radial reveal band, easy-ease, gliding rounded bar instead of a fill, progress ring mark. |
| `DerivedStyles/GridViewItemTemplate.xaml` | Shade 0.5 fades in 200ms; the 48px subtle buttons fade in and rise 6px (200ms in, 100ms out, 40ms apart); each fades `colorSubtleBackgroundHover` in 100ms and the selected step when pressed. Fluent glyphs (`IconPlay`, `IconInfo`, `IconDownload`) already existed. |
| `Views/*GameOverview.xaml` | Banner fade is a flat tint plus a gradient on top (`PageRoot` on `ContentBackgroundBrush`) instead of a mask; the grid panel's rounded banner corners are two page-colour pieces. Empty state: the Fluent `games` icon (inline path because the validator allows no new `Icon*` keys) in `colorNeutralForeground3` over a semibold line, 250ms fade-in. |

`tokens.css` and `Constants.template.xaml` gained `colorBrandBackgroundPressed` (`#0c3b5e`, brand[40]) and `PrimaryButtonPressedBackgroundBrush` for the pressed Play layer.

## Deviations from Fluent

- The notification CounterBadge (`TopPanel.xaml`) uses `ControlCornerRadius` (4px), not Fluent's capsule: its width grows with the count, so `CornerRadiusFull` would stretch it into an oval in WPF (AGENTS.md Control Corner Radii). The preview draws the same 4px corners.
- No shadows (`shadow16` on menus and tooltips, `shadow4` on cards). Popups get a `colorNeutralStroke2` edge instead of Fluent's transparent stroke; cards have no edge.
- No Mica or acrylic: WPF layered popups and Playnite's window can't use the Windows 11 backdrop from a theme; the base layer is a flat color.
- MenuItem text stays `colorNeutralForeground1` (Fluent uses `Foreground2` at rest): Playnite's MenuItem style sets the item foreground, and disabled items rely on it.
- Menu icons Playnite copies are PNGs in `Images/Fluent` (Fluent System Icons, mapped as `sys:String` paths in `Media.xaml`): Playnite rebuilds those keys, so a vector would be lost, and a PNG can only fade, not recolour.
- Views other than the library (Statistics, add-on views) sit on the base layer; only the library gets the content layer.
- The game overview has no Cards: the content layer and Fluent's Card are both `colorNeutralBackground1`, so the Store's sections are headed blocks instead.
- The details pane has no group headings (themes cannot ship localization, so there are no captions for "progress", "about" and so on): groups are told apart by Dividers and spacing. The Store's own page is a single column; the second column is this theme's addition so all metadata sits in one place.

## Not verified yet

Built and statically checked on Linux; **not yet loaded in Playnite**. First run checklist: follow standard list in `../AGENTS.md`. Also: the focus underline animation on text boxes and dropdowns (and that it resets when focus leaves), the curved bottom edge at the corners, the white 2px focus outline next to panel edges, the checkmark and chevron icons in menus and dropdowns, and how visible the subtle selected row is in the details view.

Layout checks: the content layer's rounded corner with the background image on (details view), the corner going square with the rail on the right or hidden, the centered search shrinking in narrow windows, caption buttons flush with the corner (also maximized), and the rail's brand pill.

In the game overview and grid side panel, check the hero fade, box art mask and edge, InteractionTag wrapping, long install folders and the divider collapse when all fields in a group are hidden. Verify the [responsive layout](../../../docs/themes/reference.md#responsive-game-pages) with the default metadata width of 300 DIP.

Interactive layer: hover and empty states are not checked in Playnite at 125% / 150% display scaling (hover Play and the cover buttons repeatedly, deselect the game, look for dark patches behind Play) or against a ThemeModifier recolour. The rise and curves of the cover-button entrance are assumptions, and the pressed Play color (`#0c3b5e`) comes from the brand ramp, not a palette file (`RESEARCH.md` -> Motion).
