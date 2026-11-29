# Run with pwsh -STA -File tests/wpf/GameActivityRegressionTests.ps1 on Windows.
# Exercises the real GameActivity summary card visibility gate in WPF across every registered theme:
# - ShowGameActivity=True + plugin missing (FallbackValue=PluginUnavailable) -> Collapsed
# - ShowGameActivity=True + HasData=False -> Collapsed
# - ShowGameActivity=False + HasData=True -> Collapsed
# - ShowGameActivity=True + HasData=True -> Visible
param([string[]]$Keys = @())
$keyList = @($Keys -split ',' | Where-Object { $_ })
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework
if ([Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') { throw 'Run this test with pwsh -STA.' }
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$index = Get-Content (Join-Path $root 'src/extensions.json') -Raw | ConvertFrom-Json

function Assert-Visibility($Element, $Expected, $Label) {
    $Element.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::ApplicationIdle)
    if ($Element.Visibility.ToString() -ne $Expected) { throw "${Label}: expected $Expected, got $($Element.Visibility)" }
}

$count = 0
$failures = [System.Collections.Generic.List[string]]::new()
foreach ($theme in $index.extensions | Where-Object { $_.kind -eq 'theme' -and (-not $keyList.Count -or $_.key -in $keyList) }) {
    foreach ($view in 'DetailsViewGameOverview', 'GridViewGameOverview') {
        try {
            $path = Join-Path $root "$($theme.dir)/src/Views/$view.xaml"
            if (-not (Test-Path -LiteralPath $path)) { throw "missing $($theme.dir)/src/Views/$view.xaml" }
            [xml]$xml = Get-Content $path -Raw
            $prefix = if ($view -eq 'DetailsViewGameOverview') { 'Details' } else { 'Grid' }
            $col = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}MetadataColumn']")
            if (-not $col) { throw "missing ${prefix}MetadataColumn" }
            $panel = $col.SelectSingleNode(".//*[@Tag='{DynamicResource ShowGameActivity}']")
            if (-not $panel) { throw "missing GameActivity panel with Tag={DynamicResource ShowGameActivity} inside ${prefix}MetadataColumn" }
            if (-not $panel.SelectSingleNode(".//*[@*[local-name()='Name']='PART_CustomGameActivityButton']")) {
                throw "missing PART_CustomGameActivityButton inside GameActivity panel"
            }
            $style = $panel.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
            if (-not $style) { throw "missing Style on GameActivity panel" }
            $styleText = $style.OuterXml.Replace(
                '{PluginSettings Plugin=GameActivity, Path=HasData, FallbackValue=PluginUnavailable}',
                '{Binding HasData}'
            )
            $xaml = '<Border xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:sys="clr-namespace:System;assembly=mscorlib" Tag="{DynamicResource ShowGameActivity}"><Border.Style>' + $styleText + '</Border.Style></Border>'
            $element = [Windows.Markup.XamlReader]::Parse($xaml)

            # 1. Plugin missing/disabled (FallbackValue=PluginUnavailable) with ShowGameActivity=True -> Collapsed
            $element.Resources['ShowGameActivity'] = $true
            $element.DataContext = [pscustomobject]@{ HasData = 'PluginUnavailable' }
            Assert-Visibility $element Collapsed "$($theme.key)/$view plugin unavailable"

            # 2. Plugin installed, no data -> Collapsed
            $element.DataContext = [pscustomobject]@{ HasData = $false }
            Assert-Visibility $element Collapsed "$($theme.key)/$view HasData=False"

            # 3. Plugin installed, HasData=True, ThemeModifier ShowGameActivity=False -> Collapsed
            $element.Resources['ShowGameActivity'] = $false
            $element.DataContext = [pscustomobject]@{ HasData = $true }
            Assert-Visibility $element Collapsed "$($theme.key)/$view ShowGameActivity=False"

            # 4. Plugin installed, HasData=True, ShowGameActivity=True -> Visible
            $element.Resources['ShowGameActivity'] = $true
            $element.DataContext = [pscustomobject]@{ HasData = $true }
            Assert-Visibility $element Visible "$($theme.key)/$view ShowGameActivity=True + HasData=True"

            $count++
        } catch {
            $failures.Add("$($theme.key)/${view}: $($_.Exception.Message)") | Out-Null
        }
    }
}

if ($failures.Count) {
    $failures | ForEach-Object { Write-Host "FAIL: $_" }
    throw "$($failures.Count) theme view(s) failed; $count passed."
}
Write-Host "PASS: $count theme views gate GameActivity visibility on ShowGameActivity + plugin presence + HasData."
