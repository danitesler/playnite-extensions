#!/usr/bin/env node
// Validates the theme plugin integration standard (docs/themes/plugin-integration.md).
// Usage:
//   node tests/ThemePluginIntegrationTests.mjs                 # all registered themes
//   node tests/ThemePluginIntegrationTests.mjs --keys baylight # selected themes
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyPlayerCountFormat, PLAYER_COUNT_FORMAT } from '../scripts/lib/theme-player-count.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
let keyFilter = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--keys' && args[i + 1]) {
    keyFilter = new Set(args[++i].split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
  } else if (args[i].startsWith('--keys=')) {
    keyFilter = new Set(args[i].slice(7).split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
  }
}

const index = JSON.parse(readFileSync(join(repoRoot, 'src/extensions.json'), 'utf8'));
const themes = index.extensions.filter(
  e => e.kind === 'theme' && (!keyFilter || keyFilter.has(e.key.toLowerCase()))
);

if (themes.length === 0) {
  console.error('No matching themes found.');
  process.exit(1);
}

const DUPLICATE_HIDER_ICON_KEYS = [
  ['DuplicateHider_Default_Icon', 'default.png'],
  ['DuplicateHider_Steam_Icon', 'steam.png'],
  ['DuplicateHider_GOG_Icon', 'gog.png'],
  ['DuplicateHider_Epic_Icon', 'epic.png'],
  ['DuplicateHider_Xbox_Icon', 'xbox.png'],
  ['DuplicateHider_PlayStation_Icon', 'playstation.png'],
  ['DuplicateHider_Ubisoft Connect_Icon', 'ubisoft.png'],
  ['DuplicateHider_EA app_Icon', 'ea.png'],
  ['DuplicateHider_Battle.net_Icon', 'battlenet.png'],
  ['DuplicateHider_itch.io_Icon', 'itch.png'],
  ['DuplicateHider_Amazon Games_Icon', 'amazon.png'],
  ['DuplicateHider_Nintendo_Icon', 'nintendo.png'],
];

const COMMON_PLUGIN_KEYS = [
  'LocalPluginSectionCardStyle',
  'LocalPluginSectionHeaderStyle',
  'LocalSegmentedTabButtonStyle',
  'LocalMediaSubtabButtonStyle',
  'LocalMedalBronzeTemplate',
  'LocalMedalSilverTemplate',
  'LocalMedalGoldTemplate',
  'LocalMedalPlatinumTemplate',
  'LocalRarityBadgeToggleStyle',
  'LocalAchievementsSkeletonTemplate',
  'LocalNewsSkeletonTemplate',
  'LocalBackToGameButtonStyle',
  'DuplicateHider_IconStackPanelStyle',
  'DuplicateHider_IconContentControlStyle',
  'LocalDuplicateHiderSwitcherStyle',
];

const FORBIDDEN_TILE_HOSTS = [
  'BackgroundChanger_PluginCoverImage',
  'PlayniteAchievements_',
  'SuccessStory_',
  'SystemChecker_',
  'HowLongToBeat_',
  'ThemeExtras_',
  'ExtraMetadataLoader_VideoLoaderControl',
];

const THEME_EXTRAS_HOSTS = [
  'ThemeExtras_SettableCompletionStatus',
  'ThemeExtras_UserRating',
  'ThemeExtras_SettableFavorite',
  'ThemeExtras_SettableHidden',
  'ThemeExtras_Links',
];

const FORBIDDEN_ROW_HOSTS = [
  ...FORBIDDEN_TILE_HOSTS,
  'BackgroundChanger_PluginIconImage',
  'CheckLocalizations_',
  'NewsViewer_',
];


// Steam player count pill: compact Twitch-style count (1K, 1.2K, 142.9K, 1.9M), never NewsViewer's raw int (scripts/lib/theme-player-count.mjs).
function checkPlayerCount(check, file, xaml) {
  const hosts = xaml.split('x:Name="NewsViewer_PlayersInGameViewerControl"').length - 1;
  const texts = xaml.split(`ConverterParameter="${PLAYER_COUNT_FORMAT}"`).length - 1;
  check(hosts > 0 && texts === hosts, `${file}: each Steam player count pill needs PlayerCountText with the compact format (found ${texts} of ${hosts})`);
  check(applyPlayerCountFormat(xaml) === xaml, `${file}: a Steam player count pill still shows the raw number through a ContentPresenter`);
}

function collectXamlFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, ent.name);
    if (ent.isDirectory()) collectXamlFiles(full, out);
    else if (ent.name.endsWith('.xaml')) out.push(full);
  }
  return out;
}

const failures = [];
let passed = 0;

for (const theme of themes) {
  const errs = [];
  const srcDir = join(repoRoot, theme.dir, 'src');
  const read = (rel) => {
    const p = join(srcDir, rel);
    return existsSync(p) ? readFileSync(p, 'utf8') : null;
  };
  const check = (cond, msg) => {
    if (!cond) errs.push(msg);
  };

  // 1. Global XAML safety traps (F2, F4, F5, F11) across all src/*.xaml
  for (const file of collectXamlFiles(srcDir)) {
    const rel = file.slice(srcDir.length + 1).replace(/\\/g, '/');
    const raw = readFileSync(file, 'utf8');
    check(!/ThemeExtras_Banner/.test(raw), `${rel}: ThemeExtras_Banner / BannerData crash without a default banner (Finding F5)`);
    check(!/<Setter\b[^>]*\bValue="\{PluginSettings\b/.test(raw), `${rel}: PluginSettings in Setter.Value crashes WPF (Finding F2)`);
    check(!/\{PluginStatus\b[^}]*\}[^>]*Value="(?:Visible|Collapsed)"/.test(raw), `${rel}: PluginStatus returns bool True/False, not Visibility (Finding F4)`);
    check(!/ToolTipService\.InitialShowDelay="0"/.test(raw), `${rel}: InitialShowDelay="0" can hide tooltips; use >= 40ms on the owner (Finding F11)`);
  }

  // 1b. ThemeExtras controls in both game pages (scripts/theme-extras.mjs)
  for (const view of ['Details', 'Grid']) {
    const page = read(`Views/${view}ViewGameOverview.xaml`) ?? '';
    for (const name of THEME_EXTRAS_HOSTS) {
      check(new RegExp(`Name="${name}"`).test(page), `${view}ViewGameOverview.xaml: missing ${name} (node scripts/theme-extras.mjs)`);
    }
    check(page.includes('Tag="HideEmptyOption"'), `${view}ViewGameOverview.xaml: the status dropdown must be tagged HideEmptyOption`);
    check(read('DefaultControls/ComboBox.xaml').includes('Value="HideEmptyOption"'),
      `DefaultControls/ComboBox.xaml: ComboBoxItem must leave out the blank status option (node scripts/theme-extras.mjs)`);
  }

  // 2. Constants.template.xaml (+ Common.xaml for older themes) ThemeModifier defaults
  const constants = read('Constants.template.xaml');
  const common = read('Common.xaml');
  check(constants !== null, 'missing src/Constants.template.xaml');
  check(common !== null, 'missing src/Common.xaml');
  if (constants !== null && common !== null) {
    const defs = constants + '\n' + common;
    check(/<sys:Double\s+x:Key="GameDetailsMaxWidth">1200<\/sys:Double>/.test(defs),
      'Constants.template.xaml / Common.xaml: GameDetailsMaxWidth default must be 1200');
    check(/<HorizontalAlignment\s+x:Key="TopPanelItemsPosition">Left<\/HorizontalAlignment>/.test(defs),
      'Constants.template.xaml / Common.xaml: TopPanelItemsPosition default must be Left');
    check(/<HorizontalAlignment\s+x:Key="GameDetailsPanePosition">Right<\/HorizontalAlignment>/.test(defs),
      'Constants.template.xaml / Common.xaml: GameDetailsPanePosition default must be Right');
    check(/<sys:Int32\s+x:Key="GameActionButtonsPosition">2<\/sys:Int32>/.test(defs),
      'Constants.template.xaml / Common.xaml: GameActionButtonsPosition default must be 2');
    check(/<HorizontalAlignment\s+x:Key="GameCoverPosition">Right<\/HorizontalAlignment>/.test(defs),
      'Constants.template.xaml / Common.xaml: GameCoverPosition default must be Right');
    check(/x:Key="GameDetailsPaneWidth"/.test(defs), 'Constants.template.xaml / Common.xaml: missing GameDetailsPaneWidth');
    check(/x:Key="GridDetailsPaneWidth"/.test(defs), 'Constants.template.xaml / Common.xaml: missing GridDetailsPaneWidth');
    check(/<sys:Boolean\s+x:Key="ShowGameActivity">True<\/sys:Boolean>/.test(defs),
      'Constants.template.xaml / Common.xaml: ShowGameActivity must default to True');
    check(/<sys:Boolean\s+x:Key="ShowGridPlayerCount">True<\/sys:Boolean>/.test(defs),
      'Constants.template.xaml / Common.xaml: ShowGridPlayerCount must default to True');
    check(/<sys:Boolean\s+x:Key="ShowDuplicateHiderIcons">True<\/sys:Boolean>/.test(defs),
      'Constants.template.xaml / Common.xaml: ShowDuplicateHiderIcons must default to True');
  }

  // 2b. Custom src/thememodifier.yaml (if present) and built thememodifier.yaml (if build drop exists)
  const checkThemeModifierYaml = (label, yamlText) => {
    const lines = yamlText.split(/\r?\n/);
    for (const k of ['GameDetailsMaxWidth', 'GameDetailsPanePosition', 'GameActionButtonsPosition', 'ShowGameActivity', 'ShowDuplicateHiderIcons', 'ShowGridPlayerCount', 'TopPanelItemsPosition']) {
      check(new RegExp(`^\\s*-\\s*"?${k}(?:\\([^)]*\\))?"?\\s*:`, 'm').test(yamlText), `${label}: missing ${k}`);
    }
    const iGa = lines.findIndex((l) => /^\s*-\s*"?ShowGameActivity"?\s*:/.test(l));
    const iDh = lines.findIndex((l) => /^\s*-\s*"?ShowDuplicateHiderIcons"?\s*:/.test(l));
    const iGp = lines.findIndex((l) => /^\s*-\s*"?ShowGridPlayerCount"?\s*:/.test(l));
    check(
      iGa >= 0 && iDh === iGa + 1 && iGp === iGa + 2,
      `${label}: ShowDuplicateHiderIcons and ShowGridPlayerCount must sit directly under ShowGameActivity in Game page`
    );
  };
  const customTmPath = join(srcDir, 'thememodifier.yaml');
  if (existsSync(customTmPath)) {
    checkThemeModifierYaml('src/thememodifier.yaml', readFileSync(customTmPath, 'utf8'));
  }
  const tmPath = join(repoRoot, 'artifacts/builds/themes', theme.key, 'thememodifier.yaml');
  if (existsSync(tmPath)) {
    checkThemeModifierYaml('thememodifier.yaml', readFileSync(tmPath, 'utf8'));
  }

  // 3. Common.xaml plugin styles & medals
  if (common) {
    for (const key of COMMON_PLUGIN_KEYS) {
      check(common.includes(`x:Key="${key}"`), `Common.xaml: missing plugin style/template "${key}"`);
    }
    const subtabStart = common.indexOf('x:Key="LocalMediaSubtabButtonStyle"');
    const subtabEnd = subtabStart >= 0 ? common.indexOf('</Style>', subtabStart) : -1;
    if (subtabStart >= 0 && subtabEnd > subtabStart) {
      const subtabBlock = common.slice(subtabStart, subtabEnd);
      check(subtabBlock.includes('Property="IsEnabled" Value="False"'), 'Common.xaml: LocalMediaSubtabButtonStyle missing disabled trigger (Finding F20)');
      check(subtabBlock.includes('ToolTipService.ShowOnDisabled'), 'Common.xaml: LocalMediaSubtabButtonStyle missing ToolTipService.ShowOnDisabled');
      check(subtabBlock.includes('{x:Static Visibility.Visible}'), 'Common.xaml: LocalMediaSubtabButtonStyle missing active-pane Tag trigger');
    }
  }

  // 4. Media.xaml & DuplicateHider monochrome launcher icons
  const media = read('Media.xaml');
  check(media !== null, 'missing src/Media.xaml');
  if (media) {
    check(media.includes('x:Key="DuplicateHider_MaxNumberOfIcons"'), 'Media.xaml: missing DuplicateHider_MaxNumberOfIcons');
    for (const [key, png] of DUPLICATE_HIDER_ICON_KEYS) {
      check(media.includes(`x:Key="${key}"`), `Media.xaml: missing ${key}`);
      check(existsSync(join(srcDir, 'Images/Icons', png)), `missing src/Images/Icons/${png}`);
    }
  }

  // 5. Virtualization guard: DetailsViewItemTemplate.xaml (only hover-gated DuplicateHider_SourceSelector; 0 heavy plugin hosts)
  const detailsRow = read('DerivedStyles/DetailsViewItemTemplate.xaml');
  check(detailsRow !== null, 'missing src/DerivedStyles/DetailsViewItemTemplate.xaml');
  if (detailsRow) {
    for (const bad of FORBIDDEN_ROW_HOSTS) {
      check(!detailsRow.includes(bad), `DetailsViewItemTemplate.xaml: forbidden plugin host "${bad}" (Finding F1)`);
    }
    check(detailsRow.includes('x:Name="DetailsRowDuplicateHider"') && detailsRow.includes('x:Name="DuplicateHider_SourceSelector"'),
      'DetailsViewItemTemplate.xaml: missing hover-only DetailsRowDuplicateHider / DuplicateHider_SourceSelector');
    check(detailsRow.includes('{DynamicResource ShowDuplicateHiderIcons}') && detailsRow.includes('felixkmh_DuplicateHider_Plugin'),
      'DetailsViewItemTemplate.xaml: DuplicateHider_SourceSelector must be gated by ShowDuplicateHiderIcons and PluginStatus');
    check(detailsRow.includes('TargetName="DetailsRowDuplicateHider"'),
      'DetailsViewItemTemplate.xaml: DetailsRowDuplicateHider must be hover-only (IsMouseOver trigger)');
  }

  // 6. Virtualization guard: GridViewItemTemplate.xaml (only hover-gated NewsViewer + hover-gated DuplicateHider_SourceSelector)
  const gridTile = read('DerivedStyles/GridViewItemTemplate.xaml');
  check(gridTile !== null, 'missing src/DerivedStyles/GridViewItemTemplate.xaml');
  if (gridTile) {
    for (const bad of FORBIDDEN_TILE_HOSTS) {
      check(!gridTile.includes(bad), `GridViewItemTemplate.xaml: forbidden tile plugin host "${bad}" (Finding F1)`);
    }
    check(gridTile.includes('x:Name="GridTileBadges"'), 'GridViewItemTemplate.xaml: missing hover-only GridTileBadges wrapper');
    check(gridTile.includes('x:Name="NewsViewer_PlayersInGameViewerControl"'), 'GridViewItemTemplate.xaml: missing NewsViewer_PlayersInGameViewerControl');
    check(gridTile.includes('x:Name="GridTileSteamDbUrl"') && gridTile.includes('x:Name="GridTileSteamDbOverlayButton"') && gridTile.includes('GlobalCommands.NavigateUrlCommand'),
      'GridViewItemTemplate.xaml: missing GridTileSteamDbOverlayButton workaround for NewsViewer cache-hit bug (Finding F21)');
    check(gridTile.includes('{DynamicResource ShowGridPlayerCount}'), 'GridViewItemTemplate.xaml: NewsViewer tile pill must bind ShowGridPlayerCount');
    checkPlayerCount(check, 'GridViewItemTemplate.xaml', gridTile);
    check(gridTile.includes('NewsViewer_15e03ffe-90f6-4e8e-bd4d-94514777481d'), 'GridViewItemTemplate.xaml: NewsViewer tile pill must check PluginStatus Installed');
    check(gridTile.includes('x:Name="GridTileDuplicateHider"') && gridTile.includes('x:Name="DuplicateHider_SourceSelector"'),
      'GridViewItemTemplate.xaml: missing hover-only GridTileDuplicateHider / DuplicateHider_SourceSelector');
    check(gridTile.includes('{DynamicResource ShowDuplicateHiderIcons}') && gridTile.includes('felixkmh_DuplicateHider_Plugin'),
      'GridViewItemTemplate.xaml: DuplicateHider_SourceSelector must be gated by ShowDuplicateHiderIcons and PluginStatus');
    check(gridTile.includes('TargetName="GridTileDuplicateHider"'),
      'GridViewItemTemplate.xaml: GridTileDuplicateHider must be hover-only (IsMouseOver trigger)');
  }

  // 7. TopPanel.xaml (BackToGame + UniPlaySong state bridge outside TopPanelMainAndPluginHost)
  const topPanel = read('Views/TopPanel.xaml');
  check(topPanel !== null, 'missing src/Views/TopPanel.xaml');
  if (topPanel) {
    check(topPanel.includes('x:Name="BackToGameTopButton"'), 'TopPanel.xaml: missing BackToGameTopButton');
    check(topPanel.includes('Plugin=BackToGame, Path=ActivateGame'), 'TopPanel.xaml: BackToGameTopButton missing ActivateGame command');
    check(topPanel.includes('Plugin=BackToGame, Path=IsRunning'), 'TopPanel.xaml: BackToGameTopButton missing IsRunning visibility');
    const bridgeIdx = topPanel.indexOf('x:Name="UniPlaySongStateBridge"');
    const hostIdx = topPanel.indexOf('x:Name="TopPanelMainAndPluginHost"');
    check(bridgeIdx >= 0, 'TopPanel.xaml: missing UniPlaySongStateBridge');
    check(hostIdx >= 0 && bridgeIdx < hostIdx, 'TopPanel.xaml: UniPlaySongStateBridge must sit before TopPanelMainAndPluginHost (Finding F15)');
    check(topPanel.includes('Content.Visibility, RelativeSource={RelativeSource Self}'), 'TopPanel.xaml: PART_PanelMainPluginItems must collapse empty plugin plates');
  }

  // 8. Both game overviews (DetailsViewGameOverview.xaml & GridViewGameOverview.xaml)
  for (const [viewFile, prefix] of [
    ['Views/DetailsViewGameOverview.xaml', 'Details'],
    ['Views/GridViewGameOverview.xaml', 'Grid'],
  ]) {
    const xaml = read(viewFile);
    check(xaml !== null, `missing src/${viewFile}`);
    if (!xaml) continue;

    // Hero & Title
    check(xaml.includes('x:Name="BackgroundChanger_PluginBackgroundImage"'), `${viewFile}: missing BackgroundChanger_PluginBackgroundImage`);
    check(xaml.includes('x:Name="ExtraMetadataLoader_VideoLoaderControlAlternative"'), `${viewFile}: missing ExtraMetadataLoader_VideoLoaderControlAlternative`);
    check(!/<DataTrigger\s+Binding="\{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False\}"\s+Value="True">\s*<Setter Property="Visibility" Value="Collapsed"\s*\/>\s*<\/DataTrigger>/.test(xaml),
      `${viewFile}: hero PART_ImageBackground must not collapse on ExtraMetadataLoader.IsVideoPlaying (Finding F19)`);
    check(!/<Condition\s+Binding="\{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False\}"\s+Value="False"\s*\/>/.test(xaml),
      `${viewFile}: hero BackgroundChanger_PluginBackgroundImage must not collapse on ExtraMetadataLoader.IsVideoPlaying (Finding F19)`);
    check(xaml.includes('x:Name="BackgroundChanger_PluginIconImage"'), `${viewFile}: missing BackgroundChanger_PluginIconImage`);
    check(xaml.includes('x:Name="ExtraMetadataLoader_LogoLoaderControl"'), `${viewFile}: missing ExtraMetadataLoader_LogoLoaderControl`);
    check(xaml.includes('x:Name="NewsViewer_PlayersInGameViewerControl"'), `${viewFile}: missing NewsViewer_PlayersInGameViewerControl`);
    checkPlayerCount(check, viewFile, xaml);
    check(xaml.includes(`x:Name="${prefix}SteamDbUrl"`) && xaml.includes(`x:Name="${prefix}SteamDbOverlayButton"`) && xaml.includes('GlobalCommands.NavigateUrlCommand'),
      `${viewFile}: missing ${prefix}SteamDbOverlayButton workaround for NewsViewer cache-hit steamId bug (Finding F21)`);
    check(xaml.includes(`x:Name="${prefix}HeroHeaderStack"`) && xaml.includes(`x:Name="${prefix}PlayersInGamePillHost"`),
      `${viewFile}: NewsViewer_PlayersInGameViewerControl must live in ${prefix}PlayersInGamePillHost inside ${prefix}HeroHeaderStack on top of the game icon and title (Finding F22)`);
    const pillHostIdx = xaml.indexOf(`x:Name="${prefix}PlayersInGamePillHost"`);
    const titleDecl = /(?:\bx:)?Name="PART_TextDisplayName"/.exec(xaml);
    const iconDecl = /(?:\bx:)?Name="PART_ImageIcon"/.exec(xaml);
    check(pillHostIdx >= 0 && titleDecl && titleDecl.index > pillHostIdx && (!iconDecl || iconDecl.index > pillHostIdx),
      `${viewFile}: ${prefix}PlayersInGamePillHost must appear directly above the game icon and title row (Finding F22)`);
    check(xaml.split(`x:Name="${prefix}PlayersInGamePillHost"`).length === 2,
      `${viewFile}: duplicate ${prefix}PlayersInGamePillHost detected`);
    check(xaml.includes(`x:Name="${prefix}PlayersLoadingPill"`), `${viewFile}: missing 3-state ${prefix}PlayersLoadingPill`);
    check(xaml.includes(`x:Name="${prefix}PlayersNoDataPill"`) && xaml.includes('Text="No data"'),
      `${viewFile}: missing muted 3-state ${prefix}PlayersNoDataPill ("No data") keeping hero height consistent across all games`);

    // Action bar
    check(xaml.includes('Plugin=BackToGame, Path=ActivateGame'), `${viewFile}: missing BackToGame action button`);
    check(xaml.includes('x:Name="DuplicateHider_ContentControl"'), `${viewFile}: missing DuplicateHider_ContentControl`);
    check(xaml.includes('{DynamicResource ShowDuplicateHiderIcons}'), `${viewFile}: DuplicateHider_ContentControl must be gated by ShowDuplicateHiderIcons`);
    check(xaml.includes('x:Name="HowLongToBeat_PluginProgressBar"'), `${viewFile}: missing HowLongToBeat_PluginProgressBar`);

    // Media showcase & height parity contract (Finding F20: smart MediaHeader + disabled Steam/Trailer + skeleton-only loading)
    check(xaml.includes(`x:Name="${prefix}MediaCarousel"`), `${viewFile}: missing ${prefix}MediaCarousel above Description`);
    check(xaml.includes(`x:Name="${prefix}MediaHeader"`), `${viewFile}: missing ${prefix}MediaHeader (Finding F20)`);
    check(xaml.includes(`x:Name="${prefix}HasSteamMedia"`) && xaml.includes(`x:Name="${prefix}HasTrailerMedia"`) &&
      xaml.includes(`x:Name="${prefix}TrailerCheckPending"`) && xaml.includes(`x:Name="${prefix}TrailerHoldActive"`) &&
      xaml.includes(`x:Name="${prefix}HasStoreMedia"`) && xaml.includes(`x:Name="${prefix}HasCapturesMedia"`),
      `${viewFile}: missing Media availability trackers or TrailerHoldActive (HasSteamMedia..HasCapturesMedia)`);
    check(!xaml.includes(`x:Name="${prefix}AchPendingPlaceholder"`) && !xaml.includes(`x:Name="${prefix}AchInstantEligible"`),
      `${viewFile}: sidebar AchievementsPanel must gate strictly on ModernTheme.HasAchievements (no speculative loading placeholder on non-achievement games)`);
    const hasSteamIdx = xaml.indexOf(`x:Name="${prefix}HasSteamMedia"`);
    if (hasSteamIdx >= 0) {
      const hasSteamBlock = xaml.slice(hasSteamIdx, xaml.indexOf('</FrameworkElement>', hasSteamIdx));
      check(hasSteamBlock.includes('SteamScreenshots_8e77fe31-5e62-41e2-8fa2-64844cfd5b6b') && !hasSteamBlock.includes('IsControlVisible'),
        `${viewFile}: ${prefix}HasSteamMedia must be deterministic on SteamScreenshotsGameScope + PluginStatus (not async IsControlVisible) to avoid tab switching/pop-in (Finding F20)`);
    }
    check(xaml.includes(`x:Name="${prefix}MediaSubtabs"`), `${viewFile}: missing ${prefix}MediaSubtabs`);
    check(xaml.includes(`x:Name="${prefix}SrcSteam"`) && xaml.includes(`x:Name="${prefix}SrcTrailer"`) &&
      xaml.includes(`x:Name="${prefix}SrcStore"`) && xaml.includes(`x:Name="${prefix}SrcCaptures"`),
      `${viewFile}: Media showcase missing one of Steam/Trailer/Store/Captures subtabs`);
    check(xaml.includes('Value="No Steam screenshots available"') && xaml.includes('Value="No trailer available"'),
      `${viewFile}: Steam/Trailer subtab hosts missing disabled fallback tooltips (Finding F20)`);
    check(xaml.includes(`ElementName=${prefix}MediaPaneSteam`) && xaml.includes(`ElementName=${prefix}MediaPaneTrailer`),
      `${viewFile}: Media subtab buttons must bind Tag to active MediaPane Visibility`);
    check(xaml.includes('MaxHeight="640"'), `${viewFile}: Media stage missing MaxHeight="640"`);
    check(xaml.includes('Setter Property="MaxHeight" Value="480"'), `${viewFile}: Steam screenshots Viewbox missing MaxHeight="480" cap`);
    check(xaml.includes('Binding Content.Stretch, RelativeSource={RelativeSource Self}'),
      `${viewFile}: SteamScreenshots_SteamScreenshotsViewControl must suppress Button hover background on the main screenshot image`);
    check(xaml.includes("(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)"),
      `${viewFile}: Steam pane/skeleton missing exact height formula (599 / +119)`);
    // Verify Steam loading skeleton uses responsive 16:9 stage height (never a fixed short box)
    const scopeStart = xaml.indexOf('<Grid x:Name="SteamScreenshotsGameScope"');
    const trailerPaneStart = xaml.indexOf(`x:Name="${prefix}MediaPaneTrailer"`, scopeStart);
    if (scopeStart >= 0 && trailerPaneStart > scopeStart) {
      const scopeSlice = xaml.slice(scopeStart, trailerPaneStart);
      check(!/LOC_SteamScreenshots_SteamScreenshotsLabel|LOCScreenshotsLabel|<GroupBox\b/.test(scopeSlice),
        `${viewFile}: SteamScreenshotsGameScope must not contain a duplicate Screenshots heading/divider or GroupBox (causes Steam vs Trailer UI jump)`);
      if (scopeSlice.includes('SteamScreenshotsSkeletonTemplate')) {
        const detailsFallback = read('Views/DetailsViewGameOverview.xaml') || '';
        const tplHost = xaml.includes('x:Key="SteamScreenshotsSkeletonTemplate"')
          ? xaml
          : (detailsFallback.includes('x:Key="SteamScreenshotsSkeletonTemplate"') ? detailsFallback : (common || ''));
        const ti = tplHost.indexOf('x:Key="SteamScreenshotsSkeletonTemplate"');
        const te = ti >= 0 ? tplHost.indexOf('</ControlTemplate>', ti) : -1;
        const tplXml = ti >= 0 && te > ti ? tplHost.slice(ti, te) : '';
        const okSkel = tplXml.includes('(x * 9 / 16 > 480) ? 599') ||
          tplXml.includes('(x * 9 / 16 > 480) ? 480') ||
          (tplXml.includes('MaxHeight="480"') && tplXml.includes('MaxHeight="111"')) ||
          (tplXml.includes('MaxHeight="480"') && /<RowDefinition Height="111"\s*\/>/.test(tplXml));
        check(okSkel, `${viewFile}: SteamScreenshotsSkeletonTemplate must fill full 16:9 stage height (capped at 480+111=599)`);
      } else {
        const ni = scopeSlice.indexOf('NotifyOnTargetUpdated=True');
        const nSlice = ni >= 0 ? scopeSlice.slice(ni, ni + 300) : '';
        check(nSlice.includes('(x * 9 / 16 > 480) ? 599'), `${viewFile}: Notify-mode Steam loading skeleton must use responsive 16:9 stage height (599 / +119)`);
      }
    }
    check(xaml.includes("(x * 9 / 16 > 480) ? 537 : (x * 9 / 16 + 57)"),
      `${viewFile}: Trailer video box missing exact height formula (537 / +57)`);
    check(xaml.includes('x:Name="ExtraMetadataLoader_VideoLoaderControl"'), `${viewFile}: missing ExtraMetadataLoader_VideoLoaderControl`);
    check(xaml.includes(`x:Name="${prefix}TrailerControls"`), `${viewFile}: missing ${prefix}TrailerControls`);
    for (const cmd of ['VideoPlayCommand', 'VideoPauseCommand', 'VideoMuteCommand', 'SwitchAutoPlayStatusCommand', 'SwitchVideoSourceCommand', 'VideoPlayerVolumeLinear', 'EnterFullscreenCommand']) {
      check(xaml.includes(cmd), `${viewFile}: TrailerControls missing ${cmd}`);
    }
    check(xaml.includes('ScaleX="6"') && xaml.includes('ScaleX="0.16666666666666666"') && xaml.includes('Value="SliderGrid"'),
      `${viewFile}: Trailer seek bar missing left-aligned 6x / 1/6x expansion (Finding F6)`);
    check(xaml.includes('x:Name="ScreenshotUtilities_ScreenshotViewerControl"'), `${viewFile}: missing ScreenshotUtilities_ScreenshotViewerControl`);
    check(xaml.includes('x:Name="ScreenshotsVisualizer_PluginListScreenshots"'), `${viewFile}: missing ScreenshotsVisualizer_PluginListScreenshots`);

    // Standard full-width theme TabControl + TabItems (never generic RadioButton tabs)
    for (const tab of ['TabStrip', 'TabControl', 'TabOverview', 'TabAchievementsHost', 'TabNewsReviewsHost', 'TabDlcSpecsHost', 'TabNotesHost', 'TabRelatedHost']) {
      check(xaml.includes(`x:Name="${prefix}${tab}"`), `${viewFile}: missing ${prefix}${tab}`);
    }
    check(new RegExp(`<TabControl\\b[^>]*x:Name="${prefix}TabControl"[^>]*Tag="HeaderOnly"[^>]*HorizontalAlignment="Stretch"`).test(xaml),
      `${viewFile}: ${prefix}TabControl must be a full-width <TabControl Tag="HeaderOnly" HorizontalAlignment="Stretch">`);
    check(new RegExp(`<TabItem\\b[^>]*x:Name="${prefix}TabOverview"[^>]*Header="Info"`).test(xaml),
      `${viewFile}: ${prefix}TabOverview must be a standard theme <TabItem Header="Info">`);
    check(new RegExp(`<TabItem\\b[^>]*x:Name="${prefix}TabNewsReviews"[^>]*Header="News"`).test(xaml),
      `${viewFile}: ${prefix}TabNewsReviews must be a standard theme <TabItem Header="News">`);
    check(!new RegExp(`<RadioButton\\b[^>]*x:Name="${prefix}TabOverview"`).test(xaml),
      `${viewFile}: ${prefix}TabOverview must not use legacy RadioButton pill tabs`);
    check(xaml.includes(`IsSelected, ElementName=${prefix}TabAchievements`),
      `${viewFile}: game overview panels must bind to IsSelected on <TabItem>`);
    const tabCtrlPath = join(srcDir, 'DefaultControls/TabControl.xaml');
    const tabCtrlXaml = existsSync(tabCtrlPath) ? readFileSync(tabCtrlPath, 'utf8') : '';
    check(tabCtrlXaml.includes('Property="Tag" Value="HeaderOnly"'),
      `DefaultControls/TabControl.xaml: missing Tag="HeaderOnly" trigger for full-width game overview tabs`);
    check(tabCtrlXaml.includes('x:Name="HeaderSingleRowBox"') && tabCtrlXaml.includes('StretchDirection="DownOnly"'),
      `DefaultControls/TabControl.xaml: Tag="HeaderOnly" template must wrap HeaderPanel in <Viewbox x:Name="HeaderSingleRowBox" Stretch="Uniform" StretchDirection="DownOnly"> so overview tabs always stay on one row`);
    const hdrOnlyIdx = tabCtrlXaml.indexOf('Value="HeaderOnly"');
    if (hdrOnlyIdx >= 0) {
      const hdrSlice = tabCtrlXaml.slice(hdrOnlyIdx);
      const hrMatch = /x:Name="HeaderRule"[^>]*Margin="([^"]+)"/.exec(hdrSlice);
      if (hrMatch) {
        const parts = hrMatch[1].split(',').map(v => parseFloat(v.trim()) || 0);
        const bottom = parts.length === 4 ? parts[3] : (parts.length === 2 ? parts[1] : parts[0]);
        check(bottom === 0, `DefaultControls/TabControl.xaml: HeaderOnly HeaderRule must have bottom margin 0 (found Margin="${hrMatch[1]}") so tab underlines align with original tabs`);
      }
    }

    // GameActivity expand arrows button (Finding F16)
    const gaBtnMatch = /<Button\b[^>]*x:Name="PART_CustomGameActivityButton"[\s\S]*?<\/Button>/.exec(xaml);
    check(gaBtnMatch !== null, `${viewFile}: PART_CustomGameActivityButton must be a templated expand-icon <Button>`);
    if (gaBtnMatch) {
      check(gaBtnMatch[0].includes('&#xE740;'), `${viewFile}: PART_CustomGameActivityButton must use expand arrows glyph &#xE740;`);
      check(gaBtnMatch[0].includes('Width="28"') && gaBtnMatch[0].includes('Height="28"'),
        `${viewFile}: PART_CustomGameActivityButton must be 28x28`);
      check(gaBtnMatch[0].includes('ToolTip="Open full GameActivity stats"'),
        `${viewFile}: PART_CustomGameActivityButton must have tooltip "Open full GameActivity stats"`);
    }

    // Achievements sidebar section (inline metadata parity with GameActivityPanel)
    const gaPanelOpen = new RegExp(`<Border\\b[^>]*x:Name="${prefix}GameActivityPanel"[^>]*>`).exec(xaml);
    const achPanelOpen = new RegExp(`<Border\\b[^>]*x:Name="${prefix}AchievementsPanel"[^>]*>`).exec(xaml);
    check(gaPanelOpen !== null, `${viewFile}: missing ${prefix}GameActivityPanel`);
    check(achPanelOpen !== null, `${viewFile}: missing ${prefix}AchievementsPanel`);
    if (gaPanelOpen && achPanelOpen) {
      const getAttr = (tag, attr) => (new RegExp(`\\b${attr}="([^"]+)"`).exec(tag) || [])[1] || '';
      const gaBg = getAttr(gaPanelOpen[0], 'Background');
      const achBg = getAttr(achPanelOpen[0], 'Background');
      const achBorder = getAttr(achPanelOpen[0], 'BorderThickness');
      check(!achPanelOpen[0].includes('LocalPluginSectionCardStyle'),
        `${viewFile}: ${prefix}AchievementsPanel must not use LocalPluginSectionCardStyle`);
      if (!gaBg) {
        check(!achBg || achBg === 'Transparent',
          `${viewFile}: ${prefix}AchievementsPanel must stay transparent like ${prefix}GameActivityPanel (found Background="${achBg}")`);
        check(!achBorder || achBorder === '0',
          `${viewFile}: ${prefix}AchievementsPanel must not have a nested card border when ${prefix}GameActivityPanel is borderless`);
      } else {
        check(achBg === gaBg,
          `${viewFile}: ${prefix}AchievementsPanel Background="${achBg}" must match ${prefix}GameActivityPanel Background="${gaBg}"`);
      }

      check(achPanelOpen.index < gaPanelOpen.index,
        `${viewFile}: ${prefix}AchievementsPanel must sit above ${prefix}GameActivityPanel at the top of the metadata sidebar`);
      const achSlice = xaml.slice(achPanelOpen.index, gaPanelOpen.index > achPanelOpen.index ? gaPanelOpen.index : achPanelOpen.index + 8000);
      const nextPanelIdx = xaml.indexOf(`x:Name="${prefix}HowLongToBeatPanel"`, gaPanelOpen.index);
      const gaSlice = xaml.slice(gaPanelOpen.index, nextPanelIdx > gaPanelOpen.index ? nextPanelIdx : gaPanelOpen.index + 8000);
      // Ribbon-style headers (Umbralune) may be upper case and spaced: 'GAME ACTIVITY', 'ACHIEVEMENTS'.
      const gaTitle = (/<TextBlock\b[^>]*Text="(?:GameActivity|GAME ACTIVITY)"[^>]*\/>/.exec(gaSlice) || [])[0] || '';
      const achTitle = (/<TextBlock\b[^>]*Text="(?:Achievements|ACHIEVEMENTS)"[^>]*\/>/.exec(achSlice) || [])[0] || '';
      check(Boolean(gaTitle) && Boolean(achTitle), `${viewFile}: missing GameActivity or Achievements header TextBlock`);
      if (gaTitle && achTitle) {
        for (const attr of ['FontFamily', 'FontSize', 'FontWeight', 'Foreground']) {
          check(getAttr(gaTitle, attr) === getAttr(achTitle, attr),
            `${viewFile}: Achievements title ${attr}="${getAttr(achTitle, attr)}" must match GameActivity title ${attr}="${getAttr(gaTitle, attr)}"`);
        }
      }
      const gaHasDivider = gaSlice.includes('Margin="0,12,0,0" IsHitTestVisible="False"');
      const achHasDivider = achSlice.includes('Margin="0,12,0,0" IsHitTestVisible="False"');
      if (gaHasDivider) {
        check(achHasDivider, `${viewFile}: ${prefix}AchievementsPanel must include a bottom divider matching ${prefix}GameActivityPanel`);
      }
    }
    check(xaml.includes('x:Name="PlayniteAchievements_AchievementButton"'), `${viewFile}: missing PlayniteAchievements_AchievementButton`);
    check(xaml.includes('ToolTip="Open all achievements"'), `${viewFile}: PlayniteAchievements_AchievementButton missing tooltip "Open all achievements"`);
    check(xaml.includes('x:Name="RecentAchHost"') && xaml.includes('x:Name="RecentAchList"'),
      `${viewFile}: missing virtualized RecentAchHost / RecentAchList in sidebar`);
    check(xaml.includes('z > 25 ? 25 : z'), `${viewFile}: RecentAchList missing responsive max-25 formula`);
    check(xaml.includes('ToolTipService.InitialShowDelay="40"'), `${viewFile}: RecentAchList items missing InitialShowDelay="40" (Finding F11)`);
    check(!xaml.includes('Text="Latest Unlocked"'), `${viewFile}: sidebar must not show "Latest Unlocked" heading`);
    check(!xaml.includes('Content="View all'), `${viewFile}: sidebar must not show "View all" text link`);

    // Achievements tab
    check(xaml.includes(`x:Name="${prefix}AchStatusAll"`) && xaml.includes(`x:Name="${prefix}AchStatusUnlocked"`) && xaml.includes(`x:Name="${prefix}AchStatusLocked"`),
      `${viewFile}: Achievements tab missing All/Unlocked/Locked filter`);
    check(xaml.includes(`x:Name="${prefix}AchSort"`), `${viewFile}: Achievements tab missing Sort ComboBox`);
    for (const opt of ['Newest first', 'Oldest first', 'Rarest first', 'Most common first']) {
      check(xaml.includes(`Content="${opt}"`), `${viewFile}: Achievements Sort ComboBox missing "${opt}"`);
    }
    check(xaml.includes(`x:Name="${prefix}AchSrc2"`) && xaml.includes(`x:Name="${prefix}AchSrc3"`) && xaml.includes(`x:Name="${prefix}AchSrc4"`),
      `${viewFile}: Achievements tab missing pre-sorted list Tag holders (Finding F2)`);
    for (const medal of ['AchFilterBronze', 'AchFilterSilver', 'AchFilterGold', 'AchFilterPlatinum']) {
      check(xaml.includes(`x:Name="${prefix}${medal}"`), `${viewFile}: Achievements tab missing ${medal} toggle`);
    }
    check(xaml.includes('VirtualizingPanel.IsVirtualizing="False"'), `${viewFile}: Achievements tab list must run in page flow (Finding F9)`);
    check(xaml.includes(`x:Name="${prefix}AchShowAll"`) && xaml.includes("ConverterParameter='x >= 25'"),
      `${viewFile}: Achievements tab missing 25-row cap + Show all button`);
    check(xaml.includes('UnlockedIconPath, IsAsync=True'), `${viewFile}: Achievements icons must decode asynchronously (IsAsync=True)`);
    check(xaml.includes(`x:Name="${prefix}AchLoadingSkeleton"`), `${viewFile}: missing Achievements skeleton loader`);
    check(xaml.includes('x:Name="SuccessStory_PluginList"'), `${viewFile}: missing legacy SuccessStory fallback`);

    // Metadata sidebar plugins
    check(xaml.includes('x:Name="HowLongToBeat_PluginButton"'), `${viewFile}: missing HowLongToBeat_PluginButton`);
    check(xaml.includes('x:Name="SystemChecker_PluginButton"') && xaml.includes('Meets Recommended') && xaml.includes('Meets Minimum') && xaml.includes('Below Minimum'),
      `${viewFile}: missing SystemChecker icon+text compatibility pill`);
    check(xaml.includes('x:Name="CheckLocalizations_PluginButton"') && xaml.includes('x:Name="CheckLocalizations_PluginListLanguages"'),
      `${viewFile}: missing CheckLocalizations sidebar controls`);
    {
      // CheckLocalizations flags: one host, in the top-right plate over the page, not in the sidebar.
      const flagsAt = xaml.indexOf('x:Name="CheckLocalizations_PluginFlags"');
      const plateAt = xaml.indexOf(`x:Name="${prefix}LocalizationFlags"`);
      check(flagsAt > 0 && xaml.split('x:Name="CheckLocalizations_PluginFlags"').length === 2, `${viewFile}: needs exactly one CheckLocalizations_PluginFlags`);
      check(plateAt > 0 && flagsAt > plateAt && xaml.slice(plateAt, flagsAt).includes('HorizontalAlignment="Right" VerticalAlignment="Top"'),
        `${viewFile}: CheckLocalizations_PluginFlags must sit in ${prefix}LocalizationFlags, the top-right plate (scripts/lib/theme-flags.mjs)`);
    }
    {
      // Game cover: one PART_ImageCover, inside the GameCoverPosition slot of the hero header (scripts/lib/theme-cover.mjs).
      const slotAt = xaml.indexOf(`<Canvas x:Name="${prefix}CoverSlot" Tag="{DynamicResource GameCoverPosition}"`);
      const coverAt = xaml.search(/\b(?:x:)?Name="PART_ImageCover"/);
      const slotEnd = slotAt > 0 ? xaml.indexOf('</Canvas>', xaml.indexOf(`x:Name="${prefix}CoverHost"`, slotAt)) : -1;
      check((xaml.match(/\b(?:x:)?Name="PART_ImageCover"/g) || []).length === 1, `${viewFile}: needs exactly one PART_ImageCover`);
      check(slotAt > 0 && coverAt > slotAt && coverAt < slotEnd,
        `${viewFile}: PART_ImageCover must sit in ${prefix}CoverSlot, bound to GameCoverPosition (scripts/lib/theme-cover.mjs)`);
      check(xaml.indexOf(`x:Name="${prefix}HeroHeaderLayout"`) < slotAt, `${viewFile}: ${prefix}CoverSlot must be inside ${prefix}HeroHeaderLayout`);
    }
    check(xaml.includes('x:Name="LibraryManagement_PluginFeaturesIconList"'), `${viewFile}: missing LibraryManagement_PluginFeaturesIconList swap`);

    // News & Reviews
    check(xaml.includes('x:Name="ReviewViewer_ReviewsControl"'), `${viewFile}: missing ReviewViewer_ReviewsControl`);
    check(xaml.includes('x:Name="NewsViewer_NewsViewerControl"'), `${viewFile}: missing NewsViewer_NewsViewerControl`);
    check(xaml.includes('sys:Double.PositiveInfinity'), `${viewFile}: NewsViewer must use Double.PositiveInfinity for natural height (Finding F17)`);
    check(!xaml.includes('Text="Latest News'), `${viewFile}: News card must not have a "Latest News" header`);
    check(xaml.includes(`x:Name="${prefix}NewsLoadingSkeleton"`), `${viewFile}: missing News skeleton loader`);

    // DLCs tab (scripts/lib/theme-dlc.mjs)
    check(xaml.includes('x:Name="CheckDlc_PluginListDlcOwned"') && xaml.includes('x:Name="CheckDlc_PluginListDlcNotOwned"'),
      `${viewFile}: missing CheckDlc owned/not-owned lists`);
    for (const list of ['CheckDlc_PluginListDlcOwned', 'CheckDlc_PluginListDlcNotOwned']) {
      const tag = (xaml.match(new RegExp(`<ContentControl x:Name="${list}"[^>]*>`)) || [''])[0];
      check(/\sHeight="\{Binding Content\.DataContext\.ItemsSource\.Count/.test(tag),
        `${viewFile}: ${list} needs an explicit Height from its item count (CheckDlc lays a MaxHeight-only host out at 0px)`);
    }
    check(new RegExp(`<TabItem x:Name="${prefix}TabDlcSpecs" Header="DLCs"`).test(xaml), `${viewFile}: the DLC tab header must be "DLCs"`);
    check(xaml.includes(`x:Name="${prefix}DlcEmptyState"`), `${viewFile}: DLCs tab needs its empty state`);
    {
      const panelAt = xaml.indexOf(`x:Name="${prefix}PanelDlcSpecs"`);
      const buttonAt = xaml.indexOf('x:Name="CheckDlc_PluginButton"');
      check(buttonAt > panelAt && panelAt > 0 && xaml.split('x:Name="CheckDlc_PluginButton"').length === 2,
        `${viewFile}: CheckDlc_PluginButton belongs in the DLCs tab, not the metadata sidebar`);
    }

    // Notes
    check(xaml.includes('x:Name="PlayNotes_NotesViewerControl"'), `${viewFile}: missing PlayNotes_NotesViewerControl`);
    check(xaml.includes('Property="AcceptsReturn" Value="True"') && xaml.includes('Property="MinHeight" Value="180"'),
      `${viewFile}: PlayNotes multi-line editor must set MinHeight="180"`);

    // Related shelf + tab & under-carousel overflow-gated < / > buttons (Info + Related)
    check(xaml.includes(`x:Name="${prefix}HasAnyRelated"`) && xaml.includes(`x:Name="${prefix}PanelRelatedActive"`),
      `${viewFile}: missing shared Related host state trackers`);
    for (const relCtrl of ['GameRelations_SameSeriesControl', 'GameRelations_SimilarGamesControl', 'GameRelations_SameDeveloperControl', 'GameRelations_SamePublisherControl']) {
      check(xaml.includes(`x:Name="${relCtrl}"`), `${viewFile}: missing ${relCtrl}`);
    }
    check(xaml.includes(`x:Name="${prefix}RelatedNav"`) && xaml.includes(`x:Name="${prefix}RelatedPrev"`) && xaml.includes(`x:Name="${prefix}RelatedNext"`),
      `${viewFile}: missing under-carousel RelatedNav / RelatedPrev / RelatedNext buttons for Info tab`);
    for (const key of ['Series', 'Similar', 'Dev', 'Pub']) {
      check(xaml.includes(`x:Name="${prefix}RelNav_${key}"`) && xaml.includes(`x:Name="${prefix}RelPrev_${key}"`) && xaml.includes(`x:Name="${prefix}RelNext_${key}"`),
        `${viewFile}: missing under-carousel RelNav_${key} / RelPrev_${key} / RelNext_${key} buttons`);
    }
    check(!/Height="110"[^>]*Page(?:Left|Right)Command|Page(?:Left|Right)Command[^>]*Height="110"/.test(xaml),
      `${viewFile}: legacy tall 110px side-overlay Related arrows must be replaced by under-carousel buttons`);
    check(xaml.includes("ConverterParameter='x &gt; 1'") && xaml.includes("ConverterParameter='x &lt;= 1'") && xaml.includes('ConverterParameter="x &gt;= y - 1"'),
      `${viewFile}: Related scroll buttons must show only on overflow (x > 1) and disable at both scroll edges`);
    check(xaml.includes(`x:Name="${prefix}RelatedLoadingSkeleton"`) && xaml.includes('No related games in your library.'),
      `${viewFile}: Related tab missing skeleton loader or empty state`);
  }

  if (errs.length > 0) {
    failures.push({ key: theme.key, errs });
  } else {
    passed++;
  }
}

if (failures.length > 0) {
  for (const f of failures) {
    console.error(`FAIL [${f.key}] (${f.errs.length} issue(s)):`);
    for (const e of f.errs.slice(0, 20)) console.error(`  - ${e}`);
    if (f.errs.length > 20) console.error(`  ... and ${f.errs.length - 20} more`);
  }
  console.error(`\n${failures.length} theme(s) failed; ${passed} passed.`);
  process.exit(1);
}

console.log(`PASS: ${passed} theme(s) satisfy the full plugin integration contract.`);
