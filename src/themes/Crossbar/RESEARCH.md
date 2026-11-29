# Crossbar — research & sources

Source: the PlayStation 3 system menu (XMB, firmware 3.x-4.x, default "Original" theme), 2006-2017. Viewed in the browser pane on 2026-11-29; colours sampled with a canvas on the full-size images, nothing saved to the repo.

## Visual captures inspected

| Capture | Source URL / origin | What it shows (UI parts, states, lighting) |
|---------|---------------------|--------------------------------------------|
| Main bar, August colour | copetti.org PS3 article, `images/consoles/ps3/xmb/main.*.jpg` (1920x1080, real console) | Default violet gradient, lavender wave ribbon with sparkles; category row at 31% height (Video, TV, **Game**, Network, PS Store, Friends); selected category bigger, full white, label "Game" under it; item column above and below; selected item = big folder icon + 26px white title + 12px subtitle; clock capsule top right |
| Settings column | copetti.org `xmb/settings.*.jpg` | Settings category selected; 10 setting rows; **selected row "Video Settings" white with a soft white bloom behind the letters**, subtitle "Adjusts settings for video."; unselected rows white ~85%, rows above the bar ~70% |
| Game column over game art | copetti.org `xmb/game.*.jpg` | Selected game tile (ICON0 ratio 20:11) enlarged ~1.6x, title + date to its right; other game tiles stacked tight below at small size; background replaced by the game's own art (PIC1), XMB laid over it |
| Trophy list | copetti.org `xmb/trophies.*.jpg` | Second-level column: parent game icon on the left with a small ◂ arrow, list on the right; selected row large with a gap above and below; silver glass level card top right (star, "88", 50% gold bar) |
| Install dialog | copetti.org `xmb/installpkg.*.jpg` | Modal state: page goes flat `#101010`; a full-width band between two 2px `#9F9F9F` rules; lime progress bar in a bevelled grey track, centred "25%" |
| Classic black theme | gamerant.com `2024/11/ps3-xmb-menu-1.jpg` (1920x960) | Same layout over black with a silver wave and white sparkles; PS Store icon red |
| Game art background | pcgamesn.com `2022/01/rpcs3-xmb.jpg` (RPCS3, 1920x1080) | XMB over full-bleed game art; clock capsule reads on art; icons stay white silhouettes |
| Options (△) menu | manuals.playstation.net `ps3/current/imgs/xmb002.jpg` (433x249, official manual) | Options panel: full-height dark column sliding in from the right with a lit left edge; rows white, "Sort By ▸" arrow at the right edge; groups split by empty space, no rules; current row "Play" bold and glowing |

## Measured visual anatomy

- **Value ladder & accent budget (canvas-sampled):**
  - Ground (August): top right `#63749E`, top middle `#636B92`, top left `#595681`, middle left `#4C3B70`, bottom middle `#5F467D`, bottom left `#5D4174`, bottom right `#423B6E`. A diagonal: cool lilac-blue top right, warm violet-magenta bottom left, darkest band through the middle left.
  - Wave: a ribbon of thin bright strands (edges up to `#9F91C6`, i.e. white at ~45% over the ground) around a translucent body barely lighter than the ground (`#5A5284` on `#4C3B70`). Sparkle dust: 1-2px white points, densest along the ribbon.
  - Text: selected `#FFFFFF` with bloom; unselected rows `#E6DBFB` max (white ~85%); rows above the bar `#B9BDD6` (white ~70%); category icons at rest `#BCBFE0` (~70%), selected `#F5F9FF`.
  - Clock capsule: 1.5-2px rim `#A6AFD0` (white ~50%), fill a white-to-clear gradient (`#6F7AA2` at the clock, `#5E6D96` at the right edge).
  - Accent budget: there is no colour accent. ~92% ground + wave, ~8% white glyphs and text. Colour appears only in content (game icons) and system states: lime progress (`#98C135` top, `#6A8D19` body, `#C3C9BF` top highlight), track `#4A4A48` -> `#6F6F6D`, trophy gold (`#EED24D`, bar `#C2A52F` / `#8E7302`), store red (`#A92B2F`).
  - Modal ground `#101010`, dialog rules `#9F9F9F` (2px at 1080p).
  - Trophy card: silver glass `#C4C4C4` top sheen -> `#989898` body, 8px radius at 1080p.
- **Material & edge anatomy:** no borders, no panels, no shadows on the main screen. Everything floats: white silhouette icons with a top-lit gradient, text with a soft white bloom when selected. The only drawn edges are the clock capsule's thin rim (rounded left end, runs off the right edge), the trophy card's glass rim and the modal dialog's 2px rules. Options panel: near-black vertical gradient with a 1px lit left edge.
- **Typography voice:** the system font is FOT-Rodin (Fontworks, commercial): a Japanese gothic sans with open, slightly squarish Latin. Mixed case everywhere, never caps. Selected title ~26px at 1080p, rows ~22px, subtitles ~12px, clock ~22px with tabular digits. Weight contrast is small (selected rows are not bolder, only brighter and glowing). Stand-in: **M PLUS 1p** (OFL, M+ Project), Regular/Medium/Bold.
- **Proportions & negative space:** very airy. Category row sits at 31% of the screen height; the item column starts at 22% of the width. Row pitch ~70px at 1080p (icon 60px + gap), selected row gets ~1.6x the space. Left 10% of the screen is empty. Nothing is boxed.
- **Observed UI parts & state transitions:**
  - Category (horizontal) row: rest = 70% white icon; hover/current = icon grows ~1.35x, full white, label fades in under it; the whole row slides so the current one stays at the same x (≈150ms ease-out slide).
  - Item (vertical) column: rest = 85% white text; current = icon grows, text brightens to white and a bloom fades in, subtitle appears; the column slides vertically to keep the current row on the bar.
  - Options panel: slides in from the right (~200ms), the current row brightens and glows.
  - Modal: screen flattens to `#101010`, a band between two rules carries the message and progress.
  - Waves: drift continuously, very slowly (one period ~20-30s), background colour follows the month and dims at night.

## Sources

| What | Where (package, URL, version, license) |
|------|----------------------------------------|
| Tokens / palette | Canvas-sampled from the captures above (2026-11-29). No published tokens exist. |
| Components / captures | copetti.org "PlayStation 3 Architecture" (real console captures); manuals.playstation.net PS3 user's guide "About the XMB menu"; gamerant.com, pcgamesn.com articles. References only, never shipped. |
| Font | M PLUS 1p (M+ Project, OFL 1.1), `scripts/fonts/mplus1p/`, Latin + Cyrillic subset, stands in for FOT-Rodin. |
| Icons | Drawn for this theme (`src/Media.xaml`, `art/menu-icons.json`), white silhouettes in the XMB manner. No Sony icon, logo or face-button symbol is copied. |
