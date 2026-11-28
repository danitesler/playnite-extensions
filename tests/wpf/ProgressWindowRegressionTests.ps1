# Playnite's progress window ("Exiting Playnite...", library import, metadata download; AutomationId WindowProgress) is a
# WindowBase with ShowTitle=False whose content is a Grid with Margin="10,-20,10,5": a text row (TextBlock Margin 0,10,0,5)
# and a 25px ProgressBar row. The -20 was written for the stock 30px title, so under a taller theme band the status text
# starts inside the band (clipped or printed over it). Each theme's StandardWindowStyle lifts the body 20px for
# WindowProgress; this renders that window with every theme's real template and fails when the text top is not clear of the
# title band (WindowChrome CaptionHeight) or the progress bar leaves the window.
# Needs Playnite installed (x86 assemblies) and build drops (build-theme.ps1 -NoDeploy). Relaunches itself under 32-bit
# Windows PowerShell:
#   pwsh -STA -File tests/wpf/ProgressWindowRegressionTests.ps1 [-Keys neonrust,ace]
param([string]$PlaynitePath = (Join-Path $env:LOCALAPPDATA 'Playnite'), [string[]]$Keys = @())
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$wow = Join-Path $env:WINDIR 'SysWOW64\WindowsPowerShell\v1.0\powershell.exe'
if ($PSVersionTable.PSEdition -ne 'Desktop' -or [Environment]::Is64BitProcess) {
    $relay = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-STA', '-File', $PSCommandPath, '-PlaynitePath', $PlaynitePath)
    if ($Keys.Count) { $relay += @('-Keys', ($Keys -join ',')) }
    & $wow @relay
    exit $LASTEXITCODE
}
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Xaml
[Reflection.Assembly]::LoadFrom((Join-Path $PlaynitePath 'MathConverter.dll')) | Out-Null
foreach ($name in 'Playnite.SDK.dll', 'Playnite.dll', 'Playnite.DesktopApp.exe') {
    [Reflection.Assembly]::LoadFrom((Join-Path $PlaynitePath $name)) | Out-Null
}
$app = [Windows.Application]::new()
$app.ShutdownMode = 'OnExplicitShutdown'

$globals = @'
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:math="clr-namespace:HexInnovation;assembly=MathConverter" xmlns:pc="clr-namespace:Playnite.Converters;assembly=Playnite">
  <pc:ObjectToStringConverter x:Key="ObjectToStringConverter" />
  <pc:StringToUpperCaseConverter x:Key="StringToUpperCaseConverter" />
  <math:MathConverter x:Key="MathConverter" />
  <BooleanToVisibilityConverter x:Key="BooleanToVisibilityConverter" />
  <FontFamily x:Key="FontIcoFont">Segoe MDL2 Assets</FontFamily>
  <Style x:Key="SimpleButton" TargetType="Button" />
</ResourceDictionary>
'@

function Read-ThemeXaml([string]$path, [string]$drop, [string]$src) {
    $text = [IO.File]::ReadAllText($path)
    $dropUri = $drop.Replace('\', '/')
    $text = [regex]::Replace($text, "\{ThemeFile\s+'([^']+)'\}", { param($m) 'file:///' + $dropUri + '/' + $m.Groups[1].Value })
    # Settings bindings need a running Playnite: drop the triggers on them, read the rest as 0.
    $text = [regex]::Replace($text, '<MultiDataTrigger>(?:(?!</MultiDataTrigger>).)*?\{Settings(?:(?!</MultiDataTrigger>).)*</MultiDataTrigger>', '', 'Singleline')
    $text = [regex]::Replace($text, '<DataTrigger\s+Binding="\{Settings[^>]*>(?:(?!</DataTrigger>).)*</DataTrigger>', '', 'Singleline')
    $text = $text.Replace('./Typography/#', 'file:///' + $src.Replace('\', '/') + '/Typography/#')
    $text = [regex]::Replace($text, '\{Settings\s+[^}]+\}', '0')
    [Windows.Markup.XamlReader]::Parse($text)
}

function Pump([int]$ms) {
    $frame = [Windows.Threading.DispatcherFrame]::new()
    $timer = [Windows.Threading.DispatcherTimer]::new()
    $timer.Interval = [TimeSpan]::FromMilliseconds($ms)
    $timer.Add_Tick({ $frame.Continue = $false; $timer.Stop() }.GetNewClosure())
    $timer.Start()
    [Windows.Threading.Dispatcher]::PushFrame($frame)
}

$themes = (Get-Content (Join-Path $root 'src/extensions.json') -Raw | ConvertFrom-Json).extensions | Where-Object kind -eq theme
if ($Keys.Count) { $themes = $themes | Where-Object key -in ($Keys -split ',') }
$failures = [Collections.Generic.List[string]]::new()
$checked = 0
foreach ($theme in $themes) {
    $drop = Join-Path $root "artifacts/builds/themes/$($theme.key)"
    $src = Join-Path $root "$($theme.dir)/src"
    if (-not (Test-Path -LiteralPath (Join-Path $drop 'theme.yaml'))) { $failures.Add("$($theme.key): no build drop at $drop (run build-theme.ps1 -NoDeploy)"); continue }
    $app.Resources.MergedDictionaries.Clear()
    $app.Resources.MergedDictionaries.Add([Windows.Markup.XamlReader]::Parse($globals))
    $order = @('Constants.xaml', 'Common.xaml', 'Media.xaml')
    foreach ($folder in 'DefaultControls', 'CustomControls', 'DerivedStyles') {
        $order += @(Get-ChildItem -LiteralPath (Join-Path $src $folder) -Filter *.xaml -ErrorAction SilentlyContinue | Sort-Object Name | ForEach-Object { "$folder/$($_.Name)" })
    }
    $loadError = $null
    foreach ($rel in $order) {
        $path = if ($rel -eq 'Constants.xaml') { Join-Path $drop $rel } else { Join-Path $src $rel }
        if (-not (Test-Path -LiteralPath $path)) { continue }
        $defaultFile = Join-Path $PlaynitePath "Themes\Desktop\Default\$rel"
        if ($rel -ne 'Constants.xaml' -and (Test-Path -LiteralPath $defaultFile)) {
            try { $app.Resources.MergedDictionaries.Add((Read-ThemeXaml $defaultFile $drop $src)) } catch { }
        }
        try { $app.Resources.MergedDictionaries.Add((Read-ThemeXaml $path $drop $src)) }
        catch { if ($rel -in 'Constants.xaml', 'DerivedStyles/StandardWindowStyle.xaml') { $loadError = "$rel`: $($_.Exception.Message)" } }
    }
    if ($loadError) { $failures.Add("$($theme.key): $loadError"); continue }

    $window = [Playnite.Controls.WindowBase]::new()
    try {
        $window.Title = 'Playnite'
        $window.Width = 400
        $window.SizeToContent = 'Height'
        $window.ShowTitle = $false
        $window.ShowCloseButton = $false; $window.ShowMaximizeButton = $false; $window.ShowMinimizeButton = $false
        $window.ResizeMode = 'NoResize'
        $window.WindowStyle = 'None'; $window.ShowInTaskbar = $false; $window.Left = -3000; $window.Top = 0
        [Windows.Automation.AutomationProperties]::SetAutomationId($window, 'WindowProgress')
        $window.Style = $app.FindResource('StandardWindowStyle')
        $window.Background = $app.FindResource('WindowBackgourndBrush')
        # Playnite's ProgressWindow.xaml content.
        $grid = [Windows.Controls.Grid]::new(); $grid.Margin = '10,-20,10,5'
        $row0 = [Windows.Controls.RowDefinition]::new(); $row0.Height = 'Auto'
        $row1 = [Windows.Controls.RowDefinition]::new(); $row1.Height = [Windows.GridLength]::new(25)
        $grid.RowDefinitions.Add($row0); $grid.RowDefinitions.Add($row1)
        $text = [Windows.Controls.TextBlock]::new()
        $text.Text = 'Exiting Playnite...'; $text.Margin = '0,10,0,5'; $text.TextWrapping = 'Wrap'
        $text.HorizontalAlignment = 'Left'; $text.VerticalAlignment = 'Center'
        $bar = [Windows.Controls.ProgressBar]::new(); $bar.IsIndeterminate = $true; $bar.Margin = '0,5,0,5'
        [Windows.Controls.Grid]::SetRow($bar, 1)
        [void]$grid.Children.Add($text); [void]$grid.Children.Add($bar)
        $window.Content = $grid
        $window.Show(); $window.UpdateLayout()
        Pump 250
        $chrome = [Windows.Shell.WindowChrome]::GetWindowChrome($window)
        $caption = if ($chrome) { $chrome.CaptionHeight } else { 0 }
        $textTop = $text.TransformToAncestor($window).Transform([Windows.Point]::new(0, 0)).Y
        $barBottom = $bar.TransformToAncestor($window).Transform([Windows.Point]::new(0, $bar.ActualHeight)).Y
        $checked++
        if ($caption -le 0) { $failures.Add("$($theme.key): the window has no WindowChrome CaptionHeight, so the title band cannot be measured") }
        elseif ($textTop -lt ($caption + 4)) { $failures.Add("$($theme.key): the progress text starts at $([Math]::Round($textTop, 1))px, inside the $caption px title band (needs >= $($caption + 4)). Lift the body 20px for AutomationId WindowProgress in StandardWindowStyle.xaml.") }
        if ($barBottom -gt $window.ActualHeight + 0.5) { $failures.Add("$($theme.key): the progress bar ends at $([Math]::Round($barBottom, 1))px, below the $([Math]::Round($window.ActualHeight, 1))px window") }
    }
    catch { $failures.Add("$($theme.key): $($_.Exception.Message)") }
    finally { $window.Close() }
}
$app.Shutdown()
if ($failures.Count) {
    $failures | ForEach-Object { Write-Host "FAIL $_" -ForegroundColor Red }
    Write-Host "Progress window: $($failures.Count) failure(s) in $checked themes." -ForegroundColor Red
    exit 1
}
Write-Host "Progress window: $checked themes keep the status text clear of the title band."
