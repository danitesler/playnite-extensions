# Primo — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, Playnite 10.45+) named **Primo** (folder `Primo`, key `primo`), in the style of GitHub's **Primer** design system (`@primer/primitives` 11.10.0), on Primer's `dark` functional tokens (dark variant only).

**Unofficial fan theme**: not affiliated with, endorsed by or sponsored by GitHub, Inc.; "Primer" and "GitHub" are GitHub's names, used only to say what inspired the look. No GitHub logo, Octocat or other mark is drawn anywhere (the `mark-github` glyph must never be used as a UI icon or tile); the only GitHub-made assets are the MIT-licensed Octicons (`info/LICENSE-octicons.txt`, notice in `info/NOTICE-Primo.txt`). The add-on tile (`info/icon.png`) is the Octicons "stack" layers glyph in the default orange. Display name, Id and files: the Id `Primo_55D3FC28`, key, folder and `danitesler_primo.yaml` keep the original name so updates keep working.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md).

## Tokens

Keys are the shared vocabulary; the template names the Primer token behind each one.

`ButtonBackgroundBrush` holds Primer's default button fill (`control-bgColor-rest`), so Playnite's notification toasts, which read it too, share that color.

Primer has two accents: blue (`accent`) for focus, checked controls, selection and links; green (`button-primary`) for primary buttons and progress. Translucent tokens keep their alpha; the popup edge is flattened onto the overlay. Font: `fontStack-sansSerif` resolves to Segoe UI on Windows; Mona Sans is not bundled.

Siblings: Primer's other dark themes (`dark-dimmed`, `dark-high-contrast`, `dark-colorblind`, `dark-tritanopia`) use the same token names; swap the values in `tokens.css` from that theme's CSS.

*(Full token-to-key mapping: see `src/Constants.template.xaml`)*

## Component spacing (`src/Common.xaml`)

*(Control padding and dimensions: see `src/Common.xaml`)*

## Shell

GitHub's page layout: `bgColor-default` everywhere except one dark band (`bgColor-inset`) across the top, with no borders between regions.

| File | Primer behavior |
|------|-----------------|
| `Views/MainWindow.xaml` | Flat: sidebar and view on `bgColor-inset`, the same color as the header band. |
| `DerivedStyles/MainWindowStyle.xaml` | Window buttons as invisible IconButtons (32px, `MainWindowButton`) on the band, 16px from the top; close takes the danger hover. |
| `Views/Sidebar.xaml` | 44px compact navigation rail on the page color, no side gutter. Its top 64px is painted in the band color and holds the three-bars button (`MainMenuButton`, `PART_ElemMainMenu`). Main menu mark: `LocalPrimoMenuMarkTemplate`, a Primer overlay panel holding an action list (dot and line rows); hover grows the lines to full width in a 40ms stagger, open selects the first row (accent bar springs up on the panel edge, the dot turns accent). |
| `CustomControls/SidebarItem.xaml` | NavList item, icon only: 44x40 item with a 32px plate, 16px octicons in `fgColor-muted`; the current item gets the fill and NavList's 4x24 accent bar (2px radius) on the item's left edge, 2px outside the plate. |
| `Views/TopPanel.xaml` | AppHeader: 64px band, 16px padding; search (`TopPanelSearchBox`, TextInput medium, 272px), then the view controls, filters and notifications as invisible IconButtons; notifications show GitHub's unread dot. Progress is a 200x32 TextInput-style capsule at the right (amber pending dot, mono n/m, 3px blue foot bar, octicon-x cancel key). |
| `CustomControls/TopPanelItem.xaml` | Invisible IconButton, medium; toggled = `control-transparent-bgColor-selected`. |
| `Views/FilterPanelView.xaml`, `Views/ExplorerPanel.xaml`, `Views/Library.xaml` | Playnite's panels on Primer's base-size scale without separators; game art only while Playnite's window background setting is on, at full strength with Playnite's own darken and blur (repo rule "Window background"), in the content layer under the solid band. |
| `Views/DetailsViewGameOverview.xaml`, `Views/GridViewGameOverview.xaml` | GitHub's repository page. Header: icon and name (20px semibold) on the left; Edit (IconButton, octicon pencil), More (octicon gear, `IconOptions`) and green Play on the right; a rule under it. Main column: README Box (GroupBox "Description") and a Notes Box. 296px sidebar (BorderGrid) holding every metadata field Playnite can show, each a 12px semibold `fgColor-muted` label over its value (as an issue's sidebar lists Assignees and Labels), in six sections split by 1px `borderColor-default` rules (progress, scores, about, tags as topic tags, library, links; see `docs/themes/reference.md`). A section whose fields are all hidden collapses with its rule. No art, no cover. The grid panel uses the same two columns (a 280px sidebar on the right); no tabs. Fields left out are parts Playnite skips. |


**Settings chrome** (`DefaultControls/TreeView.xaml`, `DerivedStyles/StandardWindowStyle.xaml`, `WindowBarButton.xaml`): the Settings section list is GitHub's repository Settings sidebar, Primer NavList items: 30px rows in the body face, each a plate with the control radius inset 8px. Hover is only the transparent hover plate (Primer changes just the fill); selected is the selected plate plus NavList's 4px rounded accent pill on the row's left edge, outside the plate. Children sit under a 1px guide. The title band is 44px on `bgColor-inset`: a muted octicon and the semibold title as the current UnderlineNav tab, with its 2px accent underline sitting on the 1px closing border; no other ornament. Caption buttons are 32px IconButtons.

## Components

*(Standard control mapping follows `../AGENTS.md`; see `src/DefaultControls/` and `src/DerivedStyles/`)*

Interactive layer. Primer is near-instant: 80ms on `cubic-bezier(0.65, 0, 0.35, 1)`, no transforms, no ripple (details in `RESEARCH.md` -> Motion):

| File | What it does |
|------|--------------|
| `DerivedStyles/PlayButton.xaml` | Primary button: the hover step fades in over the rest plate in 80ms. No pressed layer (no primary active color is mapped; Primer's `:active` is an instant switch). |
| `DerivedStyles/GridViewItemStyle.xaml` | Focus-outline-shaped ring on hover is its own layer fading in and out in 80ms; selected stays static. |
| `DerivedStyles/GridViewItemTemplate.xaml` | New. Shade 0.5 and the two 40px IconButtons (Play primary, Info default with its border) fade in 80ms, 40ms apart. No rise or scale. Octicons glyphs in `Media.xaml`: `IconInfo`, `IconDownload`, and `IconPlay` drawn on the 16px grid in Octicons' style (the set has no play glyph). |
| Running game (`RunningIndicatorBrush` = `fgColor-success`) | Primer's status dot and spinner with a skeleton shimmer, calm and ornament-free. **Launching** (2.0s loop, 1.45s travel, ease-out): a wide symmetric soft band (three-stop mask, no hard head) drifts across the row, cover or Play slab, a 2px rounded foot fills in step, and the dot swaps for Primer's 1.5px arc spinner (two turns per loop). **Running:** the spinner is gone, the dot breathes 0.55 to 1 and the frame and tint 0.72 to 1 over 3.2s; the foot stays full. Slab: success plate with a `RunningBreath` layer (`ShellBackgroundBrush`, the theme has no `ScrimBrush`, 0 to 0.07) and the dark label (5.1:1 worst); Cancel only on RUNNING + hover of the button (`Self`), hover plate lifted while launching or running. |
| Menus (`ContextMenu.xaml`, `Menu.xaml`, `ComboBox.xaml`, `CustomControls/ComboBoxList.xaml`, `FilterSelectionBox.xaml`) | Every menu and dropdown list is a Primer ActionMenu: one Overlay (`LocalActionOverlayTemplate`, borderRadius-large, 1px ring) around 32px ActionList items with an 8px gutter and a fixed 24px leading column; hover fades the transparent hover plate in (80ms) while NavList's 4x24 accent pill grows in the gutter; shortcuts are KeybindingHint kbd keys; dividers are ActionList.Divider edge to edge; Exit is the danger variant (red label, danger hover plate with a white label); checked and chosen rows the leading check (`docs/themes/menus.md`). |
| `Views/*GameOverview.xaml` | Banner fade is a flat tint plus a gradient on top (`PageRoot` on `WindowBackgourndBrush`) instead of a mask. Empty state: Primer Blankslate (muted Octicons `cursor` as an inline path because the validator allows no new `Icon*` keys, semibold heading), static, as Blankslate has no motion. |

## Deviations from Primer

- Corner radii: no `CornerRadiusFull` is used by any template (the key exists for completeness); buttons, chips, rows and inputs use `ControlCornerRadius` (`borderRadius-medium`), the slider tracks 4 and knob 6 are explicit numbers.

- Header search and icon buttons use the invisible variant (no edge) to keep the band quiet; the search input keeps its edge.
- No shadows: the Overlay keeps only the 1px ring `shadow-floating-small` starts with.
- `GlyphColor` is `bgColor-accent-emphasis` (`#1f6feb`) because Playnite also uses it as a fill under white text; Primer's link color (`fgColor-accent`, `#4493f8`) is a little lighter.
- Menu icons are octicon PNGs in `src/Images/Octicons` (48px, `fgColor-muted`; `fgColor-danger` for exit and remove), referenced by path because Playnite rebuilds TextBlock icons from their glyph and font. They don't follow a token change; the list, colors and Octicons tag are in `icons.json`, so after a palette change update the colors there and run `.\scripts\render-icons.ps1 -Extension primo`.
- Overview fields have visible labels, not octicons with a tooltip: there are 25 fields and Octicons for a handful, and the sidebar has no section headings because themes cannot ship localization (sections are told apart by the rules and spacing).

## Previews

`art/preview-details.html` and `art/preview-settings.html` use the Octicons paths of `src/Media.xaml`, `var(--token)` colors and the bundled Selawik stand-in for Segoe UI. Motifs: the dark header band running through the rail, 32px invisible IconButtons with the unread dot, NavList selection with the 4x24 accent bar, Boxes with a muted header, topic-tag chips, green primary Play. No GitHub mark is drawn.

## Not verified yet

Built and statically checked on Linux; **not yet loaded in Playnite**. First run checklist: follow standard list in `../AGENTS.md`. Also: green default buttons in dialogs, the coral tab bar alignment, the thick radio ring, the inside focus outline on green and blue buttons, the Box headers in settings, the leading check in dropdowns, and the checkbox mark.

Layout checks: the band continuing through the sidebar's top, the right-hand cluster at narrow widths, the current-item bar next to the selected sidebar item (not clipped), the unread dot, the pill-shaped slider knob.

Known limit: the header band belongs to the library view, so on other views (Statistics, add-on views) only the sidebar's top shows the band color.

Game overview: the two-column page at narrow pane widths (the sidebar is a fixed 296px), topic-tag wrapping, the sidebar sections and the collapse of a section whose fields are hidden (the first visible section starts flush under the heading), long install folders wrapping, the green Play next to More and Edit.

Interactive layer: hover and empty states are not checked in Playnite at 125% / 150% display scaling (hover Play and the cover buttons repeatedly, deselect the game, look for dark patches behind Play) or against a ThemeModifier recolour. Primer's overlay entrance was not researched, so the cover buttons only fade; the 80ms ease may read as instant, which is Primer's intent. `IconPlay` is drawn by hand in Octicons' style.
