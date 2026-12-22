# Coinhop brief

Ambition: Showcase. Lens: castle and overworld. The library is a dark castle wall; opening a game steps out under a blue sky.
Dropped: a single-game HUD (does not read as "the series") and a title screen (too little structure for a library).

| Surface | Borrowed from | Where |
| --- | --- | --- |
| Library (game list, grid): seamless dark stone wall | castle levels | `Views/Library.xaml`, `LocalStoneWallTemplate` |
| Game page (both views): blue sky, pixel clouds, outlined hills | overworld levels | `LocalSkyTemplate` |
| Top bar: black bar, gray stone keys, gold when on | SMB3 status bar | `Views/TopPanel.xaml` |
| Rail: same black as the top bar, gold current item | SMB3 status bar | `Views/Sidebar.xaml` |
| Game list: bare rows on the stone, coin on hover, gold selected card | SMB3 level card | `DetailsViewItemStyle.xaml` |
| Ledge: grass on a stone shelf that breaks into pixels over the sky | World level floor meeting a castle | game overviews, `LocalLedgeTemplate` |
| Title: tilted block letters, each in one of four colors, black outline and side | the series' logo style (original lettering) | `art/font.py`, `LocalTitleFont*` |
| Play: gold block that bumps and pops a coin | question-style block | `PlayButton.xaml` |
| Metadata: dark HUD board | SMB3 status boxes | game overviews |
| Dialogs (settings, add-ons, editors): the same stone in three tones, darkest in the title band, library tone behind the navigation, one step lighter and out of focus behind the page | castle interior | `StandardWindowStyle.xaml`, `TreeView.xaml` |
| Grid: covers in a black outline, riveted gold frame on hover; 4px black line before the details panel | block edge | `GridViewItemStyle.xaml` |
| Menus: dark board with a brick course | status boxes | `ContextMenu.xaml` |

Motion: short and bouncy (90-360ms). One hero moment (block bump). No ambient loops outside running and progress.
Color rule: one color per zone. Dark stone holds the games, blue sky holds the open game, the HUD is near-black, gold marks selected, hovered and Play. The full color set appears once, in the title. Green otherwise means grass, running and good scores; red means exit, danger and low scores.
History: v1 (sky, green pipe rail, cyan plates, cream panels) had five saturated colors competing. An all-gray underground version fixed that but lost the Mario identity. An orange brick wall was tried behind the list and grid and was too loud next to covers.
Restraint: list rows, cover art and description text stay flat. No characters, no copied sprites, no official names.
