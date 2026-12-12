// Generates Baylight 27's two game pages from the shared overview helpers, so both views stay in step.
// Usage: node src/themes/Baylight/art/gen-overviews.mjs   (automatically runs game-page-breakpoints.mjs on both files)
//
// Plugin integration reference build (docs/themes/plugin-integration.md):
// - Unified 480px Media showcase above Description ("Media" heading left, source subtabs right when 2+ sources exist)
// - Live player count pill with 3 states: live count (green), Loading... (first 4s on Steam), No Data (gray dot)
// - Achievements sidebar card (expand arrows icon, % + count, 6px bar, responsive recent icons up to 10) and full tab
//   (All/Unlocked/Locked filter top-left, 4-option Sort top-right, Bronze->Platinum medal toggles, first 25 + Show all)
// - News & Reviews without "Latest News & Patch Notes" title (natural full height, no inner scrollbar, 5s skeleton)
// - Game Relations shared host (combined Overview bottom shelf + dedicated Related tab with edge-aware < / > arrows)
// - GameActivity card with right-aligned values, expand arrows icon, and no bottom divider
import fs from 'node:fs';
import path from 'node:path';
import { playerCountTextBlock } from '../../../../scripts/lib/theme-player-count.mjs';
import {
  META_GROUPS,
  bannerDarkeningFloor,
  bannerSpacer,
  gameActivityCard,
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

// The card's side padding: rows keep the full pane width for captions and values, the section colour reaches 14px past them.
const SIDE = 14;
// A group break is a gap in the grouped form: the closing cap of one section, 10px of window, the opening cap of the next.
const CAP = 12;
const GAP = 10;
const BREAK = CAP + GAP + CAP;

// Verified built-in Playnite GameLibrary PluginIds (from local Extensions\*\*.dll)
const STEAM_PLUGIN_ID = 'cb91dfc9-b977-43bf-8e70-55f46e410fab';
const ACHIEVEMENT_PLUGIN_IDS = [
  'cb91dfc9-b977-43bf-8e70-55f46e410fab', // Steam
  'aebe8b7c-6dc3-4a66-af31-e7375c6b5e9e', // GOG
  '00000002-dbd1-46c6-b5d0-b1ba559d10e4', // Epic
  '72c24dd5-d70a-438b-8a42-98424b88afb8', // Xbox
  'e4ac81cb-1b1a-4ec9-8639-9a9633989a71', // PlayStation
  'e3c26a3d-d695-4cb7-a769-5ff7612c7edd', // Battle.net
  '85dd7072-2f20-4e76-a007-41035e390724', // EA app / Origin
  'c2f038e5-8b92-4877-91f1-da9094155fc5', // Ubisoft Connect
  '77346dd6-b0cc-4f7d-80f0-c1d138ccae58', // Meta Quest / Oculus
];
const ACHIEVEMENT_SOURCES = ['Steam', 'GOG', 'Epic', 'Xbox', 'PlayStation', 'Battle.net', 'EA app', 'Origin', 'Ubisoft Connect', 'Uplay'];

// Score: the number in semibold, coloured by TextBlockGameScore's rating states, beside a 64x4 capsule range bar filled to the
// score in the same colour.
const SCORE_PROPS = { PART_TextCommunityScore: 'CommunityScore', PART_TextCriticScore: 'CriticScore', PART_TextUserScore: 'UserScore' };
const scoreRenderer = (part, layout) => {
  const nativeScore = `<StackPanel Orientation="Horizontal" HorizontalAlignment="Right" VerticalAlignment="Center">
    <TextBlock x:Name="${part}" Style="{DynamicResource TextBlockGameScore}" FontSize="13" FontWeight="SemiBold" Padding="0" Background="Transparent" VerticalAlignment="Center" />
    <Grid Width="64" Height="4" Margin="10,0,0,0" VerticalAlignment="Center" IsHitTestVisible="False">
        <Border CornerRadius="2" Background="{DynamicResource LocalSeparatorStrongBrush}" />
        <Border CornerRadius="2" HorizontalAlignment="Left" Background="{Binding Foreground, ElementName=${part}}"
                Width="{Binding Game.${SCORE_PROPS[part] || 'CommunityScore'}, Converter={StaticResource MathConverter}, ConverterParameter='x * 0.64', FallbackValue=0, TargetNullValue=0}" />
    </Grid>
</StackPanel>`;
  return layout === 'stack'
    ? nativeScore.replace('<StackPanel ', '<StackPanel Grid.Column="2" ')
    : nativeScore;
};

const fieldOptions = {
  margin: '0',
  captionFontSize: '13',
  captionVerticalAlignment: 'Center',
  captionMargin: '0',
  valueOptions: { scoreWrap: false },
  scoreRenderer,
};

// Rows: every field carries the section fill directly on PART_Elem* with SIDE px horizontal padding and 6px vertical padding.
// Wires LibraryManagement feature icons with seamless native fallback.
const sectionRows = (xaml) => {
  let outXaml = xaml
    .replace(/<Border x:Name="(PART_Elem\w+)" Margin="0">/g,
      (_, name) => `<Border x:Name="${name}" Margin="0" Padding="${SIDE},6" Background="{DynamicResource LocalSectionBrush}">`)
    .replace(/<TextBlock Grid\.Column="2" x:Name="(PART_Text\w+)" VerticalAlignment="Center" TextWrapping="Wrap" Foreground="\{DynamicResource TextBrush\}" \/>/g,
      (_, name) => `<TextBlock Grid.Column="2" x:Name="${name}" VerticalAlignment="Center" HorizontalAlignment="Right" TextAlignment="Right" FontSize="13" TextWrapping="Wrap" Foreground="{DynamicResource TextBrush}" />`)
    .replace(/<Button Grid\.Column="2" x:Name="(PART_Button\w+)" HorizontalAlignment="Left" VerticalAlignment="Center" Style="\{DynamicResource PropertyItemButton\}" \/>/g,
      (_, name) => `<Button Grid.Column="2" x:Name="${name}" HorizontalAlignment="Right" VerticalAlignment="Center" FontSize="13" Style="{DynamicResource PropertyItemButton}" />`)
    .replace(/<ItemsControl Grid\.Column="2" x:Name="(PART_Items\w+)" Tag="([^"]*)">\n(\s*)<ItemsControl\.ItemsPanel>\n\s*<ItemsPanelTemplate>\n\s*<WrapPanel \/>\n\s*<\/ItemsPanelTemplate>\n\s*<\/ItemsControl\.ItemsPanel>/g,
      (_, name, tag, sp) => `<ItemsControl Grid.Column="2" x:Name="${name}" Tag="${tag}" HorizontalAlignment="Right" VerticalAlignment="Center">\n${sp}<ItemsControl.Resources>\n${sp}    <Style TargetType="TextBlock"><Setter Property="FlowDirection" Value="LeftToRight" /><Setter Property="TextAlignment" Value="Right" /></Style>\n${sp}</ItemsControl.Resources>\n${sp}<ItemsControl.ItemsPanel>\n${sp}    <ItemsPanelTemplate>\n${sp}        <WrapPanel FlowDirection="RightToLeft" />\n${sp}    </ItemsPanelTemplate>\n${sp}</ItemsControl.ItemsPanel>`);

  // Swap PART_ItemsFeatures -> LibraryManagement_PluginFeaturesIconList when active (zero duplicate feature lists).
  outXaml = outXaml.replace(
    /<ItemsControl Grid\.Column="2" x:Name="PART_ItemsFeatures"([\s\S]*?)<\/ItemsControl>/,
    (match) => {
      const innerNative = match.replace(' Grid.Column="2"', '');
      return `<Grid Grid.Column="2" HorizontalAlignment="Right" VerticalAlignment="Center">
    <Grid>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=LibraryManagement, Path=EnableIntegrationFeatures, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=LibraryManagement, Path=HasData, FallbackValue=False}" Value="True" />
                            <Condition Binding="{Binding HasContent, ElementName=LibraryManagement_PluginFeaturesIconList}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
${indent(innerNative, 8)}
    </Grid>
    <Grid>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=LibraryManagement, Path=EnableIntegrationFeatures, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=LibraryManagement, Path=HasData, FallbackValue=False}" Value="True" />
                            <Condition Binding="{Binding HasContent, ElementName=LibraryManagement_PluginFeaturesIconList}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <ContentControl x:Name="LibraryManagement_PluginFeaturesIconList" HorizontalAlignment="Right" VerticalAlignment="Center" />
    </Grid>
</Grid>`;
    }
  );

  return outXaml;
};

// Group break: the closing cap of the section above (rounded bottom corners), a gap of window, the opening cap of the next.
const groupBreak = `<Grid Height="${BREAK}" Margin="0" IsHitTestVisible="False">
    <Border Height="${CAP}" VerticalAlignment="Top" CornerRadius="0,0,${CAP},${CAP}" Background="{DynamicResource LocalSectionBrush}" />
    <Border Height="${CAP}" VerticalAlignment="Bottom" CornerRadius="${CAP},${CAP},0,0" Background="{DynamicResource LocalSectionBrush}" />
</Grid>`;

// GameActivity summary card: matches Baylight's macOS grouped section card with right-aligned values and NO bottom divider/extra space.
const activityCard = (prefix) => gameActivityCard({
  name: `${prefix}GameActivityPanel`,
  backgroundBrush: 'LocalSectionBrush',
  borderBrush: '',
  borderThickness: '0',
  cornerRadius: `${CAP}`,
  padding: `${SIDE},10`,
  margin: `0,0,0,${GAP}`,
  headerFontFamily: 'HeadingFontFamily',
  headerFontSize: '13',
  headerFontWeight: 'SemiBold',
  headerForeground: 'HeadingForegroundBrush',
  dividerBrush: '',
  bottomDivider: false,
  labelFontSize: '13',
  valueFontSize: '13',
  valueAlign: 'Right',
  buttonFontSize: '13',
  expandHoverBrush: 'LocalGlassHoverBrush',
  expandPressedBrush: 'LocalGlassPressedBrush',
  expandCornerRadius: '9',
  expandTooltip: 'Open full GameActivity stats',
  rowSpacing: '6',
});

// HowLongToBeat 3-tier breakdown card (hides rows with 0h and hides card completely when HasData is False)
const hltbRow = (label, numPath, fmtPath) => `<DockPanel Margin="0,3,0,0">
    <DockPanel.Style>
        <Style TargetType="DockPanel">
            <Setter Property="Visibility" Value="Visible" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginSettings Plugin=HowLongToBeat, Path=${numPath}, FallbackValue=0}" Value="0">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>
                <DataTrigger Binding="{PluginSettings Plugin=HowLongToBeat, Path=${fmtPath}, FallbackValue={x:Null}}" Value="{x:Null}">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>
                <DataTrigger Binding="{PluginSettings Plugin=HowLongToBeat, Path=${fmtPath}, FallbackValue={x:Null}}" Value="">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </DockPanel.Style>
    <TextBlock DockPanel.Dock="Right" FontSize="13" FontWeight="SemiBold" Foreground="{DynamicResource TextBrush}" TextAlignment="Right"
               Text="{PluginSettings Plugin=HowLongToBeat, Path=${fmtPath}, FallbackValue=''}" />
    <TextBlock Text="${label}" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
</DockPanel>`;

const hltbSidebarCard = `<Border CornerRadius="${CAP}" Padding="${SIDE},10" Margin="0,0,0,${GAP}" Background="{DynamicResource LocalSectionBrush}">
    <Border.Style>
        <Style TargetType="Border">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginSettings Plugin=HowLongToBeat, Path=HasData, FallbackValue=False}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Border.Style>
    <StackPanel>
        <DockPanel Margin="0,0,0,4">
            <ContentControl x:Name="HowLongToBeat_PluginButton" DockPanel.Dock="Right" VerticalAlignment="Center" />
            <TextBlock Text="How Long to Beat" Style="{DynamicResource LocalPluginSectionHeaderStyle}" Margin="0" VerticalAlignment="Center" />
        </DockPanel>
${indent(hltbRow('Main Story', 'MainStory', 'MainStoryFormat'), 8)}
${indent(hltbRow('Main + Extra', 'MainExtra', 'MainExtraFormat'), 8)}
${indent(hltbRow('Completionist', 'Completionist', 'CompletionistFormat'), 8)}
    </StackPanel>
</Border>`;

// CheckDlc & SystemChecker quick status pills card (strictly guarded on HasData == True)
const dlcAndSpecsSidebarCard = `<Border CornerRadius="${CAP}" Padding="${SIDE},10" Margin="0,0,0,${GAP}" Background="{DynamicResource LocalSectionBrush}">
    <Border.Style>
        <Style TargetType="Border">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=CheckDlc, Path=EnableIntegrationButton, FallbackValue=False}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
                <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=HasData, FallbackValue=False}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Border.Style>
    <StackPanel>
        <DockPanel Margin="0,0,0,6">
            <DockPanel.Style>
                <Style TargetType="DockPanel">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=False}" Value="True" />
                                <Condition Binding="{PluginSettings Plugin=CheckDlc, Path=EnableIntegrationButton, FallbackValue=False}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </DockPanel.Style>
            <ContentControl x:Name="CheckDlc_PluginButton" DockPanel.Dock="Right" VerticalAlignment="Center" />
            <TextBlock Text="DLC" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
        </DockPanel>
        <DockPanel>
            <DockPanel.Style>
                <Style TargetType="DockPanel">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=HasData, FallbackValue=False}" Value="True">
                            <Setter Property="Visibility" Value="Visible" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </DockPanel.Style>
            <StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center">
                <Border CornerRadius="6" Padding="8,3" Margin="0,0,6,0" Background="{DynamicResource LocalGlassBrush}"
                        BorderBrush="{DynamicResource LocalGlassRimBrush}" BorderThickness="1">
                    <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                        <Ellipse Width="7" Height="7" Margin="0,0,6,0" VerticalAlignment="Center">
                            <Ellipse.Style>
                                <Style TargetType="Ellipse">
                                    <Setter Property="Fill" Value="{DynamicResource NegativeRatingBrush}" />
                                    <Style.Triggers>
                                        <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=IsMinimumOK, FallbackValue=False}" Value="True">
                                            <Setter Property="Fill" Value="{DynamicResource MixedRatingBrush}" />
                                        </DataTrigger>
                                        <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=IsRecommendedOK, FallbackValue=False}" Value="True">
                                            <Setter Property="Fill" Value="{DynamicResource PositiveRatingBrush}" />
                                        </DataTrigger>
                                    </Style.Triggers>
                                </Style>
                            </Ellipse.Style>
                        </Ellipse>
                        <TextBlock FontSize="12" FontWeight="SemiBold" VerticalAlignment="Center">
                            <TextBlock.Style>
                                <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                                    <Setter Property="Text" Value="Below Minimum" />
                                    <Setter Property="Foreground" Value="{DynamicResource NegativeRatingBrush}" />
                                    <Style.Triggers>
                                        <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=IsMinimumOK, FallbackValue=False}" Value="True">
                                            <Setter Property="Text" Value="Meets Minimum" />
                                            <Setter Property="Foreground" Value="{DynamicResource MixedRatingBrush}" />
                                        </DataTrigger>
                                        <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=IsRecommendedOK, FallbackValue=False}" Value="True">
                                            <Setter Property="Text" Value="Meets Recommended" />
                                            <Setter Property="Foreground" Value="{DynamicResource PositiveRatingBrush}" />
                                        </DataTrigger>
                                    </Style.Triggers>
                                </Style>
                            </TextBlock.Style>
                        </TextBlock>
                    </StackPanel>
                </Border>
                <ContentControl x:Name="SystemChecker_PluginButton" VerticalAlignment="Center" />
            </StackPanel>
            <TextBlock Text="Compatibility" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
        </DockPanel>
    </StackPanel>
</Border>`;

// CheckLocalizations card: compact capped languages strip + expandable full list
const localizationsSidebarCard = `<Border CornerRadius="${CAP}" Padding="${SIDE},10" Margin="0,0,0,${GAP}" Background="{DynamicResource LocalSectionBrush}">
    <Border.Style>
        <Style TargetType="Border">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginSettings Plugin=CheckLocalizations, Path=HasData, FallbackValue=False}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Border.Style>
    <StackPanel>
        <DockPanel Margin="0,0,0,6">
            <ContentControl x:Name="CheckLocalizations_PluginButton" DockPanel.Dock="Right" VerticalAlignment="Center" />
            <TextBlock Text="Languages" Style="{DynamicResource LocalPluginSectionHeaderStyle}" Margin="0" VerticalAlignment="Center" />
        </DockPanel>
        <ScrollViewer MaxHeight="74" HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Auto">
            <ContentControl x:Name="CheckLocalizations_PluginFlags" />
        </ScrollViewer>
        <Expander Header="All Languages" Margin="0,6,0,0" IsExpanded="False">
            <Expander.Style>
                <Style TargetType="Expander" BasedOn="{StaticResource {x:Type Expander}}">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{PluginSettings Plugin=CheckLocalizations, Path=EnableIntegrationListLanguages, FallbackValue=False}" Value="True" />
                                <Condition Binding="{Binding HasContent, ElementName=CheckLocalizations_PluginListLanguages}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Expander.Style>
            <ContentControl x:Name="CheckLocalizations_PluginListLanguages" MaxHeight="200" Margin="0,6,0,0" />
        </Expander>
    </StackPanel>
</Border>`;

// Right-sidebar Achievements preview card: matches Baylight's grouped section card (GameActivityPanel) with clean header, percentage (left) & unlocked/total (right)
// above a clean progress bar (no text inside, no rarity badges), and latest unlocked achievement icons (no title).
// Gated strictly on ModernTheme.HasAchievements == True so games without achievements (e.g. Dota 2) never flash a loading placeholder.
const achievementsSidebarCard = (prefix) => `<Border x:Name="${prefix}AchievementsPanel" Margin="0,0,0,10" Background="{DynamicResource LocalSectionBrush}" CornerRadius="12" Padding="14,10" BorderThickness="1">
    <Border.Style>
        <Style TargetType="Border">
            <Setter Property="Visibility" Value="Collapsed" />
            <Setter Property="BorderBrush" Value="Transparent" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
                <DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.IsCompleted, FallbackValue=False}" Value="True">
                    <Setter Property="BorderBrush" Value="{DynamicResource LocalOrangeBrush}" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Border.Style>
    <StackPanel>
        <DockPanel Margin="0,0,0,8" LastChildFill="True">
            <!-- PlayniteAchievements' own button control (opens the plugin's achievements window for this game), drawn as a small expand icon. -->
            <ContentControl x:Name="PlayniteAchievements_AchievementButton" DockPanel.Dock="Right" Focusable="False" VerticalAlignment="Center"
                            Margin="8,-5,0,-5" ToolTip="Open all achievements">
                <ContentControl.Resources>
                    <Style TargetType="Button">
                        <Setter Property="Width" Value="28" />
                        <Setter Property="Height" Value="28" />
                        <Setter Property="MinWidth" Value="28" />
                        <Setter Property="MinHeight" Value="28" />
                        <Setter Property="Padding" Value="0" />
                        <Setter Property="Focusable" Value="False" />
                        <Setter Property="Cursor" Value="Hand" />
                        <Setter Property="Foreground" Value="{DynamicResource TextBrushDarker}" />
                        <Setter Property="Template">
                            <Setter.Value>
                                <ControlTemplate TargetType="Button">
                                    <Border x:Name="Plate" Width="28" Height="28" CornerRadius="9" Background="Transparent" SnapsToDevicePixels="True">
                                        <TextBlock x:Name="Glyph" Text="&#xE740;" FontFamily="Segoe MDL2 Assets" FontSize="13" Foreground="{TemplateBinding Foreground}"
                                                   HorizontalAlignment="Center" VerticalAlignment="Center" />
                                    </Border>
                                    <ControlTemplate.Triggers>
                                        <Trigger Property="IsMouseOver" Value="True">
                                            <Setter TargetName="Plate" Property="Background" Value="{DynamicResource LocalGlassHoverBrush}" />
                                            <Setter TargetName="Glyph" Property="Foreground" Value="{DynamicResource TextBrush}" />
                                        </Trigger>
                                        <Trigger Property="IsPressed" Value="True">
                                            <Setter TargetName="Plate" Property="Background" Value="{DynamicResource LocalGlassPressedBrush}" />
                                        </Trigger>
                                    </ControlTemplate.Triggers>
                                </ControlTemplate>
                            </Setter.Value>
                        </Setter>
                    </Style>
                </ContentControl.Resources>
            </ContentControl>
            <TextBlock Text="Achievements" FontFamily="{DynamicResource HeadingFontFamily}" FontSize="13" FontWeight="SemiBold" VerticalAlignment="Center"
                       Foreground="{DynamicResource HeadingForegroundBrush}" TextTrimming="CharacterEllipsis" />
        </DockPanel>
        <DockPanel Margin="0,0,0,6">
            <StackPanel DockPanel.Dock="Right" Orientation="Horizontal" VerticalAlignment="Center">
                <TextBlock FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource TextBrush}"
                           Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" />
                <TextBlock FontSize="12" Foreground="{DynamicResource TextBrushDarker}" Text=" / " />
                <TextBlock FontSize="12" Foreground="{DynamicResource TextBrushDarker}"
                           Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementCount, FallbackValue=0}" />
            </StackPanel>
            <TextBlock FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource ValueAccentBrush}" VerticalAlignment="Center"
                       Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.ProgressPercentage, StringFormat='{}{0:0}%', FallbackValue=''}" />
        </DockPanel>
        <ProgressBar Height="6" Minimum="0"
                     Maximum="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementCount, FallbackValue=100}"
                     Value="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" />
        <!-- Latest unlocked achievements on ONE row: as many icons as fit the card's width (at most 25), so a wider details pane (ThemeModifier)
             simply shows more of them. Hidden (not Collapsed) overflow icons keep their width, so the virtualizing list stops after one screenful
             instead of scanning every locked entry. -->
        <FrameworkElement x:Name="RecentAchCount" Visibility="Collapsed" Width="0" Height="0"
                          Tag="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" />
        <DockPanel x:Name="RecentAchHost" Margin="0,10,0,0" Height="40" LastChildFill="True" ClipToBounds="True">
            <DockPanel.Style>
                <Style TargetType="DockPanel">
                    <Setter Property="Visibility" Value="Visible" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Tag, ElementName=RecentAchCount}" Value="0">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </DockPanel.Style>
            <ListBox x:Name="RecentAchList" Background="Transparent" BorderThickness="0" Padding="0" AlternationCount="100000"
                     Focusable="False" ScrollViewer.HorizontalScrollBarVisibility="Hidden" ScrollViewer.VerticalScrollBarVisibility="Disabled"
                     ScrollViewer.CanContentScroll="True" VirtualizingPanel.IsVirtualizing="True"
                     VirtualizingPanel.VirtualizationMode="Recycling" VirtualizingPanel.CacheLength="0,0"
                     ItemsSource="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementsNewestFirst}">
                <ListBox.Style>
                    <Style TargetType="ListBox">
                        <Setter Property="Visibility" Value="Visible" />
                        <Setter Property="Template">
                            <Setter.Value>
                                <ControlTemplate TargetType="ListBox">
                                    <ScrollViewer Focusable="False" Padding="0" HorizontalScrollBarVisibility="Hidden" VerticalScrollBarVisibility="Disabled">
                                        <ItemsPresenter />
                                    </ScrollViewer>
                                </ControlTemplate>
                            </Setter.Value>
                        </Setter>
                        <Style.Triggers>
                            <DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" Value="0">
                                <Setter Property="Visibility" Value="Collapsed" />
                            </DataTrigger>
                        </Style.Triggers>
                    </Style>
                </ListBox.Style>
                <ListBox.ItemsPanel>
                    <ItemsPanelTemplate>
                        <VirtualizingStackPanel Orientation="Horizontal" />
                    </ItemsPanelTemplate>
                </ListBox.ItemsPanel>
                <ListBox.ItemContainerStyle>
                    <Style TargetType="ListBoxItem">
                        <Setter Property="Padding" Value="0" />
                        <Setter Property="Margin" Value="0" />
                        <Setter Property="Focusable" Value="False" />
                        <Setter Property="Visibility" Value="Visible" />
                        <Setter Property="Template">
                            <Setter.Value>
                                <ControlTemplate TargetType="ListBoxItem">
                                    <ContentPresenter />
                                </ControlTemplate>
                            </Setter.Value>
                        </Setter>
                        <Style.Triggers>
                            <!-- Keep locked tail Hidden (not Collapsed) so VirtualizingStackPanel stops at 5 items instead of scanning hundreds of locked entries. -->
                                <DataTrigger Value="True">
                                    <DataTrigger.Binding>
                                        <MultiBinding Converter="{StaticResource MathConverter}" ConverterParameter="x >= (((y - (y % 45)) / 45) &lt; (z > 25 ? 25 : z) ? ((y - (y % 45)) / 45) : (z > 25 ? 25 : z))">
                                            <Binding Path="(ItemsControl.AlternationIndex)" RelativeSource="{RelativeSource Self}" />
                                            <Binding Path="ActualWidth" ElementName="RecentAchHost" />
                                            <Binding Path="Tag" ElementName="RecentAchCount" />
                                        </MultiBinding>
                                    </DataTrigger.Binding>
                                    <Setter Property="Visibility" Value="Hidden" />
                                    <Setter Property="IsHitTestVisible" Value="False" />
                                </DataTrigger>
                            <DataTrigger Binding="{Binding Unlocked}" Value="False">
                                <Setter Property="Visibility" Value="Hidden" />
                                <Setter Property="IsHitTestVisible" Value="False" />
                            </DataTrigger>
                        </Style.Triggers>
                    </Style>
                </ListBox.ItemContainerStyle>
                <ListBox.ItemTemplate>
                    <DataTemplate>
                        <Border Width="38" Height="38" Margin="0,0,7,0" CornerRadius="8" ClipToBounds="True"
                                Background="{DynamicResource LocalGlassBrush}" BorderBrush="{DynamicResource LocalGlassRimBrush}" BorderThickness="1"
                                ToolTipService.InitialShowDelay="40" ToolTipService.BetweenShowDelay="2000">
                            <Border.ToolTip>
                                <StackPanel MaxWidth="240">
                                    <TextBlock Text="{Binding DisplayName}" FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" />
                                    <TextBlock Text="{Binding Description}" FontSize="11" Foreground="{DynamicResource TextBrushDarker}" TextWrapping="Wrap" Margin="0,2,0,0" />
                                    <StackPanel Orientation="Horizontal" Margin="0,4,0,0">
                                        <TextBlock Text="{Binding DateUnlocked, StringFormat='{}{0:dd MMM yyyy}', FallbackValue=''}" FontSize="10.5" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,8,0" />
                                        <TextBlock Text="{Binding RarityText, FallbackValue=''}" FontSize="10.5" FontWeight="SemiBold" Foreground="{DynamicResource ValueAccentBrush}" />
                                    </StackPanel>
                                </StackPanel>
                            </Border.ToolTip>
                            <Grid>
                                <Rectangle Fill="{DynamicResource TextBrush}" Opacity="0.08" IsHitTestVisible="False" />
                                <Image Stretch="UniformToFill" RenderOptions.BitmapScalingMode="Fant">
                                    <Image.Style>
                                        <Style TargetType="Image">
                                            <Setter Property="Source" Value="{x:Null}" />
                                            <Style.Triggers>
                                                <DataTrigger Binding="{Binding Unlocked}" Value="True">
                                                    <Setter Property="Source" Value="{Binding UnlockedIconPath, IsAsync=True}" />
                                                </DataTrigger>
                                            </Style.Triggers>
                                        </Style>
                                    </Image.Style>
                                </Image>
                            </Grid>
                        </Border>
                    </DataTemplate>
                </ListBox.ItemTemplate>
            </ListBox>
        </DockPanel>
    </StackPanel>
</Border>`;

// The metadata pane: Achievements Preview (on top) + GameActivity + HLTB + DLC/Specs + Localizations + the 6 Meta* grouped sections.
const pane = (prefix, widthKey) => `<Grid Grid.Column="2" VerticalAlignment="Top">
    <!-- BAYLIGHT-SIDEBAR-MANAGED -->
    <Border Padding="0">
        <StackPanel Width="{DynamicResource ${widthKey}}">
${indent(achievementsSidebarCard(prefix), 12)}
${indent(activityCard(prefix), 12)}
${indent(hltbSidebarCard, 12)}
${indent(dlcAndSpecsSidebarCard, 12)}
${indent(localizationsSidebarCard, 12)}
            <Border Height="${CAP}" Margin="0" CornerRadius="${CAP},${CAP},0,0" Background="{DynamicResource LocalSectionBrush}" IsHitTestVisible="False" />
            <Grid>
                <Grid.Clip><RectangleGeometry Rect="0,0,100000,100000" /></Grid.Clip>
                <StackPanel Margin="0,-${BREAK},0,0">
${indent(META_GROUPS.map(g => sectionRows(metadataGroup(g, 'stack', { margin: '0', padding: '0', borderThickness: '', borderBrush: '', beforeFields: groupBreak, fieldOptions }))).join('\n'), 20)}
                </StackPanel>
            </Grid>
            <Border Height="${CAP}" Margin="0" CornerRadius="0,0,${CAP},${CAP}" Background="{DynamicResource LocalSectionBrush}" IsHitTestVisible="False" />
        </StackPanel>
    </Border>
</Grid>`;

// Hero: scroll edge effect + BackgroundChanger animated backdrop + optional ExtraMetadataLoader micro-trailer.
const hero = `<Grid x:Name="HeroArt" VerticalAlignment="Top" IsHitTestVisible="False" ClipToBounds="True">
${indent(heroVisibilityStyle(), 4)}
    <Grid>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=BackgroundChanger, Path=HasDataBackground, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=BackgroundChanger, Path=EnableBackgroundImage, FallbackValue=False}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <FadeImage x:Name="PART_ImageBackground" Stretch="UniformToFill" />
        <Grid>
            <Grid.CacheMode><BitmapCache EnableClearType="False" /></Grid.CacheMode>
            <Grid.OpacityMask>
                <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                    <GradientStop Color="#00000000" Offset="0.4" />
                    <GradientStop Color="#FF000000" Offset="0.82" />
                </LinearGradientBrush>
            </Grid.OpacityMask>
            <Image Source="{Binding Source, ElementName=PART_ImageBackground}" Stretch="UniformToFill" HorizontalAlignment="Center" VerticalAlignment="Center">
                <Image.Effect>
                    <BlurEffect Radius="28" KernelType="Gaussian" RenderingBias="Performance" />
                </Image.Effect>
            </Image>
        </Grid>
    </Grid>
    <Grid>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=BackgroundChanger, Path=HasDataBackground, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=BackgroundChanger, Path=EnableBackgroundImage, FallbackValue=False}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <ContentControl x:Name="BackgroundChanger_PluginBackgroundImage" HorizontalAlignment="Stretch" VerticalAlignment="Stretch" />
    </Grid>
    <Grid>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableAlternativeDetailsVideoPlayer, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsAnyVideoAvailable, FallbackValue=False}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <ContentControl x:Name="ExtraMetadataLoader_VideoLoaderControlAlternative" HorizontalAlignment="Stretch" VerticalAlignment="Stretch" />
    </Grid>
    <Rectangle Fill="{DynamicResource ScrimBrush}" Opacity="0.45" IsHitTestVisible="False">
        <Rectangle.Style>
            <Style TargetType="Rectangle">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableAlternativeDetailsVideoPlayer, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsAnyVideoAvailable, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Rectangle.Style>
        <Rectangle.OpacityMask>
            <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                <GradientStop Color="#40000000" Offset="0" />
                <GradientStop Color="#B0000000" Offset="0.65" />
                <GradientStop Color="#FF000000" Offset="1" />
            </LinearGradientBrush>
        </Rectangle.OpacityMask>
    </Rectangle>
${indent(bannerDarkeningFloor(), 4)}
    <Rectangle Fill="{DynamicResource WindowBackgourndBrush}">
        <Rectangle.OpacityMask>
            <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                <GradientStop Color="#00000000" Offset="0.4" />
                <GradientStop Color="#8C000000" Offset="0.74" />
                <GradientStop Color="#FF000000" Offset="1" />
            </LinearGradientBrush>
        </Rectangle.OpacityMask>
    </Rectangle>
</Grid>`;

// Title: squircle icon (pure WPF BackgroundChanger overlay so SidePanelCloseButtonRegressionTests stays clean),
// ExtraMetadataLoader clear logo with mandatory fallback to native PART_TextDisplayName, and 3-state player count pill:
//   1. Live count (green dot + "903 playing")
//   2. Loading (while fetching Steam player count on a Steam game, up to 4s)
//   3. No Data (gray dot + "No Data" when unavailable or timed out)
const titleBody = (prefix, fontSize, iconSize, logoMaxH) => `<Grid DockPanel.Dock="Left" VerticalAlignment="Center" Margin="0,0,16,0" Width="${iconSize}" Height="${iconSize}"
      Visibility="{Binding Visibility, ElementName=PART_ImageIcon}">
    <Image x:Name="PART_ImageIcon" Width="${iconSize}" Height="${iconSize}" Stretch="Uniform" RenderOptions.BitmapScalingMode="Fant">
        <Image.Clip>
            <RectangleGeometry Rect="0,0,${iconSize},${iconSize}" RadiusX="${Math.round(iconSize * 0.23)}" RadiusY="${Math.round(iconSize * 0.23)}" />
        </Image.Clip>
    </Image>
    <Grid Width="${iconSize}" Height="${iconSize}">
        <Grid.Clip>
            <RectangleGeometry Rect="0,0,${iconSize},${iconSize}" RadiusX="${Math.round(iconSize * 0.23)}" RadiusY="${Math.round(iconSize * 0.23)}" />
        </Grid.Clip>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding HasContent, ElementName=BackgroundChanger_PluginIconImage}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=BackgroundChanger_PluginIconImage}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <ContentControl x:Name="BackgroundChanger_PluginIconImage" Width="${iconSize}" Height="${iconSize}" />
    </Grid>
    <Border CornerRadius="${Math.round(iconSize * 0.23)}" BorderBrush="{DynamicResource LocalGlassRimBrush}" BorderThickness="1" IsHitTestVisible="False" />
</Grid>
<StackPanel VerticalAlignment="Center">
    <Grid HorizontalAlignment="Left">
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableLogos, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsLogoAvailable, FallbackValue=False}" Value="True" />
                            <Condition Binding="{Binding HasContent, ElementName=ExtraMetadataLoader_LogoLoaderControl}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <ContentControl x:Name="ExtraMetadataLoader_LogoLoaderControl" MaxHeight="${logoMaxH}" HorizontalAlignment="Left" VerticalAlignment="Center" />
    </Grid>
    <TextBlock x:Name="PART_TextDisplayName" VerticalAlignment="Center" FontFamily="{DynamicResource HeadingFontFamily}" FontWeight="Bold" FontSize="${fontSize}"
               Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap">
        <TextBlock.Style>
            <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableLogos, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsLogoAvailable, FallbackValue=False}" Value="True" />
                            <Condition Binding="{Binding HasContent, ElementName=ExtraMetadataLoader_LogoLoaderControl}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </TextBlock.Style>
    </TextBlock>
</StackPanel>`;

const playersPill = (prefix) => `<!-- Live Steam player count pill with 3 states: Live Count -> Loading... (first 4s on Steam) -> muted No data (keeps hero height identical across all games). -->
<Grid x:Name="${prefix}PlayersInGamePillHost" HorizontalAlignment="Left" Margin="0,0,0,8">
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginStatus Plugin=NewsViewer_15e03ffe-90f6-4e8e-bd4d-94514777481d, Status=Installed}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <!-- State 1: Live count (NewsViewer's own Button styled as ONE unified glass pill) -->
    <ContentControl x:Name="NewsViewer_PlayersInGameViewerControl" HorizontalAlignment="Left" Focusable="False">
        <ContentControl.Resources>
            <Style TargetType="Button">
                <Setter Property="Cursor" Value="Hand" />
                <Setter Property="Focusable" Value="False" />
                <Setter Property="ToolTip" Value="Current Steam players (click to open SteamDB)" />
                <Setter Property="Foreground" Value="{DynamicResource TextBrush}" />
                <Setter Property="FontSize" Value="12" />
                <Setter Property="FontWeight" Value="SemiBold" />
                <Setter Property="Template">
                    <Setter.Value>
                        <ControlTemplate TargetType="Button">
                            <Border x:Name="Pill" Background="{DynamicResource LocalGlassTintBrush}" BorderBrush="{DynamicResource LocalGlassRimBrush}"
                                    BorderThickness="1" CornerRadius="10" Padding="9,3" SnapsToDevicePixels="True">
                                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                                    <Ellipse Width="7" Height="7" Fill="{DynamicResource PositiveRatingBrush}" Margin="0,0,6,0" VerticalAlignment="Center" />
                                    ${playerCountTextBlock('                                    ')}
                                    <TextBlock Text=" playing" FontSize="11.5" FontWeight="Normal" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
                                </StackPanel>
                            </Border>
                            <ControlTemplate.Triggers>
                                <Trigger Property="IsMouseOver" Value="True">
                                    <Setter TargetName="Pill" Property="Background" Value="{DynamicResource LocalGlassHoverBrush}" />
                                </Trigger>
                                <Trigger Property="IsPressed" Value="True">
                                    <Setter TargetName="Pill" Property="Background" Value="{DynamicResource LocalGlassPressedBrush}" />
                                </Trigger>
                            </ControlTemplate.Triggers>
                        </ControlTemplate>
                    </Setter.Value>
                </Setter>
            </Style>
        </ContentControl.Resources>
    </ContentControl>
    <!-- Workaround for NewsViewer cache-hit bug (Finding F21): route Steam clicks directly via GlobalCommands.NavigateUrlCommand -->
    <TextBlock x:Name="${prefix}SteamDbUrl" Visibility="Collapsed"
               Text="{Binding Game.GameId, StringFormat='https://steamdb.info/app/{0}/graphs/', FallbackValue=''}" />
    <Button x:Name="${prefix}SteamDbOverlayButton" Cursor="Hand" Focusable="False"
            ToolTip="Current Steam players (click to open SteamDB)"
            Command="{x:Static GlobalCommands.NavigateUrlCommand}"
            CommandParameter="{Binding Text, ElementName=${prefix}SteamDbUrl}">
        <Button.Style>
            <Style TargetType="Button">
                <Setter Property="Visibility" Value="Collapsed" />
                <Setter Property="Template">
                    <Setter.Value>
                        <ControlTemplate TargetType="Button">
                            <Border x:Name="HitPlate" Background="#01000000" CornerRadius="10" SnapsToDevicePixels="True" />
                            <ControlTemplate.Triggers>
                                <Trigger Property="IsMouseOver" Value="True">
                                    <Setter TargetName="HitPlate" Property="Background" Value="{DynamicResource LocalGlassHoverBrush}" />
                                    <Setter TargetName="HitPlate" Property="Opacity" Value="0.35" />
                                </Trigger>
                                <Trigger Property="IsPressed" Value="True">
                                    <Setter TargetName="HitPlate" Property="Background" Value="{DynamicResource LocalGlassPressedBrush}" />
                                    <Setter TargetName="HitPlate" Property="Opacity" Value="0.50" />
                                </Trigger>
                            </ControlTemplate.Triggers>
                        </ControlTemplate>
                    </Setter.Value>
                </Setter>
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="cb91dfc9-b977-43bf-8e70-55f46e410fab" />
                            <Condition Binding="{Binding ActualWidth, ElementName=NewsViewer_PlayersInGameViewerControl, Converter={StaticResource MathConverter}, ConverterParameter='x &gt; 0'}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Button.Style>
    </Button>
    <!-- State 2: Loading... (first 4s on Steam games while NewsViewer fetches player count) -->
    <Border x:Name="${prefix}PlayersLoadingPill" Background="{DynamicResource LocalGlassTintBrush}" BorderBrush="{DynamicResource LocalGlassRimBrush}"
            BorderThickness="1" CornerRadius="10" Padding="9,3" SnapsToDevicePixels="True" IsHitTestVisible="False">
        <Border.Style>
            <Style TargetType="Border">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding ActualWidth, ElementName=NewsViewer_PlayersInGameViewerControl}" Value="0" />
                            <Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${STEAM_PLUGIN_ID}" />
                        </MultiDataTrigger.Conditions>
                        <MultiDataTrigger.EnterActions>
                            <BeginStoryboard x:Name="${prefix}PlayersLoadingTimer">
                                <Storyboard>
                                    <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:4">
                                        <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                                        <DiscreteObjectKeyFrame KeyTime="0:0:4" Value="{x:Static Visibility.Collapsed}" />
                                    </ObjectAnimationUsingKeyFrames>
                                </Storyboard>
                            </BeginStoryboard>
                        </MultiDataTrigger.EnterActions>
                        <MultiDataTrigger.ExitActions>
                            <RemoveStoryboard BeginStoryboardName="${prefix}PlayersLoadingTimer" />
                        </MultiDataTrigger.ExitActions>
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding ActualWidth, ElementName=NewsViewer_PlayersInGameViewerControl}" Value="0" />
                            <Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="Steam" />
                        </MultiDataTrigger.Conditions>
                        <MultiDataTrigger.EnterActions>
                            <BeginStoryboard x:Name="${prefix}PlayersLoadingSrcTimer">
                                <Storyboard>
                                    <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:4">
                                        <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                                        <DiscreteObjectKeyFrame KeyTime="0:0:4" Value="{x:Static Visibility.Collapsed}" />
                                    </ObjectAnimationUsingKeyFrames>
                                </Storyboard>
                            </BeginStoryboard>
                        </MultiDataTrigger.EnterActions>
                        <MultiDataTrigger.ExitActions>
                            <RemoveStoryboard BeginStoryboardName="${prefix}PlayersLoadingSrcTimer" />
                        </MultiDataTrigger.ExitActions>
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Border.Style>
        <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
            <Ellipse Width="7" Height="7" Fill="{DynamicResource TextBrushDarker}" Opacity="0.65" Margin="0,0,6,0" VerticalAlignment="Center" />
            <TextBlock Text="Loading..." FontSize="11.5" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
        </StackPanel>
    </Border>
    <!-- State 3: No data (muted/disabled badge for non-Steam games and Steam games without live player count, keeping hero height identical across all games) -->
    <Border x:Name="${prefix}PlayersNoDataPill" Background="{DynamicResource LocalGlassTintBrush}" BorderBrush="{DynamicResource LocalGlassRimBrush}"
            BorderThickness="1" CornerRadius="10" Padding="9,3" Opacity="0.55" SnapsToDevicePixels="True" IsHitTestVisible="False">
        <Border.Style>
            <Style TargetType="Border">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding ActualWidth, ElementName=NewsViewer_PlayersInGameViewerControl}" Value="0" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PlayersLoadingPill}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Border.Style>
        <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
            <Ellipse Width="7" Height="7" Fill="{DynamicResource LocalGrayBrush}" Margin="0,0,6,0" VerticalAlignment="Center" />
            <TextBlock Text="No data" FontSize="11.5" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
        </StackPanel>
    </Border>
</Grid>`;

// More and Edit: equal 36x36 glass circles (LocalGameActionSocket, Common.xaml).
const square = (name, tip, icon, style) => `<Button x:Name="${name}" Style="{DynamicResource ${style}}" Width="36" Height="36" Padding="0" Margin="10,0,0,0" ToolTip="{DynamicResource ${tip}}">
    <ContentControl Focusable="False" Width="16" Height="16" Content="{DynamicResource ${icon}}" ContentTemplate="{DynamicResource IconTemplate}"
                    Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
</Button>`;

// Action bar: Play/ContextAction + RunningActionIndicator + BackToGame + DuplicateHider switcher + More/Edit + compact HLTB bar.
const actions = (attrs) => `<StackPanel${attrs}>
    <WrapPanel Orientation="Horizontal" VerticalAlignment="Center">
        <Grid MinWidth="150" Height="36" Margin="0,0,0,4">
            <Button x:Name="PART_ButtonPlayAction" Style="{DynamicResource PlayButton}" />
            <Button x:Name="PART_ButtonContextAction" Tag="ContextAction" Style="{DynamicResource PlayButton}" />
            <Control Style="{DynamicResource RunningActionIndicator}" />
        </Grid>
        <Button Margin="10,0,0,4" Height="36" Style="{DynamicResource LocalBackToGameButtonStyle}"
                Content="{DynamicResource LOCBackToGame}"
                Command="{PluginSettings Plugin=BackToGame, Path=ActivateGame}"
                Visibility="{PluginSettings Plugin=BackToGame, Path=IsRunning, FallbackValue=Collapsed, Converter={StaticResource BooleanToVisibilityConverter}}" />
        <Grid VerticalAlignment="Center" Tag="{DynamicResource ShowDuplicateHiderIcons}">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Visible" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Tag, RelativeSource={RelativeSource Self}}">
                            <DataTrigger.Value>
                                <sys:Boolean>False</sys:Boolean>
                            </DataTrigger.Value>
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <ContentControl x:Name="DuplicateHider_ContentControl" Margin="10,0,0,4" VerticalAlignment="Center"
                            Tag="{DynamicResource LocalDuplicateHiderSwitcherStyle}" />
        </Grid>
        <StackPanel Orientation="Horizontal" Margin="0,0,0,4" VerticalAlignment="Center">
${indent(square('PART_ButtonMoreActions', 'LOCMoreAction', 'IconOptions', 'LocalGameActionSocket'), 12)}
${indent(square('PART_ButtonEditGame', 'LOCEditGame', 'IconEdit', 'LocalGameActionEditSocket'), 12)}
        </StackPanel>
    </WrapPanel>
    <Border Margin="0,6,0,0" Padding="8,4" CornerRadius="8" Background="{DynamicResource LocalGlassBrush}"
            BorderBrush="{DynamicResource LocalGlassRimBrush}" BorderThickness="1">
        <Border.Style>
            <Style TargetType="Border">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=HowLongToBeat, Path=HasData, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=HowLongToBeat, Path=EnableIntegrationProgressBar, FallbackValue=False}" Value="True" />
                            <Condition Binding="{Binding HasContent, ElementName=HowLongToBeat_PluginProgressBar}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Border.Style>
        <ContentControl x:Name="HowLongToBeat_PluginProgressBar" MinHeight="18" MaxHeight="26" />
    </Border>
</StackPanel>`;

const steamBase = steamScreenshotsGate({
  margin: '0',
  skeletonContent: '',
  // As tall as the pane it stands in for (image up to 480 + the thumbnail strip block), so nothing jumps when the screenshots arrive.
  skeletonHeight: "{Binding ActualWidth, RelativeSource={RelativeSource AncestorType=StackPanel}, Converter={StaticResource MathConverter}, ConverterParameter='(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)'}",
});
// Cap only the big screenshot (the plugin draws it in two cross-fading Viewboxes) at 480, so a wide window never makes the pane taller
// than the stage and the thumbnail strip under it is never clipped.
const steamCapMarker = '</ContentControl.Style>\n</ContentControl>';
if (!steamBase.includes(steamCapMarker)) throw new Error('Steam screenshots gate changed: cannot add the image height cap');
const steam = steamBase.replace(steamCapMarker, `</ContentControl.Style>
    <ContentControl.Resources>
        <Style TargetType="Viewbox">
            <Setter Property="MaxHeight" Value="480" />
        </Style>
        <!-- Remove theme Button hover/pressed background chrome on the main Steam screenshot image (which wraps a Viewbox), while keeping normal theme Button hover on prev/next arrows. -->
        <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
            <Style.Triggers>
                <DataTrigger Binding="{Binding Content.Stretch, RelativeSource={RelativeSource Self}, FallbackValue={x:Null}}" Value="Uniform">
                    <Setter Property="Background" Value="Transparent" />
                    <Setter Property="BorderThickness" Value="0" />
                    <Setter Property="Padding" Value="0" />
                    <Setter Property="Template">
                        <Setter.Value>
                            <ControlTemplate TargetType="Button">
                                <Border Background="Transparent" SnapsToDevicePixels="True">
                                    <ContentPresenter HorizontalAlignment="{TemplateBinding HorizontalContentAlignment}"
                                                      VerticalAlignment="{TemplateBinding VerticalContentAlignment}" />
                                </Border>
                            </ControlTemplate>
                        </Setter.Value>
                    </Setter>
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </ContentControl.Resources>
</ContentControl>`);

const heading = (loc) => `<TextBlock Text="{DynamicResource ${loc}}" Style="{DynamicResource HeadingTextBlock}" Margin="0,0,0,8" />`;

// Unified Media Carousel above Description (capped at MaxHeight=480 for images/video):
// Combines Steam Screenshots (default slide 0), Trailer (slide 1), Store Screenshots (slide 2), and My Captures (slide 3)
// into ONE stage. MediaHeader ("Media" title + subtabs) shows ONLY when 2+ media plugin sources are present AND this game
// has loaded media; Steam/Trailer buttons appear disabled when installed but unavailable on the selected game; skeleton-only while loading.
const STEAM_SCREENSHOTS_PLUGIN_ID = 'SteamScreenshots_8e77fe31-5e62-41e2-8fa2-64844cfd5b6b';
const EXTRA_METADATA_PLUGIN_ID = 'ExtraMetadataLoader_705fdbca-e1fc-4004-b839-1d040b8b4429';

const mediaSubtab = (prefix, radioName, hostName, mGrp, label, availTip, disabledTip, paneName, isDefault = false) => {
  if (radioName === 'SrcSteam') {
    return `<Grid x:Name="${prefix}${hostName}" ToolTipService.ShowOnDisabled="True">
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Setter Property="IsEnabled" Value="False" />
            <Setter Property="ToolTip" Value="${disabledTip}" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginStatus Plugin=${STEAM_SCREENSHOTS_PLUGIN_ID}, Status=Installed}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Visible">
                    <Setter Property="Visibility" Value="Visible" />
                    <Setter Property="IsEnabled" Value="True" />
                    <Setter Property="ToolTip" Value="${availTip}" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <RadioButton x:Name="${prefix}${radioName}" GroupName="${mGrp}"${isDefault ? ' IsChecked="True"' : ''} Content="${label}" Tag="{Binding Visibility, ElementName=${prefix}${paneName}}" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
</Grid>`;
  }
  if (radioName === 'SrcTrailer') {
    return `<Grid x:Name="${prefix}${hostName}" ToolTipService.ShowOnDisabled="True">
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Setter Property="IsEnabled" Value="False" />
            <Setter Property="ToolTip" Value="${disabledTip}" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginStatus Plugin=${EXTRA_METADATA_PLUGIN_ID}, Status=Installed}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableVideoPlayer, FallbackValue=False}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Visible">
                    <Setter Property="Visibility" Value="Visible" />
                    <Setter Property="IsEnabled" Value="True" />
                    <Setter Property="ToolTip" Value="${availTip}" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <RadioButton x:Name="${prefix}${radioName}" GroupName="${mGrp}" Content="${label}" Tag="{Binding Visibility, ElementName=${prefix}${paneName}}" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
</Grid>`;
  }
  const hasName = radioName === 'SrcStore' ? `${prefix}HasStoreMedia` : `${prefix}HasCapturesMedia`;
  return `<Grid x:Name="${prefix}${hostName}" ToolTip="${availTip}">
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{Binding Visibility, ElementName=${hasName}}" Value="Visible">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <RadioButton x:Name="${prefix}${radioName}" GroupName="${mGrp}" Content="${label}" Tag="{Binding Visibility, ElementName=${prefix}${paneName}}" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
</Grid>`;
};

const mediaCarouselAboveDescription = (prefix) => {
  const mGrp = `Baylight${prefix}MediaCarousel`;
  return `<StackPanel x:Name="${prefix}MediaCarousel">
    <StackPanel.Style>
        <Style TargetType="StackPanel">
            <Setter Property="Visibility" Value="Visible" />
            <Setter Property="Margin" Value="0,0,0,20" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}HasStoreMedia}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}HasCapturesMedia}" Value="Collapsed" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Margin" Value="0" />
                </MultiDataTrigger>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneSteam}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneTrailer}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneStore}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneCaptures}" Value="Collapsed" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Collapsed" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </StackPanel.Style>
    <FrameworkElement x:Name="${prefix}HasSteamMedia" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=SteamScreenshotsGameScope}" Value="Visible" />
                            <Condition Binding="{PluginStatus Plugin=${STEAM_SCREENSHOTS_PLUGIN_ID}, Status=Installed}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TrailerCheckPending" Tag="{Binding Game.Id, NotifyOnTargetUpdated=True}" Width="0" Height="0" Visibility="Collapsed">
        <FrameworkElement.Triggers>
            <EventTrigger RoutedEvent="Binding.TargetUpdated">
                <BeginStoryboard>
                    <Storyboard>
                        <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:0.65">
                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                            <DiscreteObjectKeyFrame KeyTime="0:0:0.65" Value="{x:Static Visibility.Collapsed}" />
                        </ObjectAnimationUsingKeyFrames>
                    </Storyboard>
                </BeginStoryboard>
            </EventTrigger>
        </FrameworkElement.Triggers>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TrailerHoldActive" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TrailerCheckPending}" Value="Visible" />
                            <Condition Binding="{Binding IsChecked, ElementName=${prefix}SrcTrailer}" Value="True" />
                            <Condition Binding="{PluginStatus Plugin=${EXTRA_METADATA_PLUGIN_ID}, Status=Installed}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableVideoPlayer, FallbackValue=False}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}HasTrailerMedia" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsAnyVideoAvailable, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableVideoPlayer, FallbackValue=False}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                    <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}TrailerHoldActive}" Value="Visible">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}HasStoreMedia" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=ScreenshotUtilities, Path=IsViewerControlVisible, FallbackValue=False}" Value="True" />
                            <Condition Binding="{Binding HasContent, ElementName=ScreenshotUtilities_ScreenshotViewerControl}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=ScreenshotUtilities_ScreenshotViewerControl}" Value="Visible" />
                            <Condition Binding="{Binding Content.Visibility, ElementName=ScreenshotUtilities_ScreenshotViewerControl}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}HasCapturesMedia" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <DataTrigger Binding="{PluginSettings Plugin=ScreenshotsVisualizer, Path=HasData, FallbackValue=False}" Value="True">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>

    <!-- Header row: "Media" title + source subtabs, visible ONLY when 2+ media plugin sources exist AND this game has loaded media (hidden during skeleton loading or single-plugin setups). -->
    <DockPanel x:Name="${prefix}MediaHeader" Margin="0,0,0,10" MinHeight="42" LastChildFill="True">
        <DockPanel.Style>
            <Style TargetType="DockPanel">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}HasStoreMedia}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}HasCapturesMedia}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcTrailerHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcStoreHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcCapturesHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcSteamHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcStoreHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcCapturesHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcSteamHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcTrailerHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcCapturesHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcSteamHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcTrailerHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcStoreHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </DockPanel.Style>
        <Border x:Name="${prefix}MediaSubtabs" DockPanel.Dock="Right" HorizontalAlignment="Right" VerticalAlignment="Center" Margin="12,0,0,0" Padding="2"
                Background="{DynamicResource TabControlHeaderBackgroundBrush}" BorderBrush="{DynamicResource LocalGlassRimBrush}"
                BorderThickness="1" CornerRadius="10" SnapsToDevicePixels="True">
            <WrapPanel Orientation="Horizontal">
    ${indent(mediaSubtab(prefix, 'SrcSteam', 'SrcSteamHost', mGrp, 'Steam', 'Steam Screenshots', 'No Steam screenshots available', 'MediaPaneSteam', true), 12)}
    ${indent(mediaSubtab(prefix, 'SrcTrailer', 'SrcTrailerHost', mGrp, 'Trailer', 'Trailer', 'No trailer available', 'MediaPaneTrailer', false), 12)}
    ${indent(mediaSubtab(prefix, 'SrcStore', 'SrcStoreHost', mGrp, 'Store', 'Store Screenshots', 'No store screenshots available', 'MediaPaneStore', false), 12)}
    ${indent(mediaSubtab(prefix, 'SrcCaptures', 'SrcCapturesHost', mGrp, 'Captures', 'My Captures', 'No captures available', 'MediaPaneCaptures', false), 12)}
            </WrapPanel>
        </Border>
        <TextBlock Text="Media" Style="{DynamicResource HeadingTextBlock}" Margin="0" VerticalAlignment="Center" />
    </DockPanel>

    <!-- Single unified carousel stage capped at 480px height (no top tabs) -->
    <Grid MaxHeight="640" ClipToBounds="True">
        <!-- Slide 0 (Default): Steam Screenshots (capped at 480px) -->
        <Grid x:Name="${prefix}MediaPaneSteam">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Setter Property="MinHeight" Value="0" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Visible">
                            <Setter Property="MinHeight" Value="{Binding ActualWidth, RelativeSource={RelativeSource AncestorType=StackPanel}, Converter={StaticResource MathConverter}, ConverterParameter='(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)'}" />
                        </DataTrigger>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Visible" />
                                <Condition Binding="{Binding IsChecked, ElementName=${prefix}SrcSteam}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneTrailer}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneStore}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneCaptures}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
${indent(steam, 12)}
        </Grid>

        <!-- Slide 1: Extra Metadata Loader 16:9 Trailer (capped at 480px) -->
        <Grid x:Name="${prefix}MediaPaneTrailer" MaxHeight="640">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Visible" />
                                <Condition Binding="{Binding IsChecked, ElementName=${prefix}SrcTrailer}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneStore}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneCaptures}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <StackPanel>
                <Border CornerRadius="12" ClipToBounds="True" Background="{DynamicResource LocalSectionBrush}">
                    <!-- The player is drawn at its real size (no scaling), so its seek bar, thumb and time readout keep one size at any window or panel
                         width. The box (+57) plus the control bar below it (8 gap + 54 bar = 62) add up to the Steam screenshots pane (+119) (image up to 480 + thumbnail strip block 119), so switching sources never moves the description. The seek bar's own width is set in the Resources below. -->
                    <Grid Height="{Binding ActualWidth, RelativeSource={RelativeSource Self}, Converter={StaticResource MathConverter}, ConverterParameter='(x * 9 / 16 > 480) ? 537 : (x * 9 / 16 + 57)'}">
                            <ContentControl x:Name="ExtraMetadataLoader_VideoLoaderControl" HorizontalAlignment="Stretch" VerticalAlignment="Stretch">
                                <ContentControl.Resources>
                                    <!-- Visibility of the originals is bound inside the plugin and cannot be overridden, so shrink them to nothing instead. The time readout stays: it sits above the seek bar. -->
                                    <Style TargetType="Button">
                                        <Setter Property="LayoutTransform"><Setter.Value><ScaleTransform ScaleX="0.001" ScaleY="0.001" /></Setter.Value></Setter>
                                        <Setter Property="IsHitTestVisible" Value="False" />
                                        <Setter Property="Focusable" Value="False" />
                                        <Setter Property="Opacity" Value="0" />
                                    </Style>
                                    <Style TargetType="DockPanel">
                                        <Setter Property="LayoutTransform"><Setter.Value><ScaleTransform ScaleX="0.001" ScaleY="0.001" /></Setter.Value></Setter>
                                        <Setter Property="IsHitTestVisible" Value="False" />
                                        <Setter Property="Opacity" Value="0" />
                                    </Style>
                                    <!-- Seek bar. The plugin turns a click into a position as (mouse x / the slider's own width), and gives the slider a slot
                                         of 400 at most, clipping anything wider. So the bar has to be a slider whose real width is the whole bar. Its grid is
                                         stretched 6x sideways (LayoutTransform) and the seek bar inside it shrunk 6x back, which nets out to no change but gives
                                         it 6x the room before the clip; its width is then set to the pane minus the padding. The slider is a plain, unscaled
                                         theme slider: track and thumb keep one size at any width, and its click maths stays right. -->
                                    <!-- Both grids are left-aligned. When a stretched grid is wider than the room it is given (any window narrower than the
                                         stretched width), WPF centres it, which pushed the seek bar's left part out of view as the window got narrower.
                                         The outer grid is 600 wide, so its seek column is 400 and has room for the shrunk-back bar at any pane width. -->
                                    <Style TargetType="Grid">
                                        <Style.Triggers>
                                            <Trigger Property="MinWidth" Value="300">
                                                <Setter Property="HorizontalAlignment" Value="Left" />
                                                <Setter Property="Width" Value="600" />
                                                <Setter Property="LayoutTransform">
                                                    <Setter.Value>
                                                        <ScaleTransform ScaleX="6" ScaleY="1" />
                                                    </Setter.Value>
                                                </Setter>
                                            </Trigger>
                                            <Trigger Property="Name" Value="SliderGrid">
                                                <Setter Property="HorizontalAlignment" Value="Left" />
                                                <Setter Property="LayoutTransform">
                                                    <Setter.Value>
                                                        <ScaleTransform ScaleX="0.16666666666666666" ScaleY="1" />
                                                    </Setter.Value>
                                                </Setter>
                                                <Setter Property="Width" Value="{Binding ActualWidth, RelativeSource={RelativeSource AncestorType=UserControl}, Converter={StaticResource MathConverter}, ConverterParameter='x - 40'}" />
                                            </Trigger>
                                        </Style.Triggers>
                                    </Style>
                                    <!-- The time readout sits flush left: the hidden buttons before it still leave their margins, which pushed it right. -->
                                    <Style TargetType="TextBlock">
                                        <Setter Property="RenderTransform">
                                            <Setter.Value>
                                                <TranslateTransform X="-27" />
                                            </Setter.Value>
                                        </Setter>
                                    </Style>
                                    <Style TargetType="ProgressBar">
                                        <Setter Property="Opacity" Value="0" />
                                        <Setter Property="IsHitTestVisible" Value="False" />
                                    </Style>
                                    <Style TargetType="Slider">
                                        <Setter Property="ToolTip" Value="Seek" />
                                        <Setter Property="Focusable" Value="False" />
                                        <Setter Property="Template">
                                            <Setter.Value>
                                                <ControlTemplate TargetType="Slider">
                                                    <Grid Height="24" Background="Transparent">
                                                        <Track x:Name="PART_Track" Height="16">
                                                            <Track.DecreaseRepeatButton>
                                                                <RepeatButton Command="{x:Static Slider.DecreaseLarge}" Focusable="False">
                                                                    <RepeatButton.Template>
                                                                        <ControlTemplate TargetType="RepeatButton">
                                                                            <Grid Background="Transparent">
                                                                                <Border Height="6" CornerRadius="3" Background="{DynamicResource ProgressBarForegroundBrush}" />
                                                                            </Grid>
                                                                        </ControlTemplate>
                                                                    </RepeatButton.Template>
                                                                </RepeatButton>
                                                            </Track.DecreaseRepeatButton>
                                                            <Track.IncreaseRepeatButton>
                                                                <RepeatButton Command="{x:Static Slider.IncreaseLarge}" Focusable="False">
                                                                    <RepeatButton.Template>
                                                                        <ControlTemplate TargetType="RepeatButton">
                                                                            <Grid Background="Transparent">
                                                                                <Border Height="6" CornerRadius="3" Background="{DynamicResource ProgressBarTrackBrush}" />
                                                                            </Grid>
                                                                        </ControlTemplate>
                                                                    </RepeatButton.Template>
                                                                </RepeatButton>
                                                            </Track.IncreaseRepeatButton>
                                                            <Track.Thumb>
                                                                <Thumb Width="16" Height="16" Focusable="False">
                                                                    <Thumb.Template>
                                                                        <ControlTemplate TargetType="Thumb">
                                                                            <Ellipse Fill="{DynamicResource TextBrush}" Stroke="{DynamicResource LocalGlassRimBrush}" StrokeThickness="1" />
                                                                        </ControlTemplate>
                                                                    </Thumb.Template>
                                                                </Thumb>
                                                            </Track.Thumb>
                                                        </Track>
                                                    </Grid>
                                                </ControlTemplate>
                                            </Setter.Value>
                                        </Setter>
                                    </Style>
                                </ContentControl.Resources>
                            </ContentControl>
                    </Grid>
                </Border>

                <!-- Player controls under the video, bound to the plugin's own commands (DataContext = its control):
                     play / mute / autoplay on the left; source, volume and fullscreen on the right. -->
                <Border x:Name="${prefix}TrailerControls" Margin="0,8,0,0" Padding="8,6" CornerRadius="12"
                        DataContext="{Binding Content, ElementName=ExtraMetadataLoader_VideoLoaderControl}"
                        Background="{DynamicResource TabControlHeaderBackgroundBrush}" BorderBrush="{DynamicResource LocalGlassRimBrush}" BorderThickness="1">
                    <Border.Resources>
                        <Style x:Key="LocalPlayerKeyStyle" TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
                            <Setter Property="Width" Value="40" />
                            <Setter Property="Height" Value="40" />
                            <Setter Property="MinWidth" Value="40" />
                            <Setter Property="MinHeight" Value="40" />
                            <Setter Property="Padding" Value="0" />
                            <Setter Property="Margin" Value="0,0,8,0" />
                            <Setter Property="FontFamily" Value="{StaticResource FontIcoFont}" />
                            <Setter Property="FontSize" Value="20" />
                            <Setter Property="HorizontalContentAlignment" Value="Center" />
                            <Setter Property="VerticalContentAlignment" Value="Center" />
                            <Setter Property="ToolTipService.InitialShowDelay" Value="250" />
                        </Style>
                    </Border.Resources>
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="Auto" />
                            <ColumnDefinition Width="*" />
                            <ColumnDefinition Width="Auto" />
                        </Grid.ColumnDefinitions>
                        <StackPanel Grid.Column="0" Orientation="Horizontal" VerticalAlignment="Center">
                            <!-- Play / Pause -->
                            <Button>
                                <Button.Style>
                                    <Style TargetType="Button" BasedOn="{StaticResource LocalPlayerKeyStyle}">
                                        <Setter Property="Content" Value="&#xECA7;" />
                                        <Setter Property="ToolTip" Value="Play" />
                                        <Setter Property="Command" Value="{Binding VideoPlayCommand}" />
                                        <Style.Triggers>
                                            <DataTrigger Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False}" Value="True">
                                                <Setter Property="Content" Value="&#xECA5;" />
                                                <Setter Property="ToolTip" Value="Pause" />
                                                <Setter Property="Command" Value="{Binding VideoPauseCommand}" />
                                            </DataTrigger>
                                        </Style.Triggers>
                                    </Style>
                                </Button.Style>
                            </Button>
                            <!-- Mute / Unmute -->
                            <Button Command="{Binding VideoMuteCommand}">
                                <Button.Style>
                                    <Style TargetType="Button" BasedOn="{StaticResource LocalPlayerKeyStyle}">
                                        <Setter Property="Content" Value="&#xECB8;" />
                                        <Setter Property="ToolTip" Value="Mute" />
                                        <Style.Triggers>
                                            <DataTrigger Binding="{Binding IsPlayerMuted}" Value="True">
                                                <Setter Property="Content" Value="&#xECB7;" />
                                                <Setter Property="ToolTip" Value="Unmute" />
                                            </DataTrigger>
                                        </Style.Triggers>
                                    </Style>
                                </Button.Style>
                            </Button>
                            <!-- Autoplay on / off -->
                            <Button Command="{Binding SwitchAutoPlayStatusCommand}">
                                <Button.Style>
                                    <Style TargetType="Button" BasedOn="{StaticResource LocalPlayerKeyStyle}">
                                        <Setter Property="Content" Value="&#xF011;" />
                                        <Setter Property="ToolTip" Value="Autoplay is off (click to turn on)" />
                                        <Style.Triggers>
                                            <DataTrigger Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=AutoPlayVideos, FallbackValue=False}" Value="True">
                                                <Setter Property="Content" Value="&#xF012;" />
                                                <Setter Property="ToolTip" Value="Autoplay is on (click to turn off)" />
                                            </DataTrigger>
                                        </Style.Triggers>
                                    </Style>
                                </Button.Style>
                            </Button>
                        </StackPanel>
                        <StackPanel Grid.Column="2" Orientation="Horizontal" VerticalAlignment="Center">
                            <Button Style="{StaticResource LocalPlayerKeyStyle}" Content="&#xEB2C;" ToolTip="Switch video source" Command="{Binding SwitchVideoSourceCommand}" />
                            <TextBlock Text="&#xEC94;" FontFamily="{StaticResource FontIcoFont}" FontSize="20" VerticalAlignment="Center" Margin="4,0,8,0"
                                       Foreground="{DynamicResource TextBrushDarker}" ToolTip="Volume" />
                            <Slider Width="110" Minimum="0" Maximum="1" TickFrequency="0.025" IsSnapToTickEnabled="True" IsMoveToPointEnabled="True"
                                    VerticalAlignment="Center" Margin="0,0,16,0" ToolTip="Volume"
                                    Value="{Binding VideoPlayerVolumeLinear, Mode=TwoWay}" />
                            <Button Style="{StaticResource LocalPlayerKeyStyle}" Margin="0" FontFamily="Segoe MDL2 Assets" FontSize="16" Content="&#xE740;"
                                    ToolTip="Fullscreen" Command="{Binding EnterFullscreenCommand}" />
                        </StackPanel>
                    </Grid>
                </Border>
            </StackPanel>
        </Grid>

        <!-- Slide 2: Screenshot Utilities Store Screenshots (capped at 480px; hidden when empty) -->
        <Grid x:Name="${prefix}MediaPaneStore" MaxHeight="480">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasStoreMedia}" Value="Visible" />
                                <Condition Binding="{Binding IsChecked, ElementName=${prefix}SrcStore}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasStoreMedia}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneCaptures}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border CornerRadius="12" ClipToBounds="True" Background="{DynamicResource LocalSectionBrush}" Padding="8">
                <ContentControl x:Name="ScreenshotUtilities_ScreenshotViewerControl" MaxHeight="464" />
            </Border>
        </Grid>

        <!-- Slide 3: ScreenshotsVisualizer My Captures (capped at 480px; hidden when empty) -->
        <Grid x:Name="${prefix}MediaPaneCaptures" MaxHeight="480">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasCapturesMedia}" Value="Visible" />
                                <Condition Binding="{Binding IsChecked, ElementName=${prefix}SrcCaptures}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasCapturesMedia}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasStoreMedia}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border CornerRadius="12" ClipToBounds="True" Background="{DynamicResource LocalSectionBrush}" Padding="8">
                <ContentControl x:Name="ScreenshotsVisualizer_PluginListScreenshots" MaxHeight="464" />
            </Border>
        </Grid>
    </Grid>

</StackPanel>`;
};

// Reusable Game Relations section:
// - In Overview mode: sits side-by-side inside the outer horizontal RelatedScroll (inner ScrollViewer disabled, row arrows collapsed).
// - In Related tab mode: each category becomes its own full-width row with its own horizontal ScrollViewer and < / > page arrows
//   that automatically hide when there is nothing left to scroll on that side.
const scrollEdgeHideTrigger = (scrollName, isLeft) => isLeft
  ? `<DataTrigger Binding="{Binding HorizontalOffset, ElementName=${scrollName}, Converter={StaticResource MathConverter}, ConverterParameter='x &lt;= 1'}" Value="True">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>`
  : `<DataTrigger Value="True">
                    <DataTrigger.Binding>
                        <MultiBinding Converter="{StaticResource MathConverter}" ConverterParameter="x &gt;= y - 1">
                            <Binding Path="HorizontalOffset" ElementName="${scrollName}" />
                            <Binding Path="ScrollableWidth" ElementName="${scrollName}" />
                        </MultiBinding>
                    </DataTrigger.Binding>
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>`;

const gameRelationsControl = (prefix, key, name, label) => {
  const scrollName = `${prefix}RelScroll_${key}`;
  const arrowBtn = (col, margin, glyph, tip, cmd, isLeft) => `<Button Grid.Column="${col}" Margin="${margin}" VerticalAlignment="Center" Width="28" MinWidth="28" Height="110" MinHeight="110" Padding="0" Focusable="False"
        FontFamily="Segoe MDL2 Assets" FontSize="12" Content="${glyph}" ToolTip="${tip}"
        Command="{x:Static ScrollBar.${cmd}}" CommandTarget="{Binding ElementName=${scrollName}}">
    <Button.Style>
        <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
                ${scrollEdgeHideTrigger(scrollName, isLeft)}
            </Style.Triggers>
        </Style>
    </Button.Style>
</Button>`;
  return `<StackPanel VerticalAlignment="Top">
    <StackPanel.Style>
        <Style TargetType="StackPanel">
            <Setter Property="Visibility" Value="Collapsed" />
            <Setter Property="Margin" Value="0,0,14,0" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding HasContent, ElementName=${name}}" Value="True" />
                        <Condition Binding="{Binding Content.Visibility, ElementName=${name}}" Value="Visible" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                    <Setter Property="Margin" Value="0,0,0,18" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </StackPanel.Style>
    <TextBlock Text="${label}" FontWeight="SemiBold" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,0,6">
        <TextBlock.Style>
            <Style TargetType="TextBlock">
                <Setter Property="FontSize" Value="12" />
                <Style.Triggers>
                    <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                        <Setter Property="FontSize" Value="14" />
                        <Setter Property="Foreground" Value="{DynamicResource TextBrush}" />
                        <Setter Property="Margin" Value="0,0,0,8" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </TextBlock.Style>
    </TextBlock>
    <Grid>
        <Grid.ColumnDefinitions>
            <ColumnDefinition Width="Auto" />
            <ColumnDefinition Width="*" />
            <ColumnDefinition Width="Auto" />
        </Grid.ColumnDefinitions>
${indent(arrowBtn(0, '0,0,8,0', '&#xE76B;', 'Previous', 'PageLeftCommand', true), 8)}
        <ScrollViewer x:Name="${scrollName}" Grid.Column="1" VerticalScrollBarVisibility="Disabled" Focusable="False">
            <ScrollViewer.Style>
                <Style TargetType="ScrollViewer">
                    <Setter Property="HorizontalScrollBarVisibility" Value="Disabled" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                            <Setter Property="HorizontalScrollBarVisibility" Value="Hidden" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </ScrollViewer.Style>
            <ContentControl x:Name="${name}" VerticalAlignment="Top" />
        </ScrollViewer>
${indent(arrowBtn(2, '8,0,0,0', '&#xE76C;', 'Next', 'PageRightCommand', false), 8)}
    </Grid>
</StackPanel>`;
};

// Shared Game Relations host:
// - Shown at the bottom of Overview as one combined horizontal shelf with < / > arrows (hidden if no related games).
// - Also shown as the dedicated "Related" tab (always available when GameRelations is installed) with per-category rows,
//   pulsing skeleton while loading, and "No related games in your library." empty state.
const gameRelationsShelf = (prefix) => {
  const outerScroll = `${prefix}RelatedScroll`;
  return `<Grid>
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Setter Property="Margin" Value="0,20,0,0" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}HasAnyRelated}" Value="Visible" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelOverview}" Value="Visible" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                    <Setter Property="Visibility" Value="Visible" />
                    <Setter Property="Margin" Value="0" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <StackPanel>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <TextBlock Text="Related in Your Library" Style="{DynamicResource HeadingTextBlock}" Margin="0,0,0,8" />
        </Grid>
        <Grid>
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="Auto" />
                <ColumnDefinition Width="*" />
                <ColumnDefinition Width="Auto" />
            </Grid.ColumnDefinitions>
            <Button Grid.Column="0" Margin="0,0,8,0" VerticalAlignment="Center" Width="28" MinWidth="28" Height="110" MinHeight="110" Padding="0" Focusable="False"
                    FontFamily="Segoe MDL2 Assets" FontSize="12" Content="&#xE76B;" ToolTip="Previous"
                    Command="{x:Static ScrollBar.PageLeftCommand}" CommandTarget="{Binding ElementName=${outerScroll}}">
                <Button.Style>
                    <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
                        <Style.Triggers>
                            ${scrollEdgeHideTrigger(outerScroll, true)}
                            <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                                <Setter Property="Visibility" Value="Collapsed" />
                            </DataTrigger>
                        </Style.Triggers>
                    </Style>
                </Button.Style>
            </Button>
            <ScrollViewer x:Name="${outerScroll}" Grid.Column="1" VerticalScrollBarVisibility="Disabled" Focusable="False">
                <ScrollViewer.Style>
                    <Style TargetType="ScrollViewer">
                        <Setter Property="HorizontalScrollBarVisibility" Value="Hidden" />
                        <Style.Triggers>
                            <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                                <Setter Property="HorizontalScrollBarVisibility" Value="Disabled" />
                            </DataTrigger>
                        </Style.Triggers>
                    </Style>
                </ScrollViewer.Style>
                <StackPanel>
                    <StackPanel.Style>
                        <Style TargetType="StackPanel">
                            <Setter Property="Orientation" Value="Horizontal" />
                            <Style.Triggers>
                                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                                    <Setter Property="Orientation" Value="Vertical" />
                                </DataTrigger>
                            </Style.Triggers>
                        </Style>
                    </StackPanel.Style>
${indent(gameRelationsControl(prefix, 'Series', 'GameRelations_SameSeriesControl', 'Same Series'), 20)}
${indent(gameRelationsControl(prefix, 'Similar', 'GameRelations_SimilarGamesControl', 'Similar Games'), 20)}
${indent(gameRelationsControl(prefix, 'Dev', 'GameRelations_SameDeveloperControl', 'Same Developer'), 20)}
${indent(gameRelationsControl(prefix, 'Pub', 'GameRelations_SamePublisherControl', 'Same Publisher'), 20)}
                </StackPanel>
            </ScrollViewer>
            <Button Grid.Column="2" Margin="8,0,0,0" VerticalAlignment="Center" Width="28" MinWidth="28" Height="110" MinHeight="110" Padding="0" Focusable="False"
                    FontFamily="Segoe MDL2 Assets" FontSize="12" Content="&#xE76C;" ToolTip="Next"
                    Command="{x:Static ScrollBar.PageRightCommand}" CommandTarget="{Binding ElementName=${outerScroll}}">
                <Button.Style>
                    <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
                        <Style.Triggers>
                            ${scrollEdgeHideTrigger(outerScroll, false)}
                            <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                                <Setter Property="Visibility" Value="Collapsed" />
                            </DataTrigger>
                        </Style.Triggers>
                    </Style>
                </Button.Style>
            </Button>
        </Grid>
        <!-- Pulsing skeleton while GameRelations hydrates (up to 2.5s), then settles into empty state -->
        <Border x:Name="${prefix}RelatedLoadingSkeleton" Background="{DynamicResource LocalSectionBrush}" CornerRadius="12" Padding="14,14" Margin="0,0,0,10" SnapsToDevicePixels="True">
            <Border.Style>
                <Style TargetType="Border">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasAnyRelated}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <MultiDataTrigger.EnterActions>
                                <BeginStoryboard x:Name="${prefix}RelatedSkeletonTimer">
                                    <Storyboard>
                                        <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:2.5">
                                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                                            <DiscreteObjectKeyFrame KeyTime="0:0:2.5" Value="{x:Static Visibility.Collapsed}" />
                                        </ObjectAnimationUsingKeyFrames>
                                    </Storyboard>
                                </BeginStoryboard>
                            </MultiDataTrigger.EnterActions>
                            <MultiDataTrigger.ExitActions>
                                <RemoveStoryboard BeginStoryboardName="${prefix}RelatedSkeletonTimer" />
                            </MultiDataTrigger.ExitActions>
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Border.Style>
            <Control Template="{DynamicResource LocalNewsSkeletonTemplate}" Foreground="{DynamicResource TextBrush}" Focusable="False" IsTabStop="False" />
        </Border>
        <!-- Empty state when the Related tab is open and no related games exist in the library -->
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasAnyRelated}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}RelatedLoadingSkeleton}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="18,24">
                <TextBlock Text="No related games in your library." FontSize="13" Foreground="{DynamicResource TextBrushDarker}"
                           HorizontalAlignment="Center" TextAlignment="Center" />
            </Border>
        </Grid>
    </StackPanel>
</Grid>`;
};

// Helper: deterministic triggers for Achievements tab (instant visibility on supported library/source, zero late pop-in)
const achievementTabTriggers = () => {
  const paTriggers = [
    ...ACHIEVEMENT_PLUGIN_IDS.map(id => `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="True" />
        <Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${id}" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Visible" />
</MultiDataTrigger>`),
    ...ACHIEVEMENT_SOURCES.map(src => `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="True" />
        <Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="${src}" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Visible" />
</MultiDataTrigger>`),
    `<DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="True">
    <Setter Property="Visibility" Value="Visible" />
</DataTrigger>`,
    ...ACHIEVEMENT_PLUGIN_IDS.map(id => `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="False" />
        <Condition Binding="{PluginStatus Plugin=playnite-successstory-plugin, Status=Installed}" Value="True" />
        <Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${id}" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Visible" />
</MultiDataTrigger>`),
    `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="False" />
        <Condition Binding="{PluginSettings Plugin=SuccessStory, Path=HasData, FallbackValue=False}" Value="True" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Visible" />
</MultiDataTrigger>`,
  ];
  return paTriggers.join('\n');
};

// Helper: deterministic triggers for News & Reviews tab (instant visibility on Steam games when NewsViewer or ReviewViewer is installed)
const newsReviewsTabTriggers = () => `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{PluginStatus Plugin=NewsViewer_15e03ffe-90f6-4e8e-bd4d-94514777481d, Status=Installed}" Value="True" />
        <Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${STEAM_PLUGIN_ID}" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Visible" />
</MultiDataTrigger>
<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{PluginStatus Plugin=NewsViewer_15e03ffe-90f6-4e8e-bd4d-94514777481d, Status=Installed}" Value="True" />
        <Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="Steam" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Visible" />
</MultiDataTrigger>
<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{PluginStatus Plugin=Review_Viewer_ca24e37a-76d9-49bf-89ab-d3cba4a54bd1, Status=Installed}" Value="True" />
        <Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${STEAM_PLUGIN_ID}" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Visible" />
</MultiDataTrigger>
<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{PluginStatus Plugin=Review_Viewer_ca24e37a-76d9-49bf-89ab-d3cba4a54bd1, Status=Installed}" Value="True" />
        <Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="Steam" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Visible" />
</MultiDataTrigger>
<DataTrigger Binding="{PluginSettings Plugin=ReviewViewer, Path=IsControlVisible, FallbackValue=False}" Value="True">
    <Setter Property="Visibility" Value="Visible" />
</DataTrigger>
<DataTrigger Binding="{PluginSettings Plugin=NewsViewer, Path=ReviewsAvailable, FallbackValue=False}" Value="True">
    <Setter Property="Visibility" Value="Visible" />
</DataTrigger>`;

// Full Achievements Tab:
// - Progress header matching sidebar: percentage (left) & unlocked / total (right) above a clean progress bar
// - Below progress bar: Bronze -> Silver -> Gold -> Platinum medal badges (earned - left) as clickable rarity filter toggles on left,
//   plus All / Unlocked / Locked segmented status filter on right (no sorting controls, no "Load More")
// - All achievements loaded in one list with crisp 26x26 rounded icons and no left status dots
const rarityMedalToggle = (prefix, name, templateKey, pathPrefix, tip) => `<ToggleButton x:Name="${prefix}${name}" Style="{DynamicResource LocalRarityBadgeToggleStyle}" ToolTip="${tip}">
    <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
        <Control Template="{DynamicResource ${templateKey}}" Width="14" Height="14" Margin="0,0,6,0" VerticalAlignment="Center" IsHitTestVisible="False" />
        <TextBlock FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource TextBrush}" VerticalAlignment="Center"
                   Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.${pathPrefix}.Unlocked, FallbackValue=0}" />
        <TextBlock Text=" - " FontSize="12" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
        <TextBlock FontSize="12" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center"
                   Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.${pathPrefix}.Locked, FallbackValue=0}" />
    </StackPanel>
</ToggleButton>`;

const rarityFilterTriggers = (prefix) => {
  const tiers = [
    { tier: 'Common', btn: `${prefix}AchFilterBronze` },
    { tier: 'Uncommon', btn: `${prefix}AchFilterSilver` },
    { tier: 'Rare', btn: `${prefix}AchFilterGold` },
    { tier: 'UltraRare', btn: `${prefix}AchFilterPlatinum` },
  ];
  const out = [];
  for (const current of tiers) {
    for (const other of tiers) {
      if (other.btn === current.btn) continue;
      out.push(`<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{Binding (AutomationProperties.HelpText), RelativeSource={RelativeSource Self}}" Value="${current.tier}" />
        <Condition Binding="{Binding IsChecked, ElementName=${current.btn}}" Value="False" />
        <Condition Binding="{Binding IsChecked, ElementName=${other.btn}}" Value="True" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Collapsed" />
</MultiDataTrigger>`);
    }
  }
  return out.join('\n');
};

const minimalisticAchievementsFeedSafe = (prefix) => {
  const statusGrp = `Baylight${prefix}AchStatusFilter`;
  return `<Grid>
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="14,12">
        <StackPanel>
            <!-- Top Filter + Sort + Progress + Medal Badges -->
            <StackPanel Margin="0,0,0,8">
                <DockPanel Margin="0,0,0,10" LastChildFill="True">
                    <!-- Sort by: each choice swaps the list for one of the plugin's own pre-sorted lists. -->
                    <ComboBox x:Name="${prefix}AchSort" DockPanel.Dock="Right" Width="170" Margin="10,0,0,0" VerticalAlignment="Center" SelectedIndex="0" ToolTip="Sort achievements">
                        <ComboBoxItem Content="Newest first" />
                        <ComboBoxItem Content="Oldest first" />
                        <ComboBoxItem Content="Rarest first" />
                        <ComboBoxItem Content="Most common first" />
                    </ComboBox>
                    <!-- All / Unlocked / Locked: top-left corner, on its own row above the progress header -->
                    <Border HorizontalAlignment="Left" VerticalAlignment="Center" Padding="2"
                            Background="{DynamicResource TabControlHeaderBackgroundBrush}" BorderBrush="{DynamicResource LocalGlassRimBrush}"
                            BorderThickness="1" CornerRadius="10" SnapsToDevicePixels="True">
                        <StackPanel Orientation="Horizontal">
                            <RadioButton x:Name="${prefix}AchStatusAll" GroupName="${statusGrp}" IsChecked="True" Content="All" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
                            <RadioButton x:Name="${prefix}AchStatusUnlocked" GroupName="${statusGrp}" Content="Unlocked" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
                            <RadioButton x:Name="${prefix}AchStatusLocked" GroupName="${statusGrp}" Content="Locked" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
                        </StackPanel>
                    </Border>
                </DockPanel>
                <DockPanel Margin="0,0,0,6">
                    <StackPanel DockPanel.Dock="Right" Orientation="Horizontal" VerticalAlignment="Center">
                        <TextBlock FontSize="12.5" FontWeight="SemiBold" Foreground="{DynamicResource TextBrush}"
                                   Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" />
                        <TextBlock FontSize="12.5" Foreground="{DynamicResource TextBrushDarker}" Text=" / " />
                        <TextBlock FontSize="12.5" Foreground="{DynamicResource TextBrushDarker}"
                                   Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementCount, FallbackValue=0}" />
                    </StackPanel>
                    <TextBlock FontSize="12.5" FontWeight="SemiBold" Foreground="{DynamicResource ValueAccentBrush}" VerticalAlignment="Center"
                               Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.ProgressPercentage, StringFormat='{}{0:0}%', FallbackValue=''}" />
                </DockPanel>
                <ProgressBar Height="6" Minimum="0"
                             Maximum="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementCount, FallbackValue=100}"
                             Value="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" />
                <DockPanel Margin="0,10,0,0" LastChildFill="True">
                    <WrapPanel Orientation="Horizontal" HorizontalAlignment="Left" VerticalAlignment="Center">
${indent(rarityMedalToggle(prefix, 'AchFilterBronze', 'LocalMedalBronzeTemplate', 'Common', 'Bronze (Common): Earned - Left (click to filter)'), 24)}
${indent(rarityMedalToggle(prefix, 'AchFilterSilver', 'LocalMedalSilverTemplate', 'Uncommon', 'Silver (Uncommon): Earned - Left (click to filter)'), 24)}
${indent(rarityMedalToggle(prefix, 'AchFilterGold', 'LocalMedalGoldTemplate', 'Rare', 'Gold (Rare): Earned - Left (click to filter)'), 24)}
${indent(rarityMedalToggle(prefix, 'AchFilterPlatinum', 'LocalMedalPlatinumTemplate', 'UltraRare', 'Platinum (Ultra Rare): Earned - Left (click to filter)'), 24)}
                    </WrapPanel>
                </DockPanel>
                <Border Height="1" Background="{DynamicResource WindowPanelSeparatorBrush}" Margin="0,6,0,0" />
            </StackPanel>

            <!-- Holders for the plugin's pre-sorted lists. A plugin binding cannot be a style setter's value, so each list is read through a Tag
                 here and the list's style takes it from the holder for the chosen sort. -->
            <FrameworkElement x:Name="${prefix}AchSrc2" Visibility="Collapsed" Width="0" Height="0" Tag="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementsOldestFirst}" />
            <FrameworkElement x:Name="${prefix}AchSrc3" Visibility="Collapsed" Width="0" Height="0" Tag="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementsRarityAsc}" />
            <FrameworkElement x:Name="${prefix}AchSrc4" Visibility="Collapsed" Width="0" Height="0" Tag="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementsRarityDesc}" />
            <!-- Virtualized, lazy-bound full achievement list:
                 ItemsSource is bound ONLY while the Achievements tab is open (0 work while browsing games on Overview),
                 rows beyond the first 25 stay collapsed until "Show all" (All filter), with async icon decoding (IsAsync=True). -->
            <!-- In-page list, no inner scroller, so the mouse wheel always scrolls the page. Under the "All" filter it starts with 25 rows and
                 then a "Show all" button loads the rest; "Unlocked" and "Locked" list everything. -->
            <ListBox Background="Transparent" BorderThickness="0" Padding="0" Focusable="False" AlternationCount="100000"
                     Tag="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementsNewestFirst}"
                     VirtualizingPanel.IsVirtualizing="False">
                <ListBox.Style>
                    <Style TargetType="ListBox">
                        <Setter Property="ItemsSource" Value="{x:Null}" />
                        <Setter Property="Template">
                            <Setter.Value>
                                <ControlTemplate TargetType="ListBox">
                                    <ItemsPresenter />
                                </ControlTemplate>
                            </Setter.Value>
                        </Setter>
                        <Style.Triggers>
                            <DataTrigger Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True">
                                <Setter Property="ItemsSource" Value="{Binding Tag, RelativeSource={RelativeSource Self}}" />
                            </DataTrigger>
                            <MultiDataTrigger>
                                <MultiDataTrigger.Conditions>
                                    <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True" />
                                    <Condition Binding="{Binding SelectedIndex, ElementName=${prefix}AchSort}" Value="1" />
                                </MultiDataTrigger.Conditions>
                                <Setter Property="ItemsSource" Value="{Binding Tag, ElementName=${prefix}AchSrc2}" />
                            </MultiDataTrigger>
                            <MultiDataTrigger>
                                <MultiDataTrigger.Conditions>
                                    <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True" />
                                    <Condition Binding="{Binding SelectedIndex, ElementName=${prefix}AchSort}" Value="2" />
                                </MultiDataTrigger.Conditions>
                                <Setter Property="ItemsSource" Value="{Binding Tag, ElementName=${prefix}AchSrc3}" />
                            </MultiDataTrigger>
                            <MultiDataTrigger>
                                <MultiDataTrigger.Conditions>
                                    <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True" />
                                    <Condition Binding="{Binding SelectedIndex, ElementName=${prefix}AchSort}" Value="3" />
                                </MultiDataTrigger.Conditions>
                                <Setter Property="ItemsSource" Value="{Binding Tag, ElementName=${prefix}AchSrc4}" />
                            </MultiDataTrigger>
                        </Style.Triggers>
                    </Style>
                </ListBox.Style>
                <ListBox.ItemsPanel>
                    <ItemsPanelTemplate>
                        <StackPanel />
                    </ItemsPanelTemplate>
                </ListBox.ItemsPanel>
                <ListBox.ItemContainerStyle>
                    <Style TargetType="ListBoxItem">
                        <Setter Property="Padding" Value="0" />
                        <Setter Property="Margin" Value="0" />
                        <Setter Property="Focusable" Value="False" />
                        <Setter Property="HorizontalContentAlignment" Value="Stretch" />
                        <Setter Property="AutomationProperties.HelpText" Value="{Binding Rarity}" />
                        <Setter Property="Visibility" Value="Visible" />
                        <Setter Property="Template">
                            <Setter.Value>
                                <ControlTemplate TargetType="ListBoxItem">
                                    <ContentPresenter />
                                </ControlTemplate>
                            </Setter.Value>
                        </Setter>
                        <Style.Triggers>
                            <MultiDataTrigger>
                                <MultiDataTrigger.Conditions>
                                    <Condition Binding="{Binding IsChecked, ElementName=${prefix}AchStatusUnlocked}" Value="True" />
                                    <Condition Binding="{Binding Unlocked}" Value="False" />
                                </MultiDataTrigger.Conditions>
                                <Setter Property="Visibility" Value="Collapsed" />
                            </MultiDataTrigger>
                            <MultiDataTrigger>
                                <MultiDataTrigger.Conditions>
                                    <Condition Binding="{Binding IsChecked, ElementName=${prefix}AchStatusLocked}" Value="True" />
                                    <Condition Binding="{Binding Unlocked}" Value="True" />
                                </MultiDataTrigger.Conditions>
                                <Setter Property="Visibility" Value="Collapsed" />
                            </MultiDataTrigger>
                            <MultiDataTrigger>
                                <MultiDataTrigger.Conditions>
                                    <Condition Binding="{Binding IsChecked, ElementName=${prefix}AchStatusAll}" Value="True" />
                                    <Condition Binding="{Binding Path=(ItemsControl.AlternationIndex), RelativeSource={RelativeSource Self}, Converter={StaticResource MathConverter}, ConverterParameter='x >= 25'}" Value="True" />
                                    <Condition Binding="{Binding IsChecked, ElementName=${prefix}AchShowAll}" Value="False" />
                                </MultiDataTrigger.Conditions>
                                <Setter Property="Visibility" Value="Collapsed" />
                            </MultiDataTrigger>
${indent(rarityFilterTriggers(prefix), 28)}
                        </Style.Triggers>
                    </Style>
                </ListBox.ItemContainerStyle>
                <ListBox.ItemTemplate>
                    <DataTemplate>
                        <Border Padding="2,9" BorderBrush="{DynamicResource WindowPanelSeparatorBrush}" BorderThickness="0,0,0,1">
                            <Grid>
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="Auto" />
                                    <ColumnDefinition Width="*" />
                                    <ColumnDefinition Width="Auto" />
                                </Grid.ColumnDefinitions>
                                <!-- Crisp 36x36 rounded achievement icon (async decoded, glass placeholder underneath, no left status dot) -->
                                <Border Grid.Column="0" Width="36" Height="36" Margin="0,0,12,0" CornerRadius="8" ClipToBounds="True"
                                        Background="{DynamicResource LocalGlassBrush}" VerticalAlignment="Center">
                                    <Image Stretch="UniformToFill" RenderOptions.BitmapScalingMode="Fant">
                                        <Image.Style>
                                            <Style TargetType="Image">
                                                <Setter Property="Source" Value="{Binding LockedIconPath, IsAsync=True}" />
                                                <Setter Property="Opacity" Value="0.48" />
                                                <Style.Triggers>
                                                    <DataTrigger Binding="{Binding LockedIconPath}" Value="">
                                                        <Setter Property="Source" Value="{Binding UnlockedIconPath, IsAsync=True}" />
                                                        <Setter Property="Opacity" Value="0.35" />
                                                    </DataTrigger>
                                                    <DataTrigger Binding="{Binding LockedIconPath}" Value="{x:Null}">
                                                        <Setter Property="Source" Value="{Binding UnlockedIconPath, IsAsync=True}" />
                                                        <Setter Property="Opacity" Value="0.35" />
                                                    </DataTrigger>
                                                    <DataTrigger Binding="{Binding Unlocked}" Value="True">
                                                        <Setter Property="Source" Value="{Binding UnlockedIconPath, IsAsync=True}" />
                                                        <Setter Property="Opacity" Value="1" />
                                                    </DataTrigger>
                                                </Style.Triggers>
                                            </Style>
                                        </Image.Style>
                                    </Image>
                                </Border>
                                <!-- Compact title + muted description -->
                                <StackPanel Grid.Column="1" VerticalAlignment="Center" Margin="0,0,12,0">
                                    <TextBlock Text="{Binding DisplayName}" FontSize="15" FontWeight="SemiBold" TextWrapping="Wrap">
                                        <TextBlock.Style>
                                            <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                                                <Setter Property="Foreground" Value="{DynamicResource TextBrushDarker}" />
                                                <Style.Triggers>
                                                    <DataTrigger Binding="{Binding Unlocked}" Value="True">
                                                        <Setter Property="Foreground" Value="{DynamicResource TextBrush}" />
                                                    </DataTrigger>
                                                </Style.Triggers>
                                            </Style>
                                        </TextBlock.Style>
                                    </TextBlock>
                                    <TextBlock Text="{Binding Description}" FontSize="13.5" Foreground="{DynamicResource TextBrushDarker}"
                                               Opacity="0.85" TextWrapping="Wrap" Margin="0,2,0,0">
                                        <TextBlock.Style>
                                            <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                                                <Style.Triggers>
                                                    <DataTrigger Binding="{Binding Description}" Value="">
                                                        <Setter Property="Visibility" Value="Collapsed" />
                                                    </DataTrigger>
                                                    <DataTrigger Binding="{Binding Description}" Value="{x:Null}">
                                                        <Setter Property="Visibility" Value="Collapsed" />
                                                    </DataTrigger>
                                                </Style.Triggers>
                                            </Style>
                                        </TextBlock.Style>
                                    </TextBlock>
                                </StackPanel>
                                <!-- Compact right-aligned unlock date & rarity percentage -->
                                <StackPanel Grid.Column="2" Orientation="Horizontal" VerticalAlignment="Center">
                                    <TextBlock Text="{Binding DateUnlocked, StringFormat='{}{0:dd MMM yy}', FallbackValue=''}"
                                               FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,12,0" VerticalAlignment="Center">
                                        <TextBlock.Style>
                                            <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                                                <Style.Triggers>
                                                    <DataTrigger Binding="{Binding Unlocked}" Value="False">
                                                        <Setter Property="Visibility" Value="Collapsed" />
                                                    </DataTrigger>
                                                </Style.Triggers>
                                            </Style>
                                        </TextBlock.Style>
                                    </TextBlock>
                                    <TextBlock Text="{Binding RarityText, FallbackValue=''}" FontSize="13" FontWeight="SemiBold"
                                               Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" MinWidth="44" TextAlignment="Right" />
                                </StackPanel>
                            </Grid>
                        </Border>
                    </DataTemplate>
                </ListBox.ItemTemplate>
            </ListBox>
            <!-- One button loads the rest. Its IsChecked is a one-way binding to the current game, so it is reset (and the button is back)
                 every time another game is opened; clicking sets only the current value, the binding stays. -->
            <ToggleButton x:Name="${prefix}AchShowAll" Content="Show all" HorizontalAlignment="Center" MinWidth="180" Height="36" Margin="0,12,0,2"
                          IsChecked="{Binding Game.Id, Mode=OneWay, Converter={StaticResource ObjectEqualityToBoolConverter}, ConverterParameter=reset}">
                <ToggleButton.Style>
                    <Style TargetType="ToggleButton" BasedOn="{StaticResource {x:Type ToggleButton}}">
                        <Setter Property="Visibility" Value="Collapsed" />
                        <Style.Triggers>
                            <MultiDataTrigger>
                                <MultiDataTrigger.Conditions>
                                    <Condition Binding="{Binding IsChecked, ElementName=${prefix}AchStatusAll}" Value="True" />
                                    <Condition Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementCount, Converter={StaticResource MathConverter}, ConverterParameter='x > 25', FallbackValue=False}" Value="True" />
                                </MultiDataTrigger.Conditions>
                                <Setter Property="Visibility" Value="Visible" />
                            </MultiDataTrigger>
                            <Trigger Property="IsChecked" Value="True">
                                <Setter Property="Visibility" Value="Collapsed" />
                            </Trigger>
                        </Style.Triggers>
                    </Style>
                </ToggleButton.Style>
            </ToggleButton>
        </StackPanel>
    </Border>
</Grid>`;
};

// Main column: Baylight macOS segmented control tab strip + 6 tabs:
//   1. Overview       — Unified 480px Media showcase + Description + Notes + Game Relations bottom shelf
//   2. Achievements   — All/Unlocked/Locked + 4-option Sort + Bronze->Platinum medal toggles + first 25 / Show all + empty state
//   3. News & Reviews — ReviewViewer + NewsViewer (full natural height, starts with date, 5s skeleton) + empty state
//   4. DLC & Specs    — CheckDlc owned/not-owned lists + SystemChecker detected hardware & modal trigger
//   5. Notes          — Play Notes inline editor (visible whenever PlayNotes is installed)
//   6. Related        — Game Relations per-category rows with edge-aware < / > arrows, 2.5s skeleton + empty state
const mainTabbedContent = (prefix) => {
  const grp = `Baylight${prefix}Tabs`;
  return `<StackPanel>
    <!-- macOS Liquid Glass Segmented Tab Strip: hides itself when only Overview is visible. -->
    <FrameworkElement x:Name="${prefix}TabAchievementsHost" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
${indent(achievementTabTriggers(), 20)}
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabNewsReviewsHost" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
${indent(newsReviewsTabTriggers(), 20)}
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabDlcSpecsHost" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <DataTrigger Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=False}" Value="True">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                    <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=HasData, FallbackValue=False}" Value="True">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabNotesHost" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <DataTrigger Binding="{PluginStatus Plugin=PlayNotes_4208657d-4f78-42d2-968f-39f24de275e1, Status=Installed}" Value="True">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabRelatedHost" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <DataTrigger Binding="{PluginStatus Plugin=GameRelations_a4c15d63-9ab4-4d96-9a0c-8f9b35d43a1f, Status=Installed}" Value="True">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <Grid x:Name="${prefix}TabStrip" HorizontalAlignment="Stretch" Margin="0,0,0,16" SnapsToDevicePixels="True">
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabAchievementsHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabNewsReviewsHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabDlcSpecsHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabNotesHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabRelatedHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <TabControl x:Name="${prefix}TabControl" Tag="HeaderOnly" HorizontalAlignment="Stretch"
                    Background="Transparent" BorderThickness="0" Padding="0" SelectedIndex="0">
            <TabItem x:Name="${prefix}TabOverview" Header="Info" IsSelected="True" />
            <TabItem x:Name="${prefix}TabAchievements" Header="Achievements" Visibility="{Binding Visibility, ElementName=${prefix}TabAchievementsHost}" />
            <TabItem x:Name="${prefix}TabNewsReviews" Header="News" Visibility="{Binding Visibility, ElementName=${prefix}TabNewsReviewsHost}" />
            <TabItem x:Name="${prefix}TabDlcSpecs" Header="DLC &amp; Specs" Visibility="{Binding Visibility, ElementName=${prefix}TabDlcSpecsHost}" />
            <TabItem x:Name="${prefix}TabNotes" Header="Notes" Visibility="{Binding Visibility, ElementName=${prefix}TabNotesHost}" />
            <TabItem x:Name="${prefix}TabRelated" Header="Related" Visibility="{Binding Visibility, ElementName=${prefix}TabRelatedHost}" />
        </TabControl>
    </Grid>

    <!-- Tracks whether any GameRelations category currently has visible items -->
    <FrameworkElement x:Name="${prefix}HasAnyRelated" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding HasContent, ElementName=GameRelations_SameSeriesControl}" Value="True" />
                            <Condition Binding="{Binding Content.Visibility, ElementName=GameRelations_SameSeriesControl}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding HasContent, ElementName=GameRelations_SimilarGamesControl}" Value="True" />
                            <Condition Binding="{Binding Content.Visibility, ElementName=GameRelations_SimilarGamesControl}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding HasContent, ElementName=GameRelations_SameDeveloperControl}" Value="True" />
                            <Condition Binding="{Binding Content.Visibility, ElementName=GameRelations_SameDeveloperControl}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding HasContent, ElementName=GameRelations_SamePublisherControl}" Value="True" />
                            <Condition Binding="{Binding Content.Visibility, ElementName=GameRelations_SamePublisherControl}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>

    <!-- Tracks whether the dedicated Related tab is active and available -->
    <FrameworkElement x:Name="${prefix}PanelRelatedActive" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabRelated}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabRelatedHost}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>

    <!-- TAB 1: OVERVIEW (Unified 480px Media Carousel above Description + Description + Notes; Game Relations sits right below) -->
    <StackPanel x:Name="${prefix}PanelOverview">
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <DataTrigger Binding="{Binding IsSelected, ElementName=${prefix}TabOverview}" Value="True">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelAchievements}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelNewsReviews}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelDlcSpecs}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelNotes}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
${indent(mediaCarouselAboveDescription(prefix), 8)}
        <StackPanel x:Name="PART_ElemDescription">
${indent(heading('LOCGameDescriptionTitle'), 12)}
            <HtmlTextView x:Name="PART_HtmlDescription" HtmlFontFamily="{DynamicResource FontFamily}" HtmlFontSize="{DynamicResource FontSize}"
                          TextElement.Foreground="{DynamicResource TextBrush}" Tag="{DynamicResource LinkBrush}"
                          HtmlForeground="{Binding Path=(TextElement.Foreground).Color, RelativeSource={RelativeSource Self}}"
                          LinkForeground="{Binding Tag.Color, RelativeSource={RelativeSource Self}}" />
        </StackPanel>
        <StackPanel x:Name="PART_ElemNotes" Margin="0,24,0,0">
${indent(heading('LOCNotesLabel'), 12)}
            <TextBox x:Name="PART_TextNotes" IsReadOnly="True" TextWrapping="Wrap" Style="{DynamicResource BareTextBox}" Foreground="{DynamicResource TextBrush}" />
        </StackPanel>
    </StackPanel>

    <!-- SHARED GAME RELATIONS HOST: horizontal combined shelf under Overview, OR separated per-category rows with < / > arrows in Related tab -->
${indent(gameRelationsShelf(prefix), 4)}

    <!-- TAB 2: ACHIEVEMENTS (Ultra-minimalistic 5 + Load More feed; no title header, no sidebar progress bar) -->
    <StackPanel x:Name="${prefix}PanelAchievements">
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabAchievementsHost}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
${indent(minimalisticAchievementsFeedSafe(prefix), 8)}
        <!-- Legacy SuccessStory fallback (strictly hidden whenever PlayniteAchievements is installed) -->
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="False" />
                                <Condition Binding="{PluginSettings Plugin=SuccessStory, Path=HasData, FallbackValue=False}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="10,8">
                <ContentControl x:Name="SuccessStory_PluginList" MaxHeight="620" />
            </Border>
        </Grid>
        <!-- Pulsing skeleton loader while PlayniteAchievements hydrates (up to 2.5s), then settles into empty state -->
        <Border x:Name="${prefix}AchLoadingSkeleton" Background="{DynamicResource LocalSectionBrush}" CornerRadius="12" Padding="14,12" Margin="0,0,0,10" SnapsToDevicePixels="True">
            <Border.Style>
                <Style TargetType="Border">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True" />
                                <Condition Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="False" />
                                <Condition Binding="{PluginSettings Plugin=SuccessStory, Path=HasData, FallbackValue=False}" Value="False" />
                            </MultiDataTrigger.Conditions>
                            <MultiDataTrigger.EnterActions>
                                <BeginStoryboard x:Name="${prefix}AchSkeletonTimer">
                                    <Storyboard>
                                        <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:2.5">
                                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                                            <DiscreteObjectKeyFrame KeyTime="0:0:2.5" Value="{x:Static Visibility.Collapsed}" />
                                        </ObjectAnimationUsingKeyFrames>
                                    </Storyboard>
                                </BeginStoryboard>
                            </MultiDataTrigger.EnterActions>
                            <MultiDataTrigger.ExitActions>
                                <RemoveStoryboard BeginStoryboardName="${prefix}AchSkeletonTimer" />
                            </MultiDataTrigger.ExitActions>
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Border.Style>
            <Control Template="{DynamicResource LocalAchievementsSkeletonTemplate}" Foreground="{DynamicResource TextBrush}" Focusable="False" IsTabStop="False" />
        </Border>
        <!-- Empty state when a supported-library game has no tracked achievements -->
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Visible" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}AchLoadingSkeleton}" Value="Visible">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                        <DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="True">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                        <DataTrigger Binding="{PluginSettings Plugin=SuccessStory, Path=HasData, FallbackValue=False}" Value="True">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="18,24">
                <TextBlock Text="No achievements tracked for this game." FontSize="13" Foreground="{DynamicResource TextBrushDarker}"
                           HorizontalAlignment="Center" TextAlignment="Center" />
            </Border>
        </Grid>
    </StackPanel>

    <!-- TAB 3: NEWS & REVIEWS (starts directly with date; pulsing skeleton while Steam news/reviews fetch) -->
    <StackPanel x:Name="${prefix}PanelNewsReviews">
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabNewsReviews}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabNewsReviewsHost}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <DataTrigger Binding="{PluginSettings Plugin=ReviewViewer, Path=IsControlVisible, FallbackValue=False}" Value="True">
                            <Setter Property="Visibility" Value="Visible" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}">
                <ContentControl x:Name="ReviewViewer_ReviewsControl" MaxHeight="480" />
            </Border>
        </Grid>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <DataTrigger Binding="{PluginSettings Plugin=NewsViewer, Path=ReviewsAvailable, FallbackValue=False}" Value="True">
                            <Setter Property="Visibility" Value="Visible" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}">
                <ContentControl x:Name="NewsViewer_NewsViewerControl" VerticalAlignment="Top">
                    <ContentControl.Resources>
                        <Style TargetType="ScrollViewer">
                            <Setter Property="VerticalScrollBarVisibility" Value="Disabled" />
                            <Setter Property="HorizontalScrollBarVisibility" Value="Disabled" />
                            <Setter Property="VerticalAlignment" Value="Top" />
                            <Setter Property="Template">
                                <Setter.Value>
                                    <ControlTemplate TargetType="ScrollViewer">
                                        <ContentPresenter Content="{TemplateBinding Content}" VerticalAlignment="Top" />
                                    </ControlTemplate>
                                </Setter.Value>
                            </Setter>
                            <Style.Triggers>
                                <EventTrigger RoutedEvent="FrameworkElement.Loaded">
                                    <BeginStoryboard>
                                        <Storyboard>
                                            <ObjectAnimationUsingKeyFrames xmlns:sys="clr-namespace:System;assembly=mscorlib" Storyboard.TargetProperty="MaxHeight" Duration="0:0:0">
                                                <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static sys:Double.PositiveInfinity}" />
                                            </ObjectAnimationUsingKeyFrames>
                                        </Storyboard>
                                    </BeginStoryboard>
                                </EventTrigger>
                            </Style.Triggers>
                        </Style>
                    </ContentControl.Resources>
                </ContentControl>
            </Border>
        </Grid>
        <Border x:Name="${prefix}NewsLoadingSkeleton" Background="{DynamicResource LocalSectionBrush}" CornerRadius="12" Padding="14,14" Margin="0,0,0,10" SnapsToDevicePixels="True">
            <Border.Style>
                <Style TargetType="Border">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabNewsReviews}" Value="True" />
                                <Condition Binding="{PluginSettings Plugin=ReviewViewer, Path=IsControlVisible, FallbackValue=False}" Value="False" />
                                <Condition Binding="{PluginSettings Plugin=NewsViewer, Path=ReviewsAvailable, FallbackValue=False}" Value="False" />
                            </MultiDataTrigger.Conditions>
                            <MultiDataTrigger.EnterActions>
                                <BeginStoryboard x:Name="${prefix}NewsSkeletonTimer">
                                    <Storyboard>
                                        <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:5">
                                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                                            <DiscreteObjectKeyFrame KeyTime="0:0:5" Value="{x:Static Visibility.Collapsed}" />
                                        </ObjectAnimationUsingKeyFrames>
                                    </Storyboard>
                                </BeginStoryboard>
                            </MultiDataTrigger.EnterActions>
                            <MultiDataTrigger.ExitActions>
                                <RemoveStoryboard BeginStoryboardName="${prefix}NewsSkeletonTimer" />
                            </MultiDataTrigger.ExitActions>
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Border.Style>
            <Control Template="{DynamicResource LocalNewsSkeletonTemplate}" Foreground="{DynamicResource TextBrush}" Focusable="False" IsTabStop="False" />
        </Border>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Visible" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}NewsLoadingSkeleton}" Value="Visible">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                        <DataTrigger Binding="{PluginSettings Plugin=ReviewViewer, Path=IsControlVisible, FallbackValue=False}" Value="True">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                        <DataTrigger Binding="{PluginSettings Plugin=NewsViewer, Path=ReviewsAvailable, FallbackValue=False}" Value="True">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="18,24">
                <TextBlock Text="No Steam news or reviews available for this game." FontSize="13" Foreground="{DynamicResource TextBrushDarker}"
                           HorizontalAlignment="Center" TextAlignment="Center" />
            </Border>
        </Grid>
    </StackPanel>

    <!-- TAB 4: DLC & SPECS -->
    <StackPanel x:Name="${prefix}PanelDlcSpecs">
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabDlcSpecs}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabDlcSpecsHost}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <DataTrigger Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=False}" Value="True">
                            <Setter Property="Visibility" Value="Visible" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}">
                <StackPanel>
                    <TextBlock Text="Downloadable Content" Style="{DynamicResource LocalPluginSectionHeaderStyle}" />
                    <StackPanel Margin="0,0,0,12">
                        <StackPanel.Style>
                            <Style TargetType="StackPanel">
                                <Style.Triggers>
                                    <DataTrigger Binding="{Binding HasContent, ElementName=CheckDlc_PluginListDlcOwned}" Value="False">
                                        <Setter Property="Visibility" Value="Collapsed" />
                                    </DataTrigger>
                                    <DataTrigger Binding="{Binding Visibility, ElementName=CheckDlc_PluginListDlcOwned}" Value="Collapsed">
                                        <Setter Property="Visibility" Value="Collapsed" />
                                    </DataTrigger>
                                    <DataTrigger Binding="{Binding Content.Visibility, ElementName=CheckDlc_PluginListDlcOwned}" Value="Collapsed">
                                        <Setter Property="Visibility" Value="Collapsed" />
                                    </DataTrigger>
                                </Style.Triggers>
                            </Style>
                        </StackPanel.Style>
                        <TextBlock Text="Owned DLC" FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource PositiveRatingBrush}" Margin="0,0,0,6" />
                        <ContentControl x:Name="CheckDlc_PluginListDlcOwned" MaxHeight="260" />
                    </StackPanel>
                    <StackPanel>
                        <StackPanel.Style>
                            <Style TargetType="StackPanel">
                                <Style.Triggers>
                                    <DataTrigger Binding="{Binding HasContent, ElementName=CheckDlc_PluginListDlcNotOwned}" Value="False">
                                        <Setter Property="Visibility" Value="Collapsed" />
                                    </DataTrigger>
                                    <DataTrigger Binding="{Binding Visibility, ElementName=CheckDlc_PluginListDlcNotOwned}" Value="Collapsed">
                                        <Setter Property="Visibility" Value="Collapsed" />
                                    </DataTrigger>
                                    <DataTrigger Binding="{Binding Content.Visibility, ElementName=CheckDlc_PluginListDlcNotOwned}" Value="Collapsed">
                                        <Setter Property="Visibility" Value="Collapsed" />
                                    </DataTrigger>
                                </Style.Triggers>
                            </Style>
                        </StackPanel.Style>
                        <TextBlock Text="Not Owned DLC" FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource MixedRatingBrush}" Margin="0,0,0,6" />
                        <ContentControl x:Name="CheckDlc_PluginListDlcNotOwned" MaxHeight="280" />
                    </StackPanel>
                </StackPanel>
            </Border>
        </Grid>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=HasData, FallbackValue=False}" Value="True">
                            <Setter Property="Visibility" Value="Visible" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}">
                <StackPanel>
                    <DockPanel Margin="0,0,0,10">
                        <Button x:Name="PART_CustomSysCheckerButton" DockPanel.Dock="Right" Content="Full Comparison" Height="28" Padding="12,0" FontSize="12" />
                        <TextBlock Text="System Requirements &amp; Hardware" Style="{DynamicResource LocalPluginSectionHeaderStyle}" Margin="0" VerticalAlignment="Center" />
                    </DockPanel>
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="120" />
                            <ColumnDefinition Width="*" />
                        </Grid.ColumnDefinitions>
                        <Grid.RowDefinitions>
                            <RowDefinition Height="Auto" />
                            <RowDefinition Height="Auto" />
                            <RowDefinition Height="Auto" />
                            <RowDefinition Height="Auto" />
                            <RowDefinition Height="Auto" />
                        </Grid.RowDefinitions>
                        <TextBlock Grid.Row="0" Grid.Column="0" Text="OS" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,10,6" />
                        <TextBlock Grid.Row="0" Grid.Column="1" FontSize="13" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" Margin="0,0,0,6"
                                   Text="{PluginSettings Plugin=SystemChecker, Path=DetectedOs, FallbackValue=''}" />
                        <TextBlock Grid.Row="1" Grid.Column="0" Text="CPU" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,10,6" />
                        <TextBlock Grid.Row="1" Grid.Column="1" FontSize="13" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" Margin="0,0,0,6"
                                   Text="{PluginSettings Plugin=SystemChecker, Path=DetectedCpu, FallbackValue=''}" />
                        <TextBlock Grid.Row="2" Grid.Column="0" Text="GPU" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,10,6" />
                        <TextBlock Grid.Row="2" Grid.Column="1" FontSize="13" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" Margin="0,0,0,6"
                                   Text="{PluginSettings Plugin=SystemChecker, Path=DetectedGpu, FallbackValue=''}" />
                        <TextBlock Grid.Row="3" Grid.Column="0" Text="Memory" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,10,6" />
                        <TextBlock Grid.Row="3" Grid.Column="1" FontSize="13" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" Margin="0,0,0,6"
                                   Text="{PluginSettings Plugin=SystemChecker, Path=DetectedRam, FallbackValue=''}" />
                        <TextBlock Grid.Row="4" Grid.Column="0" Text="Storage Req." FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,10,0" />
                        <TextBlock Grid.Row="4" Grid.Column="1" FontSize="13" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap"
                                   Text="{PluginSettings Plugin=SystemChecker, Path=RecommendedStorage, FallbackValue=''}" />
                    </Grid>
                </StackPanel>
            </Border>
        </Grid>
    </StackPanel>

    <!-- TAB 5: NOTES (simplified Play Notes toolbar: Import, Remove, Add, Save; no reorder clutter, no nested importer tabs) -->
    <StackPanel x:Name="${prefix}PanelNotes">
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabNotes}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabNotesHost}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
        <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="18,16">
            <StackPanel>
                <ContentControl x:Name="PlayNotes_NotesViewerControl">
                    <ContentControl.Resources>
                        <!-- Remove stray horizontal separators inside PlayNotes' toolbar and importer. -->
                        <Style TargetType="Separator">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </Style>
                        <!-- Strip the redundant single-tab chrome around PlayNotes' Steam Guide Importer (unnamed TabControl) while keeping NotesTabControl intact. -->
                        <Style TargetType="TabControl" BasedOn="{StaticResource {x:Type TabControl}}">
                            <Style.Triggers>
                                <Trigger Property="Name" Value="">
                                    <Setter Property="Template">
                                        <Setter.Value>
                                            <ControlTemplate TargetType="TabControl">
                                                <Border Background="{DynamicResource LocalGlassTintBrush}" BorderBrush="{DynamicResource LocalGlassRimBrush}"
                                                        BorderThickness="1" CornerRadius="10" Padding="12,10" SnapsToDevicePixels="True">
                                                    <ContentPresenter ContentSource="SelectedContent" />
                                                </Border>
                                            </ControlTemplate>
                                        </Setter.Value>
                                    </Setter>
                                </Trigger>
                            </Style.Triggers>
                        </Style>
                        <Style TargetType="CheckBox" BasedOn="{StaticResource {x:Type CheckBox}}">
                            <Setter Property="FontSize" Value="12" />
                            <Setter Property="Foreground" Value="{DynamicResource TextBrushDarker}" />
                        </Style>
                        <!-- Simplify PlayNotes toolbar: hide reorder arrows (< / >), turn Import into a clean labeled pill, and make Add / Remove / Save / Edit 32x32 glass buttons (easy to hit). -->
                        <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
                            <Setter Property="Height" Value="32" />
                            <Setter Property="MinHeight" Value="32" />
                            <Setter Property="MinWidth" Value="32" />
                            <Setter Property="Margin" Value="0,0,0,2" />
                            <Setter Property="Padding" Value="14,0" />
                            <Setter Property="FontSize" Value="13" />
                            <Style.Triggers>
                                <Trigger Property="Content" Value="&#xE00E;">
                                    <Setter Property="Visibility" Value="Collapsed" />
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE00F;">
                                    <Setter Property="Visibility" Value="Collapsed" />
                                </Trigger>
                                <Trigger Property="Content" Value="&#xEC7A;">
                                    <Setter Property="ToolTip" Value="Import Steam Guide" />
                                    <Setter Property="FontFamily" Value="{DynamicResource FontFamily}" />
                                    <Setter Property="Padding" Value="10,0" />
                                    <Setter Property="ContentTemplate">
                                        <Setter.Value>
                                            <DataTemplate>
                                                <TextBlock Text="Import" FontFamily="{DynamicResource FontFamily}" FontSize="13" VerticalAlignment="Center" />
                                            </DataTemplate>
                                        </Setter.Value>
                                    </Setter>
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE109;">
                                    <Setter Property="Width" Value="32" />
                                    <Setter Property="Padding" Value="0" />
                                    <Setter Property="ToolTip" Value="Add Note" />
                                    <Setter Property="ContentTemplate">
                                        <Setter.Value>
                                            <DataTemplate>
                                                <ContentControl Width="15" Height="15" Focusable="False" IsHitTestVisible="False"
                                                                Content="{DynamicResource IconAdd}" ContentTemplate="{DynamicResource IconTemplate}"
                                                                Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
                                            </DataTemplate>
                                        </Setter.Value>
                                    </Setter>
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE107;">
                                    <Setter Property="Width" Value="32" />
                                    <Setter Property="Padding" Value="0" />
                                    <Setter Property="ToolTip" Value="Remove Note" />
                                    <Setter Property="ContentTemplate">
                                        <Setter.Value>
                                            <DataTemplate>
                                                <ContentControl Width="15" Height="15" Focusable="False" IsHitTestVisible="False"
                                                                Content="{DynamicResource IconRemove}" ContentTemplate="{DynamicResource IconTemplate}"
                                                                Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
                                            </DataTemplate>
                                        </Setter.Value>
                                    </Setter>
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE105;">
                                    <Setter Property="Width" Value="32" />
                                    <Setter Property="Padding" Value="0" />
                                    <Setter Property="FontSize" Value="15" />
                                    <Setter Property="ToolTip" Value="Save Notes" />
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE104;">
                                    <Setter Property="Width" Value="32" />
                                    <Setter Property="Padding" Value="0" />
                                    <Setter Property="ToolTip" Value="Edit Note" />
                                    <Setter Property="ContentTemplate">
                                        <Setter.Value>
                                            <DataTemplate>
                                                <ContentControl Width="15" Height="15" Focusable="False" IsHitTestVisible="False"
                                                                Content="{DynamicResource IconEdit}" ContentTemplate="{DynamicResource IconTemplate}"
                                                                Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />
                                            </DataTemplate>
                                        </Setter.Value>
                                    </Setter>
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE011;">
                                    <Setter Property="Height" Value="28" />
                                    <Setter Property="MinHeight" Value="28" />
                                    <Setter Property="MinWidth" Value="72" />
                                    <Setter Property="MaxWidth" Value="120" />
                                    <Setter Property="HorizontalAlignment" Value="Center" />
                                    <Setter Property="FontSize" Value="11" />
                                    <Setter Property="ToolTip" Value="Expand Note" />
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE010;">
                                    <Setter Property="Height" Value="28" />
                                    <Setter Property="MinHeight" Value="28" />
                                    <Setter Property="MinWidth" Value="72" />
                                    <Setter Property="MaxWidth" Value="120" />
                                    <Setter Property="HorizontalAlignment" Value="Center" />
                                    <Setter Property="FontSize" Value="11" />
                                    <Setter Property="ToolTip" Value="Collapse Note" />
                                </Trigger>
                            </Style.Triggers>
                        </Style>
                        <!-- Editor fields: comfortable text, and the multi-line Note box gets a real writing area instead of one line. -->
                        <Style TargetType="TextBox" BasedOn="{StaticResource {x:Type TextBox}}">
                            <Setter Property="FontSize" Value="13.5" />
                            <Style.Triggers>
                                <Trigger Property="AcceptsReturn" Value="True">
                                    <Setter Property="MinHeight" Value="180" />
                                    <Setter Property="Padding" Value="12,10" />
                                    <Setter Property="VerticalContentAlignment" Value="Top" />
                                    <Setter Property="TextWrapping" Value="Wrap" />
                                </Trigger>
                            </Style.Triggers>
                        </Style>
                    </ContentControl.Resources>
                </ContentControl>
                <TextBlock Text="No notes yet — click + to add a note or Import for a Steam guide." FontSize="12"
                           Foreground="{DynamicResource TextBrushDarker}" Margin="0,12,0,2">
                    <TextBlock.Style>
                        <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                            <Setter Property="Visibility" Value="Visible" />
                            <Style.Triggers>
                                <DataTrigger Binding="{PluginSettings Plugin=PlayNotes, Path=IsControlVisible, FallbackValue=False}" Value="True">
                                    <Setter Property="Visibility" Value="Collapsed" />
                                </DataTrigger>
                            </Style.Triggers>
                        </Style>
                    </TextBlock.Style>
                </TextBlock>
            </StackPanel>
        </Border>
    </StackPanel>
</StackPanel>`;
};

const hideWhenEmpty = hideWhenNoGame('StackPanel');

const empty = `<Grid Height="{Binding ViewportHeight, ElementName=PART_ScrollViewHost}" VerticalAlignment="Top"><Grid.Style><Style TargetType="Grid"><Setter Property="Visibility" Value="Collapsed"/><Style.Triggers><DataTrigger Binding="{Binding Game, FallbackValue={x:Null}}" Value="{x:Null}"><Setter Property="Visibility" Value="Visible"/></DataTrigger></Style.Triggers></Style></Grid.Style>
    <StackPanel VerticalAlignment="Center" HorizontalAlignment="Center" Margin="24">
        <Control Template="{DynamicResource LocalEmptyDockTemplate}" HorizontalAlignment="Center" Focusable="False" IsTabStop="False" IsHitTestVisible="False" />
        <TextBlock x:Name="EmptyCaption" Text="{DynamicResource LOCErrorNoGameSelected}" Margin="0,20,0,0" TextAlignment="Center" TextWrapping="Wrap"
                   FontFamily="{DynamicResource HeadingFontFamily}" FontWeight="SemiBold" FontSize="{DynamicResource FontSizeLarger}" Foreground="{DynamicResource TextBrush}" />
    </StackPanel>
</Grid>`;

const ns = `xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
                    xmlns:sys="clr-namespace:System;assembly=mscorlib"`;
const columns = `<Grid.ColumnDefinitions>
    <ColumnDefinition Width="*" />
    <ColumnDefinition Width="24" />
    <ColumnDefinition Width="Auto" />
</Grid.ColumnDefinitions>`;

const details = `<!--
    Baylight 27: game page, details view. Generated by art/gen-overviews.mjs; edit the generator, not this file.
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
${indent(hero, 28)}
                            <StackPanel Margin="28,0,28,28">
${indent(hideWhenEmpty, 32)}
${indent(bannerSpacer('x * 214 / 300', 28, 'DetailsBannerSpacer'), 32)}
                                <StackPanel x:Name="DetailsHeroHeaderStack">
${indent(playersPill('Details'), 36)}
                                    <DockPanel>
${indent(actions(' Margin="16,0,0,0" DockPanel.Dock="Right" VerticalAlignment="Center"'), 40)}
${indent(titleBody('Details', '30', 64, 136), 40)}
                                    </DockPanel>
                                </StackPanel>
                                <Grid Margin="0,24,0,0">
${indent(columns, 36)}
${indent(mainTabbedContent('Details'), 36)}
${indent(pane('Details', 'GameDetailsPaneWidth'), 36)}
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

const closeTemplate = `<ControlTemplate TargetType="{x:Type Button}">
    <Grid Background="Transparent" SnapsToDevicePixels="True" RenderTransformOrigin="0.5,0.5">
        <Grid.RenderTransform>
            <ScaleTransform x:Name="CloseLift" />
        </Grid.RenderTransform>
        <Border Background="{DynamicResource ButtonBackgroundBrush}" BorderBrush="{DynamicResource NormalBorderBrush}" BorderThickness="1" CornerRadius="{DynamicResource CornerRadiusFull}" IsHitTestVisible="False" />
        <Border x:Name="HoverPlate" Background="{DynamicResource DangerBrush}" CornerRadius="{DynamicResource CornerRadiusFull}" Opacity="0" IsHitTestVisible="False" />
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
                    <DoubleAnimation Storyboard.TargetName="CloseLift" Storyboard.TargetProperty="ScaleX" To="1.06" Duration="0:0:0.24">
                        <DoubleAnimation.EasingFunction><BackEase EasingMode="EaseOut" Amplitude="0.3" /></DoubleAnimation.EasingFunction>
                    </DoubleAnimation>
                    <DoubleAnimation Storyboard.TargetName="CloseLift" Storyboard.TargetProperty="ScaleY" To="1.06" Duration="0:0:0.24">
                        <DoubleAnimation.EasingFunction><BackEase EasingMode="EaseOut" Amplitude="0.3" /></DoubleAnimation.EasingFunction>
                    </DoubleAnimation>
                </Storyboard></BeginStoryboard>
            </Trigger.EnterActions>
            <Trigger.ExitActions>
                <BeginStoryboard x:Name="CloseHoverOut"><Storyboard>
                    <DoubleAnimation FillBehavior="Stop" Storyboard.TargetName="HoverPlate" Storyboard.TargetProperty="Opacity" To="0" Duration="0:0:0.16" />
                    <DoubleAnimation FillBehavior="Stop" Storyboard.TargetName="CloseLift" Storyboard.TargetProperty="ScaleX" To="1" Duration="0:0:0.16" />
                    <DoubleAnimation FillBehavior="Stop" Storyboard.TargetName="CloseLift" Storyboard.TargetProperty="ScaleY" To="1" Duration="0:0:0.16" />
                </Storyboard></BeginStoryboard>
            </Trigger.ExitActions>
        </Trigger>
        <Trigger Property="IsPressed" Value="True">
            <Setter TargetName="HoverPlate" Property="Opacity" Value="0.8" />
        </Trigger>
    </ControlTemplate.Triggers>
</ControlTemplate>`;

const gridTitle = `<StackPanel x:Name="GridHeroHeaderStack" Panel.ZIndex="2">
${indent(playersPill('Grid'), 4)}
    <DockPanel>
${indent(inlineCloseButton(), 8)}
${indent(titleBody('Grid', '24', 52, 96), 8)}
    </DockPanel>
</StackPanel>`;

const grid = `<!--
    Baylight 27: grid side panel. Generated by art/gen-overviews.mjs; edit the generator, not this file.
    Structure: Playnite Default 10.60.
-->
<ResourceDictionary ${ns}>
    <Style TargetType="GridViewGameOverview">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="GridViewGameOverview">
                    <Border BorderBrush="{DynamicResource LocalShadeBrush}">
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
                                <Grid x:Name="PageRoot" UseLayoutRounding="True">
${indent(pageRootStyle(), 36)}
${indent(hero, 36)}
                                    <StackPanel Panel.ZIndex="2" Margin="22,0,22,24">
${indent(hideWhenEmpty, 40)}
${indent(bannerSpacer('x * 188 / 300', 22, 'GridBannerSpacer'), 40)}
                                        <StackPanel Panel.ZIndex="2">
${indent(gridTitle, 44)}
${indent(actions(' Margin="0,16,0,0"'), 44)}
                                        </StackPanel>
                                        <Grid Margin="0,24,0,0">
${indent(columns, 44)}
${indent(mainTabbedContent('Grid'), 44)}
${indent(pane('Grid', 'GridDetailsPaneWidth'), 44)}
                                        </Grid>
                                    </StackPanel>
${indent(empty, 36)}
                                </Grid>
                            </ScrollViewer>
${indent(sidePanelCloseButton({ template: closeTemplate, comment: '<!-- Close: a 28x28 glass circle with the xmark; the danger red (the red traffic light) fades in on hover. -->' }), 28)}
                        </Grid>
                    </Border>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>
</ResourceDictionary>
`;

writeOverviews(out, details, grid);

// ThemeModifier "Details position" = Center / Stretch lays the metadata out as 3 / 2 / 1 columns of wrapped rows with a 24px gap between columns
// (the shared breakpoints script writes that). Each row carries its own section fill, so the gaps were bare page and a shorter column ended in a
// ragged edge. Here the viewport gets one continuous card behind the rows, and a hairline sits in the middle of every gap.
const metaColumns = (p) => {
  const modes = (extra) => ['Center', 'Stretch'].map((m) => `<MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Tag, ElementName=${p}MetadataColumn}" Value="${m}" />${extra}
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>`).join('\n                        ');
  const width = (expr) => `
                                <Condition Binding="{Binding ActualWidth, ElementName=${p}MetadataViewport, Converter={StaticResource MathConverter}, ConverterParameter='${expr}'}" Value="True" />`;
  const cols = (n) => {
    const defs = Array.from({ length: n }, (_, i) => `<ColumnDefinition Width="*" />${i < n - 1 ? '<ColumnDefinition Width="24" />' : ''}`).join('');
    const bars = Array.from({ length: n - 1 }, (_, i) => `<Rectangle Grid.Column="${i * 2 + 1}" Width="1" HorizontalAlignment="Center" Fill="{DynamicResource WindowPanelSeparatorBrush}" />`).join('\n                ');
    return { defs, bars };
  };
  const three = cols(3), two = cols(2);
  const back = `<Border x:Name="${p}MetaCardBack" Background="{DynamicResource LocalSectionBrush}" IsHitTestVisible="False">
                        <Border.Style>
                            <Style TargetType="Border">
                                <Setter Property="Visibility" Value="Collapsed" />
                                <Style.Triggers>
                                    <DataTrigger Binding="{Binding Tag, ElementName=${p}MetadataColumn}" Value="Center"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
                                    <DataTrigger Binding="{Binding Tag, ElementName=${p}MetadataColumn}" Value="Stretch"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
                                </Style.Triggers>
                            </Style>
                        </Border.Style>
                    </Border>
`;
  const lines = `
                    <Grid x:Name="${p}MetaDividers3" IsHitTestVisible="False" Margin="0,10,0,10">
                        <Grid.ColumnDefinitions>${three.defs}</Grid.ColumnDefinitions>
                        ${three.bars}
                        <Grid.Style>
                            <Style TargetType="Grid">
                                <Setter Property="Visibility" Value="Collapsed" />
                                <Style.Triggers>
                        ${modes(width('x >= 900'))}
                                </Style.Triggers>
                            </Style>
                        </Grid.Style>
                    </Grid>
                    <Grid x:Name="${p}MetaDividers2" IsHitTestVisible="False" Margin="0,10,0,10">
                        <Grid.ColumnDefinitions>${two.defs}</Grid.ColumnDefinitions>
                        ${two.bars}
                        <Grid.Style>
                            <Style TargetType="Grid">
                                <Setter Property="Visibility" Value="Collapsed" />
                                <Style.Triggers>
                        ${modes(width('x &gt;= 560 &amp;&amp; x &lt; 900'))}
                                </Style.Triggers>
                            </Style>
                        </Grid.Style>
                    </Grid>
`;
  return { back, lines };
};
for (const [file, p] of [['DetailsViewGameOverview.xaml', 'Details'], ['GridViewGameOverview.xaml', 'Grid']]) {
  const f = path.join(out, 'Views', file);
  let x = fs.readFileSync(f, 'utf8');
  const crlf = x.includes('\r\n');
  x = x.replace(/\r\n/g, '\n');
  const { back, lines } = metaColumns(p);
  const open = new RegExp(`<Grid x:Name="${p}MetadataViewport">\\s*<Grid\\.Clip>.*?</Grid\\.Clip>\\n`, 's');
  const m = open.exec(x);
  if (!m) throw new Error(`${p}MetadataViewport not found`);
  x = x.slice(0, m.index + m[0].length) + '                    ' + back + x.slice(m.index + m[0].length);
  const g = x.indexOf(`<WrapPanel x:Name="${p}MetadataGroups"`);
  const cap = x.indexOf('<Border Height="12" Margin="0" CornerRadius="0,0,12,12"', g);
  if (g < 0 || cap < 0) throw new Error(`${p} metadata cap not found`);
  const close = x.lastIndexOf('</Grid>', cap);
  x = x.slice(0, close) + lines + '                ' + x.slice(close);
  fs.writeFileSync(f, crlf ? x.replace(/\n/g, '\r\n') : x);
}
