// Generates Hexfall's DetailsViewGameOverview.xaml and GridViewGameOverview.xaml from the shared overview helpers.
// Usage: node src/themes/Hexfall/art/gen-overviews.mjs src/themes/Hexfall/src
import {
  META_GROUPS,
  bannerDarkeningFloor,
  bannerSpacer,
  heroVisibilityStyle,
  hideWhenNoGame,
  hideWhenNoTitle,
  indent,
  inlineCloseButton,
  metadataGroup,
  resolveThemeSrcDir,
  sidePanelCloseButton,
  steamScreenshotsGate,
  writeOverviews,
} from '../../../../scripts/overview-generator.mjs';

const out = resolveThemeSrcDir(import.meta.url);

// Crisp uppercase Titillium Web metadata labels aligned to the top baseline of values (side & stack layouts)
const captionRenderer = (loc, layout) => `<TextBlock FontFamily="{DynamicResource HeadingFontFamily}" FontSize="10" FontWeight="SemiBold" Foreground="{DynamicResource SectionHeaderBrush}" TextWrapping="Wrap" ${layout === 'side' ? 'Margin="0,3,8,0" VerticalAlignment="Top"' : 'Margin="0,0,0,2" VerticalAlignment="Top"'}>
    <ContentPresenter Content="{DynamicResource ${loc}}">
        <ContentPresenter.Resources>
            <DataTemplate DataType="{x:Type sys:String}">
                <AccessText Text="{Binding Converter={StaticResource StringToUpperCaseConverter}}" />
            </DataTemplate>
        </ContentPresenter.Resources>
    </ContentPresenter>
</TextBlock>`;

// Section header: glowing amber double-slash ("//Imperial Archives"), crisp Titillium Web heading with soft cyan
// bloom, and a tapered cyan-steel rule fading out smoothly to the right.
const header = (loc, margin = '0,0,0,14') => `<DockPanel Margin="${margin}" MinHeight="26">
    <Path DockPanel.Dock="Left" Width="14" Height="12" Margin="0,0,10,0" VerticalAlignment="Center"
          Fill="{DynamicResource HeadingMarkerBrush}" Effect="{DynamicResource LocalAmberGlowEffect}"
          Data="M5,0 L8,0 3,12 0,12Z M11,0 L14,0 9,12 6,12Z" />
    <TextBlock DockPanel.Dock="Left" Style="{DynamicResource HeadingTextBlock}"
               Effect="{DynamicResource LocalCyanTextGlowEffect}" TextTrimming="CharacterEllipsis">
        <ContentPresenter Content="{DynamicResource ${loc}}">
            <ContentPresenter.Resources>
                <DataTemplate DataType="{x:Type sys:String}">
                    <AccessText Text="{Binding Converter={StaticResource StringToUpperCaseConverter}}" />
                </DataTemplate>
            </ContentPresenter.Resources>
        </ContentPresenter>
    </TextBlock>
    <Rectangle Height="1" Margin="14,1,0,0" VerticalAlignment="Center" Fill="{DynamicResource FrameBrush}" IsHitTestVisible="False">
        <Rectangle.OpacityMask>
            <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                <GradientStop Color="#FF000000" Offset="0" />
                <GradientStop Color="#AA000000" Offset="0.6" />
                <GradientStop Color="#00000000" Offset="1" />
            </LinearGradientBrush>
        </Rectangle.OpacityMask>
    </Rectangle>
</DockPanel>`;

// The metadata pane: Star Union Planet Scan / Commander Dossier card (screenshots 4, 6, 7).
// Chamfered navy holographic body with subtle dot-matrix & top cyan wash, twin thin weathered bronze vertical side rails,
// crowned by the fluted bronze medallion cap bar (RivetsTemplate) and closed by the slim bronze foot rail (LocalBronzeFootTemplate).
function pane(layout, widthKey, padding) {
  return `<Grid VerticalAlignment="Top" SnapsToDevicePixels="True">
    <Control Template="{DynamicResource ChamferTemplate}" Background="{DynamicResource ExpanderBackgroundBrush}" BorderBrush="{DynamicResource FrameBrush}" Focusable="False" />
    <Control Margin="1" Template="{DynamicResource LocalHoloBackdropTemplate}" Focusable="False" IsHitTestVisible="False" />
    <!-- Twin thin weathered bronze outer rail accents echoing Planetfall's Campaign Planets & Commander panels -->
    <Grid Width="3" Height="120" HorizontalAlignment="Left" VerticalAlignment="Center" Margin="-1,0,0,0" IsHitTestVisible="False">
        <Rectangle Fill="{DynamicResource CapBarBrush}" />
        <Rectangle Fill="{DynamicResource PrimaryButtonBorderBrush}" Opacity="0.55" OpacityMask="{DynamicResource LocalHexfallBronzeRibMask}" />
    </Grid>
    <Grid Width="3" Height="120" HorizontalAlignment="Right" VerticalAlignment="Center" Margin="0,0,-1,0" IsHitTestVisible="False">
        <Rectangle Fill="{DynamicResource CapBarBrush}" />
        <Rectangle Fill="{DynamicResource PrimaryButtonBorderBrush}" Opacity="0.55" OpacityMask="{DynamicResource LocalHexfallBronzeRibMask}" />
    </Grid>
    <Border Padding="${padding}">
        <StackPanel Width="{DynamicResource ${widthKey}}" Margin="0,8,0,4">
            <Grid ClipToBounds="True">
                <StackPanel Margin="0,-32,0,-7">
${indent(META_GROUPS.map(g => metadataGroup(g, layout, {
    margin: '0,12,0,0',
    padding: '0,12,0,0',
    borderThickness: '0,1,0,0',
    borderBrush: 'WindowPanelSeparatorBrush',
    fieldOptions: { captionRenderer, margin: '0,3.5' },
  })).join('\n'), 20)}
                </StackPanel>
            </Grid>
        </StackPanel>
    </Border>
    <Control Template="{DynamicResource RivetsTemplate}" Height="10" VerticalAlignment="Top" Focusable="False" IsHitTestVisible="False" />
    <Control Template="{DynamicResource LocalBronzeFootTemplate}" Height="6" VerticalAlignment="Bottom" Focusable="False" IsHitTestVisible="False" />
</Grid>`;
}

// No OpacityMask on the banner: masked art behind the animated Play button leaves repaint seams on scaled displays.
// BannerFadeSwatch binds GameOverviewBackgroundBrush so PageRoot stays Transparent for the continuous textured library backdrop
// while the banner still blends smoothly into the dark navy hull color at top and bottom.
const heroArt = `<Border x:Name="BannerFadeSwatch" Background="{DynamicResource GameOverviewBackgroundBrush}" Visibility="Collapsed" IsHitTestVisible="False" />
<Grid x:Name="HeroArt" VerticalAlignment="Top" IsHitTestVisible="False">
${indent(heroVisibilityStyle(), 4)}
    <FadeImage x:Name="PART_ImageBackground" Stretch="UniformToFill" />
${indent(bannerDarkeningFloor(), 4)}
    <Rectangle Height="110" VerticalAlignment="Top" Opacity="0.68">
        <Rectangle.Fill>
            <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                <GradientStop Color="{Binding Background.Color, ElementName=BannerFadeSwatch}" Offset="0" />
                <GradientStop Color="#00000000" Offset="1" />
            </LinearGradientBrush>
        </Rectangle.Fill>
    </Rectangle>
    <Rectangle>
        <Rectangle.Fill>
            <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                <GradientStop Color="#00000000" Offset="0.22" />
                <GradientStop Color="{Binding Background.Color, ElementName=BannerFadeSwatch}" Offset="1" />
            </LinearGradientBrush>
        </Rectangle.Fill>
    </Rectangle>
</Grid>`;

// Title: Planetfall screen title — uppercase Titillium Web SemiBold 30px with soft cyan neon bloom over a crisp drop shadow,
// beside the vertically centered game icon (no slashes).
const title = `<DockPanel VerticalAlignment="Center">
    <Image x:Name="PART_ImageIcon" MaxWidth="46" MaxHeight="46" Margin="0,0,14,0" DockPanel.Dock="Left" VerticalAlignment="Center" />
    <Grid VerticalAlignment="Center">
        <TextBlock x:Name="PART_TextDisplayName" FontFamily="{DynamicResource HeadingFontFamily}" FontSize="30" FontWeight="SemiBold"
                   Foreground="Transparent" TextWrapping="Wrap" />
        <TextBlock Text="{Binding Text, ElementName=PART_TextDisplayName, Converter={StaticResource StringToUpperCaseConverter}}" FontFamily="{DynamicResource HeadingFontFamily}" FontSize="30" FontWeight="SemiBold"
                   Foreground="{DynamicResource TextShadowBrush}" TextWrapping="Wrap" Margin="2,2,-2,-2" IsHitTestVisible="False">
${indent(hideWhenNoTitle('TextBlock'), 12)}
        </TextBlock>
        <TextBlock Text="{Binding Text, ElementName=PART_TextDisplayName, Converter={StaticResource StringToUpperCaseConverter}}" FontFamily="{DynamicResource HeadingFontFamily}" FontSize="30" FontWeight="SemiBold"
                   Foreground="{DynamicResource HeadingForegroundBrush}" Effect="{DynamicResource LocalCyanTextGlowEffect}"
                   TextWrapping="Wrap" IsHitTestVisible="False">
${indent(hideWhenNoTitle('TextBlock'), 12)}
        </TextBlock>
    </Grid>
</DockPanel>`;

// Actions: compact Play (148x42) + chamfered double-rimmed More (42x42) + Edit (42x42) aligned on one 42px axis.
const actions = (margin) => `<StackPanel Orientation="Horizontal" Margin="${margin}">
    <Grid MinWidth="148" Height="42">
        <Button x:Name="PART_ButtonPlayAction" Style="{DynamicResource PlayButton}" />
        <Button x:Name="PART_ButtonContextAction" Tag="ContextAction" Style="{DynamicResource PlayButton}" />
        <Control Style="{DynamicResource RunningActionIndicator}" />
    </Grid>
    <Button x:Name="PART_ButtonMoreActions" Width="42" Height="42" Style="{DynamicResource LocalSecondaryActionButton}" Margin="10,0,0,0" ToolTip="{DynamicResource LOCMoreAction}">
        <ContentControl Content="{DynamicResource IconOptions}" ContentTemplate="{DynamicResource IconTemplate}"
                        Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
    </Button>
    <Button x:Name="PART_ButtonEditGame" Width="42" Height="42" Style="{DynamicResource LocalSecondaryActionButton}" Margin="8,0,0,0" ToolTip="{DynamicResource LOCEditGame}">
        <ContentControl Content="{DynamicResource IconEdit}" ContentTemplate="{DynamicResource IconTemplate}"
                        Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
    </Button>
</StackPanel>`;

const textColumn = `<StackPanel>
${indent(steamScreenshotsGate(), 4)}
    <StackPanel x:Name="PART_ElemDescription">
${indent(header('LOCGameDescriptionTitle'), 8)}
        <HtmlTextView x:Name="PART_HtmlDescription" HtmlFontFamily="{DynamicResource FontFamily}" HtmlFontSize="{DynamicResource FontSize}"
                      TextElement.Foreground="{DynamicResource TextBrush}" Tag="{DynamicResource GlyphBrush}"
                      HtmlForeground="{Binding Path=(TextElement.Foreground).Color, RelativeSource={RelativeSource Self}}"
                      LinkForeground="{Binding Tag.Color, RelativeSource={RelativeSource Self}}" />
    </StackPanel>
    <StackPanel x:Name="PART_ElemNotes" Margin="0,24,0,0">
${indent(header('LOCNotesLabel'), 8)}
        <TextBox x:Name="PART_TextNotes" IsReadOnly="True" TextWrapping="Wrap" Style="{DynamicResource BareTextBox}" Foreground="{DynamicResource TextBrush}" />
    </StackPanel>
</StackPanel>`;

// Idle loops live in each element's own Style so they only run while the empty state shows (RemoveStoryboard on exit).
const whenEmpty = (type, name, story) => `<${type}.Style>
    <Style TargetType="${type}">
        <Style.Triggers>
            <DataTrigger Binding="{Binding Game, FallbackValue={x:Null}}" Value="{x:Null}">
                <DataTrigger.EnterActions>
                    <BeginStoryboard x:Name="${name}">
${indent(story, 24)}
                    </BeginStoryboard>
                </DataTrigger.EnterActions>
                <DataTrigger.ExitActions>
                    <RemoveStoryboard BeginStoryboardName="${name}" />
                </DataTrigger.ExitActions>
            </DataTrigger>
        </Style.Triggers>
    </Style>
</${type}.Style>`;

const ping = (name, delay) => whenEmpty('Polygon', name, `<Storyboard RepeatBehavior="Forever" BeginTime="0:0:${delay}">
    <DoubleAnimation Storyboard.TargetProperty="Width" From="56" To="300" Duration="0:0:3.2"><DoubleAnimation.EasingFunction><CubicEase EasingMode="EaseOut" /></DoubleAnimation.EasingFunction></DoubleAnimation>
    <DoubleAnimation Storyboard.TargetProperty="Height" From="56" To="300" Duration="0:0:3.2"><DoubleAnimation.EasingFunction><CubicEase EasingMode="EaseOut" /></DoubleAnimation.EasingFunction></DoubleAnimation>
    <DoubleAnimationUsingKeyFrames Storyboard.TargetProperty="Opacity">
        <LinearDoubleKeyFrame KeyTime="0:0:0" Value="0" />
        <LinearDoubleKeyFrame KeyTime="0:0:0.3" Value="0.58" />
        <LinearDoubleKeyFrame KeyTime="0:0:3.2" Value="0" />
    </DoubleAnimationUsingKeyFrames>
</Storyboard>`);

const pingRing = (name, delay) => `<Polygon Points="50,0 93.3,25 93.3,75 50,100 6.7,75 6.7,25" Stretch="Fill" Width="56" Height="56" Fill="Transparent" Stroke="{DynamicResource TitleSuffixBrush}" StrokeThickness="1" Opacity="0">
${indent(ping(name, delay), 4)}
</Polygon>`;

// Empty state: Star Union targeting astrolabe + 3 pinging cyan hex rings + glowing cyan Hexfall emblem,
// drawn directly over the pure continuous library canvas (no card or box).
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
    <StackPanel HorizontalAlignment="Center" VerticalAlignment="Center" Margin="0,0,0,40">
        <Grid Width="320" Height="320" HorizontalAlignment="Center" IsHitTestVisible="False" ClipToBounds="True">
            <Rectangle Fill="{DynamicResource TitleSuffixBrush}" Opacity="0.22"
                       OpacityMask="{DynamicResource LocalHexfallAstrolabeMask}" />
            <Rectangle Fill="{DynamicResource TitleSuffixBrush}" Opacity="0.32">
                <Rectangle.OpacityMask>
                    <ImageBrush ImageSource="{ThemeFile 'Images/fx/radar.png'}" Stretch="Uniform" />
                </Rectangle.OpacityMask>
            </Rectangle>
${indent(pingRing('PingA', 0), 12)}
${indent(pingRing('PingB', 1.07), 12)}
${indent(pingRing('PingC', 2.13), 12)}
            <Viewbox Width="96" Height="96">
                <Canvas Width="24" Height="24">
                    <Path Data="{DynamicResource IconMainMenu}" Fill="{DynamicResource TextShadowBrush}" Opacity="0.55">
                        <Path.RenderTransform>
                            <TranslateTransform X="0.35" Y="0.45" />
                        </Path.RenderTransform>
                    </Path>
                    <Path Data="{DynamicResource IconMainMenu}" Fill="{DynamicResource TitleSuffixBrush}"
                          Effect="{DynamicResource LocalCyanAccentGlowEffect}" />
                </Canvas>
            </Viewbox>
        </Grid>
        <StackPanel Orientation="Horizontal" HorizontalAlignment="Center" Margin="0,2,0,0">
            <Path Width="14" Height="12" Margin="0,0,10,0" VerticalAlignment="Center"
                  Fill="{DynamicResource HeadingMarkerBrush}" Effect="{DynamicResource LocalAmberGlowEffect}"
                  Data="M5,0 L8,0 3,12 0,12Z M11,0 L14,0 9,12 6,12Z" />
            <TextBlock Style="{DynamicResource HeadingTextBlock}" Effect="{DynamicResource LocalCyanTextGlowEffect}">
                <ContentPresenter Content="{DynamicResource LOCErrorNoGameSelected}">
                    <ContentPresenter.Resources>
                        <DataTemplate DataType="{x:Type sys:String}">
                            <AccessText Text="{Binding Converter={StaticResource StringToUpperCaseConverter}}" />
                        </DataTemplate>
                    </ContentPresenter.Resources>
                </ContentPresenter>
            </TextBlock>
        </StackPanel>
        <Grid Width="280" Height="16" Margin="0,8,0,0" HorizontalAlignment="Center">
            <Control Template="{DynamicResource GlowLineTemplate}" Foreground="{DynamicResource TopPanelRuleStartBrush}" BorderBrush="{DynamicResource TopPanelRuleEndBrush}" Focusable="False" />
        </Grid>
    </StackPanel>
</Grid>`;

const hideWhenEmpty = hideWhenNoGame('StackPanel');

const ns = `xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
                    xmlns:sys="clr-namespace:System;assembly=mscorlib"`;

// Transparent PageRoot so Views/Library.xaml's continuous Star Union tactical backdrop flows seamlessly behind both overviews.
const transparentPageRoot = `<Grid x:Name="PageRoot" Background="Transparent" UseLayoutRounding="True">`;

const details = `<!--
    Hexfall: game page, details view. Generated by art/gen-overviews.mjs; edit the generator, not this file.
    Transparent PageRoot lets Views/Library.xaml's continuous Star Union backdrop span seamlessly across list and overview.
    Aligned 48px Play/More/Edit bar, cyan-glowing Titillium Web title, bronze-medallion chamfered metadata dossier.
    Structure: Playnite Default 10.60.
-->
<ResourceDictionary ${ns}>
    <Style TargetType="DetailsViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="DetailsViewGameOverview">
                    <ScrollViewer x:Name="PART_ScrollViewHost" Visibility="Visible" HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Auto">
                        ${transparentPageRoot}
${indent(heroArt, 28)}
                            <StackPanel Margin="32,0,32,32">
${indent(hideWhenEmpty, 32)}
${indent(bannerSpacer('x * 200 / 340', 20, 'DetailsBannerSpacer'), 32)}
                                <DockPanel Margin="0,12,0,18">
${indent(actions('20,0,0,0').replace('<StackPanel Orientation="Horizontal"', '<StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center"'), 36)}
${indent(title, 36)}
                                </DockPanel>
                                <Grid Margin="0,14,0,0">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*" />
                                        <ColumnDefinition Width="28" />
                                        <ColumnDefinition Width="Auto" />
                                    </Grid.ColumnDefinitions>
${indent(textColumn, 36)}
${indent(pane('side', 'GameDetailsPaneWidth', '20,20,20,20').replace('<Grid VerticalAlignment=', '<Grid Grid.Column="2" VerticalAlignment='), 36)}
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

const gridTitle = title.replace('<DockPanel VerticalAlignment="Center">', '<DockPanel VerticalAlignment="Center" Panel.ZIndex="2">').replace('    <Image', `${indent(inlineCloseButton(), 4)}\n    <Image`);

const gridView = `<!--
    Hexfall: grid side panel. Generated by art/gen-overviews.mjs; edit the generator, not this file.
    Transparent PageRoot lets Views/Library.xaml's continuous Star Union backdrop span seamlessly across grid covers and side panel.
    Structure: Playnite Default 10.60.
-->
<ResourceDictionary ${ns}>
    <Style TargetType="GridViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="GridViewGameOverview">
                    <Border BorderBrush="{DynamicResource PanelSeparatorBrush}">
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
                            <ScrollViewer CanContentScroll="False" x:Name="PART_ScrollViewHost" HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Auto">
                                ${transparentPageRoot}
${indent(heroArt, 36)}
                                    <StackPanel Panel.ZIndex="2" Margin="24,0,24,28">
${indent(hideWhenEmpty, 40)}
${indent(bannerSpacer('x * 140 / 340', 14, 'GridBannerSpacer'), 40)}
                                        <StackPanel Panel.ZIndex="2" Margin="0,10,0,16">
${indent(gridTitle, 44)}
${indent(actions('0,16,0,0'), 44)}
                                        </StackPanel>
                                        <Grid Margin="0,14,0,0">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="*" />
                                                <ColumnDefinition Width="24" />
                                                <ColumnDefinition Width="Auto" />
                                            </Grid.ColumnDefinitions>
${indent(textColumn, 44)}
${indent(pane('stack', 'GridDetailsPaneWidth', '18,18,18,18').replace('<Grid VerticalAlignment=', '<Grid Grid.Column="2" VerticalAlignment='), 44)}
                                        </Grid>
                                    </StackPanel>
${indent(emptyState, 36)}
                                </Grid>
                            </ScrollViewer>
${indent(sidePanelCloseButton({ preset: 'plate', exitDuration: '0:0:0.2' }), 28)}
                        </Grid>
                    </Border>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>
</ResourceDictionary>
`;

writeOverviews(out, details, gridView);
