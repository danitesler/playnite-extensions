# Run with pwsh -STA -File tests/wpf/StaticBackgroundRegressionTests.ps1 [-Keys allegory,trinary] [-Dump <folder>] (needs theme build drops).
# The game page background must not change when the page gets longer or shorter, which is what switching overview tabs does.
# Each overview's page layers are rendered alone (content replaced by a spacer) on a short and on a tall page; the visible area must match.
# Exclusion: a background may be animated. Storyboards are removed before rendering, so only what page height changes counts.
param([string[]]$Keys = @(), [string]$Dump = '', [string]$PlaynitePath = (Join-Path $env:LOCALAPPDATA 'Playnite'))
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
if ([Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') { throw 'Run with pwsh -STA.' }
[Reflection.Assembly]::LoadFrom((Join-Path $PlaynitePath 'MathConverter.dll')) | Out-Null
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$themes = (Get-Content "$root/src/extensions.json" -Raw | ConvertFrom-Json).extensions | Where-Object kind -eq theme
$Keys = @($Keys | ForEach-Object { $_ -split ',' })
if ($Keys.Count) { $themes = $themes | Where-Object key -in $Keys }
$app = [Windows.Application]::Current
if (-not $app) { $app = [Windows.Application]::new() }
$app.ShutdownMode = 'OnExplicitShutdown'
$xNs = 'http://schemas.microsoft.com/winfx/2006/xaml'
$width = 1100; $height = 800

function Convert-Xaml([string]$text, [string]$src) {
    $base = ([Uri]"$src/").AbsoluteUri
    $text = [regex]::Replace($text, "\{ThemeFile\s+'([^']+)'\}", { param($m) $base + $m.Groups[1].Value })
    $text = $text.Replace('./Typography/#', $base + 'Typography/#')
    $text = [regex]::Replace($text, '<MultiDataTrigger>(?:(?!</MultiDataTrigger>).)*?\{(?:Settings|PluginSettings|PluginStatus)(?:(?!</MultiDataTrigger>).)*</MultiDataTrigger>', '', 'Singleline')
    $text = [regex]::Replace($text, '<DataTrigger\s+Binding="\{(?:Settings|PluginSettings|PluginStatus|Binding Game, FallbackValue)[^>]*>(?:(?!</DataTrigger>).)*</DataTrigger>', '', 'Singleline')
    # Moving backgrounds (Wildhand felt) would differ between the two renders by animation phase alone: hold them still.
    $text = [regex]::Replace($text, '<(Trigger|DataTrigger|MultiTrigger|MultiDataTrigger)\.(Enter|Exit)Actions>(?:(?!</\1\.\2Actions>).)*</\1\.\2Actions>', '', 'Singleline')
    $text = [regex]::Replace($text, '<EventTrigger[ >](?:(?!</EventTrigger>).)*</EventTrigger>', '', 'Singleline')
    [regex]::Replace($text, '"\{(?:Settings|PluginSettings|PluginStatus)\s+[^"]*\}"', '"{x:Null}"')
}

function Wait-Render {
    foreach ($i in 1..3) { $app.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::ApplicationIdle) }
}

function Get-Pixels($window, $viewer, $spacer, [double]$pageHeight) {
    $spacer.Height = $pageHeight
    $window.UpdateLayout(); Wait-Render; $window.UpdateLayout()
    $bitmap = [Windows.Media.Imaging.RenderTargetBitmap]::new($width, $height, 96, 96, [Windows.Media.PixelFormats]::Pbgra32)
    $bitmap.Render($window.Content)
    $bytes = [byte[]]::new($width * $height * 4)
    $bitmap.CopyPixels($bytes, $width * 4, 0)
    [pscustomobject]@{ Bytes = $bytes; Bitmap = $bitmap }
}

function Save-Png($bitmap, [string]$path) {
    $encoder = [Windows.Media.Imaging.PngBitmapEncoder]::new()
    $encoder.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($bitmap))
    $stream = [IO.File]::Create($path); try { $encoder.Save($stream) } finally { $stream.Close() }
}

Add-Type -TypeDefinition @'
public static class PagePixels {
    // returns { differing pixel count, largest channel delta }
    public static int[] Compare(byte[] a, byte[] b) {
        int count = 0, max = 0;
        for (int i = 0; i < a.Length; i += 4) {
            int d = 0;
            for (int c = 0; c < 4; c++) { int v = System.Math.Abs(a[i + c] - b[i + c]); if (v > d) d = v; }
            if (d > 2) count++;
            if (d > max) max = d;
        }
        return new[] { count, max };
    }
}
'@

$failures = [Collections.Generic.List[string]]::new()
$checks = 0
$pins = 0
foreach ($theme in $themes) {
    $src = "$root/$($theme.dir)/src".Replace('\', '/')
    $constants = "$root/artifacts/builds/themes/$($theme.key)/Constants.xaml"
    if (-not (Test-Path $constants)) { $failures.Add("$($theme.key): no build drop (build-theme.ps1 -NoDeploy)"); continue }
    $app.Resources = [Windows.ResourceDictionary]::new()
    $app.Resources['MathConverter'] = [HexInnovation.MathConverter]::new()
    foreach ($file in $constants, "$src/Common.xaml", "$src/Media.xaml") {
        if (-not (Test-Path $file)) { continue }
        # entry by entry: styles based on Playnite's Default theme cannot load here and the page layers do not use them
        [xml]$resources = Convert-Xaml ([IO.File]::ReadAllText($file)) $src
        $dictionary = [Windows.ResourceDictionary]::new()
        $app.Resources.MergedDictionaries.Add($dictionary)
        foreach ($entry in @($resources.DocumentElement.ChildNodes | Where-Object NodeType -eq 'Element')) {
            $single = $resources.DocumentElement.CloneNode($false)
            $single.AppendChild($entry.CloneNode($true)) | Out-Null
            try { $dictionary.MergedDictionaries.Add([Windows.Markup.XamlReader]::Parse($single.OuterXml)) }
            catch { if ($entry.LocalName -in 'ImageBrush', 'ControlTemplate', 'LinearGradientBrush', 'DrawingBrush') { Write-Host "skipped $($theme.key) $($entry.GetAttribute('Key', $xNs)): $($_.Exception.InnerException.Message)" } }
        }
    }
    foreach ($view in 'Details', 'Grid') {
        $path = "$src/Views/${view}ViewGameOverview.xaml"
        if (-not (Test-Path $path)) { continue }
        try {
            [xml]$xml = Convert-Xaml ([IO.File]::ReadAllText($path)) $src
            $scroll = $xml.SelectSingleNode('//*[local-name()="ScrollViewer" and @*[local-name()="Name"]="PART_ScrollViewHost"]')
            $page = $scroll.ChildNodes | Where-Object { $_.NodeType -eq 'Element' -and $_.LocalName -notlike '*.*' } | Select-Object -First 1
            # the page content (the parts capped at the details max width) becomes one spacer; wrappers around it and page layers stay
            $content = @($page.SelectNodes('.//*[@MaxWidth="{DynamicResource GameDetailsMaxWidth}"]') | Where-Object {
                    $node = $_.ParentNode
                    while ($node -and $node -ne $page) { if ($node.NodeType -eq 'Element' -and $node.GetAttribute('MaxWidth') -eq '{DynamicResource GameDetailsMaxWidth}') { return $false }; $node = $node.ParentNode }
                    $true
                })
            if (-not $content.Count) {
                $node = $page.SelectSingleNode('.//*[@*[local-name()="Name"]="PART_HtmlDescription"]')
                while ($node -and $node.ParentNode -ne $page) { $node = $node.ParentNode }
                if ($node) { $content = @($node) }
            }
            if (-not $content.Count) { throw 'page content not found' }
            # the spacer stands in for the body (what a tab changes), not for a header inside a title band
            $content = @($content | Sort-Object { -not $_.SelectSingleNode('descendant-or-self::*[@*[local-name()="Name"]="PART_HtmlDescription"]') })
            $spacer = $xml.CreateElement('Border', $page.NamespaceURI)
            $spacer.SetAttribute('Tag', 'PageSpacer')
            foreach ($attribute in @($content[0].Attributes | Where-Object { $_.Name -match '^(Grid|DockPanel)\.' })) { $spacer.SetAttribute($attribute.Name, $attribute.Value) }
            $holder = $content[0].ParentNode
            $holder.ReplaceChild($spacer, $content[0]) | Out-Null
            foreach ($extra in @($content | Select-Object -Skip 1)) { $extra.ParentNode.RemoveChild($extra) | Out-Null }
            foreach ($hero in @($page.SelectNodes('.//*[@*[local-name()="Name"]="HeroArt" or @*[local-name()="Name"]="HeroClip"]'))) { $hero.ParentNode.RemoveChild($hero) | Out-Null }
            foreach ($art in @($page.SelectNodes('.//*[local-name()="FadeImage"]'))) { $art.ParentNode.RemoveChild($art) | Out-Null }
            $markup = '<ScrollViewer xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="' + $xNs + '" xmlns:sys="clr-namespace:System;assembly=mscorlib" x:Name="PART_ScrollViewHost" VerticalScrollBarVisibility="Hidden" HorizontalScrollBarVisibility="Disabled">' + $page.OuterXml + '</ScrollViewer>'
            foreach ($key in @([regex]::Matches($page.OuterXml, '(?:Template|Fill|Background|OpacityMask)="\{DynamicResource (\w+)\}"') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique)) {
                if (-not $app.TryFindResource($key)) { Write-Host "unresolved $($theme.key) ${view}: $key" }
            }
            $markup = [regex]::Replace($markup, '\s[\w.]+="\{MainViewModel [^{}"]*\}"', '')
            $markup = [regex]::Replace($markup, '"\{(?:StaticResource (?!MathConverter)|x:Static )[^{}"]*\}"', '"{x:Null}"')
            $markup = [regex]::Replace($markup, '\sVisibility="\{(?!DynamicResource)[^"]*\}"', '')
            $viewer = [Windows.Markup.XamlReader]::Parse($markup)
            $queue = [Collections.Generic.Queue[object]]::new(); $queue.Enqueue($viewer); $gap = $null
            while ($queue.Count) {
                $item = $queue.Dequeue()
                if ($item -is [Windows.Controls.Border] -and $item.Tag -eq 'PageSpacer') { $gap = $item; break }
                foreach ($child in [Windows.LogicalTreeHelper]::GetChildren($item)) { if ($child -is [Windows.DependencyObject]) { $queue.Enqueue($child) } }
            }
            if (-not $gap) { throw 'spacer not found' }
            $window = [Windows.Window]::new()
            $window.WindowStyle = 'None'; $window.ResizeMode = 'NoResize'; $window.ShowInTaskbar = $false; $window.ShowActivated = $false
            $window.Left = -4000; $window.Top = 0; $window.Width = $width; $window.Height = $height
            $frame = [Windows.Controls.Border]::new(); $frame.Width = $width; $frame.Height = $height; $frame.Child = $viewer
            $frame.SetResourceReference([Windows.Controls.Border]::BackgroundProperty, 'WindowBackgourndBrush')
            $window.Content = $frame
            $window.Show()
            try {
                $short = Get-Pixels $window $viewer $gap 100
                $tall = Get-Pixels $window $viewer $gap 3200
                $result = [PagePixels]::Compare($short.Bytes, $tall.Bytes)
                $checks++
                if ($Dump) {
                    New-Item -ItemType Directory -Force $Dump | Out-Null
                    if ($result[0] -gt 0) { Save-Png $short.Bitmap "$Dump/$($theme.key)-$view-short.png"; Save-Png $tall.Bitmap "$Dump/$($theme.key)-$view-tall.png" }
                }
                $pinned = $viewer.Content.FindName('PinnedBackdrop')
                if ($pinned) {
                    $viewer.ScrollToVerticalOffset(600); $window.UpdateLayout(); Wait-Render
                    if ([math]::Abs($pinned.RenderTransform.Y - 600) -gt 0.5 -or [math]::Abs($pinned.ActualHeight - $viewer.ViewportHeight) -gt 0.5) {
                        $failures.Add("$($theme.key) ${view}: PinnedBackdrop does not stay with the viewport (offset $($pinned.RenderTransform.Y), height $($pinned.ActualHeight))")
                    }
                    $pins++
                }
                if ($result[0] -gt 0) { $failures.Add("$($theme.key) ${view}: background changes with page height ($([math]::Round(100.0 * $result[0] / ($width * $height), 2))% of pixels, max delta $($result[1]))") }
            }
            finally { $window.Close() }
        }
        catch { $failures.Add("$($theme.key) ${view}: $($_.Exception.Message)") }
    }
}
if ($failures.Count) { $failures | ForEach-Object { Write-Host "FAIL $_" }; throw "$($failures.Count) static background failure(s) in $checks rendered page(s)." }
Write-Host "Static background: $checks game page(s) look the same on short and tall pages; $pins pinned backdrop(s) follow the scroll."
