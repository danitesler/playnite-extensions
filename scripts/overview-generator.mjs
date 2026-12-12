// Shared fragments and helpers for theme game-page overview generators.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyGamePageBreakpoints } from './game-page-breakpoints.mjs';
import { applyActionButtonsPosition } from './game-action-buttons-position.mjs';
import { applySteamLoaderGeometry } from './steam-loader-skin.mjs';
import { injectPluginIntegrations } from './lib/theme-plugins.mjs';
import { pinPageBackdrop } from './pin-page-backdrop.mjs';
import { applyThemeExtras, linkStyleFor, patchComboBoxFor } from './theme-extras.mjs';
import { applyToFile as alignMetadata } from './metadata-alignment.mjs';
import { applyGameCover } from './lib/theme-cover.mjs';

const STEAM_PLUGIN_ID = 'cb91dfc9-b977-43bf-8e70-55f46e410fab';

const PLURAL_LOC_OVERRIDES = {
  LOCDeveloperLabel: 'LOCDevelopersLabel',
  LOCPublisherLabel: 'LOCPublishersLabel',
  LOCPlatformTitle: 'LOCPlatformsTitle',
  LOCGenreLabel: 'LOCGenresLabel',
  LOCGameCategoriesTitle: 'LOCCategoriesLabel',
};

// Shared 6-group, 22-field metadata model (src/themes/AGENTS.md -> Metadata pane).
export const META_GROUPS = [
  ['MetaProgress', [
    ['CompletionStatus', 'LOCCompletionStatus', 'button', 'PART_ButtonCompletionStatus'],
    ['PlayTime', 'LOCTimePlayed', 'text', 'PART_TextPlayTime'],
    ['LastPlayed', 'LOCLastPlayed', 'text', 'PART_TextLastActivity'],
    ['RecentActivity', 'LOCRecentActivityLabel', 'text', 'PART_TextRecentActivity'],
    ['Added', 'LOCDateAddedLabel', 'text', 'PART_TextAdded'],
  ]],
  ['MetaScores', [
    ['CommunityScore', 'LOCCommunityScore', 'score', 'PART_TextCommunityScore'],
    ['CriticScore', 'LOCCriticScore', 'score', 'PART_TextCriticScore'],
    ['UserScore', 'LOCUserScore', 'score', 'PART_TextUserScore'],
  ]],
  ['MetaAbout', [
    ['Developers', 'LOCDeveloperLabel', 'items', 'PART_ItemsDevelopers'],
    ['Publishers', 'LOCPublisherLabel', 'items', 'PART_ItemsPublishers'],
    ['ReleaseDate', 'LOCGameReleaseDateTitle', 'button', 'PART_ButtonReleaseDate'],
    ['Series', 'LOCSeriesLabel', 'items', 'PART_ItemsSeries'],
    ['AgeRating', 'LOCAgeRatingLabel', 'items', 'PART_ItemsAgeRatings'],
    ['Region', 'LOCRegionLabel', 'items', 'PART_ItemsRegions'],
  ]],
  ['MetaTags', [
    ['Platform', 'LOCPlatformTitle', 'chips', 'PART_ItemsPlatforms'],
    ['Genres', 'LOCGenreLabel', 'chips', 'PART_ItemsGenres'],
    ['Categories', 'LOCGameCategoriesTitle', 'chips', 'PART_ItemsCategories'],
    ['Features', 'LOCFeaturesLabel', 'chips', 'PART_ItemsFeatures'],
    ['Tags', 'LOCTagsLabel', 'chips', 'PART_ItemsTags'],
  ]],
  ['MetaLibrary', [
    ['Library', 'LOCGameProviderTitle', 'button', 'PART_ButtonLibrary'],
    ['Source', 'LOCSourceLabel', 'button', 'PART_ButtonSource'],
    ['Version', 'LOCVersionLabel', 'button', 'PART_ButtonVersion'],
    ['InstallSize', 'LOCInstallSizeLabel', 'text', 'PART_TextInstallSize'],
    ['InstallDirectory', 'LOCGameInstallDirTitle', 'button', 'PART_ButtonInstallDirectory'],
  ]],
  ['MetaLinks', [
    ['Links', 'LOCLinksLabel', 'items', 'PART_ItemsLinks'],
  ]],
];

/** Return META_GROUPS, optionally using Playnite's plural localization keys. */
export function metaGroups({ plural = false } = {}) {
  if (!plural) return META_GROUPS;
  return META_GROUPS.map(([groupName, fields]) => [
    groupName,
    fields.map(([name, loc, kind, part]) => [name, PLURAL_LOC_OVERRIDES[loc] || loc, kind, part]),
  ]);
}

/** Indent every non-empty line in text by n spaces. */
export function indent(text, n) {
  const pad = ' '.repeat(n);
  return text.split('\n').map(line => (line ? pad + line : line)).join('\n');
}

/** Render a FontSize/FontFamily/Brush attribute value as literal (numeric) or DynamicResource. */
function resourceOrLiteral(value) {
  return /^\d+(\.\d+)?$/.test(String(value)) ? String(value) : `{DynamicResource ${value}}`;
}

/** Build the XAML value control for a metadata field row. */
export function metadataValue(kind, part, extra = '', {
  buttonStyle = 'PropertyItemButton',
  buttonStyleKind = 'DynamicResource',
  buttonForeground = '',
  textStyle = '',
  textFontSize = '',
  textForeground = 'TextBrush',
  textVerticalCenter = true,
  scoreVerticalCenter = true,
  scoreWrap = false,
  itemsWrapPanel = true,
  chipsMargin = '',
  extraBeforeName = true,
} = {}) {
  const attrs = extraBeforeName
    ? `${extra} x:Name="${part}"`
    : ` x:Name="${part}"${extra}`;
  switch (kind) {
    case 'button': {
      const vAlign = textVerticalCenter ? ' VerticalAlignment="Center"' : '';
      const fgAttr = buttonForeground ? ` Foreground="{DynamicResource ${buttonForeground}}"` : '';
      return `<Button${attrs} HorizontalAlignment="Left"${vAlign} Style="{${buttonStyleKind} ${buttonStyle}}"${fgAttr} />`;
    }
    case 'text': {
      const vAlign = textVerticalCenter ? ' VerticalAlignment="Center"' : '';
      const sizeAttr = textFontSize ? ` FontSize="${resourceOrLiteral(textFontSize)}"` : '';
      const appearance = textStyle
        ? `Style="{DynamicResource ${textStyle}}"`
        : `Foreground="{DynamicResource ${textForeground}}"`;
      return `<TextBlock${attrs}${vAlign} TextWrapping="Wrap"${sizeAttr} ${appearance} />`;
    }
    case 'score': {
      const vAlign = scoreVerticalCenter ? ' VerticalAlignment="Center"' : '';
      const wrap = scoreWrap ? ' TextWrapping="Wrap"' : '';
      return `<TextBlock${attrs} HorizontalAlignment="Left"${vAlign} Style="{DynamicResource TextBlockGameScore}"${wrap} />`;
    }
    case 'items':
    case 'chips': {
      if (kind === 'items' && !itemsWrapPanel) {
        return `<ItemsControl${attrs} />`;
      }
      const tagAttr = chipsMargin && kind === 'chips'
        ? ` Tag="Chip" Margin="${chipsMargin}"`
        : (itemsWrapPanel ? ` Tag="${kind === 'chips' ? 'Chip' : ''}"` : ' Tag="Chip"');
      return `<ItemsControl${attrs}${tagAttr}>
    <ItemsControl.ItemsPanel>
        <ItemsPanelTemplate>
            <WrapPanel />
        </ItemsPanelTemplate>
    </ItemsControl.ItemsPanel>
</ItemsControl>`;
    }
    default:
      throw new Error(`Unknown metadata field kind: ${kind}`);
  }
}

/** Collapse trigger for a metadata group when all of its PART_Elem* children collapse. */
export function collapseEmptyTrigger(elemNames) {
  if (elemNames.length === 1) {
    return `<DataTrigger Binding="{Binding Visibility, ElementName=${elemNames[0]}}" Value="Collapsed">
    <Setter Property="Visibility" Value="Collapsed" />
</DataTrigger>`;
  }
  const conds = elemNames.map(n => `<Condition Binding="{Binding Visibility, ElementName=${n}}" Value="Collapsed" />`);
  return `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
${indent(conds.join('\n'), 8)}
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Collapsed" />
</MultiDataTrigger>`;
}

/** Style block collapsing an empty metadata group Border. */
export function collapseEmptyGroupStyle(elemNames, { targetType = 'Border', basedOn = '' } = {}) {
  const basedOnAttr = basedOn ? ` BasedOn="${basedOn}"` : '';
  return `<${targetType}.Style>
    <Style TargetType="${targetType}"${basedOnAttr}>
        <Style.Triggers>
${indent(collapseEmptyTrigger(elemNames), 12)}
        </Style.Triggers>
    </Style>
</${targetType}.Style>`;
}

/** Standard two-column metadata row (<Border> or <Grid>) with caption and value. */
export function metadataField([name, loc, kind, part], layout, {
  wrapper = 'Border',
  margin = '0,7',
  padding = '',
  minHeight = '',
  sideColumnWidth = '108',
  sideValueWrapper = true,
  sideValueMargin = '8,0,0,0',
  captionFontFamily = '',
  captionFontWeight = '',
  captionFontSize = 'FontSizeSmall',
  captionForeground = 'TextBrushDarker',
  captionStyle = '',
  captionMargin = '0,2,0,0',
  captionSideMargin = '0,0,12,0',
  captionStackMargin = '',
  captionGridVerticalCenter = false,
  captionVerticalAlignment = '',
  captionRenderer,
  stackColumn = '2',
  stackGap = '12',
  valueOptions = {},
  scoreRenderer,
} = {}) {
  const valueMarkup = (kind === 'score' && scoreRenderer)
    ? scoreRenderer(part, layout)
    : metadataValue(kind, part, layout === 'side' && !sideValueWrapper ? ' Grid.Column="1"' : (layout === 'stack' ? ` Grid.Column="${stackColumn}"` : ''), {
      ...valueOptions,
      scoreWrap: layout === 'stack' ? (valueOptions.scoreWrap ?? true) : false,
    });
  const capStyleAttr = captionStyle ? ` Style="{DynamicResource ${captionStyle}}"` : '';
  const capFamilyAttr = captionFontFamily ? ` FontFamily="${resourceOrLiteral(captionFontFamily)}"` : '';
  const capWeightAttr = captionFontWeight ? ` FontWeight="${captionFontWeight}"` : '';
  const capFgAttr = captionForeground ? ` Foreground="{DynamicResource ${captionForeground}}"` : '';
  const capSizeAttr = captionFontSize ? ` FontSize="${resourceOrLiteral(captionFontSize)}"` : '';
  const capTextAttrs = `${capStyleAttr}${capFamilyAttr}${capWeightAttr}${capSizeAttr}${capFgAttr}`;
  const elemAttrs = `x:Name="PART_Elem${name}"${margin ? ` Margin="${margin}"` : ''}${padding ? ` Padding="${padding}"` : ''}${minHeight ? ` MinHeight="${minHeight}"` : ''}`;

  if (layout === 'side') {
    const capMarginAttr = sideValueWrapper
      ? (captionMargin ? ` Margin="${captionMargin}"` : '')
      : (captionSideMargin ? ` Margin="${captionSideMargin}"` : '');
    const capVAlignAttr = captionVerticalAlignment ? ` VerticalAlignment="${captionVerticalAlignment}"` : '';
    const captionEl = captionRenderer
      ? captionRenderer(loc, layout)
      : `<TextBlock Text="{DynamicResource ${loc}}"${capTextAttrs} TextWrapping="Wrap"${capVAlignAttr}${capMarginAttr} />`;
    const valueBlock = sideValueWrapper
      ? `<Border Grid.Column="1" Margin="${sideValueMargin}">\n${indent(valueMarkup, 4)}\n</Border>`
      : valueMarkup;
    const cols = `<Grid.ColumnDefinitions>\n    <ColumnDefinition Width="${sideColumnWidth}" />\n    <ColumnDefinition Width="*" />\n</Grid.ColumnDefinitions>`;
    if (wrapper === 'Grid') {
      return `<Grid ${elemAttrs}>
${indent(cols, 4)}
${indent(captionEl, 4)}
${indent(valueBlock, 4)}
</Grid>`;
    }
    return `<Border ${elemAttrs}>
    <Grid>
${indent(cols, 8)}
${indent(captionEl, 8)}
${indent(valueBlock, 8)}
    </Grid>
</Border>`;
  }

  const vAlign = captionVerticalAlignment || (captionGridVerticalCenter ? 'Center' : 'Top');
  const stackCapMarginAttr = captionStackMargin ? ` Margin="${captionStackMargin}"` : '';
  const captionEl = captionRenderer
    ? captionRenderer(loc, layout)
    : `<TextBlock Text="{DynamicResource ${loc}}"${capTextAttrs} TextWrapping="Wrap" VerticalAlignment="${vAlign}"${stackCapMarginAttr} />`;
  const cols = stackGap
    ? `<Grid.ColumnDefinitions>\n    <ColumnDefinition Width="2*" />\n    <ColumnDefinition Width="${stackGap}" />\n    <ColumnDefinition Width="3*" />\n</Grid.ColumnDefinitions>`
    : `<Grid.ColumnDefinitions>\n    <ColumnDefinition Width="2*" />\n    <ColumnDefinition Width="3*" />\n</Grid.ColumnDefinitions>`;
  if (wrapper === 'Grid') {
    return `<Grid ${elemAttrs}>
${indent(cols, 4)}
${indent(captionEl, 4)}
${indent(valueMarkup, 4)}
</Grid>`;
  }
  return `<Border ${elemAttrs}>
    <Grid>
${indent(cols, 8)}
${indent(captionEl, 8)}
${indent(valueMarkup, 8)}
    </Grid>
</Border>`;
}

/** Standard metadata group Border with collapse-when-all-fields-collapsed trigger.
 *  Callers must pass an explicit options object choosing the theme's group break or field presentation. */
export function metadataGroup([gname, fields], layout, options) {
  if (!options || typeof options !== 'object') {
    throw new Error(
      'metadataGroup requires an explicit options object (borderThickness, borderBrush, beforeFields, extraBorderContent, or fieldOptions) ' +
      'so each theme chooses its own metadata group break (docs/themes/creative-direction.md).'
    );
  }
  const {
    margin = '0,12,0,0',
    padding = '0,12,0,0',
    borderThickness = '0,1,0,0',
    borderBrush = 'WindowPanelSeparatorBrush',
    basedOn = '',
    extraBorderContent = '',
    beforeFields = '',
    fieldOptions = {},
  } = options;
  const elemNames = fields.map(f => `PART_Elem${f[0]}`);
  const thicknessAttr = borderThickness ? ` BorderThickness="${borderThickness}"` : '';
  const brushAttr = borderBrush ? ` BorderBrush="{DynamicResource ${borderBrush}}"` : '';
  const paddingAttr = padding ? ` Padding="${padding}"` : '';
  const extraBorderBlock = extraBorderContent ? `\n${indent(extraBorderContent, 4)}` : '';
  const beforeBlock = beforeFields ? `${indent(beforeFields, 8)}\n` : '';
  return `<Border x:Name="${gname}" Margin="${margin}"${paddingAttr}${thicknessAttr}${brushAttr}>
${indent(collapseEmptyGroupStyle(elemNames, { basedOn }), 4)}${extraBorderBlock}
    <StackPanel>
${beforeBlock}${indent(fields.map(f => metadataField(f, layout, fieldOptions)).join('\n'), 8)}
    </StackPanel>
</Border>`;
}

/** Collapse an accessory element when PART_TextDisplayName is empty or null. */
export function hideWhenNoTitle(type) {
  return `<${type}.Style>
    <Style TargetType="${type}">
        <Style.Triggers>
            <DataTrigger Binding="{Binding Text, ElementName=PART_TextDisplayName}" Value="">
                <Setter Property="Visibility" Value="Collapsed" />
            </DataTrigger>
            <DataTrigger Binding="{Binding Text, ElementName=PART_TextDisplayName}" Value="{x:Null}">
                <Setter Property="Visibility" Value="Collapsed" />
            </DataTrigger>
        </Style.Triggers>
    </Style>
</${type}.Style>`;
}

/** Collapse a container when no game is selected ({Binding Game, FallbackValue={x:Null}} == null). */
export function hideWhenNoGame(type = 'StackPanel') {
  return `<${type}.Style>
    <Style TargetType="${type}">
        <Style.Triggers>
            <DataTrigger Binding="{Binding Game, FallbackValue={x:Null}}" Value="{x:Null}">
                <Setter Property="Visibility" Value="Collapsed" />
            </DataTrigger>
        </Style.Triggers>
    </Style>
</${type}.Style>`;
}

/** Standard HeroArt Grid.Style collapsing the banner when background image is missing or window art is enabled. */
export function heroVisibilityStyle({ mode = 'height', includeNullGame = true } = {}) {
  const prop = mode === 'height' ? 'Height' : 'Visibility';
  const collapsedVal = mode === 'height' ? '0' : 'Collapsed';
  const setter = mode === 'height' ? '\n            <Setter Property="Height" Value="{DynamicResource GameBannerHeight}" />' : '';
  const nullGameTrigger = includeNullGame
    ? `\n                <DataTrigger Binding="{Binding Game.BackgroundImage}" Value="{x:Null}">\n                    <Setter Property="${prop}" Value="${collapsedVal}" />\n                </DataTrigger>`
    : '';
  return `<Grid.Style>
    <Style TargetType="Grid">${setter}
        <Style.Triggers>
            <DataTrigger Binding="{Binding Visibility, ElementName=PART_ImageBackground}" Value="Collapsed">
                <Setter Property="${prop}" Value="${collapsedVal}" />
            </DataTrigger>
            <DataTrigger Binding="{Binding Source, ElementName=PART_ImageBackground}" Value="{x:Null}">
                <Setter Property="${prop}" Value="${collapsedVal}" />
            </DataTrigger>${nullGameTrigger}
            <DataTrigger Binding="{Settings ShowBackgroundImageOnWindow}" Value="True">
                <Setter Property="Visibility" Value="Collapsed" />
            </DataTrigger>
        </Style.Triggers>
    </Style>
</Grid.Style>`;
}

/** Banner darkening tint + 50% floor overlay (any non-zero GameBannerDarken starts at 50%). */
export function bannerDarkeningFloor() {
  return `<Rectangle Fill="{DynamicResource GameBannerTintBrush}" Opacity="{DynamicResource GameBannerDarken}" IsHitTestVisible="False" />
<!-- banner darkening floor: any value above 0 starts at 50%, so the result is 50% + 50% x the slider -->
<Rectangle Fill="{DynamicResource GameBannerTintBrush}" Opacity="0.5" Tag="{DynamicResource GameBannerDarken}" IsHitTestVisible="False">
    <Rectangle.Style>
        <Style TargetType="Rectangle">
            <Style.Triggers>
                <DataTrigger Binding="{Binding Tag, RelativeSource={RelativeSource Self}}" Value="0">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Rectangle.Style>
</Rectangle>`;
}

/** Proportional spacer under HeroArt that falls back to a fixed floor when banner height is 0 or collapsed. */
export function bannerSpacer(expr, fallback, name = '') {
  const nameAttr = name ? ` x:Name="${name}"` : '';
  return `<Border${nameAttr} MinHeight="${fallback}" IsHitTestVisible="False">
    <Border.Style>
        <Style TargetType="Border">
            <Setter Property="Height" Value="{Binding ActualHeight, ElementName=HeroArt, Converter={StaticResource MathConverter}, ConverterParameter='${expr}'}" />
            <Style.Triggers>
                <DataTrigger Binding="{Binding ActualHeight, ElementName=HeroArt}" Value="0">
                    <Setter Property="Height" Value="${fallback}" />
                </DataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=HeroArt}" Value="Collapsed">
                    <Setter Property="Height" Value="${fallback}" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Border.Style>
</Border>`;
}

/** Outer SteamScreenshotsGameScope gate: restricts visibility to Steam plugin or Steam-source games. */
export function steamGameScope(inner, { scopeAttrs = '', comment = true } = {}) {
  const note = comment
    ? '\n    <!-- Plugin visibility is shared: a late Steam load must never reveal a different game\'s section. -->'
    : '';
  return `<Grid x:Name="SteamScreenshotsGameScope"${scopeAttrs}>${note}
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{Binding Game.PluginId}" Value="${STEAM_PLUGIN_ID}">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
                <DataTrigger Binding="{Binding Game.Source.Name}" Value="Steam">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
${inner}
</Grid>`;
}

const DEFAULT_SKELETON_CELLS = `<Grid x:Name="SkeletonCells" Margin="8">
    <Grid.ColumnDefinitions>
        <ColumnDefinition />
        <ColumnDefinition Width="8" />
        <ColumnDefinition />
    </Grid.ColumnDefinitions>
    <Border Background="{DynamicResource NormalBrush}" BorderBrush="{DynamicResource SlotBorderBrush}" BorderThickness="1" />
    <Border Grid.Column="2" Background="{DynamicResource NormalBrush}" BorderBrush="{DynamicResource SlotBorderBrush}" BorderThickness="1" />
</Grid>`;

/** Complete SteamScreenshots block: SteamScreenshotsGameScope + 12s loading skeleton + plugin control. */
export function steamScreenshotsGate({
  mode = 'notify',
  margin = '0,0,0,20',
  scopeAttrs = '',
  backgroundBrush = 'ExpanderBackgroundBrush',
  borderBrush = 'SlotBorderBrush',
  borderThickness = '1',
  skeletonHeight = "{Binding ActualWidth, RelativeSource={RelativeSource AncestorType=StackPanel}, Converter={StaticResource MathConverter}, ConverterParameter='(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)'}",
  skeletonAttrs = '',
  skeletonContent = DEFAULT_SKELETON_CELLS,
  heading = '',
  hostName = '',
  innerMargin = '0,0,0,24',
  skeletonForeground = 'TextBrushDarker',
  includeSourceLoadingTrigger = false,
  extraAfterControl = '',
} = {}) {
  if (mode === 'storyboard') {
    const sourceTrigger = includeSourceLoadingTrigger ? `
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=SteamScreenshots, Path=IsControlVisible, FallbackValue=PluginUnavailable}" Value="False" />
                        <Condition Binding="{Binding Game.Source}" Value="Steam" />
                    </MultiDataTrigger.Conditions>
                    <MultiDataTrigger.EnterActions>
                        <BeginStoryboard x:Name="SteamScreenshotsLoadingSource">
                            <Storyboard>
                                <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:12">
                                    <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                                    <DiscreteObjectKeyFrame KeyTime="0:0:12" Value="{x:Static Visibility.Collapsed}" />
                                </ObjectAnimationUsingKeyFrames>
                            </Storyboard>
                        </BeginStoryboard>
                    </MultiDataTrigger.EnterActions>
                    <MultiDataTrigger.ExitActions>
                        <RemoveStoryboard BeginStoryboardName="SteamScreenshotsLoadingSource" />
                    </MultiDataTrigger.ExitActions>
                </MultiDataTrigger>` : '';
    const hostAttr = hostName ? ` x:Name="${hostName}"` : '';
    const stackAttr = innerMargin ? ` Margin="${innerMargin}"` : '';
    const headingBlock = heading ? `${indent(heading, 8)}\n` : '';
    const inner = `<Grid${hostAttr}>
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginSettings Plugin=SteamScreenshots, Path=IsControlVisible, FallbackValue=PluginUnavailable}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=SteamScreenshots, Path=IsControlVisible, FallbackValue=PluginUnavailable}" Value="False" />
                        <Condition Binding="{Binding Game.PluginId}" Value="${STEAM_PLUGIN_ID}" />
                    </MultiDataTrigger.Conditions>
                    <MultiDataTrigger.EnterActions>
                        <BeginStoryboard x:Name="SteamScreenshotsLoading">
                            <Storyboard>
                                <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:12">
                                    <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                                    <DiscreteObjectKeyFrame KeyTime="0:0:12" Value="{x:Static Visibility.Collapsed}" />
                                </ObjectAnimationUsingKeyFrames>
                            </Storyboard>
                        </BeginStoryboard>
                    </MultiDataTrigger.EnterActions>
                    <MultiDataTrigger.ExitActions>
                        <RemoveStoryboard BeginStoryboardName="SteamScreenshotsLoading" />
                    </MultiDataTrigger.ExitActions>
                </MultiDataTrigger>${sourceTrigger}
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <StackPanel${stackAttr}>
${headingBlock}        <Grid>
            <ContentControl x:Name="SteamScreenshots_SteamScreenshotsViewControl" />
            <Control Template="{DynamicResource SteamScreenshotsSkeletonTemplate}" Foreground="{DynamicResource ${skeletonForeground}}" Focusable="False" IsTabStop="False" IsHitTestVisible="False">
                <Control.Style>
                    <Style TargetType="Control">
                        <Setter Property="Visibility" Value="Collapsed" />
                        <Style.Triggers>
                            <DataTrigger Binding="{PluginSettings Plugin=SteamScreenshots, Path=IsControlVisible, FallbackValue=PluginUnavailable}" Value="False">
                                <Setter Property="Visibility" Value="Visible" />
                            </DataTrigger>
                        </Style.Triggers>
                    </Style>
                </Control.Style>
            </Control>
        </Grid>
    </StackPanel>
</Grid>`;
    return steamGameScope(inner, { scopeAttrs });
  }

  const bgAttr = backgroundBrush ? `Background="{DynamicResource ${backgroundBrush}}"` : '';
  const brAttr = borderBrush ? `BorderBrush="{DynamicResource ${borderBrush}}"` : '';
  const btAttr = borderThickness ? `BorderThickness="${borderThickness}"` : '';
  const borderAttrs = [bgAttr, brAttr, btAttr, skeletonAttrs.trim()].filter(Boolean).join(' ');
  const attrsLine = borderAttrs ? `\n            ${borderAttrs}` : '';
  const extraAfterBlock = extraAfterControl ? `\n${extraAfterControl}` : '';
  const inner = `<ContentControl x:Name="SteamScreenshots_SteamScreenshotsViewControl" Margin="${margin}">
    <ContentControl.Style>
        <Style TargetType="ContentControl">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginSettings Plugin=SteamScreenshots, Path=IsControlVisible, FallbackValue=PluginUnavailable}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </ContentControl.Style>
</ContentControl>${extraAfterBlock}
<Grid>
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding Game.PluginId}" Value="${STEAM_PLUGIN_ID.toUpperCase()}" />
                        <Condition Binding="{PluginSettings Plugin=SteamScreenshots, Path=IsControlVisible, FallbackValue=PluginUnavailable}" Value="False" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <Border Tag="{Binding Game.Id, NotifyOnTargetUpdated=True}" Visibility="Collapsed" Height="${skeletonHeight}" Margin="${margin}"${attrsLine}>
        <Border.Triggers>
            <EventTrigger RoutedEvent="Binding.TargetUpdated">
                <BeginStoryboard>
                    <Storyboard>
                        <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility">
                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                            <DiscreteObjectKeyFrame KeyTime="0:0:12" Value="{x:Static Visibility.Collapsed}" />
                        </ObjectAnimationUsingKeyFrames>
                    </Storyboard>
                </BeginStoryboard>
            </EventTrigger>
        </Border.Triggers>
${indent(skeletonContent, 8)}
    </Border>
</Grid>`;
  return steamGameScope(inner, { scopeAttrs });
}

/** Compact-banner inline close button placed immediately before PART_ImageIcon in GridViewGameOverview. */
export function inlineCloseButton() {
  return `<Button x:Name="InlineSidePanelCloseButton" DockPanel.Dock="Left" HorizontalAlignment="Left" VerticalAlignment="Center"
        Margin="0,0,10,0" Width="28" Height="28" Padding="0" Focusable="False" Cursor="Hand"
        ToolTip="{DynamicResource LOCCloseLabel}" Command="{MainViewModel CloseGameSideBarCommand}"
        Template="{Binding Template, ElementName=SidePanelCloseButton}">
    <Button.Style>
        <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
            <Setter Property="Visibility" Value="{Binding Tag, ElementName=SidePanelCloseButton, Converter={StaticResource MathConverter}, ConverterParameter='x &lt; 120 ? \`Visible\` : \`Collapsed\`'}" />
            <Style.Triggers>
                <DataTrigger Binding="{Settings ShowBackgroundImageOnWindow}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Button.Style>
    <Button.RenderTransform>
        <TranslateTransform Y="{Binding ContentVerticalOffset, ElementName=PART_ScrollViewHost}" />
    </Button.RenderTransform>
</Button>`;
}

/** Corner SidePanelCloseButton overlay shared by GridViewGameOverview across themes.
 *  Callers must pass either a theme-specific `template` or explicit plate options (`backgroundBrush` / `preset: 'plate'`). */
export function sidePanelCloseButton(options) {
  if (!options || typeof options !== 'object' || (!options.template && !options.backgroundBrush && options.preset !== 'plate')) {
    throw new Error(
      'sidePanelCloseButton requires a theme-specific `template` (or explicit plate options with `backgroundBrush` / `preset: "plate"`); ' +
      'see docs/themes/creative-direction.md -> Shell & Game Page Levers.'
    );
  }
  const {
    backgroundBrush = 'ButtonBackgroundBrush',
    borderBrush = 'NormalBorderBrush',
    glyphBrush = 'TextBrush',
    exitDuration = '0:0:0.15',
    comment = '<!-- Close: a 28x28 plate that reads at rest (the theme\'s button plate, a rim and a bright glyph) and turns the danger color on hover. -->',
    template,
  } = options;
  const controlTemplate = template || `<ControlTemplate TargetType="{x:Type Button}">
    <Grid Background="Transparent">
        <Border CornerRadius="{DynamicResource ControlCornerRadius}" Background="{DynamicResource ${backgroundBrush}}"
                BorderBrush="{DynamicResource ${borderBrush}}" BorderThickness="1" IsHitTestVisible="False" />
        <Border x:Name="HoverPlate" CornerRadius="{DynamicResource ControlCornerRadius}" Background="{DynamicResource DangerBrush}" Opacity="0" IsHitTestVisible="False" />
        <ContentControl x:Name="Glyph" Width="14" Height="14" HorizontalAlignment="Center" VerticalAlignment="Center" IsHitTestVisible="False"
                        Content="{DynamicResource IconWindowClose}" ContentTemplate="{DynamicResource IconTemplate}"
                        Foreground="{DynamicResource ${glyphBrush}}" />
    </Grid>
    <ControlTemplate.Triggers>
        <Trigger Property="IsMouseOver" Value="True">
            <Setter TargetName="Glyph" Property="Foreground" Value="{DynamicResource DangerForegroundBrush}" />
            <Trigger.EnterActions>
                <BeginStoryboard><Storyboard>
                    <DoubleAnimation Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Opacity" To="1" Duration="0:0:0.12" />
                </Storyboard></BeginStoryboard>
            </Trigger.EnterActions>
            <Trigger.ExitActions>
                <BeginStoryboard><Storyboard>
                    <DoubleAnimation FillBehavior="Stop" Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Opacity" To="0" Duration="${exitDuration}" />
                </Storyboard></BeginStoryboard>
            </Trigger.ExitActions>
        </Trigger>
        <Trigger Property="IsPressed" Value="True">
            <Setter TargetName="HoverPlate" Property="Opacity" Value="0.7" />
        </Trigger>
    </ControlTemplate.Triggers>
</ControlTemplate>`;
  const note = comment ? `\n    ${comment}` : '';
  return `<Button x:Name="SidePanelCloseButton" Tag="{DynamicResource GameBannerHeight}"
        HorizontalAlignment="Left" VerticalAlignment="Top" Margin="12,12,0,0" Width="28" Height="28" Padding="0"
        Focusable="False" Cursor="Hand" ToolTip="{DynamicResource LOCCloseLabel}"
        Command="{MainViewModel CloseGameSideBarCommand}">
    <Button.Style>
        <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
            <Setter Property="Visibility" Value="{Binding Tag, RelativeSource={RelativeSource Self}, Converter={StaticResource MathConverter}, ConverterParameter='x &lt; 120 ? \`Collapsed\` : \`Visible\`'}" />
            <Style.Triggers>
                <DataTrigger Binding="{Settings ShowBackgroundImageOnWindow}" Value="True">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>
                <DataTrigger Binding="{Binding Game, FallbackValue={x:Null}}" Value="{x:Null}">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Button.Style>${note}
    <Button.Template>
${indent(controlTemplate, 8)}
    </Button.Template>
</Button>`;
}

/** PageRoot background style that turns transparent when ShowBackgroundImageOnWindow is enabled. */
export function pageRootStyle(brush = 'GameOverviewBackgroundBrush', targetType = 'Grid') {
  return `<${targetType}.Style>
    <Style TargetType="${targetType}">
        <Setter Property="Background" Value="{DynamicResource ${brush}}" />
        <Style.Triggers>
            <DataTrigger Binding="{Settings ShowBackgroundImageOnWindow}" Value="True">
                <Setter Property="Background" Value="Transparent" />
            </DataTrigger>
        </Style.Triggers>
    </Style>
</${targetType}.Style>`;
}

/**
 * Compact GameActivity summary section integrated directly inside the game details/metadata pane.
 * Transparent by default so it inherits the theme's metadata card/frame surface, padding, and width,
 * and matches the theme's exact metadata label/value typography, colors, column widths, and divider.
 * Collapses completely when ShowGameActivity (ThemeModifier) is False, GameActivity is not installed/enabled,
 * or the selected game has no recorded sessions (HasData != True).
 * Requires xmlns:sys="clr-namespace:System;assembly=mscorlib" on the enclosing ResourceDictionary.
 */
export function gameActivityCard({
  name = 'GameActivityPanel',
  backgroundBrush = '',
  borderBrush = '',
  borderThickness = '0',
  cornerRadius = '',
  padding = '0',
  margin = '0,0,0,12',
  headerFontFamily = '',
  headerFontSize = 'FontSize',
  headerFontWeight = 'Bold',
  headerForeground = 'TextBrush',
  dividerBrush = 'WindowPanelSeparatorBrush',
  dividerThickness = '0,1,0,0',
  dividerXaml = '',
  labelStyle = '',
  labelFontFamily = '',
  labelFontSize = 'FontSizeSmall',
  labelFontWeight = 'Normal',
  labelForeground = 'TextBrushDarker',
  valueStyle = '',
  valueFontFamily = '',
  valueFontSize = '',
  valueFontWeight = '',
  valueForeground = 'TextBrush',
  valueAlign = 'Left',
  col0Width = '2*',
  colGap = '12',
  col2Width = '3*',
  buttonStyle = 'PropertyItemButton',
  buttonStyleKind = 'DynamicResource',
  buttonForeground = '',
  buttonFontSize = '',
  expandHoverBrush = 'SelectedBrush',
  expandPressedBrush = 'ButtonBackgroundBrush',
  expandCornerRadius = '{DynamicResource ControlCornerRadius}',
  expandTooltip = 'Open full GameActivity stats',
  rowSpacing = '6',
  bottomDivider = true,
} = {}) {
  const bgAttr = backgroundBrush ? ` Background="${backgroundBrush.startsWith('{') ? backgroundBrush : `{DynamicResource ${backgroundBrush}}`}"` : '';
  const brAttr = borderBrush && borderThickness !== '0'
    ? ` BorderBrush="{DynamicResource ${borderBrush}}" BorderThickness="${borderThickness}"`
    : '';
  const crAttr = cornerRadius ? ` CornerRadius="${cornerRadius}"` : '';
  const contentMarginAttr = padding && padding !== '0' ? ` Margin="${padding}"` : '';
  const attrOrResource = (val) => (val.startsWith('{') ? val : resourceOrLiteral(val));
  const hdrFamily = headerFontFamily ? ` FontFamily="${attrOrResource(headerFontFamily)}"` : '';
  const hdrSize = headerFontSize ? ` FontSize="${attrOrResource(headerFontSize)}"` : '';
  const hdrFg = headerForeground ? ` Foreground="${headerForeground.startsWith('{') ? headerForeground : `{DynamicResource ${headerForeground}}`}"` : '';

  const lblAttrs = [
    labelStyle ? `Style="${labelStyle}"` : '',
    labelFontFamily ? `FontFamily="${attrOrResource(labelFontFamily)}"` : '',
    labelFontSize ? `FontSize="${attrOrResource(labelFontSize)}"` : '',
    labelFontWeight && labelFontWeight !== 'Normal' ? `FontWeight="${labelFontWeight}"` : '',
    labelForeground ? `Foreground="${labelForeground.startsWith('{') ? labelForeground : `{DynamicResource ${labelForeground}}`}"` : '',
  ].filter(Boolean).join(' ');
  const lblAttrStr = lblAttrs ? ' ' + lblAttrs : '';

  const valAttrs = [
    valueStyle ? `Style="${valueStyle}"` : '',
    valueFontFamily ? `FontFamily="${attrOrResource(valueFontFamily)}"` : '',
    valueFontSize ? `FontSize="${attrOrResource(valueFontSize)}"` : '',
    valueFontWeight && valueFontWeight !== 'Normal' ? `FontWeight="${valueFontWeight}"` : '',
    valueForeground ? `Foreground="${valueForeground.startsWith('{') ? valueForeground : `{DynamicResource ${valueForeground}}`}"` : '',
  ].filter(Boolean).join(' ');
  const valAttrStr = valAttrs ? ' ' + valAttrs : '';

  const expandFg = labelForeground
    ? (labelForeground.startsWith('{') ? labelForeground : `{DynamicResource ${labelForeground}}`)
    : '{DynamicResource TextBrushDarker}';
  const expandHoverFg = valueForeground
    ? (valueForeground.startsWith('{') ? valueForeground : `{DynamicResource ${valueForeground}}`)
    : '{DynamicResource TextBrush}';
  const expandHoverBg = expandHoverBrush.startsWith('{') ? expandHoverBrush : `{DynamicResource ${expandHoverBrush}}`;
  const expandPressedBg = expandPressedBrush.startsWith('{') ? expandPressedBrush : `{DynamicResource ${expandPressedBrush}}`;
  const expandCr = expandCornerRadius.startsWith('{') ? expandCornerRadius : expandCornerRadius;
  const valAlignAttrs = valueAlign === 'Right'
    ? ' HorizontalAlignment="Right" TextAlignment="Right"'
    : ' HorizontalAlignment="Left" TextAlignment="Left"';
  const bottomRule = !bottomDivider
    ? ''
    : dividerXaml
      ? `\n        <Border${dividerThickness && dividerThickness !== '0' ? ` BorderThickness="${dividerThickness}"` : ''}${dividerBrush ? ` BorderBrush="${dividerBrush.startsWith('{') ? dividerBrush : `{DynamicResource ${dividerBrush}}`}"` : ''} Margin="0,12,0,0" IsHitTestVisible="False">\n${indent(dividerXaml, 12)}\n        </Border>`
      : dividerBrush
        ? `\n        <Border BorderBrush="${dividerBrush.startsWith('{') ? dividerBrush : `{DynamicResource ${dividerBrush}}`}" BorderThickness="${dividerThickness}" Margin="0,12,0,0" IsHitTestVisible="False" />`
        : '';
  const colDefs = `<Grid.ColumnDefinitions>
                <ColumnDefinition Width="${col0Width}" />
                <ColumnDefinition Width="${colGap}" />
                <ColumnDefinition Width="${col2Width}" />
            </Grid.ColumnDefinitions>`;
  return `<Border x:Name="${name}" Tag="{DynamicResource ShowGameActivity}" Margin="${margin}"${bgAttr}${brAttr}${crAttr}>
    <Border.Style>
        <Style TargetType="Border">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding Tag, RelativeSource={RelativeSource Self}}">
                            <Condition.Value>
                                <sys:Boolean>True</sys:Boolean>
                            </Condition.Value>
                        </Condition>
                        <Condition Binding="{PluginSettings Plugin=GameActivity, Path=HasData, FallbackValue=PluginUnavailable}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </Border.Style>
    <StackPanel>
        <StackPanel${contentMarginAttr}>
        <DockPanel LastChildFill="True" Margin="0,0,0,8">
            <Button x:Name="PART_CustomGameActivityButton" DockPanel.Dock="Right" Width="28" Height="28" MinWidth="28" MinHeight="28" Padding="0" Focusable="False" Cursor="Hand" VerticalAlignment="Center" Margin="8,-5,0,-5" Foreground="${expandFg}" ToolTip="${expandTooltip}">
                <Button.Template>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Plate" Width="28" Height="28" CornerRadius="${expandCr}" Background="Transparent" SnapsToDevicePixels="True">
                            <TextBlock x:Name="Glyph" Text="&#xE740;" FontFamily="Segoe MDL2 Assets" FontSize="13" Foreground="{TemplateBinding Foreground}" HorizontalAlignment="Center" VerticalAlignment="Center" />
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Plate" Property="Background" Value="${expandHoverBg}" />
                                <Setter TargetName="Glyph" Property="Foreground" Value="${expandHoverFg}" />
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Plate" Property="Background" Value="${expandPressedBg}" />
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Button.Template>
            </Button>
            <TextBlock Text="GameActivity"${hdrFamily}${hdrSize} FontWeight="${headerFontWeight}"${hdrFg} VerticalAlignment="Center" TextTrimming="CharacterEllipsis" />
        </DockPanel>
        <Grid Margin="0,0,0,${rowSpacing}" ToolTip="{PluginSettings Plugin=GameActivity, Path=LastDateTimeSession, FallbackValue=''}">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Visible" />
                    <Style.Triggers>
                        <DataTrigger Binding="{PluginSettings Plugin=GameActivity, Path=LastDateSession, FallbackValue=''}" Value="">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            ${colDefs}
            <TextBlock Text="Last Session"${lblAttrStr} TextWrapping="Wrap" VerticalAlignment="Center" />
            <TextBlock Grid.Column="2"${valAttrStr} VerticalAlignment="Center"${valAlignAttrs} TextWrapping="Wrap">
                <Run Text="{PluginSettings Plugin=GameActivity, Path=LastDateSession, FallbackValue=''}" /><Run Text=" · " /><Run Text="{PluginSettings Plugin=GameActivity, Path=LastPlaytimeSession, FallbackValue=''}" />
            </TextBlock>
        </Grid>
        <Grid Margin="0,0,0,${rowSpacing}">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Visible" />
                    <Style.Triggers>
                        <DataTrigger Binding="{PluginSettings Plugin=GameActivity, Path=RecentActivity, FallbackValue=''}" Value="">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            ${colDefs}
            <TextBlock Text="Recent"${lblAttrStr} TextWrapping="Wrap" VerticalAlignment="Center" />
            <TextBlock Grid.Column="2" Text="{PluginSettings Plugin=GameActivity, Path=RecentActivity, FallbackValue=''}"${valAttrStr} VerticalAlignment="Center"${valAlignAttrs} TextWrapping="Wrap" />
        </Grid>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <DataTrigger Binding="{PluginSettings Plugin=GameActivity, Path=HasDataLog, FallbackValue=PluginUnavailable}" Value="True">
                            <Setter Property="Visibility" Value="Visible" />
                        </DataTrigger>
                        <DataTrigger Binding="{PluginSettings Plugin=GameActivity, Path=AvgFpsAllSession, FallbackValue=0}" Value="0">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            ${colDefs}
            <TextBlock Text="Avg FPS"${lblAttrStr} TextWrapping="Wrap" VerticalAlignment="Center" />
            <TextBlock Grid.Column="2"${valAttrStr} VerticalAlignment="Center"${valAlignAttrs} TextWrapping="Wrap">
                <Run Text="{PluginSettings Plugin=GameActivity, Path=AvgFpsAllSession, FallbackValue=0}" /><Run Text=" FPS" />
            </TextBlock>
        </Grid>
        </StackPanel>${bottomRule}
    </StackPanel>
</Border>`;
}

/** Resolve the theme's src directory (absolute) from CLI args or relative to art/gen-overviews.mjs. A Views/ path is
 *  kept as is: writeOverviews writes straight into it. */
export function resolveThemeSrcDir(metaUrl, argv = process.argv) {
  return argv[2] ? resolve(argv[2]) : join(dirname(fileURLToPath(metaUrl)), '..', 'src');
}

/** Inspect a theme's src directory and overview XAML to copy exact metadata label, value, column, and divider styling for GameActivityPanel. */
export function inferGameActivityThemeOptions(source, themeSrcDir) {
  const readIf = (rel) => {
    const p = themeSrcDir ? join(themeSrcDir, rel) : '';
    return p && existsSync(p) ? readFileSync(p, 'utf8') : '';
  };
  const defs = readIf('Common.xaml') + '\n' + readIf('Constants.template.xaml') + '\n' + readIf('Constants.xaml');
  const hasKey = (k) => defs.includes(`x:Key="${k}"`);
  const getAttr = (tag, attr) => {
    const m = new RegExp(`\\b${attr}="([^"]+)"`).exec(tag || '');
    return m ? m[1] : '';
  };

  // Extract PART_ElemPlayTime block to copy exact label, value, and column definitions.
  const ptIdx = source.indexOf('x:Name="PART_ElemPlayTime"');
  const ptSlice = ptIdx >= 0 ? source.slice(ptIdx, ptIdx + 2200) : '';
  const lblTag = (/<TextBlock\b[^>]*LOCTimePlayed[^>]*\/>/.exec(ptSlice) || [])[0] || '';
  const valTag = (/<TextBlock\b[^>]*PART_TextPlayTime[^>]*\/>/.exec(ptSlice) || [])[0] || '';

  const labelForeground = getAttr(lblTag, 'Foreground') || 'TextBrushDarker';
  const labelFontFamily = getAttr(lblTag, 'FontFamily');
  const labelFontSize = getAttr(lblTag, 'FontSize') || 'FontSizeSmall';
  const labelFontWeight = getAttr(lblTag, 'FontWeight') || 'Normal';
  const labelStyle = getAttr(lblTag, 'Style');

  const valueForeground = getAttr(valTag, 'Foreground') || 'TextBrush';
  const valueFontFamily = getAttr(valTag, 'FontFamily');
  const valueFontSize = getAttr(valTag, 'FontSize');
  const valueFontWeight = getAttr(valTag, 'FontWeight');
  const valueStyle = getAttr(valTag, 'Style');
  const valueAlign = getAttr(valTag, 'HorizontalAlignment') === 'Right' ? 'Right' : 'Left';

  // Column widths: match PART_ElemPlayTime Grid.ColumnDefinitions or DockPanel caption Width.
  let col0Width = '2*';
  let colGap = '12';
  let col2Width = '3*';
  const colsMatch = /<Grid\.ColumnDefinitions>([\s\S]*?)<\/Grid\.ColumnDefinitions>/.exec(ptSlice);
  if (colsMatch) {
    const widths = [...colsMatch[1].matchAll(/\bWidth="([^"]+)"/g)].map(m => m[1]);
    if (widths.length === 3) {
      [col0Width, colGap, col2Width] = widths;
    } else if (widths.length === 2) {
      [col0Width, col2Width] = widths;
      colGap = '12';
    }
  } else {
    const dockW = getAttr(lblTag, 'Width');
    if (dockW) {
      col0Width = dockW;
      colGap = '16';
      col2Width = '*';
    }
  }

  // Row vertical spacing, horizontal inset (Padding or Margin), and optional row Background from PART_ElemPlayTime
  let rowSpacing = '6';
  let padLeft = 0, padTop = 0, padRight = 0;
  let rowBackground = '';
  const ptOpenStart = ptIdx >= 0 ? source.lastIndexOf('<', ptIdx) : -1;
  const ptOpenEnd = ptIdx >= 0 ? source.indexOf('>', ptIdx) : -1;
  const ptOpenTag = ptOpenStart >= 0 && ptOpenEnd > ptOpenStart ? source.slice(ptOpenStart, ptOpenEnd + 1) : '';
  const parseBox = (val) => {
    const p = val.split(',').map(Number);
    if (p.length === 1) return [p[0], p[0], p[0], p[0]];
    if (p.length === 2) return [p[0], p[1], p[0], p[1]];
    if (p.length === 4) return p;
    return [0, 0, 0, 0];
  };
  const ptPad = getAttr(ptOpenTag, 'Padding');
  if (ptPad) {
    const [l, t, r] = parseBox(ptPad);
    padLeft += l; padTop += t; padRight += r;
  }
  const ptBg = getAttr(ptOpenTag, 'Background');
  if (ptBg && ptBg !== 'Transparent' && !ptBg.includes('ControlBackgroundBrush')) {
    rowBackground = ptBg;
  }
  const rowMarginMatch = /Property="Margin"\s+Value="([^"]+)"/.exec(ptSlice);
  if (rowMarginMatch) {
    const [l, t, r] = parseBox(rowMarginMatch[1]);
    if (t > 0) rowSpacing = String(Math.max(4, Math.min(12, Math.round(t * 2))));
    padLeft += l;
    padRight += r;
    if ((l > 0 || r > 0) && padTop === 0) padTop = Math.max(8, t);
  }
  const padding = (padLeft > 0 || padTop > 0 || padRight > 0) ? `${padLeft},${padTop},${padRight},0` : '0';

  // Button style & foreground from PART_ButtonCompletionStatus
  const btnTag = (/<Button\b[^>]*PART_ButtonCompletionStatus[^>]*\/>/.exec(source) || [])[0] || '';
  const btnKind = /Style="\{StaticResource PropertyItemButton\}"/.test(btnTag) ? 'StaticResource' : 'DynamicResource';
  const buttonForeground = getAttr(btnTag, 'Foreground');
  const buttonFontSize = getAttr(btnTag, 'FontSize') || labelFontSize;

  // Exact divider cloned from MetaScores (custom inner template/grid, BorderBrush+BorderThickness, or plain space).
  let dividerBrush = 'WindowPanelSeparatorBrush';
  let dividerThickness = '0,1,0,0';
  let dividerXaml = '';
  const msIdx = source.indexOf('<Border x:Name="MetaScores"');
  if (msIdx >= 0) {
    const msEnd = findMatchingTagClose(source, msIdx, 'Border');
    if (msEnd > msIdx) {
      const msBlock = source.slice(msIdx, msEnd - '</Border>'.length);
      const msOpen = msBlock.slice(0, msBlock.indexOf('>') + 1);
      const styleEnd = msBlock.lastIndexOf('</Border.Style>');
      const inner = styleEnd >= 0 ? msBlock.slice(styleEnd + '</Border.Style>'.length).trim() : '';
      if (inner && !/<TextBlock\b/i.test(inner)) {
        // Strip any x:Name inside cloned divider to avoid duplicate names in the same namescope.
        dividerXaml = inner.replace(/\s+x:Name="[^"]*"/g, '');
        dividerBrush = getAttr(msOpen, 'BorderBrush');
        dividerThickness = getAttr(msOpen, 'BorderThickness') || '0';
      } else if (inner) {
        // MetaScores uses a titled section banner (e.g. "SCORES"), not an untitled rule; use a clean subtle 1px divider line.
        dividerXaml = '';
        dividerBrush = 'WindowPanelSeparatorBrush';
        dividerThickness = '0,1,0,0';
      } else {
        const msBorder = getAttr(msOpen, 'BorderBrush');
        const msThick = getAttr(msOpen, 'BorderThickness');
        if (msBorder) {
          dividerBrush = msBorder;
          dividerThickness = msThick || '0,1,0,0';
        } else {
          // Theme uses plain space between metadata groups (no visible rule).
          dividerBrush = '';
        }
      }
    }
  }

  return {
    backgroundBrush: rowBackground,
    borderBrush: '',
    borderThickness: '0',
    cornerRadius: '',
    padding,
    margin: '0,0,0,12',
    headerFontFamily: hasKey('HeadingFontFamily') ? 'HeadingFontFamily' : (valueFontFamily || ''),
    headerFontSize: valueFontSize || 'FontSize',
    headerFontWeight: 'Bold',
    // Use the metadata value foreground so the title ALWAYS has high contrast on light or dark metadata surfaces.
    headerForeground: valueForeground,
    dividerBrush,
    dividerThickness,
    dividerXaml,
    labelStyle,
    labelFontFamily,
    labelFontSize,
    labelFontWeight,
    labelForeground,
    valueStyle,
    valueFontFamily,
    valueFontSize,
    valueFontWeight,
    valueForeground,
    valueAlign,
    col0Width,
    colGap,
    col2Width,
    buttonStyleKind: btnKind,
    buttonForeground,
    buttonFontSize,
    rowSpacing,
    bottomDivider: true,
  };
}

function findMatchingTagClose(src, openStart, tag) {
  const re = new RegExp(`<\\/?${tag}\\b[^>]*>`, 'g');
  re.lastIndex = openStart;
  let depth = 0;
  let m;
  while ((m = re.exec(src))) {
    const tok = m[0];
    if (tok.startsWith('</')) {
      depth--;
      if (depth === 0) return m.index + tok.length;
    } else if (!tok.endsWith('/>')) {
      depth++;
    } else if (depth === 0) {
      return m.index + tok.length;
    }
  }
  return -1;
}

/**
 * Inject an inline, transparent GameActivityPanel inside the theme's metadata container
 * directly above ${prefix}MetadataGroups (so it inherits the metadata card's surface, frame, and padding).
 */
export function injectGameActivityPanel(source, prefix = 'Details', themeSrcDir = '') {
  if (source.includes('PART_CustomGameActivityButton') || source.includes('GameActivityPanel')) {
    return source;
  }
  let out = source;
  if (!out.includes('xmlns:sys=')) {
    out = out.replace(
      /(<ResourceDictionary\b[^>]*?)(>)/,
      '$1\n                    xmlns:sys="clr-namespace:System;assembly=mscorlib"$2'
    );
  }
  const groupsRe = new RegExp(`<WrapPanel\\b[^>]*\\bx:Name="${prefix}MetadataGroups"[^>]*>`);
  const m = groupsRe.exec(out);
  if (!m) return out;
  const groupsStart = m.index;
  const groupsEnd = findMatchingTagClose(out, groupsStart, 'WrapPanel');
  if (groupsEnd < 0) return out;

  const opts = inferGameActivityThemeOptions(out, themeSrcDir);
  const card = gameActivityCard({
    ...opts,
    name: `${prefix}GameActivityPanel`,
  });
  const groupsBlock = out.slice(groupsStart, groupsEnd);
  const wrapped = `<StackPanel>\n${card}\n<Border ClipToBounds="True">\n${groupsBlock}\n</Border>\n</StackPanel>`;
  return out.slice(0, groupsStart) + wrapped + out.slice(groupsEnd);
}

/** Apply responsive breakpoints and write DetailsViewGameOverview.xaml and GridViewGameOverview.xaml. */
export function writeOverviews(outDir, detailsSource, gridSource, options = {}) {
  // options.post(xaml, 'Details' | 'Grid'): a theme's own last edit, after the plugin sections have been injected.
  // applyGameCover then moves PART_ImageCover into the GameCoverPosition slot of the hero header.
  const post = options.post || ((xaml) => xaml);
  const viewsDir = basename(outDir) === 'Views' ? outDir : join(outDir, 'Views');
  const themeSrcDir = basename(outDir) === 'Views' ? dirname(outDir) : outDir;
  mkdirSync(viewsDir, { recursive: true });
  const skinKey = basename(themeSrcDir) === 'src' ? basename(dirname(themeSrcDir)) : basename(themeSrcDir);
  const responsiveDetails = applyGameCover(post(applyActionButtonsPosition(
    injectPluginIntegrations(
      injectGameActivityPanel(applyGamePageBreakpoints(detailsSource, 'Details'), 'Details', themeSrcDir),
      'Details',
      themeSrcDir
    ),
    'Details'
  ), 'Details'), 'Details');
  const responsiveGrid = applyGameCover(post(applyActionButtonsPosition(
    injectPluginIntegrations(
      injectGameActivityPanel(applyGamePageBreakpoints(gridSource, 'Grid'), 'Grid', themeSrcDir),
      'Grid',
      themeSrcDir
    ),
    'Grid'
  ), 'Grid'), 'Grid');
  writeFileSync(join(viewsDir, 'DetailsViewGameOverview.xaml'), applyThemeExtras(applySteamLoaderGeometry(pinPageBackdrop(responsiveDetails), skinKey, themeSrcDir), linkStyleFor(join(viewsDir, 'DetailsViewGameOverview.xaml'))), 'utf8');
  alignMetadata(join(viewsDir, 'DetailsViewGameOverview.xaml'));
  writeFileSync(join(viewsDir, 'GridViewGameOverview.xaml'), applyThemeExtras(applySteamLoaderGeometry(pinPageBackdrop(responsiveGrid), skinKey, themeSrcDir), linkStyleFor(join(viewsDir, 'GridViewGameOverview.xaml'))), 'utf8');
  patchComboBoxFor(join(viewsDir, 'GridViewGameOverview.xaml'));
  alignMetadata(join(viewsDir, 'GridViewGameOverview.xaml'));
  console.log('wrote both overviews');
}
