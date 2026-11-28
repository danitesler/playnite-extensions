// Generates Enginecrash's DetailsViewGameOverview.xaml and GridViewGameOverview.xaml
// from the shared overview helpers and applies responsive GameDetailsPanePosition breakpoints.
// Usage: node src/themes/Enginecrash/art/gen-overviews.mjs src/themes/Enginecrash/src
import {
  META_GROUPS,
  bannerDarkeningFloor,
  bannerSpacer,
  heroVisibilityStyle,
  hideWhenNoGame,
  indent,
  inlineCloseButton,
  metadataGroup,
  pageRootStyle,
  resolveThemeSrcDir,
  sidePanelCloseButton,
  steamScreenshotsGate,
  writeOverviews,
} from '../../../../scripts/overview-generator.mjs';

const out = resolveThemeSrcDir(import.meta.url);

// 05-HUD Stopwatch micro-mesh Score Capsule wrapping Playnite's TextBlockGameScore
const scoreRenderer = (part, layout) => `<Border${layout === 'stack' ? ' Grid.Column="2"' : ''} HorizontalAlignment="Left" VerticalAlignment="Center"
        Background="{DynamicResource LocalSprueVoidBrush}" BorderBrush="{DynamicResource LocalHudSilverBrush}"
        BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" ClipToBounds="True">
    <Grid>
        <Rectangle Fill="{DynamicResource TextBrush}" Opacity="0.10"
                   OpacityMask="{DynamicResource LocalCheckeredMeshMask}" IsHitTestVisible="False" />
        <TextBlock x:Name="${part}" Style="{DynamicResource TextBlockGameScore}" Background="Transparent" />
    </Grid>
</Border>`;

const fieldOptions = {
  margin: '0,4',
  captionFontSize: 'FontSizeSmall',
  captionForeground: 'TextBrushDarker',
  captionMargin: '0,2,0,0',
  valueOptions: { textFontSize: 'FontSize', textForeground: 'TextBrush' },
  scoreRenderer,
};

// Molded sprue runner group break border brush (horizontal runner with twin gate notches)
const sprueGroupRule = `<Border.BorderBrush>
    <SolidColorBrush Color="{Binding Color, Source={StaticResource NormalBorderBrush}, FallbackValue=#FF35383A}" />
</Border.BorderBrush>`;

// Section heading: matte-black molded kit pill bar + full-width black sprue runner line
const sectionHeader = (loc, margin = '0,0,0,10') => `<Grid Margin="${margin}">
    <Grid.ColumnDefinitions>
        <ColumnDefinition Width="Auto" />
        <ColumnDefinition Width="*" />
    </Grid.ColumnDefinitions>
    <Border Grid.Column="0" Background="{DynamicResource LocalSprueVoidBrush}"
            CornerRadius="{DynamicResource ControlCornerRadius}" Padding="11,3">
        <ContentControl Content="{DynamicResource ${loc}}" Focusable="False" IsTabStop="False"
                        FontFamily="{DynamicResource HeadingFontFamily}" FontWeight="Bold" FontSize="14"
                        Foreground="{DynamicResource HeadingForegroundBrush}">
            <ContentControl.ContentTemplate>
                <DataTemplate>
                    <TextBlock Text="{Binding Converter={StaticResource StringToUpperCaseConverter}}" TextTrimming="CharacterEllipsis" />
                </DataTemplate>
            </ContentControl.ContentTemplate>
        </ContentControl>
    </Border>
    <Rectangle Grid.Column="1" Height="2" Margin="10,0,0,0" VerticalAlignment="Center"
               Fill="{DynamicResource LocalSprueVoidBrush}" RadiusX="1" RadiusY="1" IsHitTestVisible="False" />
</Grid>`;

// Hero Focal Piece 2: Two-part MotorStorm: RC Molded Sprue-Tree Metadata Dossier (01, 02, 03, 06)
// Detached jet-black top runner bar -> 5px concrete gutter bridged by 2 vertical black sprue gates ->
// chunky 4px outer tubular black sprue runner with 8 bridging gates + circular (<-)/(->) side nodes ->
// inner #141617 spec-sheet card sized to GameDetailsPaneWidth / GridDetailsPaneWidth (300px usable inner content).
function metadataDossier(layout, widthKey) {
  return `<Grid VerticalAlignment="Top">
    <StackPanel>
        <!-- Detached jet-black molded header bar with Motorsport Amber lead bar + Racing Green stage stud -->
        <Border Height="22" Background="{DynamicResource LocalSprueVoidBrush}"
                CornerRadius="{DynamicResource ControlCornerRadius}" Padding="8,0" IsHitTestVisible="False">
            <Grid>
                <Rectangle Width="3" Height="12" HorizontalAlignment="Left" VerticalAlignment="Center"
                           Fill="{DynamicResource GlyphBrush}" RadiusX="1" RadiusY="1" />
                <Rectangle Height="2" Margin="12,0,28,0" VerticalAlignment="Center"
                           Fill="{DynamicResource NormalBorderBrush}" />
                <Ellipse Width="12" Height="12" HorizontalAlignment="Right" VerticalAlignment="Center"
                         Fill="{DynamicResource RunningIndicatorBrush}"
                         Stroke="{DynamicResource TextBrush}" StrokeThickness="1.5" />
            </Grid>
        </Border>

        <!-- 5px open concrete gutter bridged by 2 molded vertical plastic sprue gates -->
        <Grid Height="5" IsHitTestVisible="False">
            <Rectangle Width="6" HorizontalAlignment="Left" Margin="38,-1,0,-1" Fill="{DynamicResource LocalSprueVoidBrush}" />
            <Rectangle Width="6" HorizontalAlignment="Right" Margin="0,-1,38,-1" Fill="{DynamicResource LocalSprueVoidBrush}" />
        </Grid>

        <!-- Outer chunky 4px jet-black tubular molded sprue runner + concrete gutter + 8 bridging gates -->
        <Grid>
            <Border BorderBrush="{DynamicResource LocalSprueVoidBrush}" BorderThickness="4"
                    CornerRadius="{DynamicResource CornerRadiusXLarge}" Padding="5" Background="Transparent">
                <Border Background="{DynamicResource NormalBrush}" CornerRadius="{DynamicResource ControlCornerRadius}"
                        Padding="12,10,12,12">
                    <StackPanel Width="{DynamicResource ${widthKey}}">
                        <Grid ClipToBounds="True">
                            <StackPanel Margin="0,-21,0,-4">
${indent(META_GROUPS.map(g => metadataGroup(g, layout, {
  margin: '0,8,0,0',
  padding: '0,8,0,0',
  borderThickness: '0,1,0,0',
  borderBrush: 'NormalBorderBrush',
  fieldOptions,
})).join('\n'), 32)}
                            </StackPanel>
                        </Grid>
                    </StackPanel>
                </Border>
            </Border>

            <!-- Bridging molded plastic sprue gates (top, bottom, left, right) -->
            <Rectangle Width="5" Height="7" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="38,3,0,0"
                       Fill="{DynamicResource LocalSprueVoidBrush}" IsHitTestVisible="False" />
            <Rectangle Width="5" Height="7" HorizontalAlignment="Right" VerticalAlignment="Top" Margin="0,3,38,0"
                       Fill="{DynamicResource LocalSprueVoidBrush}" IsHitTestVisible="False" />
            <Rectangle Width="5" Height="7" HorizontalAlignment="Left" VerticalAlignment="Bottom" Margin="38,0,0,3"
                       Fill="{DynamicResource LocalSprueVoidBrush}" IsHitTestVisible="False" />
            <Rectangle Width="5" Height="7" HorizontalAlignment="Right" VerticalAlignment="Bottom" Margin="0,0,38,3"
                       Fill="{DynamicResource LocalSprueVoidBrush}" IsHitTestVisible="False" />
            <Rectangle Width="7" Height="5" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="3,64,0,0"
                       Fill="{DynamicResource LocalSprueVoidBrush}" IsHitTestVisible="False" />
            <Rectangle Width="7" Height="5" HorizontalAlignment="Right" VerticalAlignment="Top" Margin="0,64,3,0"
                       Fill="{DynamicResource LocalSprueVoidBrush}" IsHitTestVisible="False" />

            <!-- Molded circular sprue arrow nodes on the outer left/right rails (01, 06, 07) -->
            <Border Width="18" Height="18" CornerRadius="9" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="-9,18,0,0"
                    Background="{DynamicResource LocalSprueVoidBrush}" BorderBrush="{DynamicResource LocalHudSilverBrush}"
                    BorderThickness="1.5" IsHitTestVisible="False">
                <Path Width="6" Height="7" Stretch="Uniform" Data="M6,0 L0,4 L6,8 Z"
                      Fill="{DynamicResource GlyphBrush}" HorizontalAlignment="Center" VerticalAlignment="Center" />
            </Border>
            <Border Width="18" Height="18" CornerRadius="9" HorizontalAlignment="Right" VerticalAlignment="Top" Margin="0,18,-9,0"
                    Background="{DynamicResource LocalSprueVoidBrush}" BorderBrush="{DynamicResource LocalHudSilverBrush}"
                    BorderThickness="1.5" IsHitTestVisible="False">
                <Path Width="6" Height="7" Stretch="Uniform" Data="M0,0 L6,4 L0,8 Z"
                      Fill="{DynamicResource GlyphBrush}" HorizontalAlignment="Center" VerticalAlignment="Center" />
            </Border>
        </Grid>
    </StackPanel>
</Grid>`;
}

// Hero banner: smooth multi-stop OpacityMask dissolving silkily into the cutting-mat concrete workbench (zero cutoff line)
const heroArt = `<Grid x:Name="HeroArt" VerticalAlignment="Top" IsHitTestVisible="False">
${indent(heroVisibilityStyle(), 4)}
    <Grid.CacheMode>
        <BitmapCache />
    </Grid.CacheMode>
    <Grid.OpacityMask>
        <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
            <GradientStop Color="#FF000000" Offset="0.0" />
            <GradientStop Color="#FF000000" Offset="0.32" />
            <GradientStop Color="#D4000000" Offset="0.52" />
            <GradientStop Color="#7A000000" Offset="0.72" />
            <GradientStop Color="#28000000" Offset="0.88" />
            <GradientStop Color="#00000000" Offset="1.0" />
        </LinearGradientBrush>
    </Grid.OpacityMask>
    <FadeImage x:Name="PART_ImageBackground" Stretch="UniformToFill" />
${indent(bannerDarkeningFloor(), 4)}
    <Rectangle Height="72" VerticalAlignment="Top" Opacity="0.45">
        <Rectangle.Fill>
            <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                <GradientStop Color="#CC070809" Offset="0" />
                <GradientStop Color="#00070809" Offset="1" />
            </LinearGradientBrush>
        </Rectangle.Fill>
    </Rectangle>
    <Rectangle>
        <Rectangle.Fill>
            <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                <GradientStop Color="#00070809" Offset="0.18" />
                <GradientStop Color="#9E070809" Offset="0.62" />
                <GradientStop Color="#C4070809" Offset="1.0" />
            </LinearGradientBrush>
        </Rectangle.Fill>
    </Rectangle>
</Grid>`;

// Game title header: bare borderless icon + MotorStorm-logo-styled slanted Goldman Bold amber-gold wordmark with die-cut black backing
const titleBlock = `<DockPanel>
    <Image x:Name="PART_ImageIcon" DockPanel.Dock="Left" VerticalAlignment="Center" Margin="0,0,6,0"
           MaxWidth="44" MaxHeight="44" RenderOptions.BitmapScalingMode="Fant">
        <Image.Style>
            <Style TargetType="Image">
                <Style.Triggers>
                    <Trigger Property="Source" Value="{x:Null}">
                        <Setter Property="Visibility" Value="Collapsed" />
                    </Trigger>
                </Style.Triggers>
            </Style>
        </Image.Style>
    </Image>
    <Grid VerticalAlignment="Center" Margin="0,0,8,0" Effect="{DynamicResource LocalMotorstormLogoShadow}">
        <Grid.LayoutTransform>
            <SkewTransform AngleX="-11" />
        </Grid.LayoutTransform>
        <!-- Crisp die-cut matte-black sticker outline backing -->
        <TextBlock Text="{Binding Text, ElementName=PART_TextDisplayName}" VerticalAlignment="Center"
                   FontFamily="{DynamicResource HeadingFontFamily}" FontWeight="Bold"
                   FontSize="{DynamicResource FontSizeLargest}" Margin="2.5,2.5,-2.5,-2.5"
                   Foreground="{DynamicResource LocalSprueVoidBrush}" TextWrapping="Wrap" IsHitTestVisible="False" />
        <TextBlock Text="{Binding Text, ElementName=PART_TextDisplayName}" VerticalAlignment="Center"
                   FontFamily="{DynamicResource HeadingFontFamily}" FontWeight="Bold"
                   FontSize="{DynamicResource FontSizeLargest}" Margin="-1,-1,1,1"
                   Foreground="{DynamicResource LocalSprueVoidBrush}" TextWrapping="Wrap" IsHitTestVisible="False" />
        <TextBlock x:Name="PART_TextDisplayName" VerticalAlignment="Center"
                   FontFamily="{DynamicResource HeadingFontFamily}" FontWeight="Bold"
                   FontSize="{DynamicResource FontSizeLargest}"
                   Foreground="{DynamicResource LocalMotorstormLogoBrush}" TextWrapping="Wrap" />
    </Grid>
</DockPanel>`;

// Actions: PlayButton (MinWidth 168, Height 48) + equal 40x40 icon-only More and Edit squares (always visible, tooltips)
const actionsBlock = (margin) => `<StackPanel Orientation="Horizontal" Margin="${margin}">
    <Grid MinWidth="168" Height="48" VerticalAlignment="Center">
        <Button x:Name="PART_ButtonPlayAction" Style="{DynamicResource PlayButton}" />
        <Button x:Name="PART_ButtonContextAction" Tag="ContextAction" Style="{DynamicResource PlayButton}" />
        <Control Style="{DynamicResource RunningActionIndicator}" />
    </Grid>
    <Button x:Name="PART_ButtonMoreActions" Width="40" Height="40" Padding="0" Margin="10,0,0,0" VerticalAlignment="Center"
            ToolTip="{DynamicResource LOCMoreAction}"
            Background="{DynamicResource SecondaryButtonBackgroundBrush}"
            BorderBrush="{DynamicResource SecondaryButtonBorderBrush}">
        <ContentControl Content="{DynamicResource IconOptions}" ContentTemplate="{DynamicResource IconTemplate}"
                        Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
    </Button>
    <Button x:Name="PART_ButtonEditGame" Width="40" Height="40" Padding="0" Margin="8,0,0,0" VerticalAlignment="Center"
            ToolTip="{DynamicResource LOCEditGame}"
            Background="{DynamicResource SecondaryButtonBackgroundBrush}"
            BorderBrush="{DynamicResource SecondaryButtonBorderBrush}">
        <ContentControl Content="{DynamicResource IconEdit}" ContentTemplate="{DynamicResource IconTemplate}"
                        Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
    </Button>
</StackPanel>`;

const steam = steamScreenshotsGate({
  mode: 'storyboard',
  includeSourceLoadingTrigger: true,
  innerMargin: '0,0,0,20',
  skeletonForeground: 'TextBrushDarker',
});

const textColumn = `<StackPanel>
${indent(steam, 4)}
    <StackPanel x:Name="PART_ElemDescription">
${indent(sectionHeader('LOCGameDescriptionTitle'), 8)}
        <HtmlTextView x:Name="PART_HtmlDescription"
                      HtmlFontFamily="{DynamicResource FontFamily}" HtmlFontSize="{DynamicResource FontSize}"
                      TextElement.Foreground="{DynamicResource TextBrush}" Tag="{DynamicResource LinkBrush}"
                      HtmlForeground="{Binding Path=(TextElement.Foreground).Color, RelativeSource={RelativeSource Self}}"
                      LinkForeground="{Binding Tag.Color, RelativeSource={RelativeSource Self}}" />
    </StackPanel>
    <StackPanel x:Name="PART_ElemNotes" Margin="0,20,0,0">
${indent(sectionHeader('LOCNotesLabel'), 8)}
        <Border Background="{DynamicResource NormalBrush}" BorderBrush="{DynamicResource NormalBorderBrush}"
                BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="12,10">
            <TextBox x:Name="PART_TextNotes" IsReadOnly="True" TextWrapping="Wrap"
                     Style="{DynamicResource BareTextBox}" Foreground="{DynamicResource TextBrush}" />
        </Border>
    </StackPanel>
</StackPanel>`;

// Designed Empty State (centered in viewport when Game == null; idle opacity animation only inside EmptyGameTemplate)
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
    <Control Template="{DynamicResource EmptyGameTemplate}" Focusable="False" IsTabStop="False" />
</Grid>`;

// Custom 28x28 molded RC sprue close plate (thick matte-black outer square with twin top/bottom sprue gates,
// 14px crisp white close X, flushing Crash Red over 0.12s on hover)
const customCloseTemplate = `<ControlTemplate TargetType="{x:Type Button}">
    <Grid Background="Transparent" SnapsToDevicePixels="True">
        <Border CornerRadius="{DynamicResource ControlCornerRadius}"
                Background="{DynamicResource ButtonBackgroundBrush}"
                BorderBrush="{DynamicResource LocalHudSilverBrush}" BorderThickness="1.5" IsHitTestVisible="False" />
        <Rectangle Width="6" Height="2" HorizontalAlignment="Center" VerticalAlignment="Top"
                   Fill="{DynamicResource GlyphBrush}" IsHitTestVisible="False" />
        <Rectangle Width="6" Height="2" HorizontalAlignment="Center" VerticalAlignment="Bottom"
                   Fill="{DynamicResource GlyphBrush}" IsHitTestVisible="False" />
        <Border x:Name="HoverPlate" CornerRadius="{DynamicResource ControlCornerRadius}"
                Background="{DynamicResource DangerBrush}" BorderBrush="{DynamicResource DangerBrush}"
                BorderThickness="1.5" Opacity="0" IsHitTestVisible="False" />
        <ContentControl x:Name="Glyph" Width="14" Height="14" HorizontalAlignment="Center" VerticalAlignment="Center"
                        IsHitTestVisible="False" Content="{DynamicResource IconWindowClose}"
                        ContentTemplate="{DynamicResource IconTemplate}" Foreground="{DynamicResource TextBrush}" />
    </Grid>
    <ControlTemplate.Triggers>
        <Trigger Property="IsMouseOver" Value="True">
            <Setter TargetName="Glyph" Property="Foreground" Value="{DynamicResource DangerForegroundBrush}" />
            <Trigger.EnterActions>
                <BeginStoryboard x:Name="CloseHoverIn">
                    <Storyboard>
                        <DoubleAnimation Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Opacity" To="1" Duration="0:0:0.12" />
                    </Storyboard>
                </BeginStoryboard>
            </Trigger.EnterActions>
            <Trigger.ExitActions>
                <BeginStoryboard x:Name="CloseHoverOut">
                    <Storyboard FillBehavior="Stop">
                        <DoubleAnimation Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Opacity" To="0" Duration="0:0:0.16" />
                    </Storyboard>
                </BeginStoryboard>
            </Trigger.ExitActions>
        </Trigger>
        <Trigger Property="IsPressed" Value="True">
            <Setter TargetName="HoverPlate" Property="Opacity" Value="0.72" />
        </Trigger>
    </ControlTemplate.Triggers>
</ControlTemplate>`;

const hideWhenEmpty = hideWhenNoGame('StackPanel');

const ns = `xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
                    xmlns:sys="clr-namespace:System;assembly=mscorlib"`;

// DetailsViewGameOverview: side inset 26, header top margin 8 -> spacer floor 18 (18 + 8 = 26)
const details = `<!--
    Enginecrash: Views/DetailsViewGameOverview.xaml. Generated by art/gen-overviews.mjs; edit the generator, not this file.
    Transparent PageRoot lets Library.xaml's continuous concrete cutting-mat workbench span seamlessly across the game page.
    Proportional banner spacer x * 136 / 320 (floor 18 + header margin 8 = 26 side inset), PlayButton + equal 40x40
    icon-only More/Edit, Molded RC Sprue-Tree Metadata Dossier (GameDetailsPaneWidth = 300 usable width), responsive
    GameDetailsPanePosition (Right/Left/Center/Stretch), SteamScreenshotsGameScope, and designed EmptyGameTemplate.
-->
<ResourceDictionary ${ns}>
    <Style TargetType="DetailsViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="DetailsViewGameOverview">
                    <ScrollViewer x:Name="PART_ScrollViewHost" Visibility="Visible"
                                  HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Auto">
                        <Grid x:Name="PageRoot" UseLayoutRounding="True">
${indent(pageRootStyle(), 28)}
${indent(heroArt, 28)}
                            <StackPanel Margin="26,0,26,28">
${indent(hideWhenEmpty, 32)}
${indent(bannerSpacer('x * 136 / 320', 18, 'DetailsBannerSpacer'), 32)}
                                <DockPanel Margin="0,8,0,18">
${indent(actionsBlock('16,0,0,0').replace('<StackPanel Orientation="Horizontal"', '<StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center"'), 36)}
${indent(titleBlock, 36)}
                                </DockPanel>
                                <Grid Margin="0,12,0,0">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*" />
                                        <ColumnDefinition Width="24" />
                                        <ColumnDefinition Width="Auto" />
                                    </Grid.ColumnDefinitions>
${indent(textColumn, 36)}
${indent(metadataDossier('side', 'GameDetailsPaneWidth').replace('<Grid VerticalAlignment=', '<Grid Grid.Column="2" VerticalAlignment='), 36)}
                                </Grid>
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

// GridViewGameOverview: inline close button immediately left of PART_ImageIcon when GameBannerHeight < 120 or window art on
const gridTitleBlock = titleBlock
  .replace('<DockPanel>', '<DockPanel Panel.ZIndex="2">')
  .replace('    <Image x:Name="PART_ImageIcon"', `${indent(inlineCloseButton(), 4)}\n    <Image x:Name="PART_ImageIcon"`);

const gridView = `<!--
    Enginecrash: Views/GridViewGameOverview.xaml. Generated by art/gen-overviews.mjs; edit the generator, not this file.
    Transparent PageRoot, proportional banner spacer x * 108 / 320 (floor 14 + header margin 8 = 22 side inset),
    custom 28x28 molded sprue SidePanelCloseButton (corner >= 120px or null game; fixed inline left of icon < 120px or
    when ShowBackgroundImageOnWindow=True), Molded Sprue-Tree Metadata Dossier (GridDetailsPaneWidth = 300), responsive
    GameDetailsPanePosition, SteamScreenshotsGameScope, and designed EmptyGameTemplate.
-->
<ResourceDictionary ${ns}>
    <Style TargetType="GridViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="GridViewGameOverview">
                    <Border BorderBrush="{DynamicResource NormalBorderBrush}">
                        <Border.Style>
                            <Style TargetType="Border">
                                <Setter Property="BorderThickness" Value="1,0,0,0" />
                                <Style.Triggers>
                                    <DataTrigger Binding="{Settings GridViewDetailsPosition}" Value="Left">
                                        <Setter Property="BorderThickness" Value="0,0,1,0" />
                                    </DataTrigger>
                                    <DataTrigger Binding="{Settings ShowPanelSeparators}" Value="False">
                                        <Setter Property="BorderThickness" Value="0" />
                                    </DataTrigger>
                                </Style.Triggers>
                            </Style>
                        </Border.Style>
                        <Grid>
                            <ScrollViewer CanContentScroll="False" x:Name="PART_ScrollViewHost"
                                          HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Auto">
                                <Grid x:Name="PageRoot" UseLayoutRounding="True">
${indent(pageRootStyle(), 36)}
${indent(heroArt, 36)}
                                    <StackPanel Panel.ZIndex="2" Margin="22,0,22,26">
${indent(hideWhenEmpty, 40)}
${indent(bannerSpacer('x * 108 / 320', 14, 'GridBannerSpacer'), 40)}
                                        <StackPanel Panel.ZIndex="2" Margin="0,8,0,14">
${indent(gridTitleBlock, 44)}
${indent(actionsBlock('0,14,0,0'), 44)}
                                        </StackPanel>
                                        <Grid Margin="0,12,0,0">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="*" />
                                                <ColumnDefinition Width="24" />
                                                <ColumnDefinition Width="Auto" />
                                            </Grid.ColumnDefinitions>
${indent(textColumn, 44)}
${indent(metadataDossier('stack', 'GridDetailsPaneWidth').replace('<Grid VerticalAlignment=', '<Grid Grid.Column="2" VerticalAlignment='), 44)}
                                        </Grid>
                                    </StackPanel>
${indent(emptyState, 36)}
                                </Grid>
                            </ScrollViewer>
${indent(sidePanelCloseButton({ template: customCloseTemplate }), 28)}
                        </Grid>
                    </Border>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>
</ResourceDictionary>
`;

writeOverviews(out, details, gridView);
