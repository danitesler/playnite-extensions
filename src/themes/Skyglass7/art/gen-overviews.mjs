/**
 * Skyglass 7 overview generator (DetailsViewGameOverview.xaml & GridViewGameOverview.xaml).
 * Translates our locked Phase A Windows 7 Aero Glass Explorer Details preview into WPF XAML:
 * - Hero banner (GameBannerHeight=320, proportional MathConverter spacer + minimum top gutter floor,
 *   GameBannerDarken + 50% floor using GameBannerTintBrush, smooth fade into PageRoot.Background).
 * - Header: Aero glass-mounted game icon + Segoe UI Semibold display title (flips to WindowArtForegroundBrush
 *   when ShowBackgroundImageOnWindow=True) + Sapphire Glass PlayButton +
 *   Aero Taskbar Emerald RunningActionIndicator + equal 40x40 glossy silver More & Edit squares.
 * - Body: SteamScreenshotsGameScope + Description/Notes alongside Windows 7 Explorer Details Pane glass card
 *   (#F1F7FD -> #E6F0FA, 300px usable inner width, glossy header, etched double hairlines,
 *   GameDetailsPanePosition Left / Center / Stretch / Right via scripts/game-page-breakpoints.mjs).
 * - Empty state: Windows 7 Aero Glass Games Explorer welcome card with animated Prismatic Glass Orb.
 * - Grid side panel: custom 28x28 Aero Glass caption Close button (frosted silver glass at rest,
 *   glowing Ruby-Crimson Close glass on hover), sticky inline left of icon when GameBannerHeight < 120
 *   or ShowBackgroundImageOnWindow=True; corner 12,12 otherwise.
 *
 * Usage:
 *   node src/themes/Skyglass7/art/gen-overviews.mjs [src/themes/Skyglass7/src]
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

const out = resolveThemeSrcDir(import.meta.url);

// Custom 28x28 Windows 7 Aero Glass Caption Close Button (frosted silver glass -> glowing Ruby-Crimson glass)
const aeroCloseTemplate = `<ControlTemplate TargetType="{x:Type Button}">
    <Grid Background="Transparent" SnapsToDevicePixels="True">
        <Border x:Name="Plate" Background="{DynamicResource ButtonBackgroundBrush}"
                BorderBrush="{DynamicResource ButtonBorderBrush}" BorderThickness="1"
                CornerRadius="4" IsHitTestVisible="False">
            <Border CornerRadius="3" BorderBrush="{DynamicResource LocalAeroWhiteBevelBrush}" BorderThickness="1"
                    Background="{DynamicResource LocalAeroButtonGlossBrush}" />
        </Border>
        <Border x:Name="HoverPlate" Background="{DynamicResource LocalAeroCloseHoverBrush}"
                BorderBrush="{DynamicResource DangerBrush}" BorderThickness="1"
                CornerRadius="4" Visibility="Collapsed" Opacity="0" IsHitTestVisible="False">
            <Border CornerRadius="3" BorderBrush="#CCFFFFFF" BorderThickness="1" />
        </Border>
        <ContentControl x:Name="Glyph" Width="12" Height="12" HorizontalAlignment="Center" VerticalAlignment="Center"
                        IsHitTestVisible="False" Content="{DynamicResource IconWindowClose}"
                        ContentTemplate="{DynamicResource IconTemplate}"
                        Foreground="{DynamicResource ButtonForegroundBrush}" />
    </Grid>
    <ControlTemplate.Triggers>
        <Trigger Property="IsMouseOver" Value="True">
            <Setter TargetName="Glyph" Property="Foreground" Value="{DynamicResource DangerForegroundBrush}" />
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

    const rows = fields.map(([name, loc, kind, part]) => `<Border x:Name="PART_Elem${name}" Padding="0,2.5">
    <Grid>
        <Grid.ColumnDefinitions>${colDefs}</Grid.ColumnDefinitions>
        <TextBlock Grid.Column="0" Text="{DynamicResource ${loc}}" FontSize="{DynamicResource FontSizeSmall}" Foreground="{DynamicResource TextBrushDarker}" TextWrapping="Wrap" Margin="0,2,0,0" />
        <Border Grid.Column="2">${metadataValue(kind, part)}</Border>
    </Grid>
</Border>`).join('\n');

    return `<Border x:Name="${groupName}" Margin="0,8,0,0" Padding="0,8,0,0" BorderThickness="0,1,0,0" BorderBrush="{DynamicResource HeadingRuleBrush}">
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

  return `<!-- Windows 7 Explorer Details Pane Glass Card (300px usable inner width) -->
<Border VerticalAlignment="Top" HorizontalAlignment="Stretch"
        CornerRadius="{DynamicResource CornerRadiusLarge}"
        Background="{DynamicResource LocalAeroDetailsBodyBrush}"
        BorderBrush="{DynamicResource PanelSeparatorBrush}" BorderThickness="1"
        SnapsToDevicePixels="True">
    <Border CornerRadius="3" BorderBrush="{DynamicResource LocalAeroWhiteBevelBrush}" BorderThickness="1">
        <DockPanel>
            <!-- Glossy Explorer Command Header Strip -->
            <Border DockPanel.Dock="Top" Height="30" Padding="12,0"
                    CornerRadius="2,2,0,0"
                    Background="{DynamicResource LocalAeroDetailsHeaderBrush}"
                    BorderBrush="{DynamicResource PanelSeparatorBrush}" BorderThickness="0,0,0,1">
                <DockPanel>
                    <Ellipse DockPanel.Dock="Right" Width="8" Height="8" VerticalAlignment="Center"
                             Fill="{DynamicResource HighlightGlyphBrush}" Stroke="{DynamicResource ContentBackgroundBrush}" StrokeThickness="1" />
                    <TextBlock Text="{DynamicResource LOCGameDetails}" VerticalAlignment="Center"
                               FontFamily="{DynamicResource HeadingFontFamily}"
                               FontSize="{DynamicResource FontSizeSmall}"
                               Foreground="{DynamicResource HeaderBandForegroundBrush}" />
                </DockPanel>
            </Border>

            <!-- Metadata body -->
            <Border Padding="12,10,12,12">
                <StackPanel Width="{DynamicResource ${widthKey}}">
                    <Grid ClipToBounds="True">
                        <StackPanel Margin="0,-8,0,0">
${indent(blocks, 28)}
                        </StackPanel>
                    </Grid>
                </StackPanel>
            </Border>
        </DockPanel>
    </Border>
</Border>`;
}

function sectionHeading(locKey) {
  return `<DockPanel Margin="0,0,0,8">
    <TextBlock DockPanel.Dock="Left" Text="{DynamicResource ${locKey}}"
               FontFamily="{DynamicResource HeadingFontFamily}"
               FontSize="{DynamicResource FontSizeLarge}" Margin="0,0,10,0">
        <TextBlock.Style>
            <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                <Setter Property="Foreground" Value="{DynamicResource HeadingForegroundBrush}" />
                <Style.Triggers>
                    <DataTrigger Binding="{Settings ShowBackgroundImageOnWindow}" Value="True">
                        <Setter Property="Foreground" Value="{DynamicResource WindowArtForegroundBrush}" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </TextBlock.Style>
    </TextBlock>
    <Control VerticalAlignment="Center" Template="{DynamicResource DividerTemplate}" Focusable="False" IsTabStop="False" />
</DockPanel>`;
}

const steamSection = steamGameScope(`    <ContentControl x:Name="SteamScreenshots_SteamScreenshotsViewControl" Margin="0,0,0,18">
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
                 Margin="0,0,0,18" Template="{DynamicResource SteamScreenshotsSkeletonTemplate}"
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

const mainContent = `<StackPanel Grid.Column="0">
${indent(steamSection, 4)}
    <StackPanel x:Name="PART_ElemDescription">
${indent(sectionHeading('LOCGameDescriptionTitle'), 8)}
        <HtmlTextView x:Name="PART_HtmlDescription" HtmlFontFamily="{DynamicResource FontFamily}" HtmlFontSize="{DynamicResource FontSize}"
                      Tag="{DynamicResource LinkBrush}"
                      HtmlForeground="{Binding Path=(TextElement.Foreground).Color, RelativeSource={RelativeSource Self}}"
                      LinkForeground="{Binding Tag.Color, RelativeSource={RelativeSource Self}}">
            <HtmlTextView.Style>
                <Style TargetType="HtmlTextView">
                    <Setter Property="TextElement.Foreground" Value="{DynamicResource TextBrush}" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Settings ShowBackgroundImageOnWindow}" Value="True">
                            <Setter Property="TextElement.Foreground" Value="{DynamicResource WindowArtForegroundBrush}" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </HtmlTextView.Style>
        </HtmlTextView>
    </StackPanel>
    <StackPanel x:Name="PART_ElemNotes" Margin="0,20,0,0">
${indent(sectionHeading('LOCNotesLabel'), 8)}
        <TextBox x:Name="PART_TextNotes" IsReadOnly="True" TextWrapping="Wrap"
                 Background="{DynamicResource InputBackgroundBrush}"
                 BorderBrush="{DynamicResource InputBorderBrush}"
                 BorderThickness="1" Padding="10,8" />
    </StackPanel>
</StackPanel>`;

const heroBanner = `<Grid x:Name="HeroArt" VerticalAlignment="Top" IsHitTestVisible="False" ClipToBounds="True">
${indent(heroVisibilityStyle(), 4)}
    <FadeImage x:Name="PART_ImageBackground" Stretch="UniformToFill" Margin="0,0,0,1" />
${indent(bannerDarkeningFloor(), 4)}
    <Rectangle>
        <Rectangle.Fill>
            <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                <GradientStop Color="#00000000" Offset="0.28" />
                <GradientStop Color="{Binding Background.Color, ElementName=PageRoot}" Offset="0.82" />
                <GradientStop Color="{Binding Background.Color, ElementName=PageRoot}" Offset="1" />
            </LinearGradientBrush>
        </Rectangle.Fill>
    </Rectangle>
    <!-- Cover the last device pixels. UniformToFill otherwise leaves a hairline of art that reads as a rule under the title. -->
    <Rectangle Height="6" VerticalAlignment="Bottom" IsHitTestVisible="False"
               Fill="{Binding Background, ElementName=PageRoot}" />
</Grid>`;

const actionsRow = `<Grid MinWidth="164" Height="40">
    <Button x:Name="PART_ButtonPlayAction" Style="{DynamicResource PlayButton}" />
    <Button x:Name="PART_ButtonContextAction" Tag="ContextAction" Style="{DynamicResource PlayButton}" />
    <Control Style="{DynamicResource RunningActionIndicator}" />
</Grid>
<Button x:Name="PART_ButtonMoreActions" Width="40" Height="40" Padding="0" Margin="8,0,0,0" ToolTip="{DynamicResource LOCMoreAction}">
    <ContentControl Content="{DynamicResource IconOptions}" ContentTemplate="{DynamicResource IconTemplate}" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
</Button>
<Button x:Name="PART_ButtonEditGame" Width="40" Height="40" Padding="0" Margin="6,0,0,0" ToolTip="{DynamicResource LOCEditGame}">
    <ContentControl Content="{DynamicResource IconEdit}" ContentTemplate="{DynamicResource IconTemplate}" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
</Button>`;

const titleStack = `<StackPanel VerticalAlignment="Center">
    <TextBlock x:Name="PART_TextDisplayName" FontFamily="{DynamicResource HeadingFontFamily}" FontSize="{DynamicResource FontSizeLargest}"
               TextWrapping="Wrap">
        <TextBlock.Style>
            <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                <Setter Property="Foreground" Value="{DynamicResource HeadingForegroundBrush}" />
                <Style.Triggers>
                    <DataTrigger Binding="{Settings ShowBackgroundImageOnWindow}" Value="True">
                        <Setter Property="Foreground" Value="{DynamicResource WindowArtForegroundBrush}" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </TextBlock.Style>
    </TextBlock>
</StackPanel>`;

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
                                <!-- Windows 7 Aero Glass Games Explorer Welcome Card -->
                                <Border MaxWidth="390" HorizontalAlignment="Center" VerticalAlignment="Center"
                                        CornerRadius="{DynamicResource CornerRadiusXLarge}"
                                        Background="{DynamicResource WindowTitleBackgroundBrush}"
                                        BorderBrush="{DynamicResource FrameBrush}" BorderThickness="1"
                                        Padding="4,0,4,4" SnapsToDevicePixels="True">
                                    <Grid>
                                        <Rectangle Height="42" VerticalAlignment="Top" Fill="{DynamicResource WindowTitleForegroundBrush}" Opacity="0.36"
                                                   OpacityMask="{DynamicResource LocalAeroGlassStreaksMaskBrush}" IsHitTestVisible="False" />
                                        <DockPanel>
                                            <StackPanel DockPanel.Dock="Top" Orientation="Horizontal" Height="34" Margin="6,0" VerticalAlignment="Center">
                                                <Control Width="18" Height="18" Margin="0,0,8,0"
                                                         Template="{DynamicResource LocalSkyglass7BrandMarkTemplate}" />
                                                <TextBlock Text="Skyglass 7" FontFamily="{DynamicResource HeadingFontFamily}"
                                                           FontSize="{DynamicResource FontSize}" Foreground="{DynamicResource WindowTitleForegroundBrush}"
                                                           VerticalAlignment="Center" />
                                            </StackPanel>
                                            <Border Background="{DynamicResource LocalAeroDetailsBodyBrush}"
                                                    BorderBrush="{DynamicResource FrameBrush}" BorderThickness="1" CornerRadius="2"
                                                    Padding="28,24">
                                                <StackPanel HorizontalAlignment="Center">
                                                    <Control Width="46" Height="46" Margin="0,0,0,14"
                                                             Template="{DynamicResource LocalSkyglass7BrandMarkTemplate}"
                                                             HorizontalAlignment="Center" />
                                                    <TextBlock Text="{DynamicResource LOCErrorNoGameSelected}"
                                                               FontFamily="{DynamicResource HeadingFontFamily}"
                                                               FontSize="{DynamicResource FontSizeLarge}"
                                                               Foreground="{DynamicResource HeadingForegroundBrush}"
                                                               TextAlignment="Center" TextWrapping="Wrap" />
                                                </StackPanel>
                                            </Border>
                                        </DockPanel>
                                    </Grid>
                                </Border>
                            </Grid>`;

function renderTwoColumnBody(prefix, isGrid) {
  return `<Grid Margin="0,14,0,0">
    <Grid.ColumnDefinitions>
        <ColumnDefinition Width="*" />
        <ColumnDefinition Width="Auto" />
    </Grid.ColumnDefinitions>
${indent(mainContent, 4)}
    <Grid Grid.Column="1" Margin="22,0,0,0" VerticalAlignment="Top">
${indent(renderMetadata(prefix, isGrid), 8)}
    </Grid>
</Grid>`;
}

const detailsXaml = `<!--
    Skyglass 7: Views/DetailsViewGameOverview.xaml (generated by art/gen-overviews.mjs).
    Windows 7 Aero Glass Explorer game overview with proportional MathConverter banner spacer,
    GameBannerDarken + 50% floor, Sapphire Glass PlayButton, and Explorer Details Pane metadata card.
-->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
    <Style TargetType="DetailsViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="DetailsViewGameOverview">
                    <ScrollViewer x:Name="PART_ScrollViewHost" Visibility="Visible" HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Visible">
                        <Grid x:Name="PageRoot" UseLayoutRounding="True">
${indent(pageRootStyle(), 28)}
                            <!-- Subtle Explorer glass caustic glow (collapsed when window art is on) -->
                            <Rectangle HorizontalAlignment="Right" VerticalAlignment="Top" Margin="0,180,0,0"
                                       Width="480" Height="340" IsHitTestVisible="False"
                                       Fill="{DynamicResource HeaderBandBrush}" Opacity="0.40"
                                       OpacityMask="{DynamicResource LocalAeroPaneGlowMaskBrush}">
                                <Rectangle.Style>
                                    <Style TargetType="Rectangle">
                                        <Style.Triggers>
                                            <DataTrigger Binding="{Settings ShowBackgroundImageOnWindow}" Value="True">
                                                <Setter Property="Visibility" Value="Collapsed" />
                                            </DataTrigger>
                                        </Style.Triggers>
                                    </Style>
                                </Rectangle.Style>
                            </Rectangle>
${indent(heroBanner, 28)}
                            <StackPanel Margin="26,0,26,28">
${indent(hideWhenNoGame('StackPanel'), 32)}
${indent(bannerSpacer('x * 240 / 320', 20, 'DetailsBannerSpacer'), 32)}
                                <DockPanel Margin="0,10,0,16">
                                    <StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center" Margin="18,0,0,0">
${indent(actionsRow, 40)}
                                    </StackPanel>
                                    <DockPanel>
                                        <Image x:Name="PART_ImageIcon" MaxWidth="48" MaxHeight="48" Margin="0,0,14,0" DockPanel.Dock="Left" VerticalAlignment="Center" />
${indent(titleStack, 40)}
                                    </DockPanel>
                                </DockPanel>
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
    Skyglass 7: Views/GridViewGameOverview.xaml (generated by art/gen-overviews.mjs).
    Windows 7 Aero Glass Grid side panel with proportional MathConverter banner spacer,
    GameBannerDarken + 50% floor, Explorer Details Pane metadata card, and custom 28x28 Aero Close button.
-->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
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
${indent(pageRootStyle(), 36)}
${indent(heroBanner, 36)}
                                    <StackPanel Panel.ZIndex="2" Margin="24,0,24,26">
${indent(hideWhenNoGame('StackPanel'), 40)}
${indent(bannerSpacer('x * 224 / 320', 14, 'GridBannerSpacer'), 40)}
                                        <StackPanel Panel.ZIndex="2" Margin="0,10,0,16">
                                            <DockPanel Panel.ZIndex="2">
${indent(inlineCloseButton(), 48)}
                                                <Image x:Name="PART_ImageIcon" MaxWidth="44" MaxHeight="44" Margin="0,0,14,0" DockPanel.Dock="Left" VerticalAlignment="Center" />
${indent(titleStack, 48)}
                                            </DockPanel>
                                            <StackPanel Orientation="Horizontal" Margin="0,14,0,0">
${indent(actionsRow, 48)}
                                            </StackPanel>
                                        </StackPanel>
${indent(renderTwoColumnBody('Grid', true), 40)}
                                    </StackPanel>
${indent(emptyState, 36)}
                                </Grid>
                            </ScrollViewer>
${indent(sidePanelCloseButton({ template: aeroCloseTemplate, comment: '' }), 28)}
                        </Grid>
                    </Border>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>
</ResourceDictionary>
`;

writeOverviews(out, detailsXaml, gridXaml);
