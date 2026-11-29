// Generates Trinary's two game pages from the shared overview helpers, so both views stay in step.
// Usage: node src/themes/Trinary/art/gen-overviews.mjs   (then node scripts/game-page-breakpoints.mjs on both files)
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

// Hidden while Playnite draws the game art behind the window (the page turns see-through then).
const offUnderWindowArt = (type) => `<${type}.Style>
    <Style TargetType="${type}">
        <Style.Triggers>
            <DataTrigger Binding="{Settings ShowBackgroundImageOnWindow}" Value="True">
                <Setter Property="Visibility" Value="Collapsed" />
            </DataTrigger>
        </Style.Triggers>
    </Style>
</${type}.Style>`;

// A 2px black drop copy of a TextBlock (the console prints its white text over a hard shadow). Binds to the named block's Text.
const shadowText = (source, size, extra = '') => `<TextBlock Text="{Binding Text, ElementName=${source}}" FontFamily="{DynamicResource HeadingFontFamily}" FontSize="${size}"${extra}
           Foreground="{DynamicResource TextOutlineBrush}" Opacity="0.85" IsHitTestVisible="False"><TextBlock.RenderTransform><TranslateTransform X="0" Y="2" /></TextBlock.RenderTransform></TextBlock>`;

// Score: a Zerg readout. A black socket in a 1px flesh rim with a larva egg and the number in the rating colour
// (TextBlockGameScore: positive = resource green, mixed = label yellow, negative = lamp red).
const scoreRenderer = (part, layout) => `<Border${layout === 'stack' ? ' Grid.Column="2"' : ''} HorizontalAlignment="Left" VerticalAlignment="Center" Margin="0,1,0,1"
        Background="{DynamicResource LocalScreenBrush}" BorderBrush="{DynamicResource LocalFleshBrush}" BorderThickness="1" CornerRadius="6" Padding="5,1,9,2">
    <StackPanel Orientation="Horizontal">
        <Canvas Width="12" Height="13" Margin="0,0,6,0" VerticalAlignment="Center" IsHitTestVisible="False">
            <Ellipse Canvas.Left="1.8" Canvas.Top="1.6" Width="8.4" Height="10.8" Fill="{DynamicResource LocalFleshBrush}" />
            <Ellipse Canvas.Left="3.4" Canvas.Top="3.2" Width="3.2" Height="4.4" Fill="{DynamicResource LocalEmberBrush}" />
        </Canvas>
        <TextBlock x:Name="${part}" Style="{DynamicResource TextBlockGameScore}" FontWeight="SemiBold" FontSize="{DynamicResource FontSize}" Padding="0" Background="Transparent" VerticalAlignment="Center" />
    </StackPanel>
</Border>`;
const fieldOptions = {
  margin: '16,4,14,4',
  captionFontSize: 'FontSizeSmall',
  captionForeground: 'LocalFleshPaleBrush',
  captionVerticalAlignment: 'Center',
  captionMargin: '0',
  valueOptions: { scoreWrap: false },
  scoreRenderer,
};
// Numbers read like the console's counters: play time and install size in resource green.
const greenValues = new Set(['PART_TextPlayTime', 'PART_TextInstallSize']);
const tintValues = (xaml) => xaml.replace(
  /<TextBlock Grid\.Column="2" x:Name="(PART_Text\w+)" VerticalAlignment="Center" TextWrapping="Wrap" Foreground="\{DynamicResource TextBrush\}" \/>/g,
  (m, name) => greenValues.has(name)
    ? `<TextBlock Grid.Column="2" x:Name="${name}" VerticalAlignment="Center" TextWrapping="Wrap" FontWeight="SemiBold" Foreground="{DynamicResource LocalResourceBrush}" />`
    : m);

// Group break: a thin Zerg tendril (LocalZergBreakTemplate, 8px) + 4px gap, spanning full card width.
// The first group's break is hidden by the pane's negative top margin: group margin (6) + break (8 + 4) + field margin (4) = 22.
const groupBreak = `<Control Template="{DynamicResource LocalZergBreakTemplate}" Focusable="False" IsTabStop="False" IsHitTestVisible="False" Margin="0,0,0,4" />`;
// The metadata pane is one Zerg screen: black inside a flesh rim with a tendril lying over its top edge (7px above: keep the room).
const pane = (widthKey, padding) => `<Grid Grid.Column="2" VerticalAlignment="Top" Margin="0,15,0,8">
    <Control Template="{DynamicResource LocalZergScreenTemplate}" Focusable="False" IsTabStop="False" IsHitTestVisible="False" />
    <Border Padding="${padding}">
        <StackPanel Width="{DynamicResource ${widthKey}}">
            <Grid ClipToBounds="True">
                <StackPanel Margin="0,-22,0,-4">
${indent(META_GROUPS.map(g => tintValues(metadataGroup(g, 'stack', { margin: '0,6,0,0', padding: '0', borderThickness: '', borderBrush: '', beforeFields: groupBreak, fieldOptions }))).join('\n'), 20)}
                </StackPanel>
            </Grid>
        </StackPanel>
    </Border>
</Grid>`;

// The page is a Zerg flesh deck (mottled flesh, sinew ridges, veins, wet highlights) under everything; the banner sits on top of it.
const pageBackdrop = `<Control Template="{DynamicResource LocalFleshDeckTemplate}" IsHitTestVisible="False" Focusable="False" IsTabStop="False">
${indent(offUnderWindowArt('Control'), 4)}
</Control>`;

// Hero: the game's art on a black screen base, solid down to the header, then a short eased fade into the deck; a black scrim
// darkens its lower half under the title.
const hero = `<Grid x:Name="HeroArt" VerticalAlignment="Top" IsHitTestVisible="False" ClipToBounds="True">
${indent(heroVisibilityStyle(), 4)}
    <Grid>
        <Grid.CacheMode>
            <BitmapCache EnableClearType="False" RenderAtScale="1" SnapsToDevicePixels="False" />
        </Grid.CacheMode>
        <Grid.OpacityMask>
            <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                <GradientStop Color="#FF000000" Offset="0" />
                <GradientStop Color="#FF000000" Offset="0.80" />
                <GradientStop Color="#99000000" Offset="0.90" />
                <GradientStop Color="#00000000" Offset="1" />
            </LinearGradientBrush>
        </Grid.OpacityMask>
        <Rectangle Fill="{DynamicResource LocalScreenBrush}" />
        <FadeImage x:Name="PART_ImageBackground" Stretch="UniformToFill" />
${indent(bannerDarkeningFloor(), 8)}
        <Rectangle>
            <Rectangle.Fill>
                <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                    <GradientStop Color="#00000000" Offset="0.35" />
                    <GradientStop Color="#B3000000" Offset="1" />
                </LinearGradientBrush>
            </Rectangle.Fill>
        </Rectangle>
    </Grid>
</Grid>`;

// Title: bare game icon and the game's name in Michroma unit white over a hard black drop.
const titleBody = (fontSize) => `<Image x:Name="PART_ImageIcon" DockPanel.Dock="Left" VerticalAlignment="Center" Margin="0,0,14,0" MaxWidth="48" MaxHeight="48" />
<Grid VerticalAlignment="Center" HorizontalAlignment="Left" MinHeight="48">
${indent(shadowText('PART_TextDisplayName', fontSize, ' TextWrapping="Wrap" VerticalAlignment="Center"'), 4)}
    <TextBlock x:Name="PART_TextDisplayName" FontFamily="{DynamicResource HeadingFontFamily}" FontSize="${fontSize}" VerticalAlignment="Center"
               Foreground="{DynamicResource LocalUnitWhiteBrush}" TextWrapping="Wrap" />
</Grid>`;
// More / Edit: Zerg sockets, 48x48 (LocalGameActionSocket in Common.xaml).
const square = (name, tip, icon, style) => `<Button x:Name="${name}" Style="{DynamicResource ${style}}" Width="48" Height="48" Padding="0" Margin="8,0,0,0" ToolTip="{DynamicResource ${tip}}">
    <ContentControl Focusable="False" Content="{DynamicResource ${icon}}" ContentTemplate="{DynamicResource IconTemplate}" Width="22" Height="22"
                    Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
</Button>`;
const actions = (attrs) => `<StackPanel Orientation="Horizontal"${attrs}>
    <Grid MinWidth="172" Height="48">
        <Button x:Name="PART_ButtonPlayAction" Style="{DynamicResource PlayButton}" />
        <Button x:Name="PART_ButtonContextAction" Tag="ContextAction" Style="{DynamicResource PlayButton}" />
        <Control Style="{DynamicResource RunningActionIndicator}" />
    </Grid>
${indent(square('PART_ButtonMoreActions', 'LOCMoreAction', 'IconOptions', 'LocalGameActionSocket'), 4)}
${indent(square('PART_ButtonEditGame', 'LOCEditGame', 'IconEdit', 'LocalGameActionEditSocket'), 4)}
</StackPanel>`;
// The thorned Zerg ridge under the header, running edge to edge across the page.
const sweep = (side) => `<Control Template="{DynamicResource LocalZergRidgeTemplate}" Height="48" Margin="-${side},6,-${side},-8" Focusable="False" IsTabStop="False" IsHitTestVisible="False" />`;

const steam = steamScreenshotsGate({
  margin: '0,0,0,18',
  skeletonContent: '',
});
// Section heading: the MENU label (Michroma, pale yellow) as a flush full-width section header bar.
const heading = (loc, margin = '-20,-18,-20,14', extra = '') => `<Border Style="{DynamicResource LocalZergLabelPlate}" Margin="${margin}"${extra}>
    <TextBlock Text="{DynamicResource ${loc}}" Style="{DynamicResource HeadingTextBlock}" FontSize="15" />
</Border>`;
// Text column: a Zerg screen (black in a flesh rim, a tendril over its top edge) holding screenshots, description and notes.
const text = `<Grid VerticalAlignment="Top" Margin="0,15,0,0">
    <Control Template="{DynamicResource LocalZergScreenTemplate}" Focusable="False" IsTabStop="False" IsHitTestVisible="False">
${indent(offUnderWindowArt('Control'), 8)}
    </Control>
    <StackPanel Margin="20,18,20,16">
${indent(steam, 8)}
        <StackPanel x:Name="PART_ElemDescription">
${indent(heading('LOCGameDescriptionTitle', '-20,-18,-20,14'), 12)}
            <HtmlTextView x:Name="PART_HtmlDescription" HtmlFontFamily="{DynamicResource FontFamily}" HtmlFontSize="{DynamicResource FontSize}"
                          TextElement.Foreground="{DynamicResource TextBrush}" Tag="{DynamicResource LinkBrush}"
                          HtmlForeground="{Binding Path=(TextElement.Foreground).Color, RelativeSource={RelativeSource Self}}"
                          LinkForeground="{Binding Tag.Color, RelativeSource={RelativeSource Self}}" />
        </StackPanel>
        <StackPanel x:Name="PART_ElemNotes" Margin="0,20,0,0">
${indent(heading('LOCNotesLabel', '-20,0,-20,14', ' CornerRadius="0" BorderThickness="0,1,0,1"'), 12)}
            <TextBox x:Name="PART_TextNotes" IsReadOnly="True" TextWrapping="Wrap" Style="{DynamicResource BareTextBox}" Foreground="{DynamicResource TextBrush}" />
        </StackPanel>
    </StackPanel>
</Grid>`;
const hideWhenEmpty = hideWhenNoGame('StackPanel');
// Empty page: a ring of Zerg tendrils around the slowly turning mark on the bare screen, the caption as a pale-yellow label.
const empty = `<Grid Height="{Binding ViewportHeight, ElementName=PART_ScrollViewHost}" VerticalAlignment="Top"><Grid.Style><Style TargetType="Grid"><Setter Property="Visibility" Value="Collapsed"/><Style.Triggers><DataTrigger Binding="{Binding Game, FallbackValue={x:Null}}" Value="{x:Null}"><Setter Property="Visibility" Value="Visible"/></DataTrigger></Style.Triggers></Style></Grid.Style>
    <StackPanel VerticalAlignment="Center" HorizontalAlignment="Center" Margin="24">
        <Control Template="{DynamicResource LocalEmptySlotTemplate}" HorizontalAlignment="Center" Focusable="False" IsTabStop="False" IsHitTestVisible="False" />
        <TextBlock Margin="0,14,0,0" Text="{DynamicResource LOCErrorNoGameSelected}" TextAlignment="Center" TextWrapping="Wrap" MaxWidth="360"
                   FontFamily="{DynamicResource HeadingFontFamily}" FontSize="14" Foreground="{DynamicResource LocalLabelBrush}" />
        <Control Template="{DynamicResource LocalZergBreakTemplate}" Width="180" Margin="0,10,0,0" HorizontalAlignment="Center" Focusable="False" IsTabStop="False" IsHitTestVisible="False" />
    </StackPanel>
</Grid>`;
const ns = `xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"`;
const columns = `<Grid.ColumnDefinitions>
    <ColumnDefinition Width="*" />
    <ColumnDefinition Width="20" />
    <ColumnDefinition Width="Auto" />
</Grid.ColumnDefinitions>`;
const details = `<!--
    Trinary: game page, details view. Generated by art/gen-overviews.mjs; edit the generator, not this file.
    Purely Zerg. The page is a living flesh deck (mottle, sinew, veins, wet highlights). The banner sits on a black base and fades into the
    deck; the title is Michroma over a hard drop with the icon in a Zerg socket; Play is a Zerg socket on a flesh plate, More and Edit are
    Zerg sockets. A thorned tendril ridge closes the header. Description and notes sit in a Zerg screen (black in a flesh rim, a tendril
    over its top); the metadata is one Zerg screen with tendril breaks, pale-flesh captions and Zerg readout scores.
    Structure: Playnite Default 10.60.
-->
<ResourceDictionary ${ns}>
    <Style TargetType="DetailsViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="DetailsViewGameOverview">
                    <ScrollViewer x:Name="PART_ScrollViewHost" Visibility="Visible" Style="{DynamicResource DetailsScrollViewer}" HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Auto">
                        <Grid x:Name="PageRoot" UseLayoutRounding="True">
${indent(pageRootStyle(), 28)}
${indent(pageBackdrop, 28)}
${indent(hero, 28)}
                            <StackPanel Margin="28,0,28,28">
${indent(hideWhenEmpty, 32)}
${indent(bannerSpacer('x * 150 / 224', 28, 'DetailsBannerSpacer'), 32)}
                                <DockPanel>
${indent(actions(' Margin="16,0,0,0" DockPanel.Dock="Right" VerticalAlignment="Center"'), 36)}
${indent(titleBody('28'), 36)}
                                </DockPanel>
${indent(sweep(28), 32)}
                                <Grid Margin="0,8,0,0">
${indent(columns, 36)}
${indent(text, 36)}
${indent(pane('GameDetailsPaneWidth', '0,14,0,14'), 36)}
                                </Grid>
                            </StackPanel>
${indent(empty, 28)}
                        </Grid>
                    </ScrollViewer>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>
</ResourceDictionary>
`;
// Close: a 28x28 Zerg socket (a black cell in a flesh rim) holding the Stop X in unit white; a blood-red plate fades into the
// cell on hover and the X turns white.
const closeTemplate = `<ControlTemplate TargetType="{x:Type Button}">
    <Grid Background="Transparent" SnapsToDevicePixels="True">
        <Border Background="{DynamicResource ButtonBackgroundBrush}" BorderBrush="{DynamicResource NormalBorderBrush}" BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" IsHitTestVisible="False" />
        <Border Background="{DynamicResource LocalFleshPlateBrush}" BorderBrush="{DynamicResource LocalFleshCreaseBrush}" BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" IsHitTestVisible="False" />
        <Border Margin="3" Background="{DynamicResource LocalScreenBrush}" BorderBrush="{DynamicResource LocalFleshCreaseBrush}" BorderThickness="2,2,1,1" CornerRadius="2" IsHitTestVisible="False" />
        <Border x:Name="HoverPlate" Margin="3" Background="{DynamicResource DangerBrush}" CornerRadius="2" Opacity="0" IsHitTestVisible="False" />
        <ContentControl x:Name="Glyph" Width="14" Height="14" HorizontalAlignment="Center" VerticalAlignment="Center" IsHitTestVisible="False"
                        Content="{DynamicResource IconWindowClose}" ContentTemplate="{DynamicResource IconTemplate}"
                        Foreground="{DynamicResource TextBrush}" />
    </Grid>
    <ControlTemplate.Triggers>
        <Trigger Property="IsMouseOver" Value="True">
            <Setter TargetName="Glyph" Property="Foreground" Value="{DynamicResource DangerForegroundBrush}" />
            <Trigger.EnterActions>
                <BeginStoryboard x:Name="CloseHoverIn"><Storyboard>
                    <DoubleAnimation Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Opacity" To="1" Duration="0:0:0.12" />
                </Storyboard></BeginStoryboard>
            </Trigger.EnterActions>
            <Trigger.ExitActions>
                <BeginStoryboard x:Name="CloseHoverOut"><Storyboard>
                    <DoubleAnimation FillBehavior="Stop" Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Opacity" To="0" Duration="0:0:0.15" />
                </Storyboard></BeginStoryboard>
            </Trigger.ExitActions>
        </Trigger>
        <Trigger Property="IsPressed" Value="True">
            <Setter TargetName="HoverPlate" Property="Opacity" Value="0.8" />
            <Setter TargetName="Glyph" Property="Margin" Value="0,1,0,0" />
        </Trigger>
    </ControlTemplate.Triggers>
</ControlTemplate>`;
const gridTitle = `<DockPanel Panel.ZIndex="2">
${indent(inlineCloseButton(), 4)}
${indent(titleBody('24'), 4)}
</DockPanel>`;
const grid = `<!--
    Trinary: grid side panel. Generated by art/gen-overviews.mjs; edit the generator, not this file.
    Purely Zerg, same skeleton, narrower: spacer x * 128 / 224, an 18px Michroma title, actions under it, the thorned ridge, then the
    Zerg screens with the text and the metadata. Close is a 28x28 Zerg socket (blood red on hover). Structure: Playnite Default 10.60.
-->
<ResourceDictionary ${ns}>
    <Style TargetType="GridViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="GridViewGameOverview">
                    <Border BorderBrush="{DynamicResource PanelSeparatorBrush}">
                        <Border.Style>
                            <Style TargetType="Border">
                                <Setter Property="BorderThickness" Value="6,0,0,0" />
                                <Style.Triggers>
                                    <DataTrigger Binding="{Settings GridViewDetailsPosition}" Value="Left">
                                        <Setter Property="BorderThickness" Value="0,0,6,0" />
                                    </DataTrigger>
                                    <DataTrigger Binding="{Settings ShowPanelSeparators}" Value="False">
                                        <Setter Property="BorderThickness" Value="0" />
                                    </DataTrigger>
                                </Style.Triggers>
                            </Style>
                        </Border.Style>
                        <Grid>
                            <ScrollViewer CanContentScroll="False" x:Name="PART_ScrollViewHost" HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Auto">
                                <Grid x:Name="PageRoot" UseLayoutRounding="True">
${indent(pageRootStyle(), 36)}
${indent(pageBackdrop, 36)}
${indent(hero, 36)}
                                    <StackPanel Panel.ZIndex="2" Margin="22,0,22,24">
${indent(hideWhenEmpty, 40)}
${indent(bannerSpacer('x * 128 / 224', 22, 'GridBannerSpacer'), 40)}
                                        <StackPanel Panel.ZIndex="2">
${indent(gridTitle, 44)}
${indent(actions(' Margin="0,14,0,0"'), 44)}
                                        </StackPanel>
${indent(sweep(22), 40)}
                                        <Grid Margin="0,8,0,0">
${indent(columns, 44)}
${indent(text, 44)}
${indent(pane('GridDetailsPaneWidth', '0,14,0,14'), 44)}
                                        </Grid>
                                    </StackPanel>
${indent(empty, 36)}
                                </Grid>
                            </ScrollViewer>
${indent(sidePanelCloseButton({ template: closeTemplate, comment: '<!-- Close: a 28x28 Zerg socket, the Stop X in unit white; a blood-red plate fades into the cell on hover and the X turns white. -->' }), 28)}
                        </Grid>
                    </Border>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>
</ResourceDictionary>
`;
writeOverviews(out, details, grid);
