# Verifies every theme's DetailsViewGameOverview centers BOTH its hero header and DetailsOverviewBody
# at {DynamicResource GameDetailsMaxWidth} (default 1200, ThemeModifier 600..3000) over the full-width
# HeroArt, while keeping every responsive breakpoint active.
# Run with pwsh -STA -File tests/wpf/DetailsMaxWidthRegressionTests.ps1.
param([string]$PlaynitePath = (Join-Path $env:LOCALAPPDATA 'Playnite'), [string[]]$Keys = @())
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore
if ([Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') { throw 'Run with pwsh -STA.' }
[Reflection.Assembly]::LoadFrom((Join-Path $PlaynitePath 'MathConverter.dll')) | Out-Null
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$themes = (Get-Content "$root/src/extensions.json" -Raw | ConvertFrom-Json).extensions | Where-Object kind -eq theme
if ($Keys.Count) { $themes = $themes | Where-Object key -in ($Keys -split ',') }

$namespace = 'http://schemas.microsoft.com/winfx/2006/xaml/presentation'
$xNamespace = 'http://schemas.microsoft.com/winfx/2006/xaml'
$converterAssembly = [HexInnovation.MathConverter].Assembly.GetName().Name

function Node-Name($node) {
    $v = $node.GetAttribute('Name', $xNamespace)
    if (-not $v) { $v = $node.GetAttribute('Name') }
    return $v
}
function Is-Ancestor($ancestor, $node) {
    while ($node) { if ($node -eq $ancestor) { return $true }; $node = $node.ParentNode }
    return $false
}
function Keep-Properties($source, $clone, [string[]]$skipSuffixes = @()) {
    foreach ($child in $source.ChildNodes) {
        if ($child -is [Xml.XmlElement] -and $child.LocalName.Contains('.')) {
            $skip = $false
            foreach ($s in $skipSuffixes) { if ($child.LocalName.EndsWith($s)) { $skip = $true; break } }
            if (-not $skip) { $clone.AppendChild($child.CloneNode($true)) | Out-Null }
        }
    }
}
function Settle($control, [double]$width) {
    foreach ($i in 1..6) {
        $control.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::DataBind)
        $control.Measure([Windows.Size]::new($width, 900))
        $control.Arrange([Windows.Rect]::new(0, 0, $width, 900))
        $control.UpdateLayout()
    }
}

$checks = 0
foreach ($theme in $themes) {
    [xml]$xml = Get-Content "$root/$($theme.dir)/src/Views/DetailsViewGameOverview.xaml" -Raw
    $scroll = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_ScrollViewHost"]')
    $hero = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="HeroArt"]')
    $body = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="DetailsOverviewBody"]')
    $main = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="DetailsMainColumn"]')
    $meta = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="DetailsMetadataColumn"]')
    $title = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_TextDisplayName"]')
    if (-not $title) { $title = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="DetailsHeroHeaderStack"]') }
    if (-not $scroll -or -not $hero -or -not $body -or -not $main -or -not $meta -or -not $title) {
        throw "$($theme.key): missing required DetailsViewGameOverview structure"
    }
    # Find the lowest container outside HeroArt inside PART_ScrollViewHost holding both header and DetailsOverviewBody.
    $container = $null
    $cur = $body.ParentNode
    while ($cur -and $cur -ne $scroll) {
        if (Is-Ancestor $cur $hero) { break }
        if (Is-Ancestor $cur $title) { $container = $cur; break }
        $cur = $cur.ParentNode
    }
    if (-not $container) { throw "$($theme.key): could not find shared header/body container" }
    # Walk from container down to header branch
    $headerBranch = $title
    while ($headerBranch.ParentNode -ne $container) { $headerBranch = $headerBranch.ParentNode }

    # Build a lightweight WPF skeleton mirroring the real page root: full-width HeroArt + real container + header probe + real DetailsOverviewBody
    $heroClone = $xml.CreateElement('Border', $namespace)
    $null = $heroClone.SetAttribute('Name', $xNamespace, 'HeroArt')
    $heroClone.SetAttribute('Height', '300')
    $heroClone.SetAttribute('VerticalAlignment', 'Top')

    $containerClone = $container.CloneNode($false)
    $containerClone.RemoveAttribute('Style')
    Keep-Properties $container $containerClone @('.Style', '.Resources')

    $headerProbe = $xml.CreateElement('Border', $namespace)
    $null = $headerProbe.SetAttribute('Name', $xNamespace, 'HeaderProbe')
    $headerProbe.SetAttribute('Height', '60')
    $headerProbe.SetAttribute('HorizontalAlignment', 'Stretch')

    if ((Node-Name $headerBranch) -eq 'TitleBand') {
        $bandClone = $headerBranch.CloneNode($false)
        $bandClone.RemoveAttribute('Style')
        $innerHeader = $null
        foreach ($ch in $headerBranch.ChildNodes) {
            if ($ch -is [Xml.XmlElement] -and -not $ch.LocalName.Contains('.') -and (Is-Ancestor $ch $title)) { $innerHeader = $ch; break }
        }
        if (-not $innerHeader) { throw "$($theme.key): missing inner header inside TitleBand" }
        $innerClone = $innerHeader.CloneNode($false)
        $innerClone.RemoveAttribute('Style')
        $innerClone.AppendChild($headerProbe) | Out-Null
        $bandClone.AppendChild($innerClone) | Out-Null
        $containerClone.AppendChild($bandClone) | Out-Null
    } else {
        $hClone = $headerBranch.CloneNode($false)
        $hClone.RemoveAttribute('Style')
        $hClone.AppendChild($headerProbe) | Out-Null
        $containerClone.AppendChild($hClone) | Out-Null
    }

    # Clone DetailsOverviewBody with its real responsive triggers and preferred metadata width node
    $bodyClone = $body.CloneNode($false)
    Keep-Properties $body $bodyClone @('.Resources')
    $mainClone = $main.CloneNode($false)
    Keep-Properties $main $mainClone @('.Resources')
    $mainProbe = $xml.CreateElement('Border', $namespace)
    $mainProbe.SetAttribute('Height', '120')
    $mainClone.AppendChild($mainProbe) | Out-Null
    $metaClone = $meta.CloneNode($false)
    Keep-Properties $meta $metaClone @('.Resources')
    $widthNode = $meta.SelectSingleNode('.//*[@Tag="{DynamicResource GameDetailsPaneWidth}"]')
    if (-not $widthNode) { throw "$($theme.key): missing GameDetailsPaneWidth node" }
    $widthClone = $widthNode.CloneNode($false)
    Keep-Properties $widthNode $widthClone @('.Resources')
    $metaProbe = $xml.CreateElement('Border', $namespace)
    $metaProbe.SetAttribute('Height', '120')
    $widthClone.AppendChild($metaProbe) | Out-Null
    $metaClone.AppendChild($widthClone) | Out-Null
    $bodyClone.AppendChild($mainClone) | Out-Null
    $bodyClone.AppendChild($metaClone) | Out-Null

    # Preserve intermediate wrapper if body is wrapped (e.g. Primo's Row 1 Border)
    $bodyBranch = $bodyClone
    $walk = $body.ParentNode
    while ($walk -and $walk -ne $container) {
        $wrap = $walk.CloneNode($false)
        $wrap.RemoveAttribute('Style')
        $wrap.AppendChild($bodyBranch) | Out-Null
        $bodyBranch = $wrap
        $walk = $walk.ParentNode
    }
    $containerClone.AppendChild($bodyBranch) | Out-Null

    $resources = '<math:MathConverter x:Key="MathConverter" /><sys:Double x:Key="GameDetailsMaxWidth">1200</sys:Double><sys:Double x:Key="GameDetailsPaneWidth">300</sys:Double><HorizontalAlignment x:Key="GameDetailsPanePosition">Right</HorizontalAlignment>'
    $markup = '<ContentControl xmlns="' + $namespace + '" xmlns:x="' + $xNamespace + '" xmlns:sys="clr-namespace:System;assembly=mscorlib" xmlns:math="clr-namespace:HexInnovation;assembly=' + $converterAssembly + '"><ContentControl.Resources>' + $resources + '</ContentControl.Resources><ContentControl.Template><ControlTemplate TargetType="ContentControl"><ScrollViewer x:Name="TestViewport" HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Visible"><Grid>' + $heroClone.OuterXml + $containerClone.OuterXml + '</Grid></ScrollViewer></ControlTemplate></ContentControl.Template></ContentControl>'
    $ctrl = [Windows.Markup.XamlReader]::Parse($markup)
    $ctrl.ApplyTemplate() | Out-Null

    $vp = $ctrl.Template.FindName('TestViewport', $ctrl)
    $heroEl = $ctrl.Template.FindName('HeroArt', $ctrl)
    $headerEl = $ctrl.Template.FindName('HeaderProbe', $ctrl)
    $bodyEl = $ctrl.Template.FindName('DetailsOverviewBody', $ctrl)

    # 1. Wide viewport (1920): HeroArt stays full-width; Header & DetailsOverviewBody cap and center together across ThemeModifier values.
    foreach ($maxW in 1200, 600, 700, 900, 1600) {
        $ctrl.Resources['GameDetailsMaxWidth'] = [double]$maxW
        Settle $ctrl 1920
        $vpW = $vp.ViewportWidth
        if ([math]::Abs($heroEl.ActualWidth - $vpW) -gt 1.0) {
            throw "$($theme.key) maxW=${maxW}: HeroArt did not stay full-width (hero=$($heroEl.ActualWidth), vp=$vpW)"
        }
        if ([math]::Abs($bodyEl.ActualWidth - $maxW) -gt 1.5) {
            throw "$($theme.key) maxW=${maxW}: DetailsOverviewBody width=$($bodyEl.ActualWidth), expected=$maxW"
        }
        $hParent = $headerEl.Parent
        $bleedLeft = if ($hParent -and $hParent.Margin.Left -lt 0) { -$hParent.Margin.Left } else { 0.0 }
        $bleedRight = if ($hParent -and $hParent.Margin.Right -lt 0) { -$hParent.Margin.Right } else { 0.0 }
        $padLeft = if ($hParent -is [Windows.Controls.Border]) { $hParent.Padding.Left } else { 0.0 }
        $padRight = if ($hParent -is [Windows.Controls.Border]) { $hParent.Padding.Right } else { 0.0 }
        $expectedHeaderW = $maxW + $bleedLeft + $bleedRight - $padLeft - $padRight
        if ([math]::Abs($headerEl.ActualWidth - $expectedHeaderW) -gt 1.5) {
            throw "$($theme.key) maxW=${maxW}: header width=$($headerEl.ActualWidth), expected=$expectedHeaderW"
        }
        $bodyLeft = $bodyEl.TranslatePoint([Windows.Point]::new(0, 0), $vp).X
        $headerLeft = $headerEl.TranslatePoint([Windows.Point]::new(0, 0), $vp).X + $bleedLeft - $padLeft
        $bodyRight = $bodyLeft + $bodyEl.ActualWidth
        $headerRight = $headerLeft + ($headerEl.ActualWidth - $bleedLeft - $bleedRight + $padLeft + $padRight)
        if ([math]::Abs($bodyLeft - $headerLeft) -gt 1.5 -or [math]::Abs($bodyRight - $headerRight) -gt 1.5) {
            throw "$($theme.key) maxW=${maxW}: header ($headerLeft..$headerRight) not aligned with DetailsOverviewBody ($bodyLeft..$bodyRight)"
        }
        # Centered check: equal breathing room beyond the page's horizontal margins (at least 100px margin on each side at 1920 when maxW <= 1600)
        $leftSpace = $bodyLeft
        $rightSpace = $vpW - $bodyRight
        if ($leftSpace -lt 60 -or $rightSpace -lt 60 -or [math]::Abs($leftSpace - $rightSpace) -gt 30) {
            throw "$($theme.key) maxW=${maxW}: content not centered (leftSpace=$leftSpace, rightSpace=$rightSpace, vp=$vpW)"
        }
        # Responsive breakpoint check: 600/700 stack (below 300+gap+400), 1200/1600 stay side-by-side
        if ($maxW -le 700 -and $bodyEl.Tag -ne $true) {
            throw "$($theme.key) maxW=${maxW}: responsive stacking did not trigger at narrow GameDetailsMaxWidth"
        }
        if ($maxW -ge 1200 -and $bodyEl.Tag -eq $true) {
            throw "$($theme.key) maxW=${maxW}: unexpectedly stacked at wide GameDetailsMaxWidth"
        }
        $checks++
    }

    # 2. Narrow viewports (800, 500) with default 1200 cap: both shrink cleanly below 1200 with zero overflow.
    $ctrl.Resources['GameDetailsMaxWidth'] = [double]1200
    foreach ($narrowW in 800, 500) {
        Settle $ctrl $narrowW
        $vpW = $vp.ViewportWidth
        if ($bodyEl.ActualWidth -gt $vpW + 0.5 -or $headerEl.ActualWidth -gt $vpW + 0.5) {
            throw "$($theme.key) narrow=${narrowW}: overflowed viewport (vp=$vpW, body=$($bodyEl.ActualWidth), header=$($headerEl.ActualWidth))"
        }
        if ($narrowW -eq 500 -and $bodyEl.Tag -ne $true) {
            throw "$($theme.key) narrow=500: did not stack responsively"
        }
        $checks++
    }
}
Write-Host "PASS: $(@($themes).Count) themes, $checks centered DetailsViewGameOverview max-width & responsive checks."
