# Theme plugin integration standard

Every Desktop theme in this repo follows one plugin integration standard across the top bar, cover tiles, game overview header, media showcase, tab strip, and metadata pane. Themes stay standalone at runtime (no shared XAML file shipped), while sharing the exact same plugin contracts, collapse rules, height math, ThemeModifier defaults, and automated tests.

**Reference implementation:** `src/themes/Baylight/` (see [Baylight/PLUGINS.md](../../src/themes/Baylight/PLUGINS.md)).
**Shared builders:** `scripts/overview-generator.mjs` and `scripts/lib/theme-plugins.mjs`.
**Tests:**
- Static contract checks: `npm run test:plugins` (`tests/ThemePluginIntegrationTests.mjs`)
- Real WPF layout & behavior checks: `pwsh -STA -File tests/wpf/PluginIntegrationRegressionTests.ps1` (also run automatically by `scripts/check-all.ps1`)

---

## 1. Screen zones and virtualization rule

| Zone | File | Allowed plugin content |
|------|------|------------------------|
| Top bar | `Views/TopPanel.xaml` | `BackToGameTopButton` (right-docked before main menu), `UniPlaySongStateBridge` (outside `TopPanelMainAndPluginHost`), single Now Playing pill + idle Play fallback inside `PART_PanelMainPluginItems` |
| Details game list row | `DerivedStyles/DetailsViewItemTemplate.xaml` | **Hover-only** right-docked `DuplicateHider_SourceSelector` gated by `ShowDuplicateHiderIcons` + `IsMouseOver` (`SourceSelector` skips all work while `Collapsed`). **0 heavy/eager plugin hosts** (Finding F1) |
| Grid cover tile | `DerivedStyles/GridViewItemTemplate.xaml` | **Hover-only** top-left `NewsViewer_PlayersInGameViewerControl` (gated by `ShowGridPlayerCount`) and **hover-only** bottom-left `DuplicateHider_SourceSelector` (gated by `ShowDuplicateHiderIcons`); 0 heavy/eager plugin hosts (Finding F1) |
| Game page hero & header | `Views/DetailsViewGameOverview.xaml`, `Views/GridViewGameOverview.xaml` | `BackgroundChanger_PluginBackgroundImage`, optional `ExtraMetadataLoader_VideoLoaderControlAlternative`, `BackgroundChanger_PluginIconImage`, `ExtraMetadataLoader_LogoLoaderControl` (with mandatory `PART_TextDisplayName` fallback), 3-state `NewsViewer_PlayersInGameViewerControl` pill above icon + title (with muted `"No data"` badge on non-Steam/unavailable games so hero height stays constant), `BackToGame` button, `DuplicateHider_ContentControl` (gated by `ShowDuplicateHiderIcons`, supporting `MoreThanOneCopy` and `ShowSingleIcon`), `HowLongToBeat_PluginProgressBar` |
| Game page Media showcase | Both overviews (above `PART_ElemDescription` in Info) | `SteamScreenshots_SteamScreenshotsViewControl` (default), `ExtraMetadataLoader_VideoLoaderControl`, `ScreenshotUtilities_ScreenshotViewerControl`, `ScreenshotsVisualizer_PluginListScreenshots` |
| Game page tab strip | Both overviews + `DefaultControls/TabControl.xaml` | Full-width single-row standard theme `<TabControl x:Name="{prefix}TabControl" Tag="HeaderOnly" HorizontalAlignment="Stretch">` + `<TabItem>`s (**Info**, **Achievements**, **News**, **DLCs**, **Notes**, **Related**); inherits each theme's own `TabControl` / `TabItem` design and hides when only Info is visible |
| Metadata sidebar / pane | Both overviews | ThemeExtras status dropdown, rating, favorite, hidden and links inside the `Meta*` rows; `Achievements` preview (on top, above `GameActivity`), `GameActivity`, `HowLongToBeat`, `DLC & Compatibility` pills, `Languages` (`CheckLocalizations`), then the 6 `Meta*` groups (`LibraryManagement_PluginFeaturesIconList` replaces `PART_ItemsFeatures`) |

---

## 2. Supported vs unsupported plugins

### Supported plugins

Every wrapper (card, pill, heading, tab) must obey the **zero-empty-chrome contract**: when a plugin is absent or a game has no data, zero borders, headers, placeholders, or empty tabs remain visible (except **Notes** and **Related** tabs, which stay visible whenever their plugin is installed and render an explicit empty state).

| Plugin | Host control(s) / bindings | Zone | Collapse / visibility rule | Notes |
|--------|----------------------------|------|----------------------------|-------|
| **Playnite Achievements** | `PlayniteAchievements_AchievementButton`, `{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.*}` | Sidebar card, Achievements tab | Sidebar: `ModernTheme.HasAchievements == True`. Tab: instant on 9 supported libraries + `HasAchievements` fallback | Needs plugin setting `EnableAchievementButtonControl` on for the expand icon |
| **SuccessStory** (legacy) | `SuccessStory_PluginList`, `{PluginSettings Plugin=SuccessStory, Path=HasData}` | Achievements tab | Only when `PlayniteAchievements` is **not** installed and `HasData == True` | Fallback only; never duplicates Playnite Achievements |
| **GameActivity** | `PART_CustomGameActivityButton`, `{PluginSettings Plugin=GameActivity, Path=*}` | Top of metadata pane | `ShowGameActivity == True` and `HasData == True` (`FallbackValue=PluginUnavailable`) | Expand arrows icon (`&#xE740;`) opens full stats via `Button.Click` class handler (Finding F16) |
| **Extra Metadata Loader** | `ExtraMetadataLoader_LogoLoaderControl`, `ExtraMetadataLoader_VideoLoaderControl`, `ExtraMetadataLoader_VideoLoaderControlAlternative` | Hero logo, Media Trailer source, optional hero video | Logo: `EnableLogos && IsLogoAvailable && HasContent`. Trailer: `IsAnyVideoAvailable && EnableVideoPlayer`. Hero video: `EnableAlternativeDetailsVideoPlayer && IsAnyVideoAvailable` | Text title always falls back when logo absent; trailer transport bar re-drawn (Section 4) |
| **SteamScreenshots** (repo plugin) | `SteamScreenshots_SteamScreenshotsViewControl` | Media showcase: **Steam** (default) | Inside `SteamScreenshotsGameScope` (Steam plugin ID or `Source.Name == "Steam"`) + `IsControlVisible` | 12 s timed skeleton + 480 px main image cap |
| **Screenshot Utilities** | `ScreenshotUtilities_ScreenshotViewerControl` | Media showcase: **Store** | `IsViewerControlVisible && HasContent && Visibility == Visible && Content.Visibility == Visible` | Capped at `MaxHeight="480"` |
| **ScreenshotsVisualizer** | `ScreenshotsVisualizer_PluginListScreenshots` | Media showcase: **Captures** | `HasData == True` | Capped at `MaxHeight="480"` |
| **NewsViewer** | `NewsViewer_NewsViewerControl`, `NewsViewer_PlayersInGameViewerControl` | Header pill, Grid tile (hover), News & Reviews tab | Header/Grid: `NewsViewer` installed (`ShowGridPlayerCount` on Grid). Tab: instant on Steam + `ReviewsAvailable` fallback | Full natural height, no inner scrollbar (Finding F17); single-article view only (Finding F8) |
| **ReviewViewer** | `ReviewViewer_ReviewsControl` | News & Reviews tab | `IsControlVisible == True` | `MaxHeight="480"` |
| **Play Notes** | `PlayNotes_NotesViewerControl` | Notes tab | Tab visible whenever `PlayNotes_4208657d-4f78-42d2-968f-39f24de275e1` is installed | Simplified toolbar + `MinHeight="180"` editor + empty-state hint |
| **Game Relations** | `GameRelations_SameSeriesControl`, `GameRelations_SimilarGamesControl`, `GameRelations_SameDeveloperControl`, `GameRelations_SamePublisherControl` | Overview bottom shelf + Related tab (shared host) | Each group checks `HasContent && Content.Visibility == Visible`; Overview shelf hides when all 4 empty; Related tab always visible when installed | Compact `28×26` `<` / `>` button pair under each overflowing carousel (Info + Related), collapsed when content fits, disabled at left/right scroll edges; 2.5 s skeleton + empty state in Related tab |
| **HowLongToBeat** | `HowLongToBeat_PluginButton`, `HowLongToBeat_PluginProgressBar`, `{PluginSettings Plugin=HowLongToBeat, Path=*}` | Sidebar 3-tier card, action bar progress bar | `HasData == True` (and `EnableIntegrationProgressBar` for bar); 0 h tiers collapse individually | Page only; never on list rows or grid tiles (Finding F1) |
| **CheckDlc** | `CheckDlc_PluginButton`, `CheckDlc_PluginListDlcOwned`, `CheckDlc_PluginListDlcNotOwned` | DLCs tab only (no sidebar row) | Tab shows whenever CheckDlc is installed; owned/not-owned sections collapse on `HasContent`, `Visibility`, `Content.Visibility` or `ItemsSource.Count == 0` | Each list host has an explicit `Height` from its item count (`Min(Max(n, 1) * 196, 392)`, two rows): `PluginListDlc` binds its own height to the host's, so a `MaxHeight`-only host lays it out at 0 px (the empty DLC lists users saw). `{prefix}DlcEmptyState` says "No DLC found for this game." when there is nothing |
| **SystemChecker** | `SystemChecker_PluginButton`, `PART_CustomSysCheckerButton`, `{PluginSettings Plugin=SystemChecker, Path=*}` | Sidebar Compatibility pill | `HasData == True` | Icon + text label (never color alone); its button opens the full comparison |
| **CheckLocalizations** | `CheckLocalizations_PluginButton`, `CheckLocalizations_PluginFlags`, `CheckLocalizations_PluginListLanguages` | Sidebar Languages card; flags in `{prefix}LocalizationFlags`, a dark plate in the page's top-right corner | `HasData == True` (expander checks `EnableIntegrationListLanguages && HasContent`; flags also check `EnableIntegrationFlags`) | Flags wrap inside `MaxWidth="360"`; written by `scripts/lib/theme-flags.mjs` |
| **LibraryManagement** | `LibraryManagement_PluginFeaturesIconList` | `PART_ElemFeatures` inside `MetaTags` | Replaces `PART_ItemsFeatures` when `EnableIntegrationFeatures && HasData && HasContent`; native text restores otherwise | Zero duplicate feature lists |
| **BackgroundChanger** | `BackgroundChanger_PluginBackgroundImage`, `BackgroundChanger_PluginIconImage` | Hero backdrop, header title icon | Hero: `HasDataBackground && EnableBackgroundImage` (stays visible when the inline Media trailer plays — Finding F19). Icon: pure WPF `HasContent && Visibility == Visible` | Page only; never on grid tiles or list rows (Findings F1, F7) |
| **DuplicateHider** | `DuplicateHider_ContentControl`, `DuplicateHider_*` style & icon keys | Action bar switcher | `MoreThanOneCopy == True` and ThemeModifier `ShowDuplicateHiderIcons == True` | Page only; monochrome launcher PNGs in `src/Images/Icons/` |
| **BackToGame** | `{PluginSettings Plugin=BackToGame, Path=IsRunning / ActivateGame}`, `{DynamicResource LOCBackToGame}` | Top bar pill, game page action bar | `IsRunning == True` (`FallbackValue=Collapsed`) | Zero chrome when idle or uninstalled |
| **UniPlaySong** | Native items inside `PART_PanelMainPluginItems` + `UniPlaySongStateBridge` | Top bar | Plugin settings + active track state | Consolidated to single Now Playing pill when playing, Play button fallback when idle |
| **GameHoverDetails** (repo plugin) | None (independent extension) | Library tiles | Plugin-managed | Suppresses hover inside game overviews and achievement views (Finding F10) |
| **ThemeExtras** | `ThemeExtras_SettableCompletionStatus`, `ThemeExtras_UserRating`, `ThemeExtras_SettableFavorite`, `ThemeExtras_SettableHidden`, `ThemeExtras_Links` | Metadata pane | Plugin installed; native rows otherwise | Required in every theme, see [ThemeExtras controls](#themeextras-controls-and-caption-alignment-every-theme) |

### Unsupported plugins and forbidden patterns

| Item | Reason |
|------|--------|
| **`ThemeExtras_Banner` / `ThemeExtras_BannerData`** | **Forbidden.** The plugin's banner cache dereferences a missing default banner and throws an unhandled `NullReferenceException` in `Extras.BannerCache.GetBanner(Game)` (Finding F5). The other ThemeExtras controls do not touch it and are required. |
| **Plugin controls in `DetailsViewItemTemplate.xaml`** | **Forbidden.** Playnite instantiates every named plugin host once per visible row, causing scrolling and icon-loading stutter even when `Collapsed` (Finding F1). |
| **Multiple plugin controls in `GridViewItemTemplate.xaml`** | **Forbidden.** Only `NewsViewer_PlayersInGameViewerControl` (hover-only, gated by `ShowGridPlayerCount`) is permitted on grid tiles. Never mount `BackgroundChanger_PluginCoverImage`, `DuplicateHider_SourceSelector`, `PlayniteAchievements_*`, `SuccessStory_*`, `SystemChecker_*`, `HowLongToBeat_*`, or video players on tiles. |
| **Multi-article NewsViewer feed + "Load More"** | **Not possible in pure theme XAML.** Upstream `NewsViewerControl` stores articles in a private `List<SteamNewsArticle> newsNodes` field and exposes only `CurrentNewsArticle` (Finding F8). |
| **Inline SystemChecker min/rec hardware comparison table** | **Not exposed by upstream plugin.** Show the detected-hardware table (`DetectedOs`, `DetectedCpu`, `DetectedGpu`, `DetectedRam`, `RecommendedStorage`) plus `PART_CustomSysCheckerButton` ("Full Comparison"). |

---

## ThemeExtras controls and caption alignment (every theme)

### ThemeExtras (`felixkmh_Extras_Plugin`)

Both game pages carry five ThemeExtras hosts, written by `node scripts/theme-extras.mjs <overview.xaml>` (`writeOverviews` calls it). The plugin supplies the data; the theme draws every control with its own styles. Without the plugin the native rows stay and the added rows collapse.

| Host | Where | Drawn as | Native fallback |
|------|-------|----------|-----------------|
| `ThemeExtras_SettableCompletionStatus` | Value cell of `PART_ElemCompletionStatus` | The theme's `ComboBox`, starting at the top of its row (`Margin="0,0,0,-4"`) | `PART_ButtonCompletionStatus` |
| `ThemeExtras_UserRating` | `{prefix}ExtrasUserRating` row after `PART_ElemUserScore` | Clickable stars in the pane's value ink (`Extras_FilledStarBrush` / `Extras_EmptyStarBrush`) with the score beside them | `PART_ElemUserScore` (inside `{prefix}ExtrasNativeScore`, collapsed while the plugin is installed) |
| `ThemeExtras_SettableFavorite` | `{prefix}ExtrasFavorite` row after `PART_ElemAdded` | The theme's `CheckBox` | none |
| `ThemeExtras_SettableHidden` | `{prefix}ExtrasHidden` row | The theme's `CheckBox` | none |
| `ThemeExtras_Links` | Value cell of `PART_ElemLinks` | `PropertyItemButton` links with the site icon | `PART_ItemsLinks` |

Rules:
- Visibility comes from a `DataTrigger` on `{PluginStatus Plugin=felixkmh_Extras_Plugin, Status=Installed}` = `True` (it returns a bool, finding F4).
- A settable host holds an empty `UserControl`: draw it with an implicit `UserControl` style **template** in `ContentControl.Resources` and bind `{Binding Value, Mode=TwoWay}`.
- Added rows are clones of the theme's Completion Status row, so they keep its caption, columns and spacing. Their captions are `LOCUserScore`, `LOCGameFavoriteTitle` and `LOCGameHiddenTitle`.
- The plugin reads `Extras_FilledStarBrush` / `Extras_EmptyStarBrush` by name. Define both on the host as a `DrawingBrush` whose `GeometryDrawing` uses `{DynamicResource <value ink>}`: a theme file may not `StaticResource` another file's brush or read a Color key, and this way ThemeModifier edits reach the stars. The validator allows these two names.
- The plugin lists an unnamed "no status" option first, which draws as a blank row on top of the dropdown. The status `ComboBox` is tagged `Tag="HideEmptyOption"` and every theme's `ComboBoxItem` style (`DefaultControls/ComboBox.xaml`) collapses an item with an empty `Name` inside such a box. `scripts/theme-extras.mjs` writes both; clearing a status is done in Playnite's edit dialog or right-click menu.
- The status `ComboBox` is `Focusable="False"`: a focused one changes the status on mouse wheel while the page scrolls.
- **The dropdown is never cut off.** No negative top margin: the metadata pane clips, and a field pushed above its row loses its top edge. A 32px field is taller than a text line, so the native value and its caption are dropped to meet the dropdown text instead (`CompletionStatusDrop` in `scripts/data/metadata-alignment.json`, calibrated from the measurements). Where the pane's negative margins cut into the first row, add `"top": <px>` to that entry and raise `drop` by the same amount.
- **Rows stay inside their slot.** A theme that sizes rows from the viewport width insets them with `Padding`, not horizontal `Margin`, or each row is wider than its slot and gets clipped. The `{prefix}MetadataGroups` negative bottom margin must not be larger than the last row's own bottom margin, or the links lose their lower edge.
- Playnite hides `PART_ElemCompletionStatus` for a game with no status, so that game gets its first status from the right-click menu.
- Page only: never on list rows or grid tiles.
- **Never `ThemeExtras_Banner` / `BannerData`** (finding F5).
- Not used: `CommunityRating` / `CriticRating` (themes draw their own score art), `EditableTags`, `CompletionStatusComboBox` (styled by the plugin, not the theme), `MediaElementControls`.

### Metadata caption alignment

Every caption in the metadata pane sits on the baseline of the first line of its value, and no caption is clipped. WPF cannot align baselines across grid columns, so each theme's offsets are measured in real WPF, stored in `scripts/data/metadata-alignment.json` (caption `VerticalAlignment="Top"` plus `Margin`) and applied by `writeOverviews`. Never center a caption against a value that can wrap.

After changing a metadata font, size or row layout, and for every new theme (repeat until it passes, normally two or three rounds):

```powershell
pwsh -STA -File tests/wpf/MetadataAlignmentRegressionTests.ps1 -Keys <key> -Report artifacts/alignment.json
node scripts/metadata-alignment.mjs --calibrate artifacts/alignment.json
```

Plain-text rows need air: aim for at least 8px between one value line and the next. Where a theme's rows sit tighter, set `"TextRowPadding": { "padding": "0,4" }` on its entry in the same data file. It pads the text, checkbox and status rows only, never chips or score art.

The test (also run by `scripts/check-all.ps1`) checks every row in both views, with and without ThemeExtras, and needs build drops. It also fails any ThemeExtras control that a parent clips on any side, and any native caption or value clipped top or bottom (default pane position only).

---

## 3. Game page hero, header, and action bar

- **Hero priority stack** (bottom to top, inside `HeroArt`):
  1. Native `PART_ImageBackground` (collapsed **only** when `BackgroundChanger` background is active — never collapsed on `ExtraMetadataLoader.IsVideoPlaying`, because the inline Media trailer also sets `IsVideoPlaying == True`; Finding F19).
  2. `BackgroundChanger_PluginBackgroundImage` (visible when `HasDataBackground && EnableBackgroundImage`, stays visible during inline Media trailer playback).
  3. `ExtraMetadataLoader_VideoLoaderControlAlternative` (visible only when `EnableAlternativeDetailsVideoPlayer && IsAnyVideoAvailable`, layered above the static hero art when enabled).
  4. Dark vertical gradient scrim (`ScrimBrush` / `PopupBackgroundBrush` at `Opacity="0.45"`, visible only when `EnableAlternativeDetailsVideoPlayer && IsAnyVideoAvailable && IsVideoPlaying`) so foreground header typography remains readable over bright hero video frames without darkening static banners during inline trailer playback.
  5. Theme's `bannerDarkeningFloor()` and bottom fade into the page.
- **Title icon:** Native `PART_ImageIcon` stays visible underneath; `BackgroundChanger_PluginIconImage` overlays it using **pure WPF `ElementName` triggers** (`HasContent == True` and `Visibility == Visible`, never `{PluginSettings}`) so `SidePanelCloseButtonRegressionTests.ps1` parses cleanly without Playnite assemblies.
- **Logo with mandatory fallback:** `ExtraMetadataLoader_LogoLoaderControl` (`MaxHeight="136"` in Details, `96` in Grid) shows when `EnableLogos && IsLogoAvailable && HasContent`; `PART_TextDisplayName` hides on that exact same condition and shows immediately otherwise.
- **3-state live player count pill** (directly under logo/title, visible whenever `NewsViewer` is installed):
  1. **Live count:** `NewsViewer_PlayersInGameViewerControl`'s inner `Button` styled as one unified themed pill (`● N playing`, green `PositiveRatingBrush` dot, clickable to open SteamDB).
     - **Compact count (details view, grid overview and grid tile):** NewsViewer's `Content` is a bare `int`, so the pill's template draws it with a `PlayerCountText` `TextBlock` (never a `ContentPresenter`, which prints `299000`) bound to `Content` through Playnite's `MathConverter` with `ConverterCulture="en-US"`: `999`, `1K`, `1.2K`, `142.9K`, `1.9M`, `2.5B`. One decimal, truncated (1999 is `1.9K`), `.0` dropped. The expression lives in `scripts/lib/theme-player-count.mjs` (`PLAYER_COUNT_FORMAT`), enforced by `Test-PlayerCountFormat` (`validate-extension.ps1`) and `tests/ThemePluginIntegrationTests.mjs`.
  2. **Loading...** (`{prefix}PlayersLoadingPill`): first 4 seconds on Steam games while `NewsViewer_PlayersInGameViewerControl.ActualWidth == 0`.
  3. **No Data** (`{prefix}PlayersNoDataPill`): gray dot + `No Data` when `ActualWidth == 0` and loading has finished (or non-Steam game with NewsViewer installed).
- **Action bar:** Play / ContextAction + `RunningActionIndicator`, `BackToGame` button (`IsRunning`), `DuplicateHider_ContentControl` wrapped in a `ShowDuplicateHiderIcons` gate (`MoreThanOneCopy == True`), equal square More / Edit buttons, and compact `HowLongToBeat_PluginProgressBar` underneath when `HasData && EnableIntegrationProgressBar && HasContent`.

---

## 4. Media showcase and height contract

Placed directly above `PART_ElemDescription` inside the **Overview** tab (never a separate top-level Media tab).

- **Header row (`{prefix}MediaHeader`):** `MinHeight="42"`, `"Media"` heading on the left (`HeadingTextBlock`), right-aligned source subtabs (`{prefix}MediaSubtabs`) on the right.
  - **Deterministic at `t = 0ms` (no pop-in, no tab switching):**
    - `{prefix}HasSteamMedia` evaluates deterministically from `SteamScreenshotsGameScope.Visibility == Visible` and `{PluginStatus Plugin=SteamScreenshots_8e77fe31-5e62-41e2-8fa2-64844cfd5b6b, Status=Installed} == True` — **never** on async `SteamScreenshots.IsControlVisible`.
    - When `Trailer` was already selected (`{prefix}SrcTrailer.IsChecked == True`) and the user switches games, `{prefix}TrailerCheckPending` + `{prefix}TrailerHoldActive` holds `Trailer` active for `0.65 s` while ExtraMetadataLoader checks the new game, preventing a flash to `Steam` screenshots before the trailer loads; if the new game truly has no trailer, it disables `Trailer` and switches cleanly to `Steam` once the check expires.
  - **Zero inner dividers/margins inside `SteamScreenshotsGameScope`:** strip any legacy per-theme `"Screenshots"` heading, divider (`LOC_SteamScreenshots_SteamScreenshotsLabel` / `LOCScreenshotsLabel`), `GroupBox` chrome, or inner bottom `Margin` inside `SteamScreenshotsGameScope` so `Steam` and `Trailer` start at identical `y = 0` under `{prefix}MediaHeader` and end at identical `599 px` (`W*9/16 + 119`) above `{prefix}MediaCarousel`'s single `Margin="0,0,0,20"` — zero vertical jump when toggling `Steam` ↔ `Trailer`.
  - **No hover background on the Steam main screenshot image:** `SteamScreenshots_SteamScreenshotsViewControl`'s `ContentControl.Resources` must include a `<Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">` with a `DataTrigger` on `Content.Stretch == Uniform` (which matches only the main screenshot `<Button>` wrapping `<Viewbox>`, leaving the `<` / `>` thumbnail strip arrows with their normal theme button style) that sets `Background="Transparent"`, `BorderThickness="0"`, `Padding="0"`, and a plain transparent `<ControlTemplate>` so hovering the letterboxed main image never flashes a theme button hover fill.
  - **Disappears immediately when there is no media:** on non-Steam games (or when SteamScreenshots is uninstalled) with no Trailer, Store, or Captures, all four availability trackers (`{prefix}HasSteamMedia`..`{prefix}HasCapturesMedia`) are `Collapsed` at `t = 0ms`, collapsing both `{prefix}MediaHeader` and `{prefix}MediaCarousel` to `0 px`.
  - **Only visible with 2+ media plugin sources:** if only one media plugin is installed/present (e.g., SteamScreenshots alone without ExtraMetadataLoader video enabled, Store, or Captures), `{prefix}MediaHeader` stays **Collapsed** from `t = 0ms` — no `"Media"` title and no subtabs, just the loading skeleton and screenshots directly above Description.
  - **Disabled `Steam` / `Trailer` buttons when unavailable:** when both `SteamScreenshots` and `ExtraMetadataLoader` (`EnableVideoPlayer=True`) are installed and the selected game has at least one media source (e.g., Steam game with no trailer, or non-Steam game with trailer only), the missing source's subtab host (`{prefix}SrcSteamHost` / `{prefix}SrcTrailerHost`) stays visible with `IsEnabled="False"`, dimmed (`Opacity="0.35"`, `Cursor="Arrow"`, no hover/selection plate) in `LocalMediaSubtabButtonStyle`, and an explanatory tooltip (`ToolTipService.ShowOnDisabled="True"`). Active-tab highlighting binds `Tag="{Binding Visibility, ElementName={prefix}MediaPane*}"` so the actually visible pane is always the highlighted tab even when the default `Steam` tab is disabled.
- **Sources (in order):** **Steam** (default), **Trailer**, **Store**, **Captures**.
- **Exact height parity contract** (so switching between Steam Screenshots and Trailer never shifts Description):

| Component | Formula (`W` = pane width in DIP) | At wide window (`W*9/16 > 480`) |
|-----------|-----------------------------------|---------------------------------|
| Steam big screenshot (`Viewbox` style inside `SteamScreenshots_SteamScreenshotsViewControl`) | 16:9 of `W`, capped by `MaxHeight="480"` | **480** |
| Steam pane (`{prefix}MediaPaneSteam` `MinHeight` when `{prefix}HasSteamMedia == Visible`; `0` while loading/empty) | `(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)` | **599** (`480 + 119` thumbnail strip) |
| Steam loading skeleton (`skeletonHeight` / `SteamScreenshotsSkeletonTemplate`) | Notify-mode `Border`: `(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)`; template mode: 16:9 hero capped at `480` (`Viewbox MaxHeight`), an `8` px gap and a thumbnail row fixed at `111` (a `RowDefinition`, never a scaled strip or a fixed short 110–220 px box); inline Notify mode splits its `Border` into the same `*` / `8` / `111` rows. The loader has **no outer `Margin`** (the plugin control in its cell has none), so it hides without moving the page. `tests/wpf/SteamScreenshotEmptyRegressionTests.ps1` renders every template at 640 and 1100 px and fails on any other height. `scripts/steam-loader-skin.mjs` and `scripts/steam-skeleton-skin.mjs` write the themed tiles and run from `writeOverviews`. | **599** |
| Trailer video box (`Height`) | `(x * 9 / 16 > 480) ? 537 : (x * 9 / 16 + 57)` | **537** |
| Trailer control bar (`{prefix}TrailerControls`) | `8` top margin + `54` bar (`6+6` padding, `1+1` border, `40` button height) = **62** | **62** |
| Trailer total height | `video box + 62` = `(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)` | **599** (exact match!) |
| Outer stage & `{prefix}MediaPaneTrailer` `MaxHeight` | **640** (must stay `> 599` so controls are never clipped) | **640** |
| Store (`ScreenshotUtilities`) & Captures (`ScreenshotsVisualizer`) | `MaxHeight="480"` outer, `MaxHeight="464"` inner | **480** |

### Trailer player controls and seek bar

Upstream `ExtraMetadataLoader_VideoLoaderControl` lays buttons out in an unconfigurable `WrapPanel` with local `Visibility` bindings:
- Shrink the plugin's native `Button` and `DockPanel` controls with `LayoutTransform` `ScaleTransform(0.001, 0.001)` + `Opacity="0"` + `IsHitTestVisible="False"` (never `Visibility` in a Style — Finding F3).
- Render `{prefix}TrailerControls` below the video with `DataContext="{Binding Content, ElementName=ExtraMetadataLoader_VideoLoaderControl}"`:
  - **Left group:** Play/Pause (`VideoPlayCommand` / `VideoPauseCommand`), Mute/Unmute (`VideoMuteCommand`), Autoplay toggle (`SwitchAutoPlayStatusCommand`).
  - **Right group:** Switch video source (`SwitchVideoSourceCommand`), Volume icon + `Slider` (`Width="110"`, `VideoPlayerVolumeLinear`, `Mode=TwoWay`), Fullscreen (`EnterFullscreenCommand`).
  - Every transport button is **40×40** (`MinWidth="40"`, `MinHeight="40"`) with a clear `ToolTip` (`InitialShowDelay="250"`).
- **Seek bar (Finding F6):** The plugin computes click position from `mouseX / slider.ActualWidth` and clips its slider column at 400 px. Stretch the outer `Grid` (`MinWidth="300"`) `ScaleX="6"` with `Width="600"` and `HorizontalAlignment="Left"`, then scale `SliderGrid` back by `ScaleX="0.16666666666666666"` with `HorizontalAlignment="Left"` and `Width = UserControl.ActualWidth - 40`. Keep the `Slider` template plain and unscaled (6 px track, 16 px thumb) so click and drag coordinates stay exact at any window width.

---

## 5. Achievements: branding, sidebar card, and tab specification

### Aligning Achievements with theme branding

Every theme must style Achievements with **its own design language and palette keys** — never Baylight's `LocalGlass*` keys or raw unmapped surface hexes (so `Test-ThemeColorCoverage` and ThemeModifier color pickers work across all themes):
- **Card surface & edge:** use the theme's own section/card fill (`ExpanderBackgroundBrush` / `LocalSectionBrush` / `NormalBrush`), border brush (`SlotBorderBrush` / `NormalBorderBrush` / `WindowPanelSeparatorBrush`), and corner radius (`ControlCornerRadius` / `CornerRadiusLarge`, keeping `0` for sharp/pixel/brutalist themes).
- **Typography:** `HeadingFontFamily` + `HeadingForegroundBrush` (or `TextBrush`) for the card header; body `FontFamily` with `TextBrush` (unlocked) and `TextBrushDarker` (locked/descriptions/dates).
- **Progress bar & accents:** theme's native `ProgressBar` style (`ProgressBarForegroundBrush` / `GlyphBrush` on `ProgressBarTrackBrush`); percentage label in `ValueAccentBrush` / `GlyphBrush` / `SelectedBrush`; 100% completion highlight border in the theme's gold/accent brush (`MixedRatingBrush` / `GlyphBrush` / theme gold).
- **Segmented filters & rarity toggles:** styled in the theme's own button/tab chrome (`TabControlHeaderBackgroundBrush` / `ExpanderBackgroundBrush` well, `HoverBrush` hover, `SelectedBrush` / `GlyphBrush` active state, theme `ControlCornerRadius`).
- **Rarity medals:** Bronze (`Common`), Silver (`Uncommon`), Gold (`Rare`), Platinum (`UltraRare`) vector templates (`LocalMedalBronzeTemplate` .. `LocalMedalPlatinumTemplate`) using distinct geometric silhouettes (triangle, diamond, pentagon, hexagon) so rarity tiers are distinguishable by shape as well as metallic tint.

### Required Playnite Achievements plugin settings & bindings

- **Data root:** `{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.*}`
  - Summary: `HasAchievements`, `IsCompleted`, `UnlockedCount`, `AchievementCount`, `ProgressPercentage`
  - Rarity buckets: `Common.{Unlocked,Locked}`, `Uncommon.{Unlocked,Locked}`, `Rare.{Unlocked,Locked}`, `UltraRare.{Unlocked,Locked}`
  - Pre-sorted lists: `AchievementsNewestFirst`, `AchievementsOldestFirst`, `AchievementsRarityAsc`, `AchievementsRarityDesc`
- **Plugin setting needed:** `EnableAchievementButtonControl` enabled in Playnite Achievements settings so `PlayniteAchievements_AchievementButton` mounts and opens the full Achievements window.
- **Deterministic instant tab visibility:** the **Achievements** tab shows immediately when `PlayniteAchievements` is installed and the selected game belongs to any of the 9 verified achievement libraries (`Steam`, `GOG`, `Epic`, `Xbox`, `PlayStation`, `Battle.net`, `EA app / Origin`, `Ubisoft Connect`, `Meta Quest`) by `Game.PluginId` or `Game.Source.Name`, plus `ModernTheme.HasAchievements == True` as fallback. Legacy `SuccessStory_PluginList` mounts only when `PlayniteAchievements` is uninstalled.

### Sidebar preview section (`{prefix}AchievementsPanel`, top of metadata sidebar above GameActivity)

- **Top-of-sidebar placement (mandatory rule):** `{prefix}AchievementsPanel` sits at the **very top** of the metadata sidebar list, directly **above** `{prefix}GameActivityPanel` (and above `HowLongToBeat`, `Compatibility`, `Localizations`, and the native `Meta*` groups) in every theme. Enforced across all themes by `Test-SidebarAchievementsParity` (`validate-extension.ps1`), `tests/ThemePluginIntegrationTests.mjs`, and `tests/wpf/PluginIntegrationRegressionTests.ps1`.
- **Inline metadata integration (mandatory rule):** `{prefix}AchievementsPanel` (and sibling sidebar sections `{prefix}HowLongToBeatPanel`, `{prefix}DlcSpecsPanel`, `{prefix}LocalizationsPanel`) sits directly inside the game details/metadata container and **inherits `GameActivity`'s complete styling** from `inferGameActivityThemeOptions`:
  - **No nested boxed card on inline metadata themes:** when `{prefix}GameActivityPanel` is transparent with no outer card border (the standard across metadata dossiers/cards/notebook pages), `{prefix}AchievementsPanel` must also be transparent with no `Background`, no `BorderThickness="1"` card frame, and no `LocalPluginSectionCardStyle`, using the exact same `Margin` and inner `padding` inset so its left/right edges align flush with `GameActivity` and metadata rows. (Only grouped-card themes like Baylight, where `GameActivityPanel` itself is a grouped `LocalSectionBrush` card with no divider, match that grouped card.)
  - **Header parity:** `"Achievements"` `<TextBlock>` uses the **exact same** `FontFamily`, `FontSize`, `FontWeight`, and `Foreground` as the `"GameActivity"` title (automatically preserving ink contrast on light/parchment/notebook cards like Wildhand). Right-docked `PlayniteAchievements_AchievementButton` uses the same **28×28** expand-arrows icon button (`&#xE740;` in `Segoe MDL2 Assets`, `ToolTip="Open all achievements"`, resting in metadata label foreground and hovering in metadata value foreground over theme hover fill).
  - **Bottom divider parity:** whenever `{prefix}GameActivityPanel` renders the theme's cloned `MetaScores` bottom divider (`Margin="0,12,0,0" IsHitTestVisible="False"`), `{prefix}AchievementsPanel` renders that **exact same divider** underneath it so Achievements separates cleanly from the next metadata section.
  - Enforced across all themes by `Test-SidebarAchievementsParity` (`validate-extension.ps1`), `tests/ThemePluginIntegrationTests.mjs`, and `tests/wpf/PluginIntegrationRegressionTests.ps1`.
- **Exact visibility (never show speculative loading placeholders):** shown **strictly** when `ModernTheme.HasAchievements == True`. Never mount a speculative library-based loading placeholder in the sidebar (Steam games without achievements such as Dota 2 would falsely flash an empty `Achievements` loading block). Each icon tile retains a subtle `Opacity="0.08"` backdrop while `IsAsync=True` icons decode. On 100% completion (`ModernTheme.IsCompleted == True`), highlight the progress bar foreground in the theme's completion accent (`MixedRatingBrush`) rather than drawing a nested card box.
- **Progress row:** percentage (`{0:0}%`) on the **left** and `unlocked / total` on the **right** using the metadata container's value/label foregrounds directly above a clean **6 px** `ProgressBar`. **No** percentage text inside the bar, **no** `"View all"` text link, **no** `"Latest Unlocked"` heading, and **no** rarity badges in the sidebar.
- **Recent unlocked icon strip (`RecentAchHost` / `RecentAchList`):**
  - Single horizontal virtualized row (`VirtualizingStackPanel`, `VirtualizationMode="Recycling"`, `CacheLength="0,0"`, `Height="40"`, collapsed when `UnlockedCount == 0`).
  - Tile size `38×38` with `7` px right margin (**45 DIP** per slot), transparent tile fill with theme rim border. Responsive count formula:
    `visible = min(floor(ActualWidth / 45), min(25, UnlockedCount))`
    implemented with `MathConverter` as `x >= (((y - (y % 45)) / 45) < (z > 25 ? 25 : z) ? ((y - (y % 45)) / 45) : (z > 25 ? 25 : z))` (Finding F12).
  - Overflow and locked tail items stay **`Hidden`** (never `Collapsed`) with `Source="{x:Null}"` so WPF virtualization stops after one row instead of realizing hundreds of locked entries.
  - Unlocked icons decode off the UI thread (`UnlockedIconPath, IsAsync=True`).
  - Each icon carries `ToolTipService.InitialShowDelay="40"` and `ToolTipService.BetweenShowDelay="2000"` directly on the item `Border` (never `0` on a parent — Finding F11), showing title, description, unlock date, and rarity.

### Full Achievements tab (`{prefix}PanelAchievements`)

- **Top control row:**
  - **Left:** `All` / `Unlocked` / `Locked` segmented `RadioButton` filter (`{prefix}AchStatusAll`, `{prefix}AchStatusUnlocked`, `{prefix}AchStatusLocked`).
  - **Right:** **Sort** `ComboBox` (`{prefix}AchSort`, `Width="170"`, `SelectedIndex="0"`, `ToolTip="Sort achievements"`, no caption label) with 4 options:
    1. `Newest first` (default — `AchievementsNewestFirst`)
    2. `Oldest first` (`AchievementsOldestFirst`)
    3. `Rarest first` (`AchievementsRarityAsc`)
    4. `Most common first` (`AchievementsRarityDesc`)
    Each extra list is staged on a collapsed `<FrameworkElement Tag="{PluginSettings ...}" />` holder (`{prefix}AchSrc2..4`) because `{PluginSettings}` cannot be used in `Setter.Value` (Finding F2).
- **Progress row:** matching the sidebar — percentage on the **left** and `unlocked / total` on the **right** above a clean 6 px `ProgressBar`.
- **Rarity medal filter row:** Bronze → Silver → Gold → Platinum toggle pills (`{prefix}AchFilterBronze`, `Silver`, `Gold`, `Platinum`) displaying `Unlocked - Locked` (`earned - left`). Multi-select toggling; clicking all off clears the rarity filter.
- **List rendering:**
  - **Lazy-bound:** `ItemsSource` stays `{x:Null}` until `{prefix}TabAchievements` is checked (`0` work while browsing games on Overview).
  - **Page flow (no inner vertical `ScrollViewer`):** `VirtualizingPanel.IsVirtualizing="False"` inside a `StackPanel` so the mouse wheel always scrolls the main page cleanly (Finding F9).
  - **25-item initial cap + `Show all` button:** under the `All` filter, rows with `AlternationIndex >= 25` stay `Collapsed` until `{prefix}AchShowAll` is clicked. `Show all` binds `IsChecked="{Binding Game.Id, Mode=OneWay, Converter={StaticResource ObjectEqualityToBoolConverter}, ConverterParameter=reset}"` so switching games resets it automatically.
  - **Row anatomy:** 36×36 rounded icon (`IsAsync=True`, `LockedIconPath` dimmed `0.48` with `UnlockedIconPath` `0.35` fallback when missing), **no** left status dot, 15 px SemiBold title, 13.5 px wrapped description (collapsed when empty), right-aligned 13 px unlock date (hidden when locked) and 13 px SemiBold rarity %.
- **Loading & empty state:** pulsing `LocalAchievementsSkeletonTemplate` for up to 2.5 s while hydrating, settling into `"No achievements tracked for this game."` when empty.

---

## 6. GameActivity sidebar card

- Placed directly **below** `{prefix}AchievementsPanel` and above `HowLongToBeat` / `{prefix}MetadataGroups` in the metadata pane (Achievements sits on top of the sidebar list above GameActivity).
- Gated on `ShowGameActivity == True` (ThemeModifier, default `True`) and `{PluginSettings Plugin=GameActivity, Path=HasData, FallbackValue=PluginUnavailable} == True`.
- **Header row:** `"GameActivity"` title on the left + **`PART_CustomGameActivityButton`** on the right styled as the exact same **28×28** expand-arrows icon button (`&#xE740;` in `Segoe MDL2 Assets`, transparent rest plate + theme hover/press fill) with tooltip **`"Open full GameActivity stats"`** (distinct from Achievements' `"Open all achievements"`).
- **Why `x:Name="PART_CustomGameActivityButton"` on `<Button>` is mandatory:** GameActivity registers `EventManager.RegisterClassHandler(typeof(Button), ButtonBase.ClickEvent, OnCustomThemeButtonClick)` and checks `sender.Name == "PART_CustomGameActivityButton"` to open the full stats window (`ShowPluginGameDataWindow`) even if `EnableIntegrationButton` is off (Finding F16).
- **Rows:** `Last Session` (`LastDateSession · LastPlaytimeSession`, tooltip `LastDateTimeSession`), `Recent` (`RecentActivity`), conditional `Avg FPS` (`HasDataLog == True` and `AvgFpsAllSession != 0`). No embedded charts.

---

## 7. Metadata pane order and responsive layout

Exact top-to-bottom order inside the metadata pane (width `GameDetailsPaneWidth` / `GridDetailsPaneWidth`, default **300**):

1. **Achievements preview** (`{prefix}AchievementsPanel` — sits on top of the sidebar list, directly above `GameActivity`; `PlayniteAchievements` summary + responsive recent icon row)
2. **GameActivity** (`GameActivityPanel`)
3. **How Long to Beat** (`HowLongToBeat_PluginButton` + Main Story / Main + Extra / Completionist; 0 h rows hidden; whole card hidden when `HasData == False`)
4. **Compatibility** (no DLC row: DLCs live in the DLCs tab; `SystemChecker` traffic-light dot + text label `Meets Recommended` / `Meets Minimum` / `Below Minimum` + `SystemChecker_PluginButton` guarded on `HasData`)
5. **Languages** (`CheckLocalizations_PluginButton`, expandable `"All Languages"` `Expander` hosting `CheckLocalizations_PluginListLanguages` up to `MaxHeight="200"`)
6. **6 native `Meta*` groups:** `MetaProgress`, `MetaScores`, `MetaAbout`, `MetaTags` (`LibraryManagement_PluginFeaturesIconList` swaps in for `PART_ItemsFeatures` when active), `MetaLibrary`, `MetaLinks`.

`GameDetailsPanePosition` (`Right` default, `Left`, `Center` / `Stretch` 3/2/1-column responsive grid) continues to be applied by `scripts/game-page-breakpoints.mjs` and verified by `tests/wpf/GamePageBreakpointsRegressionTests.ps1`.

---

## 8. Game page tab strip (`TabControl`) and secondary tabs

- **Standard full-width theme `TabControl` (mandatory rule):**
  - Both overviews MUST render the game page tab bar using the theme's own `<TabControl>` and `<TabItem>` styles from `DefaultControls/TabControl.xaml` — never custom generic `RadioButton` pill tabs.
  - Mount `<TabControl x:Name="{prefix}TabControl" Tag="HeaderOnly" HorizontalAlignment="Stretch" Background="Transparent" BorderThickness="0" Padding="0" SelectedIndex="0">` inside a full-width `{prefix}TabStrip` `Grid` (`HorizontalAlignment="Stretch"`, collapses when all 5 optional tab hosts are `Collapsed`).
  - **Every theme's `DefaultControls/TabControl.xaml`** must include a `<Style.Triggers>` `<Trigger Property="Tag" Value="HeaderOnly">` swapping in a header-only `ControlTemplate` that:
    1. collapses the `PART_SelectedContentHost` content container (`Visibility="Collapsed"`) so no empty framed box renders beneath the strip,
    2. stretches `HeaderBorder` (`HorizontalAlignment="Stretch"`, `Margin="0"`) on themes whose dialog tab header is otherwise left-aligned, and
    3. wraps `<TabPanel IsItemsHost="True" />` in `<Viewbox x:Name="HeaderSingleRowBox" Stretch="Uniform" StretchDirection="DownOnly" HorizontalAlignment="Left">` so overview tabs **always stay on a single horizontal row** (never splitting into 2 rows on narrow viewports or larger tab fonts like `Overpass` / `Cordon` / `CallingCard`), while leaving normal Playnite dialog `TabControl`s untouched.
  - Keep all 6 `<TabItem>`s style-free (no `<TabItem.Style>` override) and focusable (never set `Focusable="False"` on `<TabItem>`, which breaks WPF mouse-click selection). Bind each optional `<TabItem>`'s `Visibility` to its zero-size `{prefix}Tab*Host` `<FrameworkElement>` tracker, and drive the mounted content panels below from `IsSelected` on each `<TabItem>` so Playnite's `PART_*` and plugin hosts stay alive in the visual tree.
  - Enforced across all themes by `Test-MediaShowcaseRules` (`validate-extension.ps1`), `tests/ThemePluginIntegrationTests.mjs`, and `tests/wpf/PluginIntegrationRegressionTests.ps1`.
- **News & Reviews (`{prefix}PanelNewsReviews`):**
  - Tab visible immediately on Steam games (`PluginId` or `Source.Name == "Steam"`) when `NewsViewer` or `ReviewViewer` is installed, plus `ReviewViewer.IsControlVisible` / `NewsViewer.ReviewsAvailable` fallback.
  - `ReviewViewer_ReviewsControl` (`MaxHeight="480"`).
  - `NewsViewer_NewsViewerControl`: **no** `"Latest News & Patch Notes"` heading (starts directly with the date), `VerticalAlignment="Top"`, inner `ScrollViewer` template replaced with `<ContentPresenter VerticalAlignment="Top" />` (`VerticalScrollBarVisibility="Disabled"`), and `MaxHeight` animated on `Loaded` to `sys:Double.PositiveInfinity` so articles render at their exact natural height with zero inner scrollbar and zero empty bottom space (Finding F17).
  - Pulsing `LocalNewsSkeletonTemplate` (up to 5 s) settling into `"No Steam news or reviews available for this game."`.
- **DLCs (`{prefix}PanelDlcSpecs`, written by `scripts/lib/theme-dlc.mjs`):**
  - Tab header `DLCs`, visible whenever CheckDlc is installed (`HasData` True or False), so a game without DLC shows the empty state instead of a missing tab.
  - `"Downloadable Content"` card with `CheckDlc_PluginButton` on its right and independently collapsing `"Not Owned DLC (n)"` (`CheckDlc_PluginListDlcNotOwned`) first, then `"Owned DLC (n)"` (`CheckDlc_PluginListDlcOwned`).
  - Each list host carries `Height="{Binding Content.DataContext.ItemsSource.Count, ..., ConverterParameter='Min(Max(x, 1) * 196, 392)'}"`. Never a `MaxHeight`-only host: CheckDlc's `PluginListDlc` binds its own `Height` to the host `ContentControl`'s and its list to the inner grid's `ActualHeight`, so without an explicit height it renders 0 px tall with the data loaded.
  - `{prefix}DlcEmptyState` ("No DLC found for this game.") shows when `HasData` is False or both sections are collapsed.
  - SystemChecker has no card here; its sidebar Compatibility pill and button stay.
- **Notes (`{prefix}PanelNotes`):**
  - Tab visible whenever `PlayNotes_4208657d-4f78-42d2-968f-39f24de275e1` is installed.
  - `PlayNotes_NotesViewerControl` restyled via `ContentControl.Resources`: hides stray `<Separator>` rules, strips unnamed importer `TabControl` chrome, hides `<` / `>` (`&#xE00E;` / `&#xE00F;`) reorder buttons, relabels `&#xEC7A;` as a clean `"Import"` pill (`ToolTip="Import Steam Guide"`), renders Add / Remove / Save / Edit as 32×32 icon buttons with tooltips, gives multi-line `TextBox` (`AcceptsReturn="True"`) `MinHeight="180"`, and shows a muted empty-state hint when `PlayNotes.IsControlVisible == False`.
- **Related (`gameRelationsShelf` shared host + `{prefix}TabRelated`):**
  - Playnite binds only one instance of each `GameRelations_*` control per template, so one shared host switches layout via `{prefix}PanelRelatedActive`:
    - **Overview (`Info`) tab:** combined single-row horizontal shelf titled `"Related in Your Library"` at full width with a compact left-aligned `<` / `>` button pair (`{prefix}RelatedNav`: `{prefix}RelatedPrev`, `{prefix}RelatedNext`, `28×26`) directly **underneath** the shelf; hidden completely when `{prefix}HasAnyRelated` is `Collapsed`.
    - **Related tab:** always visible when `GameRelations_a4c15d63-9ab4-4d96-9a0c-8f9b35d43a1f` is installed (zero late pop-in). Stacks each non-empty category (`Same Series`, `Similar Games`, `Same Developer`, `Same Publisher`) on its own full-width row with a compact left-aligned `<` / `>` button pair (`{prefix}RelNav_*`: `{prefix}RelPrev_*`, `{prefix}RelNext_*`, `28×26`) directly **underneath** each category carousel (never tall side overlays covering the cards), shows a 2.5 s pulsing skeleton while loading, and settles into `"No related games in your library."` if none exist.
  - **Overflow-gated & edge-disabled `<` / `>` buttons:** each button row stays `Collapsed` (zero vertical height) whenever its carousel fits without horizontal overflow (`ScrollableWidth <= 1`) or belongs to the inactive tab; when `ScrollableWidth > 1`, both `<` and `>` render together underneath the carousel, with `<` disabled (`IsEnabled="False"`) at the left edge (`HorizontalOffset <= 1`) and `>` disabled (`IsEnabled="False"`) at the right edge (`HorizontalOffset >= ScrollableWidth - 1`).

---

## 9. Top bar (`Views/TopPanel.xaml`)

- **BackToGame:** `BackToGameTopButton` right-docked before `PART_ElemMainMenu`, styled with `LocalBackToGameButtonStyle` (`RunningIndicatorBrush` pill), bound to `ActivateGame` and `IsRunning` (`FallbackValue=Collapsed`).
- **UniPlaySong:**
  - Hidden `<TextBlock x:Name="UniPlaySongStateBridge" Visibility="Collapsed" ... />` placed **outside** `TopPanelMainAndPluginHost` carrying `IsEnabled="{PluginStatus Plugin=UniPlaySong.a1b2c3d4-e5f6-7890-abcd-ef1234567890, Status=Installed}"` and `Text="{PluginSettings Plugin=UniPlaySong, Path=NowPlayingTitle, FallbackValue=''}"` so `TopPanelLayoutRegressionTests.ps1` parses `TopPanelMainAndPluginHost` without Playnite assemblies.
  - Inside `PART_PanelMainPluginItems.Resources`: collapses empty plates (`Content.Visibility == Collapsed`) and hides UniPlaySong's extra buttons (Pause `&#xECA5;`, Play `&#xECA6;` while a track is loaded, Skip `&#xEC6E;`, Calm Down `&#xEF9E;`, Spectrum Visualizer / Peak Meter `Height=20` Canvas, Song Progress `50×4` Canvas) using zero-width/opacity setters (because Playnite sets a local `Visibility` binding on `TopPanelItem`), leaving only the single **Now Playing** pill (which opens UniPlaySong's full popup) — and restoring **Play** alone when idle (`NowPlayingTitle == ""`).

---

## 10. ThemeModifier options and defaults

Defaults live in each theme's `src/Constants.template.xaml`; registration lives in `scripts/data/theme-keys.json` (and custom `src/thememodifier.yaml` files for the 7 themes that ship one). In **every** theme's `thememodifier.yaml` (generated or custom), `ShowDuplicateHiderIcons` and `ShowGridPlayerCount` must appear **directly under** `ShowGameActivity` inside the `Game page` section — never under `Colors` or appended at the bottom.

| Key | Type | Default | ThemeModifier group | Effect |
|-----|------|---------|---------------------|--------|
| `GameDetailsPanePosition` | `HorizontalAlignment` | `Right` | Game page | Metadata placement: `Left`, `Center`, `Stretch`, `Right` |
| `GameDetailsPaneWidth` | `Double` (`180,600`) | `300` | Game page | Details view usable metadata width |
| `GridDetailsPaneWidth` | `Double` (`180,600`) | `300` | Game page | Grid side panel usable metadata width |
| `ShowGameActivity` | `Boolean` | `True` | Game page | Show GameActivity summary card |
| `ShowDuplicateHiderIcons` | `Boolean` | `True` | Game page | Show DuplicateHider launcher icons in overview action bar, Details rows (hover), and Grid tiles (hover) |
| `ShowGridPlayerCount` | `Boolean` | `True` | Game page | Show live Steam player count on Grid View cover hover (`NewsViewer`) |
| `GameBannerHeight` | `Double` (`0,500`) | Theme default (e.g. `300`) | Game page | Hero banner height |
| `GameBannerDarken` | `Double` (`0,1`) | `0` | Game page | Hero banner tint strength (with 50% floor above 0) |
| Color families | `SolidColorBrush` / `LinearGradientBrush` | Theme tokens | Colors | One picker per opaque color family (`Test-ThemeColorCoverage`) |

---

## 11. Findings, errors, and WPF traps (F1–F18)

| # | Symptom / error | Root cause | Rule / fix |
|---|-----------------|------------|------------|
| **F1** | Severe scroll & icon-loading lag in Details list and Grid view | Playnite instantiates every named plugin host once **per visible row or cover tile**, and eager controls load data even when `Visibility="Collapsed"` | **0 heavy/eager plugin hosts** in `DetailsViewItemTemplate.xaml` or `GridViewItemTemplate.xaml`. Only hover-gated (`Visibility="Collapsed"` until `IsMouseOver="True"`) `DuplicateHider_SourceSelector` (exits immediately when `!IsVisible`, gated by `ShowDuplicateHiderIcons`) on Details rows & Grid tiles, plus hover-gated `NewsViewer_PlayersInGameViewerControl` (gated by `ShowGridPlayerCount`) on Grid tiles |
| **F2** | Theme parse error: `'PluginSettings' is not valid for Setter.Value` | Playnite's `{PluginSettings}` markup extension cannot be placed inside `<Setter Value="..." />` | Stage the value on a collapsed element's `Tag` (or `DataTrigger` binding) and reference `{Binding Tag, ElementName=...}` in the Setter |
| **F3** | Style `Visibility` setters fail to hide plugin buttons/bars | Plugins bind `Visibility` locally on child controls (or Playnite binds it on `TopPanelItem`), which beats Style setters and triggers | Collapse visually with `LayoutTransform` `ScaleTransform(0.001, 0.001)` + `Opacity="0"` + `IsHitTestVisible="False"`, or zero width/margin/padding on `TopPanelItem` |
| **F4** | `{PluginStatus}` triggers never match | `{PluginStatus ... Status=Installed}` evaluates to boolean `True`/`False`, not `Visibility` (`Visible`/`Collapsed`) | Always compare `{PluginStatus}` against `Value="True"` / `Value="False"` |
| **F5** | Grid view black screen / unrecoverable crash | `ThemeExtras_Banner` throws `NullReferenceException` in `Extras.BannerCache.GetBanner(Game)` when a theme has no `Banners/` pack | Never host `ThemeExtras_Banner` / `BannerData`; the other ThemeExtras controls are required |
| **F6** | Trailer seek bar jumps on click or clips on narrow windows | Extra Metadata Loader calculates seek position as `mouseX / slider.ActualWidth`, clips its slider column at 400 px, and WPF centers oversized stretched grids | Stretch outer `Grid` (`MinWidth="300"`, `Width="600"`) `ScaleX="6"` left-aligned; scale `SliderGrid` back `1/6` left-aligned with `Width = UserControl.ActualWidth - 40`; keep `Slider` unscaled |
| **F7** | Blank grey covers on all unselected Grid tiles | `BackgroundChanger`'s `HasDataCover` / `HasDataIcon` tracks only the selected game globally, so hiding `PART_ImageCover` blanks every other tile | Keep native `PART_ImageCover` and `PART_ImageIcon` always visible; overlay `BackgroundChanger` only on the game page |
| **F8** | Cannot render multi-article NewsViewer feed + "Load More" | `NewsViewerControl` keeps `List<SteamNewsArticle> newsNodes` private and exposes only `CurrentNewsArticle` | Keep styled single-article NewsViewer with `<` / `>`; a feed requires a new plugin or fork |
| **F9** | Mouse wheel stalls over long achievement lists | A nested WPF `ScrollViewer` consumes mouse wheel events even at its top/bottom edges | Render Achievements list in page flow (`VirtualizingPanel.IsVirtualizing="False"`, `StackPanel`) with first 25 rows + `Show all` reset toggle |
| **F10** | GameHoverDetails popup triggers while hovering achievements | `AchievementDetail` exposes a public `.Game` property, so GameHoverDetails treated achievement rows as library tiles | Fixed in `GameHoverDetailsHoverService.VisualTree.cs` (`IsHitOnNonLibraryHost` + `IsIgnoredGameHolderType`) with tests in `tests/GameHoverDetailsKeyboardFocusTests.cs` |
| **F11** | Sidebar achievement tooltips vanish completely | Setting `ToolTipService.InitialShowDelay="0"` on a parent container broke WPF tooltip activation | Set `ToolTipService.InitialShowDelay="40"` and `BetweenShowDelay="2000"` directly on each icon `Border` |
| **F12** | `MathConverter` syntax failures (`floor`, `min`) | Playnite's `MathConverter` lacks `floor(...)` and lowercase `min(...)` (`Max(0, ...)` and ternary `? :` and `%` work) | Implement floor as `(v - (v % n)) / n` and min via ternary `a < b ? a : b` |
| **F13** | Playnite crash on `BasedOn="{StaticResource ...}"` across files | Playnite parses each theme XAML dictionary independently before merging | Use `{DynamicResource ...}` for cross-file styles/brushes; keep `{StaticResource ...}` strictly same-file or Playnite built-in styles |
| **F14** | Plugin control stays blank silently | Host `x:Name` must match `{PluginSourceName}_{ControlName}` verbatim | Verify exact names against the plugin's compiled DLL (`GetGameViewControl` / `AddCustomElementSupport`) before authoring XAML |
| **F15** | `SidePanelCloseButtonRegressionTests` or `TopPanelLayoutRegressionTests` fails to parse | Standalone WPF test harnesses parse cloned fragments without Playnite assemblies, choking on `{PluginSettings}` / `{PluginStatus}` | Keep `BackgroundChanger_PluginIconImage` triggers pure WPF (`ElementName`) and put `UniPlaySongStateBridge` outside `TopPanelMainAndPluginHost` |
| **F16** | GameActivity expand button doesn't open full stats | GameActivity hooks `EventManager.RegisterClassHandler(typeof(Button), ButtonBase.ClickEvent, ...)` checking `sender.Name == "PART_CustomGameActivityButton"` | Always keep `<Button x:Name="PART_CustomGameActivityButton">` with a clickable `Background="Transparent"` plate; never rename it or rely solely on `GameActivity_PluginButton` |
| **F17** | NewsViewer has inner scrollbar or massive empty bottom space | `NewsViewerControl` binds `DescriptionMaxHeight` (220 px) locally, and animating `MaxHeight` to a finite `100000` stretched `HtmlTextView` | Replace inner `ScrollViewer` template with `<ContentPresenter VerticalAlignment="Top" />` and animate `MaxHeight` on `Loaded` to `{x:Static sys:Double.PositiveInfinity}` |
| **F18** | Empty wrapper chrome leaks when plugin is uninstalled | `ContentControl.Visibility` defaults to `Visible` with `HasContent == False` | Gate wrappers on `HasContent == True`, `Visibility == Visible`, `Content.Visibility == Visible`, and/or `PluginSettings` booleans |
| **F19** | Playing inline Media trailer turns off the hero background image | `ExtraMetadataLoader.IsVideoPlaying` becomes `True` for the inline `VideoLoaderControl` too, collapsing any hero wrapper triggered on `IsVideoPlaying` | Never collapse `PART_ImageBackground` or `BackgroundChanger_PluginBackgroundImage` on `IsVideoPlaying`; gate the hero video scrim on `EnableAlternativeDetailsVideoPlayer && IsAnyVideoAvailable && IsVideoPlaying` |
| **F20** | Orphan `"Media"` title on single-plugin or empty games, late header pop-in, or `Steam -> Trailer -> Steam` tab flip on game switch | Gating `HasSteamMedia` on async `SteamScreenshots.IsControlVisible == True` disabled `Steam` and hid `MediaHeader` during the ~300 ms fetch on every Steam game switch | Gate `{prefix}HasSteamMedia` deterministically on `SteamScreenshotsGameScope.Visibility == Visible && PluginStatus(SteamScreenshots) == Installed` (never async `IsControlVisible`), collapse `{prefix}MediaHeader` whenever 0 sources are eligible or fewer than 2 media plugins exist, disable unavailable `Steam`/`Trailer` hosts (`IsEnabled=False`, `Opacity=0.35`, `ShowOnDisabled=True`), and highlight active Media subtabs via `Tag="{Binding Visibility, ElementName={prefix}MediaPane*}"` |
| **F21** | Clicking `NewsViewer_PlayersInGameViewerControl` ("X playing" pill) stops opening SteamDB on repeat visits or in Grid View | Upstream `NewsViewer.PluginControls.PlayersInGameViewerControl.GameContextChanged` resets `this.steamId = null`, then hits its shared `playersCountCacheManager` and returns early without repopulating `steamId`, causing `OpenSteamDbGraphs()` to silently do nothing | Overlay `{prefix}SteamDbOverlayButton` (and `GridTileSteamDbOverlayButton` on Grid tiles) directly over `NewsViewer_PlayersInGameViewerControl` for Steam games (`Game.PluginId == cb91dfc9-b977-43bf-8e70-55f46e410fab` && `ActualWidth > 0`), routing clicks through Playnite's `{x:Static GlobalCommands.NavigateUrlCommand}` bound to a collapsed `TextBlock` (`StringFormat='https://steamdb.info/app/{0}/graphs/'`) |
| **F22** | Game title shadow/outline/underline/slant-plate shifts downward or hero height jumps between Steam and non-Steam games | Wrapping bare `PART_TextDisplayName` in a `<StackPanel>` with `NewsViewer_PlayersInGameViewerControl` shifted shadow/outline/suffix siblings (`Cordon`, `Tumbleweed`, `CallingCard`, etc.); collapsing the pill on non-Steam games caused a ~26 px vertical hero jump | Wrap the **entire** decorative title unit (`PART_TextDisplayName` + any shadow/outline/underline/highlighter/suffix siblings) in a zero-height-overhead `<Grid>` for `ExtraMetadataLoader_LogoLoaderControl` swap, place `{prefix}PlayersInGamePillHost` (`Margin="0,0,0,8"`) **on top of** the hero icon + title row inside `{prefix}HeroHeaderStack`, and render the muted/disabled `"No data"` pill (`Opacity="0.55"`) on all games without live player count so hero height stays identical across games |
| **F23** | Tab underline (`HeaderRule`) shifts upward into tab text, or active subtabs/buttons render unreadable dark-on-dark (`Silver98`, `Blacklist`, etc.) | Zeroing `HeaderBorder` bottom margin in `HeaderOnly` without shifting its Row-0 sibling `HeaderRule` (`Blacklist`, `Tumbleweed`, `CallingCard`, `Cordon`, `Hearthside`, `Holotape`, `Payload`) lifted `HeaderRule` 10–12 px; hardcoding `TextBrush` over `activeBg` caused black-on-navy text in `Silver98` and low contrast in 26 other themes | Shift `HeaderBorder` and Row-0 `HeaderRule` bottom margins together by `min(hbBottom, hrBottom)` in `patchTabControlHeaderOnly`, compute WCAG highest-contrast `activeFg` against composited `activeBg` in `inferThemePluginPalette`, and apply `{DynamicResource ${p.activeFg}}` across all active subtabs, rarity toggles, DuplicateHider pills, and hover action plates |

---

## 12. Checklists

### Creating a new theme with plugin support

1. Scaffold with `pwsh scripts/new-theme.ps1` (already writes `ShowGameActivity=True`, `ShowGridPlayerCount=True`, `ShowDuplicateHiderIcons=True` in `Constants.template.xaml`).
2. Design the theme's tokens, shell, controls, and previews per `docs/themes/new-theme.md`.
3. Add theme-branded plugin styles to `src/Common.xaml`, DuplicateHider monochrome icons to `src/Media.xaml` + `src/Images/Icons/`, TopPanel chrome (`BackToGameTopButton` + `UniPlaySongStateBridge`), and Grid tile hover player count (`GridViewItemTemplate.xaml`).
4. Wire both game overviews via `scripts/overview-generator.mjs` / `scripts/lib/theme-plugins.mjs` (or run `node scripts/apply-plugin-standards.mjs --keys <key>`), then run `node scripts/game-page-breakpoints.mjs`.
5. Verify:
   ```powershell
   pwsh scripts/build-theme.ps1 -Extension <key> -NoDeploy
   pwsh scripts/validate-extension.ps1 -Extension <key>
   node tests/ThemePluginIntegrationTests.mjs --keys <key>
   pwsh -STA -File tests/wpf/PluginIntegrationRegressionTests.ps1 -Keys <key>
   pwsh -STA -File tests/wpf/ThemeLoadRegressionTests.ps1 -Keys <key>
   pwsh -STA -File tests/wpf/TopPanelLayoutRegressionTests.ps1 -Keys <key>
   pwsh -STA -File tests/wpf/GameActivityRegressionTests.ps1 -Keys <key>
   ```

### Updating an existing theme or adding a new plugin

1. Inspect the plugin's compiled DLL to verify exact `SourceName_ControlName`, `PluginSettings` root/paths, and `PluginStatus` ID (Finding F14).
2. Choose a screen zone from Section 1 (never list rows; never add a second tile host).
3. Define the exact zero-empty-chrome collapse rule and ThemeModifier default (if configurable).
4. Update `scripts/lib/theme-plugins.mjs`, `docs/themes/plugin-integration.md`, `tests/ThemePluginIntegrationTests.mjs`, and `tests/wpf/PluginIntegrationRegressionTests.ps1`.
5. Prove on `baylight` first (build, validate, WPF tests, live Playnite check with 0 errors in `playnite.log`), then roll out across all themes in batches via `node scripts/apply-plugin-standards.mjs`.
