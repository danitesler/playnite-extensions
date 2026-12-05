/**
 * Subway360 overview generator (DetailsViewGameOverview.xaml & GridViewGameOverview.xaml).
 * Translates the locked Phase A preview (the Xbox 360 Metro dashboard) into WPF XAML:
 * - Banner: a hard-edged featured art tile (GameBannerHeight, proportional MathConverter spacer + top gutter floor,
 *   GameBannerDarken + 50% floor with GameBannerTintBrush). No fade into the page.
 * - Header: a black 62% caption band across the page carrying the game icon, the title (Selawik Light) and the actions:
 *   the green Open Tray PlayButton tile (56px) and equal 56x56 gray More / Edit tiles.
 * - Body: Steam screenshots + the description on the gray info pane, and the metadata as a green blade flush right,
 *   cut into group tiles by 2px ground-colored seams (GameDetailsPanePosition via scripts/game-page-breakpoints.mjs).
 * - Empty state: the Open Tray tile and two fading blade tiles (the dashboard's tile trail) + LOCErrorNoGameSelected.
 * - Grid side panel: a 28x28 gray tab close tile with a ring-X that turns DangerBrush on hover.
 *
 * Usage: node src/themes/Subway360/art/gen-overviews.mjs [src/themes/Subway360/src]
 */

import {
  META_GROUPS,
  bannerDarkeningFloor,
  bannerSpacer,
  heroVisibilityStyle,
  hideWhenNoGame,
  indent,
  inlineCloseButton,
  metadataValue,
  pageRootStyle,
  resolveThemeSrcDir,
  sidePanelCloseButton,
  steamGameScope,
  writeOverviews,
} from '../../../../scripts/overview-generator.mjs';

import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const out = resolveThemeSrcDir(import.meta.url);

// 28x28 close plate: a gray tab tile holding the ring-X; hover = the B-orb red tile.
const closeTemplate = `<ControlTemplate TargetType="{x:Type Button}">
    <Grid Background="Transparent" SnapsToDevicePixels="True">
        <Border x:Name="Plate" Background="{DynamicResource ButtonBackgroundBrush}" IsHitTestVisible="False" />
        <Border x:Name="HoverPlate" Background="{DynamicResource DangerBrush}" Visibility="Collapsed" Opacity="0" IsHitTestVisible="False" />
        <Viewbox x:Name="Glyph" Width="16" Height="16" HorizontalAlignment="Center" VerticalAlignment="Center" IsHitTestVisible="False">
            <Canvas Width="16" Height="16">
                <Path Data="{DynamicResource LocalCloseRingGeometry}" Fill="{DynamicResource ButtonForegroundBrush}" />
            </Canvas>
        </Viewbox>
    </Grid>
    <ControlTemplate.Triggers>
        <Trigger Property="IsMouseOver" Value="True">
            <Trigger.EnterActions>
                <BeginStoryboard x:Name="SideCloseHiIn">
                    <Storyboard>
                        <ObjectAnimationUsingKeyFrames Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Visibility">
                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                        </ObjectAnimationUsingKeyFrames>
                        <DoubleAnimation Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Opacity" To="1" Duration="0:0:0.12" />
                    </Storyboard>
                </BeginStoryboard>
            </Trigger.EnterActions>
            <Trigger.ExitActions>
                <BeginStoryboard x:Name="SideCloseHiOut">
                    <Storyboard FillBehavior="Stop">
                        <DoubleAnimation Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Opacity" To="0" Duration="0:0:0.15" />
                        <ObjectAnimationUsingKeyFrames Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Visibility">
                            <DiscreteObjectKeyFrame KeyTime="0:0:0.15" Value="{x:Static Visibility.Collapsed}" />
                        </ObjectAnimationUsingKeyFrames>
                    </Storyboard>
                </BeginStoryboard>
            </Trigger.ExitActions>
        </Trigger>
    </ControlTemplate.Triggers>
</ControlTemplate>`;

// The metadata blade: one green plate, groups cut by 2px ground seams. Captions beside values.
function renderMetadata(prefix, isGrid) {
  const widthKey = isGrid ? 'GridDetailsPaneWidth' : 'GameDetailsPaneWidth';
  const colDefs = isGrid
    ? '<ColumnDefinition Width="2*" /><ColumnDefinition Width="12" /><ColumnDefinition Width="3*" />'
    : '<ColumnDefinition Width="106" /><ColumnDefinition Width="10" /><ColumnDefinition Width="*" />';

  const blocks = META_GROUPS.map(([groupName, fields]) => {
    const conds = fields.map(([name]) => `<Condition Binding="{Binding Visibility, ElementName=PART_Elem${name}}" Value="Collapsed" />`);
    const collapseTrigger = fields.length === 1
      ? `<DataTrigger Binding="{Binding Visibility, ElementName=PART_Elem${fields[0][0]}}" Value="Collapsed"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>`
      : `<MultiDataTrigger><MultiDataTrigger.Conditions>${conds.join('')}</MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Collapsed" /></MultiDataTrigger>`;

    const rows = fields.map(([name, loc, kind, part]) => `<Border x:Name="PART_Elem${name}" Padding="0,3">
    <Grid>
        <Grid.ColumnDefinitions>${colDefs}</Grid.ColumnDefinitions>
        <TextBlock Grid.Column="0" Text="{DynamicResource ${loc}}" FontSize="{DynamicResource FontSizeSmall}"
                   Foreground="{DynamicResource TextBrushDarker}" Opacity="0.78" TextWrapping="Wrap" VerticalAlignment="Center" />
        <Border Grid.Column="2" VerticalAlignment="Center">${metadataValue(kind, part)}</Border>
    </Grid>
</Border>`).join('\n');

    return `<Border x:Name="${groupName}" Margin="0,8,0,0" Padding="0,8,0,0" BorderThickness="0,1,0,0" BorderBrush="{DynamicResource WindowBackgourndBrush}">
    <Border.Style>
        <Style TargetType="Border">
            <Style.Triggers>
                ${collapseTrigger}
            </Style.Triggers>
        </Style>
    </Border.Style>
    <StackPanel>
${indent(rows, 8)}
    </StackPanel>
</Border>`;
  }).join('\n');

  return `<!-- Metadata pane: sleek dark charcoal tile (ShellBackgroundBrush) with a 3px green Metro top accent bar (usable inner width = ${widthKey}) -->
<Border VerticalAlignment="Top" HorizontalAlignment="Stretch" Background="{DynamicResource ShellBackgroundBrush}" BorderBrush="{DynamicResource SelectedBrush}" BorderThickness="0,3,0,0" SnapsToDevicePixels="True">
    <Grid>
        <Rectangle Fill="{DynamicResource LocalSheenBrush}" Opacity="0.35" IsHitTestVisible="False" />
        <Border Padding="16,14,16,16">
            <StackPanel Width="{DynamicResource ${widthKey}}">
                <Grid ClipToBounds="True">
                    <StackPanel Margin="0,-9,0,0">
${indent(blocks, 24)}
                    </StackPanel>
                </Grid>
            </StackPanel>
        </Border>
    </Grid>
</Border>`;
}

const steamSection = steamGameScope(`    <ContentControl x:Name="SteamScreenshots_SteamScreenshotsViewControl" Margin="0,0,0,2">
        <ContentControl.Style>
            <Style TargetType="ContentControl">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <Trigger Property="Content" Value="{x:Null}">
                        <Setter Property="Visibility" Value="Collapsed" />
                    </Trigger>
                </Style.Triggers>
            </Style>
        </ContentControl.Style>
    </ContentControl>
    <Grid>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Game.PluginId}" Value="CB91DFC9-B977-43BF-8E70-55F46E410FAB" />
                            <Condition Binding="{PluginSettings Plugin=SteamScreenshots, Path=IsControlVisible, FallbackValue=PluginUnavailable}" Value="False" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Game.Source.Name}" Value="Steam" />
                            <Condition Binding="{PluginSettings Plugin=SteamScreenshots, Path=IsControlVisible, FallbackValue=PluginUnavailable}" Value="False" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <Control x:Name="SteamScreenshotsSkeleton" Tag="{Binding Game.Id, NotifyOnTargetUpdated=True}" Visibility="Collapsed"
                 Margin="0,0,0,2" Template="{DynamicResource SteamScreenshotsSkeletonTemplate}"
                 Focusable="False" IsTabStop="False">
            <Control.Triggers>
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
            </Control.Triggers>
        </Control>
    </Grid>`);

// Description and notes live on the gray info pane (capture 10): white text, 2px apart.
const mainContent = `<StackPanel Grid.Column="0">
${indent(steamSection, 4)}
    <Border x:Name="PART_ElemDescription" Background="Transparent" Padding="0,14,0,16">
        <HtmlTextView x:Name="PART_HtmlDescription" HtmlFontFamily="{DynamicResource FontFamily}" HtmlFontSize="{DynamicResource FontSize}"
                      Tag="{DynamicResource LinkBrush}"
                      HtmlForeground="{Binding Path=(TextElement.Foreground).Color, RelativeSource={RelativeSource Self}}"
                      LinkForeground="{Binding Tag.Color, RelativeSource={RelativeSource Self}}">
            <HtmlTextView.Style>
                <Style TargetType="HtmlTextView">
                    <Setter Property="TextElement.Foreground" Value="{DynamicResource TextBrush}" />
                </Style>
            </HtmlTextView.Style>
        </HtmlTextView>
    </Border>
    <Border x:Name="PART_ElemNotes" Margin="0,4,0,0" Background="Transparent" Padding="0,8,0,16">
        <StackPanel>
            <TextBlock Text="{DynamicResource LOCNotesLabel}" FontFamily="{DynamicResource HeadingFontFamily}" FontSize="{DynamicResource FontSizeLarge}"
                       Foreground="{DynamicResource TabItemForegroundBrush}" Margin="0,0,0,6" />
            <TextBox x:Name="PART_TextNotes" IsReadOnly="True" TextWrapping="Wrap" Padding="12,8" />
        </StackPanel>
    </Border>
</StackPanel>`;

// Featured art tile: hard bottom edge, no fade; the caption band below carries the title.
// The caption band's black 62% is painted inside the art, so the two share one edge. Drawn by the band itself (a
// separate element) the art showed a bright hairline under it: WPF renders the image a fraction of a pixel further.
// TitleBand only paints its own shade when the art cannot carry it (no art, collapsed, or shorter than the band).
// EdgeMode Aliased: with a 51-unit top bar at 175% the art starts a quarter of a pixel off the grid, so its soft bottom
// edge would still leave a faint row; hard edges end it on a whole pixel.
const SHADE = '#9E000000';
const heroBanner = () => `<Grid x:Name="HeroArt" VerticalAlignment="Top" Margin="10,4,0,0" IsHitTestVisible="False" RenderOptions.EdgeMode="Aliased">
${indent(heroVisibilityStyle(), 4)}
    <FadeImage x:Name="PART_ImageBackground" Stretch="UniformToFill" />
${indent(bannerDarkeningFloor(), 4)}
</Grid>`;

const actionsRow = `<Grid MinWidth="132" Height="56">
    <Button x:Name="PART_ButtonPlayAction" Style="{DynamicResource PlayButton}" />
    <Button x:Name="PART_ButtonContextAction" Tag="ContextAction" Style="{DynamicResource PlayButton}" />
    <Control Style="{DynamicResource RunningActionIndicator}" />
</Grid>
<!-- 10px between Play, More and Edit. DuplicateHider's slot before More brings 8 of its own; this wrapper adds them
     when that slot is switched off, or filled (so the launcher icons keep the same distance from More). -->
<Border Tag="{DynamicResource ShowDuplicateHiderIcons}">
    <Border.Style>
        <Style TargetType="Border">
            <Style.Triggers>
                <DataTrigger Binding="{Binding Tag, RelativeSource={RelativeSource Self}}">
                    <DataTrigger.Value><sys:Boolean>False</sys:Boolean></DataTrigger.Value>
                    <Setter Property="Padding" Value="8,0,0,0" />
                </DataTrigger>
                <DataTrigger Binding="{Binding ActualWidth, ElementName=DuplicateHider_ContentControl, Converter={StaticResource MathConverter}, ConverterParameter='x &gt; 0'}" Value="True">
                    <Setter Property="Padding" Value="8,0,0,0" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Border.Style>
    <Button x:Name="PART_ButtonMoreActions" Width="56" Height="56" Padding="0" Margin="2,0,0,0" ToolTip="{DynamicResource LOCMoreAction}">
        <ContentControl Content="{DynamicResource IconOptions}" ContentTemplate="{DynamicResource IconTemplate}" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
    </Button>
</Border>
<Button x:Name="PART_ButtonEditGame" Width="56" Height="56" Padding="0" Margin="10,0,0,0" ToolTip="{DynamicResource LOCEditGame}">
    <ContentControl Content="{DynamicResource IconEdit}" ContentTemplate="{DynamicResource IconTemplate}" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
</Button>`;

const titleText = (size) => `<TextBlock x:Name="PART_TextDisplayName" FontFamily="{DynamicResource HeadingFontFamily}" FontSize="${size}"
           Foreground="White" TextTrimming="CharacterEllipsis" VerticalAlignment="Center" />`;

// Empty state: the dashboard's tile trail, fading to the right, with the caption under it. No frame.
const emptyState = `<Grid VerticalAlignment="Top" Height="{Binding ViewportHeight, ElementName=PART_ScrollViewHost}">
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{Binding Game, FallbackValue={x:Null}}" Value="{x:Null}">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <StackPanel HorizontalAlignment="Center" VerticalAlignment="Center" IsHitTestVisible="False">
        <Grid Width="156" Height="156" HorizontalAlignment="Center" Margin="0,0,0,18">
            <Grid.Resources>
                <Style x:Key="LocalRingLight" TargetType="Path">
                    <Setter Property="Opacity" Value="0.2" />
                    <Style.Triggers>
                        <Trigger Property="IsVisible" Value="True">
                            <Trigger.EnterActions>
                                <BeginStoryboard x:Name="RingBlink">
                                    <Storyboard RepeatBehavior="Forever">
                                        <DoubleAnimationUsingKeyFrames Storyboard.TargetProperty="Opacity" Duration="0:0:2.4">
                                            <EasingDoubleKeyFrame KeyTime="0:0:0" Value="0.2" />
                                            <EasingDoubleKeyFrame KeyTime="0:0:0.85" Value="1"><EasingDoubleKeyFrame.EasingFunction><SineEase EasingMode="EaseInOut" /></EasingDoubleKeyFrame.EasingFunction></EasingDoubleKeyFrame>
                                            <EasingDoubleKeyFrame KeyTime="0:0:1.15" Value="1" />
                                            <EasingDoubleKeyFrame KeyTime="0:0:2.1" Value="0.2"><EasingDoubleKeyFrame.EasingFunction><SineEase EasingMode="EaseInOut" /></EasingDoubleKeyFrame.EasingFunction></EasingDoubleKeyFrame>
                                        </DoubleAnimationUsingKeyFrames>
                                    </Storyboard>
                                </BeginStoryboard>
                            </Trigger.EnterActions>
                            <Trigger.ExitActions>
                                <RemoveStoryboard BeginStoryboardName="RingBlink" />
                            </Trigger.ExitActions>
                        </Trigger>
                    </Style.Triggers>
                </Style>
            </Grid.Resources>
            <Ellipse Fill="#404548" />
            <Viewbox Width="120" Height="120" HorizontalAlignment="Center" VerticalAlignment="Center">
                <Canvas Width="16" Height="16">
                    <Path Data="M8.61,1.03 A7,7 0 0 1 14.97,7.39 L13.28,7.54 A5.3,5.3 0 0 0 8.46,2.72 Z" Fill="White" Opacity="0.28" />
                    <Path Style="{StaticResource LocalRingLight}" Fill="#FF4136" Data="M14.97,8.61 A7,7 0 0 1 8.61,14.97 L8.46,13.28 A5.3,5.3 0 0 0 13.28,8.46 Z" />
                    <Path Style="{StaticResource LocalRingLight}" Fill="#FF4136" Data="M7.39,14.97 A7,7 0 0 1 1.03,8.61 L2.72,8.46 A5.3,5.3 0 0 0 7.54,13.28 Z" />
                    <Path Style="{StaticResource LocalRingLight}" Fill="#FF4136" Data="M1.03,7.39 A7,7 0 0 1 7.39,1.03 L7.54,2.72 A5.3,5.3 0 0 0 2.72,7.54 Z" />
                </Canvas>
            </Viewbox>
        </Grid>
        <TextBlock Text="{DynamicResource LOCErrorNoGameSelected}" FontFamily="{DynamicResource HeadingFontFamily}"
                   FontSize="{DynamicResource FontSizeLarger}" Foreground="{DynamicResource HeadingForegroundBrush}"
                   TextAlignment="Center" TextWrapping="Wrap" MaxWidth="360" />
    </StackPanel>
</Grid>`;

// The caption band is the bottom of the cover: it has a fixed height and the spacer ends the same height above the
// art's bottom edge (the art's 4px top margin included). It holds the player count pill, so the band covers it too.
// Margin, default banner and band heights are multiples of 4, so both edges land on whole pixels at 125-200% scaling.
// The spacer follows the art one to one (not by a fraction), so the band stays on the edge at any ThemeModifier banner
// height. "x * 1" is the form DetailsViewLayoutRegressionTests.ps1 looks the spacer up by.
const BAND = { Details: 100, Grid: 88 };
const bandSpacer = (prefix) => `<Border x:Name="${prefix}BannerSpacer" MinHeight="10" IsHitTestVisible="False">
    <Border.Style>
        <Style TargetType="Border">
            <Setter Property="Height">
                <Setter.Value>
                    <MultiBinding Converter="{StaticResource MathConverter}" ConverterParameter="Max(10, x * 1 + 4 - (y - z))">
                        <Binding Path="ActualHeight" ElementName="HeroArt" />
                        <Binding Path="ActualHeight" ElementName="TitleBand" />
                        <Binding Path="ActualHeight" ElementName="${prefix}HeroTitleOverflow" />
                    </MultiBinding>
                </Setter.Value>
            </Setter>
            <Style.Triggers>
                <DataTrigger Binding="{Binding ActualHeight, ElementName=HeroArt}" Value="0">
                    <Setter Property="Height" Value="10" />
                </DataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=HeroArt}" Value="Collapsed">
                    <Setter Property="Height" Value="10" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Border.Style>
</Border>`;

// Title block inside the band. apply-plugin-standards.mjs fills the empty PillHost with the NewsViewer player count.
// \`leading\` goes immediately before the icon (the grid panel's inline close button has to sit there).
const titleBlock = (prefix, iconSize, fontSize, leading = '') => `<StackPanel x:Name="${prefix}HeroHeaderStack" VerticalAlignment="Center">
    <Grid x:Name="${prefix}PlayersInGamePillHost" />
    <DockPanel>
${indent(leading, 8)}
        <Image x:Name="PART_ImageIcon" MaxWidth="${iconSize}" MaxHeight="${iconSize}" Margin="0,0,12,0" DockPanel.Dock="Left" VerticalAlignment="Center" />
${indent(titleText(fontSize), 8)}
    </DockPanel>
</StackPanel>`;

function renderTwoColumnBody(prefix, isGrid) {
  // Left inset matches the band's content (10px band margin + its inner margin); the right one matches the actions.
  const [margin, gap] = isGrid ? ['24,14,14,0', 24] : ['34,18,24,0', 32];
  return `<Grid Margin="${margin}">
    <Grid.ColumnDefinitions>
        <ColumnDefinition Width="*" />
        <ColumnDefinition Width="Auto" />
    </Grid.ColumnDefinitions>
${indent(mainContent, 4)}
    <Grid Grid.Column="1" Margin="${gap},0,0,0" VerticalAlignment="Top">
${indent(renderMetadata(prefix, isGrid), 8)}
    </Grid>
</Grid>`;
}

const detailsXaml = `<!--
    Subway360: Views/DetailsViewGameOverview.xaml (generated by art/gen-overviews.mjs).
    The featured art tile with a caption band (icon, title, Play tile, More and Edit tiles), Steam screenshots and the
    description on the gray info pane, and the metadata blade flush right. Proportional MathConverter banner spacer,
    GameBannerDarken + 50% floor.
-->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
                    xmlns:sys="clr-namespace:System;assembly=mscorlib">
    <Style TargetType="DetailsViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="DetailsViewGameOverview">
                    <ScrollViewer x:Name="PART_ScrollViewHost" Visibility="Visible" HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Visible">
                        <Grid x:Name="PageRoot" UseLayoutRounding="True">
${indent(pageRootStyle('ControlBackgroundBrush'), 28)}
${indent(heroBanner(), 28)}
                            <StackPanel Margin="0,0,0,12">
${indent(hideWhenNoGame('StackPanel'), 32)}
${indent(bandSpacer('Details'), 32)}
                                <Border x:Name="TitleBand" Margin="10,0,0,0" MinHeight="${BAND.Details}" Padding="0,12,0,12" Background="${SHADE}" RenderOptions.EdgeMode="Aliased" SnapsToDevicePixels="True">
                                    <DockPanel Margin="24,0,24,0">
                                        <StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center" Margin="12,0,0,0">
${indent(actionsRow, 44)}
                                        </StackPanel>
${indent(titleBlock('Details', 46, 30), 40)}
                                    </DockPanel>
                                </Border>
${indent(renderTwoColumnBody('Details', false), 32)}
                            </StackPanel>
${indent(emptyState, 28)}
                        </Grid>
                    </ScrollViewer>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>
</ResourceDictionary>
`;

const gridXaml = `<!--
    Subway360: Views/GridViewGameOverview.xaml (generated by art/gen-overviews.mjs).
    The grid side panel: the same featured art tile and caption band (icon and title), the action tiles under it, the gray
    description pane and the metadata blade, and a 28x28 gray close tile that turns red on hover.
-->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
                    xmlns:sys="clr-namespace:System;assembly=mscorlib">
    <Style TargetType="GridViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="GridViewGameOverview">
                    <Border BorderBrush="{DynamicResource PanelSeparatorBrush}">
                        <Border.Style>
                            <Style TargetType="Border">
                                <Setter Property="BorderThickness" Value="1,0,0,0" />
                                <Style.Triggers>
                                    <DataTrigger Binding="{Settings GridViewDetailsPosition}" Value="Left"><Setter Property="BorderThickness" Value="0,0,1,0" /></DataTrigger>
                                    <DataTrigger Binding="{Settings ShowPanelSeparators}" Value="False"><Setter Property="BorderThickness" Value="0" /></DataTrigger>
                                </Style.Triggers>
                            </Style>
                        </Border.Style>
                        <Grid>
                            <ScrollViewer CanContentScroll="False" x:Name="PART_ScrollViewHost" Visibility="Visible" HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Visible">
                                <Grid x:Name="PageRoot" UseLayoutRounding="True">
${indent(pageRootStyle('ControlBackgroundBrush'), 36)}
${indent(heroBanner(), 36)}
                                    <StackPanel Panel.ZIndex="2" Margin="0,0,0,12">
${indent(hideWhenNoGame('StackPanel'), 40)}
${indent(bandSpacer('Grid'), 40)}
                                        <Border x:Name="TitleBand" Margin="10,0,0,0" MinHeight="${BAND.Grid}" Padding="0,10,0,10" Background="${SHADE}" RenderOptions.EdgeMode="Aliased" SnapsToDevicePixels="True" Panel.ZIndex="2">
                                            <DockPanel Margin="14,0,14,0" Panel.ZIndex="2">
                                                <StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center" Margin="12,0,0,0">
${indent(actionsRow, 52)}
                                                </StackPanel>
${indent(titleBlock('Grid', 40, 26, inlineCloseButton()), 48)}
                                            </DockPanel>
                                        </Border>
${indent(renderTwoColumnBody('Grid', true), 40)}
                                    </StackPanel>
${indent(emptyState, 36)}
                                </Grid>
                            </ScrollViewer>
${indent(sidePanelCloseButton({ template: closeTemplate, comment: '' }), 28)}
                        </Grid>
                    </Border>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>
</ResourceDictionary>
`;

writeOverviews(out, detailsXaml, gridXaml);

// Tighten injected GameActivity summary inside the dark charcoal metadata pane so there is zero double padding or dead air.
const viewsDir = basename(out) === 'Views' ? out : join(out, 'Views');
for (const f of ['DetailsViewGameOverview.xaml', 'GridViewGameOverview.xaml']) {
  const p = join(viewsDir, f);
  let text = readFileSync(p, 'utf8');
  // Balance divider spacing below GameActivity (10px above, 8px below)
  text = text.replace(
    /<Border BorderBrush="\{DynamicResource WindowBackgourndBrush\}" BorderThickness="0,1,0,0" Margin="0,12,0,0" IsHitTestVisible="False" \/>/,
    '<Border BorderBrush="{DynamicResource WindowBackgourndBrush}" BorderThickness="0,1,0,0" Margin="0,10,0,8" IsHitTestVisible="False" />');
  // Match GameActivity label foreground to metadata labels
  text = text.replaceAll(
    'Foreground="{DynamicResource SelectedForegroundBrush}" TextWrapping="Wrap" VerticalAlignment="Center"',
    'Foreground="{DynamicResource TextBrushDarker}" Opacity="0.78" TextWrapping="Wrap" VerticalAlignment="Center"');
  // Hide top padding/border of first metadata group via WrapPanel Margin="0,-17,0,0" (8px margin + 1px border + 8px padding)
  text = text.replace(
    /<Setter Property="Margin" Value="0,-9,0,0" \/>/g,
    '<Setter Property="Margin" Value="0,-17,0,0" />');
  text = text.replace(
    /<Setter Property="Margin" Value="0,-9,-24,0" \/>/g,
    '<Setter Property="Margin" Value="0,-17,-24,0" />');
  writeFileSync(p, text, 'utf8');
}
