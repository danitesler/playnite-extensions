# Playnite's confirmation and message dialogs ("Restart Playnite?", delete prompts, etc.) are WindowBase instances with
# SizeToContent="WidthAndHeight". Any fixed-size decorative element (backdrop corner splatter/halftone Rectangle, sized
# Canvas, wide title-band ribbon) or unsized Path Stretch="Fill" placed directly inside a Grid in StandardWindowStyle.xaml
# (or a backdrop template it hosts) inflates DesiredSize and adds empty space above/below the message text or widens the
# modal. This renders a compact SizeToContent="WidthAndHeight" WindowBase in every theme's real StandardWindowStyle and
# fails when the window grows beyond its content + title band + border.
# Needs Playnite installed (x86 assemblies) and build drops (build-theme.ps1 -NoDeploy). Relaunches itself under 32-bit
# Windows PowerShell:
#   pwsh -STA -File tests/wpf/DialogSizeRegressionTests.ps1 [-Keys enginecrash,counterfoil]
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
    $text = [regex]::Replace($text, '<MultiDataTrigger>(?:(?!</MultiDataTrigger>).)*?\{Settings(?:(?!</MultiDataTrigger>).)*</MultiDataTrigger>', '', 'Singleline')
    $text = [regex]::Replace($text, '<DataTrigger\s+Binding="\{Settings[^>]*>(?:(?!</DataTrigger>).)*</DataTrigger>', '', 'Singleline')
    $text = $text.Replace('./Typography/#', 'file:///' + $src.Replace('\', '/') + '/Typography/#')
    $text = [regex]::Replace($text, '\{Settings\s+[^}]+\}', '0')
    [Windows.Markup.XamlReader]::Parse($text)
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
        $window.Title = 'Restart Playnite?'
        $window.SizeToContent = 'WidthAndHeight'
        $window.ShowMaximizeButton = $false; $window.ShowMinimizeButton = $false
        $window.ResizeMode = 'NoResize'
        $window.WindowStyle = 'None'; $window.ShowInTaskbar = $false; $window.Left = -3000; $window.Top = 0
        $window.Style = $app.FindResource('StandardWindowStyle')
        $window.Background = $app.FindResource('WindowBackgourndBrush')
        $box = [Windows.Controls.Border]::new()
        $box.Width = 300; $box.Height = 100
        $window.Content = $box
        $window.Show(); $window.UpdateLayout()
        $chrome = [Windows.Shell.WindowChrome]::GetWindowChrome($window)
        $caption = if ($chrome) { $chrome.CaptionHeight } else { 0 }
        $bt = $window.BorderThickness
        $expectedH = $caption + 100 + $bt.Top + $bt.Bottom
        $extraH = [Math]::Round($window.ActualHeight - $expectedH, 1)
        $actualW = [Math]::Round($window.ActualWidth, 1)
        $checked++
        # Allow up to 8px for decorative inner frame bevels (e.g. Silver98, Skyglass7).
        if ($extraH -gt 8) {
            $failures.Add("$($theme.key): SizeToContent modal height is $([Math]::Round($window.ActualHeight, 1))px (+$extraH px over expected $([Math]::Round($expectedH, 1))px). Wrap fixed-size backdrop decorations in an unsized Canvas (docs/themes/settings-screens.md).")
        }
        # Catch wide decorative title-band ribbons or unsized Path Stretch=Fill inflating small dialogs.
        if ($actualW -gt 540) {
            $failures.Add("$($theme.key): SizeToContent modal width is $actualW px for a 300px content dialog. Wrap wide title-band decoration or Path Stretch=Fill in an unsized Canvas (docs/themes/settings-screens.md).")
        }
    }
    catch { $failures.Add("$($theme.key): $($_.Exception.Message)") }
    finally { $window.Close() }
}
$app.Shutdown()
if ($failures.Count) {
    $failures | ForEach-Object { Write-Host "FAIL $_" -ForegroundColor Red }
    Write-Host "Dialog size: $($failures.Count) failure(s) in $checked themes." -ForegroundColor Red
    exit 1
}
Write-Host "Dialog size: $checked themes keep SizeToContent modals compact."
