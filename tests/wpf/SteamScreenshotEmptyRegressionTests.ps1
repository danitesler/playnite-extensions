# Run with pwsh -STA -File tests/wpf/SteamScreenshotEmptyRegressionTests.ps1 [-Keys a,b]
# The Steam screenshots loading placeholder must be exactly as tall as the loaded media, so the page does not jump when it hides:
#   599 when the column is wide, 16:9 + 119 (hero + 8px gap + 111px thumbnail row) when it is narrow. Checked for every theme and both views.
#   - Template mode: the real SteamScreenshotsSkeletonTemplate is rendered at 640 and 1100 wide and measured.
#   - Inline mode (Notify Border): the Border keeps the 599 formula, no margin, and splits into a hero row,
#     an 8px gap and a 111px thumbnail row.
#   - Both: the loader carries no outer margin (the plugin control it shares a cell with has none).
param([string[]]$Keys = @())
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
if ([Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') { throw 'Run with pwsh -STA.' }
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$mathDll = Join-Path $env:LOCALAPPDATA 'Playnite\MathConverter.dll'
$canMeasure = Test-Path $mathDll
if ($canMeasure) { [Reflection.Assembly]::LoadFrom($mathDll) | Out-Null }
$themes = (Get-Content "$root/src/extensions.json" -Raw | ConvertFrom-Json).extensions | Where-Object kind -eq 'theme'
$Keys = @($Keys | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
if ($Keys.Count) { $themes = $themes | Where-Object key -in $Keys }
$failures = [Collections.Generic.List[string]]::new()
$checked = 0
$tagRx = [regex]'(?s)<(?:Control|Border)\b(?:[^>"]|"[^"]*")*>'

foreach ($theme in $themes) {
    $skeleton = $null
    foreach ($view in 'Details', 'Grid') {
        $path = "$root/$($theme.dir)/src/Views/${view}ViewGameOverview.xaml"
        if (-not (Test-Path $path)) { continue }
        $raw = [IO.File]::ReadAllText($path)
        $stage = $raw.IndexOf('x:Name="SteamScreenshots_SteamScreenshotsViewControl"')
        if ($stage -lt 0) { continue }
        $checked++
        $after = $raw.IndexOf('</ContentControl>', $stage)
        $next = [regex]::Match($raw.Substring($after), 'x:Name="\w*MediaPane(?:Trailer|Store|Captures)"')
        $region = if ($next.Success) { $raw.Substring($after, $next.Index) } else { $raw.Substring($after) }
        $loader = $null
        foreach ($m in $tagRx.Matches($region)) {
            if ($m.Value -match 'SteamScreenshotsSkeletonTemplate|NotifyOnTargetUpdated=True') {
                $margin = [regex]::Match($m.Value, '\sMargin="([^"]*)"')
                if ($margin.Success -and $margin.Groups[1].Value -notmatch '^0(,0)*$') {
                    $failures.Add("$($theme.key) ${view}: loader has outer margin '$($margin.Groups[1].Value)' (page jumps by that much when it hides)")
                }
                if ($m.Value -match 'NotifyOnTargetUpdated=True' -and $m.Value.StartsWith('<Border')) { $loader = $m }
            }
        }
        if ($region -match 'SteamScreenshotsSkeletonTemplate') { $skeleton = $true }
        # A Border that only hosts the skeleton template (Coldseat) is template mode: the template is measured below.
        if ($loader) {
            $at = $region.IndexOf($loader.Value)
            $closeAt = $region.IndexOf('</Border>', $at)
            if ($closeAt -gt $at -and $region.Substring($at, $closeAt - $at) -match 'SteamScreenshotsSkeletonTemplate') { $loader = $null }
        }
        if ($loader) {
            $heightOk = $loader.Value -match '\(x \* 9 / 16 > 480\) \? 599 : \(x \* 9 / 16 \+ 119\)'
            if (-not $heightOk) { $failures.Add("$($theme.key) ${view}: inline loader Height is not the 599 / +119 formula") }
            $start = $region.IndexOf($loader.Value)
            $body = $region.Substring($start, [math]::Min(40000, $region.Length - $start))
            if ($body -notmatch '<RowDefinition Height="111"\s*/>') { $failures.Add("$($theme.key) ${view}: inline loader has no 111px thumbnail row") }
            if ($body -notmatch '<RowDefinition Height="8"\s*/>') { $failures.Add("$($theme.key) ${view}: inline loader has no 8px gap before the thumbnail row") }
        }
    }
    if ($skeleton -and $canMeasure) {
        $tpl = $null
        foreach ($f in Get-ChildItem "$root/$($theme.dir)/src" -Recurse -Filter *.xaml) {
            $s = [IO.File]::ReadAllText($f.FullName)
            $a = $s.IndexOf('x:Key="SteamScreenshotsSkeletonTemplate"')
            if ($a -lt 0) { continue }
            $i = $s.LastIndexOf('<ControlTemplate', $a)
            $j = $s.IndexOf('</ControlTemplate>', $a) + 18
            $tpl = $s.Substring($i, $j - $i)
            break
        }
        if (-not $tpl) { $failures.Add("$($theme.key): view uses SteamScreenshotsSkeletonTemplate but no theme file defines it"); continue }
        $stubs = ([regex]::Matches($tpl, '\{StaticResource (\w+)\}') | ForEach-Object { $_.Groups[1].Value } | Where-Object { $_ -ne 'MathConverter' } | Sort-Object -Unique | ForEach-Object {
            if ($_ -like '*Template') { "<ControlTemplate x:Key=`"$_`" TargetType=`"Control`"><Border /></ControlTemplate>" } else { "<SolidColorBrush x:Key=`"$_`" Color=`"#808080`" />" }
        }) -join "`n"
        foreach ($case in @(@(640, 479), @(1100, 599))) {
            $xaml = @"
<Grid xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:math="clr-namespace:HexInnovation;assembly=MathConverter" Width="$($case[0])">
  <Grid.Resources>
    <math:MathConverter x:Key="MathConverter" />
    $stubs
    $tpl
  </Grid.Resources>
  <Control Template="{StaticResource SteamScreenshotsSkeletonTemplate}" Focusable="False" />
</Grid>
"@
            try {
                $g = [Windows.Markup.XamlReader]::Parse($xaml)
                $g.Measure([Windows.Size]::new($case[0], 3000))
                $g.Arrange([Windows.Rect]::new(0, 0, $case[0], $g.DesiredSize.Height))
                $g.UpdateLayout()
                if ([math]::Abs($g.ActualHeight - $case[1]) -gt 1) {
                    $failures.Add("$($theme.key): skeleton template is $([math]::Round($g.ActualHeight, 1))px at width $($case[0]), expected $($case[1])")
                }
            } catch {
                $failures.Add("$($theme.key): skeleton template did not render at width $($case[0]): $($_.Exception.Message)")
            }
        }
    }
}

if ($failures.Count) {
    $failures | ForEach-Object { Write-Host "FAIL $_" }
    throw "$($failures.Count) steam screenshot loader failure(s) in $checked view(s)."
}
Write-Host "steam screenshot loaders: $checked view(s) match the height contract"
