// Generates Crossbar's DetailsViewGameOverview.xaml and GridViewGameOverview.xaml
// from the shared overview helpers and applies responsive GameDetailsPanePosition breakpoints.
// Usage: node src/themes/Crossbar/art/gen-overviews.mjs src/themes/Crossbar/src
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

// Silver-glass score pill (clean number only, no decorative markers)
const scoreRenderer = (part, layout) => `<Border${layout === 'stack' ? ' Grid.Column="2"' : ''} HorizontalAlignment="Left" VerticalAlignment="Center"
        Background="{DynamicResource LocalSilverBrush}" BorderBrush="{DynamicResource LocalRimBrush}"
        BorderThickness="1" CornerRadius="5" Padding="10,2" ClipToBounds="True">
    <TextBlock x:Name="${part}" Style="{DynamicResource TextBlockGameScore}" Background="Transparent" Padding="0" VerticalAlignment="Center" />
</Border>`;

const fieldOptions = {
  margin: '0,4',
  captionFontSize: 'FontSizeSmall',
  captionForeground: 'TextBrushDarker',
  captionMargin: '0,2,0,0',
  valueOptions: { textFontSize: 'FontSize', textForeground: 'LocalInkBrush' },
  scoreRenderer,
};

// Frameless XMB section heading (matches preview-details.html): muted mixed-case caption beside a fading hairline
const sectionHeader = (loc, margin = '0,0,0,10') => `<Grid Margin="${margin}">
    <Grid.ColumnDefinitions>
        <ColumnDefinition Width="Auto" />
        <ColumnDefinition Width="*" />
    </Grid.ColumnDefinitions>
    <TextBlock Grid.Column="0" Text="{DynamicResource ${loc}}" VerticalAlignment="Center"
               FontFamily="{DynamicResource FontFamily}" FontSize="{DynamicResource FontSizeSmall}"
               FontWeight="Normal" Foreground="{DynamicResource SectionHeaderBrush}" Margin="0,0,10,0" />
    <Rectangle Grid.Column="1" Height="1" VerticalAlignment="Center"
               Fill="{DynamicResource LocalHairlineBrush}" IsHitTestVisible="False" />
</Grid>`;

// Frameless XMB metadata column (matches preview-details.html & BRIEF.md): no box, no card.
// Rows float directly on the drifting sky; groups split by empty space and a 1px fading hairline.
function metadataDossier(layout, widthKey) {
  return `<Grid VerticalAlignment="Top">
    <StackPanel Width="{DynamicResource ${widthKey}}">
        <Grid ClipToBounds="True">
            <StackPanel Margin="0,-21,0,-4">
${indent(META_GROUPS.map(g => metadataGroup(g, layout, {
  margin: '0,10,0,0',
  padding: '0,10,0,0',
  borderThickness: '0,1,0,0',
  borderBrush: 'LocalHairlineBrush',
  fieldOptions,
})).join('\n'), 16)}
            </StackPanel>
        </Grid>
    </StackPanel>
</Grid>`;
}

// Hero banner (XMB over PIC1 game art): banner dissolves silkily into the August sky so the drifting wave crosses the seam
const heroArt = `<Grid x:Name="HeroArt" VerticalAlignment="Top" IsHitTestVisible="False">
${indent(heroVisibilityStyle(), 4)}
    <Grid.CacheMode>
        <BitmapCache />
    </Grid.CacheMode>
    <Grid.OpacityMask>
        <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
            <GradientStop Color="#FF000000" Offset="0.0" />
            <GradientStop Color="#F0000000" Offset="0.16" />
            <GradientStop Color="#88000000" Offset="0.38" />
            <GradientStop Color="#2E000000" Offset="0.56" />
            <GradientStop Color="#0A000000" Offset="0.74" />
            <GradientStop Color="#00000000" Offset="0.90" />
        </LinearGradientBrush>
    </Grid.OpacityMask>
    <FadeImage x:Name="PART_ImageBackground" Stretch="UniformToFill" />
${indent(bannerDarkeningFloor(), 4)}
    <Rectangle Height="72" VerticalAlignment="Top" Opacity="0.32">
        <Rectangle.Fill>
            <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                <GradientStop Color="#88000000" Offset="0" />
                <GradientStop Color="#00000000" Offset="1" />
            </LinearGradientBrush>
        </Rectangle.Fill>
    </Rectangle>
    <Rectangle>
        <Rectangle.Fill>
            <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                <GradientStop Color="#00000000" Offset="0.12" />
                <GradientStop Color="#78000000" Offset="0.48" />
                <GradientStop Color="#A8000000" Offset="0.80" />
                <GradientStop Color="#C0000000" Offset="1.0" />
            </LinearGradientBrush>
        </Rectangle.Fill>
    </Rectangle>
</Grid>`;

// Game title header (matches preview-details.html): rounded game icon + mixed-case white M PLUS 1p title with soft XMB bloom
const titleBlock = `<DockPanel>
    <Border DockPanel.Dock="Left" VerticalAlignment="Center" Margin="0,0,14,0"
            CornerRadius="{DynamicResource ControlCornerRadius}" BorderBrush="{DynamicResource LocalRimSoftBrush}"
            BorderThickness="1" ClipToBounds="True">
        <Border.Style>
            <Style TargetType="Border">
                <Style.Triggers>
                    <DataTrigger Binding="{Binding Source, ElementName=PART_ImageIcon}" Value="{x:Null}">
                        <Setter Property="Visibility" Value="Collapsed" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </Border.Style>
        <Image x:Name="PART_ImageIcon" MaxWidth="48" MaxHeight="48" RenderOptions.BitmapScalingMode="Fant" />
    </Border>
    <Grid VerticalAlignment="Center" Margin="0,0,8,0">
        <Rectangle Margin="-16,-8" Fill="{DynamicResource LocalInkBrush}"
                   OpacityMask="{DynamicResource LocalBloomMask}" Opacity="0.16" IsHitTestVisible="False" />
        <TextBlock x:Name="PART_TextDisplayName" VerticalAlignment="Center"
                   FontFamily="{DynamicResource HeadingFontFamily}" FontWeight="Bold"
                   FontSize="{DynamicResource FontSizeLargest}"
                   Foreground="{DynamicResource HeadingForegroundBrush}" TextWrapping="Wrap" />
    </Grid>
</DockPanel>`;

// Actions (matches preview-details.html): clock-capsule PlayButton (MinWidth 172, Height 44) + equal 40x40 glass More & Edit capsules
const actionsBlock = (margin) => `<StackPanel Orientation="Horizontal" Margin="${margin}">
    <Grid MinWidth="172" Height="44" VerticalAlignment="Center">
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
        <Border Background="{DynamicResource LocalVeilBrush}" BorderBrush="{DynamicResource LocalRimSoftBrush}"
                BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="12,10">
            <TextBox x:Name="PART_TextNotes" IsReadOnly="True" TextWrapping="Wrap"
                     Style="{DynamicResource BareTextBox}" Foreground="{DynamicResource TextBrush}" />
        </Border>
    </StackPanel>
</StackPanel>`;

// Designed Empty State (centered in viewport when Game == null; cross settles once inside EmptyGameTemplate)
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

// Custom 28x28 round dark-glass close disc with thin white rim and 14px white X; fills DangerBrush over 0.12s on hover
const customCloseTemplate = `<ControlTemplate TargetType="{x:Type Button}">
    <Grid Background="Transparent" SnapsToDevicePixels="True">
        <Border CornerRadius="14" Background="{DynamicResource LocalPanelBrush}" Opacity="0.88"
                BorderBrush="{DynamicResource LocalRimBrush}" BorderThickness="1" IsHitTestVisible="False" />
        <Border x:Name="HoverPlate" CornerRadius="14"
                Background="{DynamicResource DangerBrush}" BorderBrush="{DynamicResource LocalInkBrush}"
                BorderThickness="1" Opacity="0" IsHitTestVisible="False" />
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
                <RemoveStoryboard BeginStoryboardName="CloseHoverIn" />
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
    Crossbar: Views/DetailsViewGameOverview.xaml. Generated by art/gen-overviews.mjs; edit the generator, not this file.
    Transparent PageRoot lets Library.xaml's drifting August XMB sky span seamlessly across the game page.
    Feathered PIC1-style hero banner, proportional banner spacer x * 136 / 340 (floor 18 + header margin 8 = 26 side inset),
    clock-capsule PlayButton + equal 40x40 glass More/Edit, frameless XMB metadata column with silver-glass trophy score
    cards (GameDetailsPaneWidth = 300), responsive GameDetailsPanePosition (Right/Left/Center/Stretch),
    SteamScreenshotsGameScope, and designed EmptyGameTemplate.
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
${indent(bannerSpacer('x * 136 / 340', 18, 'DetailsBannerSpacer'), 32)}
                                <DockPanel Margin="0,8,0,18">
${indent(actionsBlock('16,0,0,0').replace('<StackPanel Orientation="Horizontal"', '<StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center"'), 36)}
${indent(titleBlock, 36)}
                                </DockPanel>
                                <Grid Margin="0,12,0,0">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*" />
                                        <ColumnDefinition Width="28" />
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

// GridViewGameOverview: inline close button immediately left of the icon border when GameBannerHeight < 120 or window art on
const gridTitleBlock = titleBlock
  .replace('<DockPanel>', '<DockPanel Panel.ZIndex="2">')
  .replace('    <Border DockPanel.Dock="Left"', `${indent(inlineCloseButton(), 4)}\n    <Border DockPanel.Dock="Left"`);

const gridView = `<!--
    Crossbar: Views/GridViewGameOverview.xaml. Generated by art/gen-overviews.mjs; edit the generator, not this file.
    Transparent PageRoot, proportional banner spacer x * 108 / 340 (floor 14 + header margin 8 = 22 side inset),
    custom 28x28 round dark-glass SidePanelCloseButton (corner >= 120px or null game; fixed inline left of icon < 120px or
    when ShowBackgroundImageOnWindow=True), frameless XMB metadata column with silver-glass trophy score cards
    (GridDetailsPaneWidth = 300), responsive GameDetailsPanePosition, SteamScreenshotsGameScope, and EmptyGameTemplate.
-->
<ResourceDictionary ${ns}>
    <Style TargetType="GridViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="GridViewGameOverview">
                    <Border BorderBrush="{DynamicResource LocalRimSoftBrush}">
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
${indent(bannerSpacer('x * 108 / 340', 14, 'GridBannerSpacer'), 40)}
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
