# Shade — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, loads on Playnite 10.45+) named **Shade** (key `shade`, folder `Shade`, `AddonId` `Shade_B66DB7B1`), in the style of **shadcn/ui** (new-york-v4 registry), fully dark on the **zinc** base color.

**Unofficial fan theme**: not affiliated with, endorsed by or sponsored by shadcn or the shadcn/ui project. shadcn/ui is named only to say what inspired the look (nominative use). No shadcn/ui logo, icon, font or artwork is shipped: the add-on tile (`art/mark.svg`) is an original inset-card mark, the icons are Lucide (ISC, `info/LICENSE-lucide.txt`), and the colors and spacing follow the open-source (MIT) registry values. See `info/NOTICE-Shade.txt`.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md).

## Tokens

Keys are the shared vocabulary; the template names the shadcn variable behind each one. Variables in `tokens.css`: background, foreground, card(-foreground), popover(-foreground), primary(-foreground), secondary(-foreground), muted(-foreground), accent(-foreground), destructive, border, input, ring, sidebar, sidebar-foreground, sidebar-primary(-foreground), sidebar-accent(-foreground), sidebar-border. Optional ones fall back the way shadcn pairs them (`popover` → `card`, `sidebar-*` → the base token), so a pasted palette without them still renders.

`ButtonBackgroundBrush` holds shadcn's secondary Button fill, so Playnite's notification toasts, which read it too, share that color.

`border` and `input` stay translucent white, as in shadcn; only popup edges (`PopupBorderColor`) are flattened onto the popover, because WPF popups are layered windows. Radii: `CornerRadiusSmall`, `ControlCornerRadius`, `CornerRadiusLarge`, `CornerRadiusXLarge` = Tailwind `rounded-sm` / `-md` / `-lg` / `-xl` from the `--radius-*` tokens, `CornerRadiusFull` = pill. Fonts: `--font-sans` / `--font-mono` when a palette sets them, else Segoe UI / Consolas.

*(Full token-to-key mapping: see `src/Constants.template.xaml`)*

## Component spacing (`src/Common.xaml`)

*(Control padding and dimensions: see `src/Common.xaml`)*

## Shell

shadcn's inset layout (blocks `sidebar-07` / `dashboard-01`):

| File | What it draws |
|------|---------------|
| `Views/MainWindow.xaml` | Window frame in `sidebar`; the active view on a `background` card, rounded-xl, inset 8px (m-2, ml-0 beside the sidebar). Four frame-colored corner masks (`MainWindowInsetCorner`) round the card over the view's content. |
| `DerivedStyles/MainWindowStyle.xaml` | Playnite's window template with minimize / maximize / close (`MainWindowButton`, 32px ghost) centered on the card header. |
| `Views/Sidebar.xaml` | Sidebar `collapsible="icon"` as the repo's 44px compact rail: no fill, no border, 16px top and bottom padding, none at the sides. Main menu = the sidebar-07 TeamSwitcher logo (`MainMenuButton`: size-8, rounded-lg, white tile with black icon); the top bar reuses it when the sidebar is hidden. Main menu mark: `LocalShadeMenuMarkTemplate`: the inset card with its sidebar rail; hover widens the rail 1 to 1.4 (0.15s), open slides the content lines aside and tints the card (`ContextMenu.IsOpen` of the nearest `Border`). |
| `CustomControls/SidebarItem.xaml` | SidebarMenuButton, icon mode: 44x40 item around the 32px rounded-md button (16px glyphs), `sidebar-accent` on hover and when active. Library and Statistics draw lucide icons. |
| `Views/TopPanel.xaml` | site-header inside the card: 48px, px-4; search on the left (`TopPanelSearchBox`: card fill, borderless, h-8, w-64), ghost 32px icon buttons on the right, a 200x32 input-card progress capsule (spinning loader arc, mono n/m, 2px primary foot line, ghost cancel key) at the right. |
| `CustomControls/TopPanelItem.xaml` | Button ghost, size icon-sm (32px); accent when toggled. |
| `Views/FilterPanelView.xaml`, `Views/ExplorerPanel.xaml` | Playnite's panels on p-4 spacing without separators. |
| `Views/Library.xaml` | Game art across the card, header included (the rail stays outside the card, so the art does not reach under it) only while Playnite's "Use game background image as window background" is on, at full strength: Playnite's darken and blur are the only treatment (no theme scrim, tint or mask). Side panels and game pages go see-through then; the banner collapses (repo rule "Window background"). |
| `Views/DetailsViewGameOverview.xaml`, `Views/GridViewGameOverview.xaml` | shadcn page: h1 (text-3xl bold) with the icon, actions on the right (icon Button Edit, secondary More, default Play); Separator; then two columns: the description and Notes Cards, and a Details Card with 300px of usable content (`GameDetailsPaneWidth`) that holds every metadata field Playnite can show, as label cells (muted, font-medium, 120px) beside the value in the six shared groups (progress, scores, about, tags as Badges, library, links; see `docs/themes/reference.md`) split by Separators (my-4). A group whose fields are all hidden collapses with its Separator. No art, no cover. The grid panel uses the same two columns (a Details Card with 300px of usable content on the right), with labels beside values. Fields left out are parts Playnite skips. |

The top bar's right padding (132px = 16px + 108px of window buttons + an 8px gap) keeps it clear of the window buttons; keep it in step with `MainWindowStyle.xaml`.

**Settings chrome** (`DefaultControls/TreeView.xaml`, `DerivedStyles/StandardWindowStyle.xaml`, `WindowBarButton.xaml`): the Settings section list is shadcn's SidebarMenuButton on the sidebar color, 30px rows in the body face with rounded-md plates inset 8px. Hover is `accent/50`; selected is the sidebar-accent plate plus a 1px input ring (a second named part). Children sit under SidebarMenuSub's 1px left border; the expander chevrons are Lucide's chevron-right and chevron-down drawn inline through `IconTemplate` (no new `Icon*` keys). The title band is the inset layout (sidebar-07) for dialogs: a 44px header row on the sidebar color with a muted Lucide gear and the semibold title, and two 12px frame-colored corner masks round the top corners of the page card below; caption buttons are the 32px ghost icon buttons. No rule and no ornament, as shadcn draws none.

## Components

Everything else (DataGrid, DatePicker, TreeView, Expander, game details) is Playnite's template recolored through the palette keys.

*(Standard control mapping follows `../AGENTS.md`; see `src/DefaultControls/` and `src/DerivedStyles/`)*

Interactive layer, all at shadcn's 150ms `cubic-bezier(0.4, 0, 0.2, 1)` (details in `RESEARCH.md` -> Motion):

| File | What it does |
|------|--------------|
| `DerivedStyles/PlayButton.xaml` | Button default: the plate fades to 90 percent on hover (hover brush is the color at alpha, so the plate dims). No pressed layer (shadcn has no active style), no glow. |
| `DerivedStyles/GridViewItemStyle.xaml` | Ring on hover is its own layer fading in and out; selected stays static. |
| `DefaultControls/ContextMenu.xaml`, `Menu.xaml`, `ComboBox.xaml`, `CustomControls/ComboBoxList.xaml`, `FilterSelectionBox.xaml` | shadcn/ui zinc popover (`LocalMenuPanelTemplate`, `rounded-lg`, 1px border and top specular hairline), 28px rows, inverted monochrome `GlyphBrush` highlight plate with dark zinc ink and 1.5px label nudge, edge-to-edge hairline breaks with centered tick, flat muted monospace shortcut tags, Exit in destructive variant (`DangerBrush` + red ring, white ink), checked/chosen rows a Lucide check (docs/themes/menus.md). |
| Running game (`RunningIndicatorBrush` = `sidebar-primary`) | shadcn's `sidebar-primary` blue, thin line and ring only. **Launching** (1.6s loop, 1.15s travel): a hairline with a short tail (`RunningScan`, 0.06 wide) crosses the row, cover or Play slab, a rounded 2px (3px on covers) progress line fills like shadcn's Progress, the row pill grows from 0.35 to full height as the line lands and the cover and button dots send Tailwind's `animate-ping` ring. **Running:** frame and tint breathe 0.72 to 1 over 3.2s, the pill breathes in height, the ring pings slowly, the line stays full. Slab: blue plate under a `RunningBreath` layer (`ShellBackgroundBrush`, the theme has no `ScrimBrush`, 0.12-0.25) with the light `TextBrush` label (6.5:1 worst; shadcn's dark primary foreground only reaches 2:1 on the blue); Cancel only on RUNNING + hover of the button (`Self`). |
| `DerivedStyles/GridViewItemTemplate.xaml` | New. Image scales 1.05 in a clipped cell, shade 0.5 fades in, 40px icon buttons (Play default, Info secondary, 80 percent dim) enter like a popover: fade, scale 0.95 to 1, 8px rise, 30ms apart. Lucide glyphs in `Media.xaml` (`IconPlay`, `IconInfo`, `IconDownload`). |
| `Views/*GameOverview.xaml` | Banner fade is a gradient on top (`PageRoot` on `WindowBackgourndBrush`) instead of a mask; the grid panel's rounded banner corners are two page-colour pieces. Empty state: shadcn `Empty` (40px muted tile, 24px gamepad icon inline because the validator allows no new `Icon*` keys, `text-lg` title), 150ms fade-in. |

## Deviations from shadcn

- No borders on cards, the sidebar or the header, and no layout separators: surfaces and spacing carry the structure. Regular buttons are `secondary` (filled, borderless) rather than `outline`.
- No shadows (`shadow-xs`, `shadow-md`): WPF popups are layered windows and Playnite's lists redraw often.
- The logo tile dims to 90% on hover; the block has no hover state of its own there.
- Menu item icons: the theme's own 24-icon PNG set (`art/menu-icons.json` rendered to `src/Images/Chip/` by `scripts/render-menu-icons.mjs`; [docs/themes/menu-icons.md](../../../docs/themes/menu-icons.md)), never Playnite's stock glyphs.
- The notification count badge (`Views/TopPanel.xaml`) uses `ControlCornerRadius` (rounded-md, like shadcn's Badge) instead of a pill: its width grows with the count, and `CornerRadiusFull` on a non-square element draws an oval in WPF (AGENTS.md, Control Corner Radii). `CornerRadiusFull` stays defined in `Constants.template.xaml` for custom CSS palettes but nothing in the theme uses it.
- The Details Card has no group titles: themes cannot ship localization, so groups are told apart by Separators and spacing.

- No glow, no lift, no pressed state on Play: shadcn draws none. The banner and the hover controls animate over art, so no `OpacityMask` sits behind them (the banner fades with a plain gradient).

## Not verified yet

Built and statically checked on Linux (XML, file allowlist, resource keys, StaticResource scope); **not yet loaded in Playnite**. First run checklist: follow standard list in `../AGENTS.md`. The new hover and empty states are not checked in Playnite at 125% / 150% display scaling (hover Play, covers and both cover buttons repeatedly; deselect the game; look for dark patches behind Play) and the empty tile is not checked against a ThemeModifier recolour.

Layout checks: the inset card's rounded corners over the library background image (details view), window buttons centered in the card header, the sidebar at each position (Settings → Appearance → Layout), the search placeholder hiding while typing, lucide icons in the top bar and on Library / Statistics, the white logo tile with black icon, and slider ranges ending under the thumb (grid zoom slider).

Game overview: the 384px Details Card beside the description (and at narrow window widths), the group Separators and the collapse of a group whose fields are hidden (the first visible group starts flush at the card padding), Badge wrapping in the 200px value column, Tabs inside the grid panel's scrolling pane.

## Previews

`art/preview-details.html` and `art/preview-settings.html` render `art/screenshot-details.png` and `art/screenshot-settings.png` (`scripts/take-screenshots.ps1 -Extension shade`). Motifs: the rounded-xl `background` card inset in the `sidebar` frame, the borderless `card` panels with 24px padding, ghost 32px icon buttons with the accent fill on the current view switch, the amber count badge on the bell (rounded-md, as in the XAML), and the muted label column of the Details Card with hairline group rules. The game page header is Play (default Button) plus icon-only 36x36 More (gear) and Edit (pencil) squares 8px apart, always visible; icons are the `Media.xaml` lucide geometries (gamepad logo, gear, pencil), not stand-ins. The Details Card value column is 112px (280 - 48 padding - 120 label), so chips wrap as in Playnite. Segoe UI is drawn with the bundled Selawik stand-in. Colors are `var(--token)` from `src/tokens.css`; the amber of the badge, the white logo tile with black icon, and the white slider thumb are literal, as in `Constants.template.xaml`. The art holds no shadcn/ui logo; the preview shows the theme's own name only.
