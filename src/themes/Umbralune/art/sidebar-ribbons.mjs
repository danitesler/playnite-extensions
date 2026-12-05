// Umbralune sidebar ribbons: shared by build-overviews.mjs and by a direct pass over the written views.
import { indent } from '../../../../scripts/overview-generator.mjs';

export function ribbonBreak(label) {
  return `<Grid Height="22" Margin="0,0,0,7" IsHitTestVisible="False">
    <Border Background="{DynamicResource HeaderBandBrush}" BorderBrush="{DynamicResource FrameBrush}" BorderThickness="0,1">
        <Border.OpacityMask>
            <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                <GradientStop Color="#00000000" Offset="0" />
                <GradientStop Color="#FF000000" Offset="0.16" />
                <GradientStop Color="#FF000000" Offset="0.84" />
                <GradientStop Color="#00000000" Offset="1" />
            </LinearGradientBrush>
        </Border.OpacityMask>
    </Border>
    <Control Template="{DynamicResource LocalRuneBandTemplate}" Foreground="{DynamicResource LaunchingIndicatorBrush}" Opacity="0.34" />
    <StackPanel Orientation="Horizontal" HorizontalAlignment="Center" VerticalAlignment="Center">
        <Polygon Width="5" Height="5" VerticalAlignment="Center" Margin="0,0,7,0" Points="2.5,0 5,2.5 2.5,5 0,2.5" Fill="{DynamicResource GiltDimBrush}" />
        <TextBlock Text="${label}" FontFamily="{DynamicResource HeadingFontFamily}" FontSize="12.5" FontWeight="Bold"
                   Foreground="{DynamicResource HeaderBandForegroundBrush}" VerticalAlignment="Center" />
        <Polygon Width="5" Height="5" VerticalAlignment="Center" Margin="7,0,0,0" Points="2.5,0 5,2.5 2.5,5 0,2.5" Fill="{DynamicResource GiltDimBrush}" />
    </StackPanel>
</Grid>`;
}

// Plugin sections in the sidebar (Achievements, GameActivity) wear the same ribbon as PLAY RECORD / SCORES, with their
// "open" button on the right end of it, and no rule closes a section.
const SECTION_HEADER = /<DockPanel LastChildFill="True" Margin="0,0,0,8">\s*(<(ContentControl|Button) x:Name="(?:PlayniteAchievements_AchievementButton|PART_CustomGameActivityButton)"[\s\S]*?<\/\2>)\s*<TextBlock Text="(Achievements|GameActivity)"[^>]*\/>\s*<\/DockPanel>/g;
const SECTION_LABEL = { Achievements: 'ACHIEVEMENTS', GameActivity: 'GAME ACTIVITY' };
const SECTION_RULE = /<Border BorderBrush="\{DynamicResource WindowPanelSeparatorBrush\}" BorderThickness="0,1,0,0" Margin="0,12,0,0" IsHitTestVisible="False" \/>\s*/g;

export function ribbonSections(xaml) {
  return xaml
    .replace(SECTION_HEADER, (all, button, kind, name) => {
      const btn = button
        .replace('DockPanel.Dock="Right"', 'HorizontalAlignment="Right" Panel.ZIndex="2"')
        .replace('Margin="8,-5,0,-5"', 'Margin="0,-3,4,-3"')
        .replaceAll('TextBrushDarker', 'HeaderBandForegroundBrush');
      const band = ribbonBreak(SECTION_LABEL[name]).replace('<Grid Height="22" Margin="0,0,0,7" IsHitTestVisible="False">', '<Grid IsHitTestVisible="False">');
      return `<Grid Height="22" Margin="0,0,0,7">\n${indent(band, 4)}\n${indent(btn, 4)}\n</Grid>`;
    })
    .replace(SECTION_RULE, '');
}
