# Coinhop brief

Ambition: Showcase. Lens: a level-select mashup, where each surface borrows from one game of the series.
Dropped: a single-game HUD (does not read as "the series") and a title screen (too little structure for a library).

| Surface | Borrowed from | Where |
| --- | --- | --- |
| Page: open sky, clouds, far hills | 1985 sky, World hills | `Views/Library.xaml` |
| Status bar: black bar, key plates | SMB3 status bar | `Views/TopPanel.xaml` |
| Rail: green pipe | pipes | `Views/Sidebar.xaml` |
| Game list: route with level nodes, pink selected card | SMB3 world map | `DetailsViewItemStyle.xaml` |
| Banner: grass-and-dirt ledge | World level floor | game overviews |
| Play: gold block that bumps and pops a coin | question-style block | `PlayButton.xaml` |
| Metadata: cyan double-edged card | SMB3 status boxes | game overviews |
| Title band: brick course | brick blocks | `StandardWindowStyle.xaml` |
| Menus: status box with a brick course | status boxes | `ContextMenu.xaml` |

Motion: short and bouncy (90-360ms). One hero moment (block bump). No ambient loops outside running and progress.
Restraint: list rows, cover art and description text stay flat. No characters, no copied sprites, no official names.
