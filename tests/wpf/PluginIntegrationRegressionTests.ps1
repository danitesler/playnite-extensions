# Run with pwsh -STA -File tests/wpf/PluginIntegrationRegressionTests.ps1 [-Keys baylight] [-PlaynitePath ...]
# Exercises real WPF layout and MathConverter bindings for the theme plugin integration standard:
# 1. Media showcase height parity (SteamScreenshots pane MinHeight == Trailer video height + TrailerControls height across widths, <= 640px stage)
# 2. Trailer transport controls: 6 clickable 40x40 buttons with ToolTips + 110px volume Slider
# 3. Recent Achievements responsive count formula (5 at 225px, 6 at 300px, 11 at 500px, capped at 25 at 1400px, capped at UnlockedCount when smaller)
# 4. GameActivity expand-arrows button: <Button x:Name="PART_CustomGameActivityButton">, 28x28, &#xE740;, distinct tooltip, fires Button.ClickEvent
# 5. ThemeModifier visibility gates: ShowGridPlayerCount (GridViewItemTemplate) and ShowDuplicateHiderIcons (overviews)
# 6. Related scroll-edge arrow hiding (x <= 1 and x >= y - 1)
param(
    [string[]]$Keys = @(),
    [string]$PlaynitePath = ''
)
$keyList = @($Keys -split ',' | Where-Object { $_ })
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework
if ([Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') { throw 'Run this test with pwsh -STA.' }

$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
if (-not $PlaynitePath) {
    $candidates = @(
        $(if ($env:LOCALAPPDATA) { Join-Path $env:LOCALAPPDATA 'Playnite' }),
        $(if ($env:ProgramFiles) { Join-Path $env:ProgramFiles 'Playnite' }),
        $(if (${env:ProgramFiles(x86)}) { Join-Path ${env:ProgramFiles(x86)} 'Playnite' })
    )
    $PlaynitePath = $candidates | Where-Object { $_ -and (Test-Path -LiteralPath (Join-Path $_ 'MathConverter.dll') -PathType Leaf) } | Select-Object -First 1
}
if (-not $PlaynitePath -or -not (Test-Path -LiteralPath (Join-Path $PlaynitePath 'MathConverter.dll'))) {
    throw 'MathConverter.dll not found. Pass -PlaynitePath <Playnite folder>.'
}
$mathAsm = [Reflection.Assembly]::LoadFrom((Join-Path $PlaynitePath 'MathConverter.dll'))
$mathType = $mathAsm.GetType('HexInnovation.MathConverter')
if (-not $mathType) { throw 'HexInnovation.MathConverter not found in MathConverter.dll.' }
$mathConverter = [Activator]::CreateInstance($mathType)
$culture = [Globalization.CultureInfo]::InvariantCulture

function Eval-Math([object[]]$Values, [string]$Param) {
    if ($Values.Count -eq 1) {
        return $mathConverter.Convert($Values[0], [object], $Param, $culture)
    }
    return $mathConverter.Convert($Values, [object], $Param, $culture)
}

function Assert-Visibility($Element, $Expected, $Label) {
    $Element.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::ApplicationIdle)
    if ($Element.Visibility.ToString() -ne $Expected) { throw "${Label}: expected $Expected, got $($Element.Visibility)" }
}

$index = Get-Content (Join-Path $root 'src/extensions.json') -Raw | ConvertFrom-Json
$themes = @($index.extensions | Where-Object { $_.kind -eq 'theme' -and (-not $keyList.Count -or $_.key -in $keyList) })

$count = 0
$failures = [System.Collections.Generic.List[string]]::new()

foreach ($theme in $themes) {
    try {
        $srcDir = Join-Path $root "$($theme.dir)/src"

        # 1. GridViewItemTemplate: ShowGridPlayerCount + NewsViewer PluginStatus gate in real WPF
        $gridTilePath = Join-Path $srcDir 'DerivedStyles/GridViewItemTemplate.xaml'
        [xml]$gridTileXml = Get-Content $gridTilePath -Raw
        $nvHost = $gridTileXml.SelectSingleNode('//*[@*[local-name()="Name"]="NewsViewer_PlayersInGameViewerControl"]')
        if (-not $nvHost) { throw 'GridViewItemTemplate missing NewsViewer_PlayersInGameViewerControl' }
        $nvStyle = $nvHost.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
        if (-not $nvStyle) { throw 'GridViewItemTemplate NewsViewer host missing Style' }
        $nvStyleText = $nvStyle.OuterXml -replace '\{PluginStatus [^}]+\}', '{Binding Installed}'
        $nvXaml = '<ContentControl xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:sys="clr-namespace:System;assembly=mscorlib" Tag="{DynamicResource ShowGridPlayerCount}"><ContentControl.Style>' + $nvStyleText + '</ContentControl.Style></ContentControl>'
        $nvEl = [Windows.Markup.XamlReader]::Parse($nvXaml)
        $nvEl.Resources['ShowGridPlayerCount'] = $true
        $nvEl.DataContext = [pscustomobject]@{ Installed = $false }
        Assert-Visibility $nvEl Collapsed "$($theme.key) GridPlayerCount uninstalled"
        $nvEl.DataContext = [pscustomobject]@{ Installed = $true }
        Assert-Visibility $nvEl Visible "$($theme.key) GridPlayerCount installed+on"
        $nvEl.Resources['ShowGridPlayerCount'] = $false
        Assert-Visibility $nvEl Collapsed "$($theme.key) GridPlayerCount off"

        # 1b. GridViewItemTemplate + DetailsViewItemTemplate: ShowDuplicateHiderIcons + PluginStatus gate in real WPF
        $gridDhOuter = $gridTileXml.SelectSingleNode('//*[@*[local-name()="Name"]="GridTileDuplicateHider"]/*[local-name()="Grid"]')
        if (-not $gridDhOuter) { throw 'GridViewItemTemplate missing GridTileDuplicateHider inner gated Grid' }
        $gridDhStyle = $gridDhOuter.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
        $gridDhStyleText = $gridDhStyle.OuterXml -replace '\{PluginStatus [^}]+\}', '{Binding Installed}'
        $gridDhEl = [Windows.Markup.XamlReader]::Parse('<Grid xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:sys="clr-namespace:System;assembly=mscorlib" Tag="{DynamicResource ShowDuplicateHiderIcons}"><Grid.Style>' + $gridDhStyleText + '</Grid.Style></Grid>')
        $gridDhEl.Resources['ShowDuplicateHiderIcons'] = $true
        $gridDhEl.DataContext = [pscustomobject]@{ Installed = $false }
        Assert-Visibility $gridDhEl Collapsed "$($theme.key) GridDuplicateHider uninstalled"
        $gridDhEl.DataContext = [pscustomobject]@{ Installed = $true }
        Assert-Visibility $gridDhEl Visible "$($theme.key) GridDuplicateHider installed+on"
        $gridDhEl.Resources['ShowDuplicateHiderIcons'] = $false
        Assert-Visibility $gridDhEl Collapsed "$($theme.key) GridDuplicateHider off"

        $detailsRowPath = Join-Path $srcDir 'DerivedStyles/DetailsViewItemTemplate.xaml'
        [xml]$detailsRowXml = Get-Content $detailsRowPath -Raw
        $rowDhHost = $detailsRowXml.SelectSingleNode('//*[@*[local-name()="Name"]="DetailsRowDuplicateHider"]/*[@*[local-name()="Name"]="DuplicateHider_SourceSelector"]')
        if (-not $rowDhHost) { throw 'DetailsViewItemTemplate missing DetailsRowDuplicateHider / DuplicateHider_SourceSelector' }
        $rowDhStyle = $rowDhHost.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
        $rowDhStyleText = $rowDhStyle.OuterXml -replace '\{PluginStatus [^}]+\}', '{Binding Installed}'
        $rowDhEl = [Windows.Markup.XamlReader]::Parse('<ContentControl xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:sys="clr-namespace:System;assembly=mscorlib" Tag="{DynamicResource ShowDuplicateHiderIcons}"><ContentControl.Style>' + $rowDhStyleText + '</ContentControl.Style></ContentControl>')
        $rowDhEl.Resources['ShowDuplicateHiderIcons'] = $true
        $rowDhEl.DataContext = [pscustomobject]@{ Installed = $false }
        Assert-Visibility $rowDhEl Collapsed "$($theme.key) DetailsRowDuplicateHider uninstalled"
        $rowDhEl.DataContext = [pscustomobject]@{ Installed = $true }
        Assert-Visibility $rowDhEl Visible "$($theme.key) DetailsRowDuplicateHider installed+on"
        $rowDhEl.Resources['ShowDuplicateHiderIcons'] = $false
        Assert-Visibility $rowDhEl Collapsed "$($theme.key) DetailsRowDuplicateHider off"

        foreach ($view in 'DetailsViewGameOverview', 'GridViewGameOverview') {
            $prefix = if ($view -eq 'DetailsViewGameOverview') { 'Details' } else { 'Grid' }
            $viewPath = Join-Path $srcDir "Views/$view.xaml"
            [xml]$xml = Get-Content $viewPath -Raw

            # 2. Media height parity across real pane widths (Steam MinHeight == Trailer box + 62 <= 640)
            $steamPane = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}MediaPaneSteam']")
            $trailerPane = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}MediaPaneTrailer']")
            $trailerControls = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}TrailerControls']")
            if (-not $steamPane -or -not $trailerPane -or -not $trailerControls) {
                throw "$view missing MediaPaneSteam / MediaPaneTrailer / TrailerControls"
            }
            $steamMinAttr = $steamPane.GetAttribute('MinHeight')
            if (-not $steamMinAttr) {
                $minSetter = $steamPane.SelectSingleNode(".//*[local-name()='Setter' and @Property='MinHeight' and contains(@Value,'MathConverter')]")
                $steamMinAttr = if ($minSetter) { $minSetter.GetAttribute('Value') } else { '' }
            }
            $steamParam = if ($steamMinAttr -match "ConverterParameter='([^']+)'") { $Matches[1] } else { throw "$view MediaPaneSteam missing MinHeight MathConverter" }
            $trailerGrid = $trailerPane.SelectSingleNode(".//*[local-name()='Grid'][@Height]")
            $trailerParam = if ($trailerGrid -and $trailerGrid.GetAttribute('Height') -match "ConverterParameter='([^']+)'") { $Matches[1] } else { throw "$view MediaPaneTrailer missing video Grid Height MathConverter" }

            # Measure real TrailerControls bar in WPF (replace PluginSettings/StaticResource FontIcoFont cleanly)
            $tcText = $trailerControls.OuterXml
            $tcText = $tcText -replace '\{PluginSettings [^}]+\}', '{Binding DummyBool}'
            $tcText = $tcText -replace '\{StaticResource FontIcoFont\}', 'Segoe UI'
            $tcText = $tcText -replace 'BasedOn="\{StaticResource \{x:Type Button\}\}"', ''
            $tcText = $tcText -replace 'xmlns="[^"]*"', ''
            $tcWrap = '<Grid xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" Width="800">' + $tcText + '</Grid>'
            $tcHost = [Windows.Markup.XamlReader]::Parse($tcWrap)
            $tcHost.Measure([Windows.Size]::new(800, 1000))
            $tcHost.Arrange([Windows.Rect]::new(0, 0, 800, 1000))
            $tcBorder = $tcHost.Children[0]
            $barTotalHeight = [Math]::Round($tcBorder.DesiredSize.Height, 1) # includes Margin="0,8,0,0"
            if ([Math]::Abs($barTotalHeight - 62.0) -gt 1.0) {
                throw "$view TrailerControls desired height (incl. 8px top margin) expected 62, got $barTotalHeight"
            }

            # Verify all 5 transport buttons (Play/Pause, Mute, Autoplay, Switch source, Fullscreen) are 40x40 with tooltips and volume slider is 110px
            $buttons = [System.Collections.Generic.List[Windows.Controls.Button]]::new()
            $sliders = [System.Collections.Generic.List[Windows.Controls.Slider]]::new()
            $queue = [System.Collections.Generic.Queue[Windows.DependencyObject]]::new()
            $queue.Enqueue($tcBorder)
            while ($queue.Count -gt 0) {
                $cur = $queue.Dequeue()
                if ($cur -is [Windows.Controls.Button]) { $buttons.Add($cur) }
                elseif ($cur -is [Windows.Controls.Slider]) { $sliders.Add($cur) }
                $cnt = [Windows.Media.VisualTreeHelper]::GetChildrenCount($cur)
                for ($i = 0; $i -lt $cnt; $i++) { $queue.Enqueue([Windows.Media.VisualTreeHelper]::GetChild($cur, $i)) }
            }
            if ($buttons.Count -ne 5) { throw "$view TrailerControls expected 5 transport buttons, found $($buttons.Count)" }
            foreach ($b in $buttons) {
                if ($b.ActualWidth -lt 40 -or $b.ActualHeight -lt 40) { throw "$view TrailerControls button smaller than 40x40 ($($b.ActualWidth)x$($b.ActualHeight))" }
                if ([string]::IsNullOrWhiteSpace([string]$b.ToolTip)) { throw "$view TrailerControls button missing ToolTip" }
            }
            if ($sliders.Count -lt 1 -or $sliders[0].Width -ne 110) { throw "$view TrailerControls missing 110px volume Slider" }

            foreach ($w in @(400.0, 600.0, 853.33, 1000.0, 1400.0)) {
                $sH = [double](Eval-Math @($w) $steamParam)
                $tH = [double](Eval-Math @($w) $trailerParam)
                $diff = [Math]::Abs($sH - ($tH + $barTotalHeight))
                if ($diff -gt 1.0) {
                    throw "$view height mismatch at width ${w}: Steam=$sH vs Trailer+Bar=$($tH + $barTotalHeight)"
                }
                if ($sH -gt 640.0) { throw "$view Steam pane height $sH exceeds 640px stage cap at width $w" }
                if ($w -ge 1000.0 -and [Math]::Abs($sH - 599.0) -gt 0.5) {
                    throw "$view wide Steam pane height should cap at 599, got $sH"
                }
            }

            # 3. Recent Achievements responsive count formula (max 25, 45 DIP/slot)
            $recentList = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="RecentAchList"]')
            if (-not $recentList) { throw "$view missing RecentAchList" }
            $mbNode = $recentList.SelectSingleNode('.//*[local-name()="MultiBinding"]')
            $recentParam = $mbNode.GetAttribute('ConverterParameter')
            foreach ($case in @(
                @{ W = 225.0;  U = 30.0; Expected = 5 },
                @{ W = 300.0;  U = 30.0; Expected = 6 },
                @{ W = 500.0;  U = 30.0; Expected = 11 },
                @{ W = 1400.0; U = 40.0; Expected = 25 },
                @{ W = 1400.0; U = 3.0;  Expected = 3 }
            )) {
                $shown = 0
                for ($idx = 0; $idx -lt 30; $idx++) {
                    $hidden = [bool](Eval-Math @([double]$idx, $case.W, $case.U) $recentParam)
                    if (-not $hidden) { $shown++ }
                }
                if ($shown -ne $case.Expected) {
                    throw "$view RecentAchList at W=$($case.W), Unlocked=$($case.U): expected $($case.Expected) icons, got $shown"
                }
            }

            # 4. GameActivity PART_CustomGameActivityButton: 28x28 expand icon + real Button.ClickEvent
            $gaBtn = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_CustomGameActivityButton"]')
            if (-not $gaBtn -or $gaBtn.LocalName -ne 'Button') { throw "$view PART_CustomGameActivityButton must be a <Button>" }
            $gaBtnXml = $gaBtn.OuterXml -replace 'xmlns="[^"]*"', ''
            $gaEl = [Windows.Markup.XamlReader]::Parse('<Grid xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">' + $gaBtnXml + '</Grid>')
            $btn = $gaEl.Children[0]
            if ($btn.Name -ne 'PART_CustomGameActivityButton') { throw "$view GameActivity button Name mismatch" }
            if ($btn.Width -ne 28 -or $btn.Height -ne 28) { throw "$view GameActivity expand button must be 28x28, got $($btn.Width)x$($btn.Height)" }
            if ($btn.ToolTip -ne 'Open full GameActivity stats') { throw "$view GameActivity expand button unexpected ToolTip '$($btn.ToolTip)'" }
            $clickedName = ''
            $btn.Add_Click({ param($s, $e) $script:clickedName = $s.Name })
            $btn.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
            if ($script:clickedName -ne 'PART_CustomGameActivityButton') { throw "$view GameActivity expand button ClickEvent did not fire with PART_CustomGameActivityButton" }

            # 5. ShowDuplicateHiderIcons gate in action bar
            $dhGate = $xml.SelectSingleNode('//*[@Tag="{DynamicResource ShowDuplicateHiderIcons}"]')
            if (-not $dhGate) { throw "$view missing ShowDuplicateHiderIcons wrapper around DuplicateHider_ContentControl" }
            $dhStyle = $dhGate.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
            $dhEl = [Windows.Markup.XamlReader]::Parse('<Grid xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:sys="clr-namespace:System;assembly=mscorlib" Tag="{DynamicResource ShowDuplicateHiderIcons}"><Grid.Style>' + $dhStyle.OuterXml + '</Grid.Style></Grid>')
            $dhEl.Resources['ShowDuplicateHiderIcons'] = $true
            Assert-Visibility $dhEl Visible "$($theme.key)/$view ShowDuplicateHiderIcons=True"
            $dhEl.Resources['ShowDuplicateHiderIcons'] = $false
            Assert-Visibility $dhEl Collapsed "$($theme.key)/$view ShowDuplicateHiderIcons=False"

            # 6. Under-carousel Related < / > buttons (Info shelf + Related category rows):
            #    Collapsed when content fits (ScrollableWidth <= 1), Visible when overflowing,
            #    and Prev/Next disabled (IsEnabled=False) at left/right scroll edges (no tall 110px side buttons).
            if ($xml.SelectSingleNode('//*[local-name()="Button" and @Height="110" and (contains(@Command,"PageLeftCommand") or contains(@Command,"PageRightCommand"))]')) {
                throw "$view still contains legacy tall Height='110' side-overlay Related scroll arrows"
            }
            foreach ($navSpec in @(
                @{ Nav = "${prefix}RelatedNav";    Prev = "${prefix}RelatedPrev";    Next = "${prefix}RelatedNext";    Scroll = "${prefix}RelatedScroll";    ActiveVis = 'Collapsed'; InactiveVis = 'Visible' },
                @{ Nav = "${prefix}RelNav_Series"; Prev = "${prefix}RelPrev_Series"; Next = "${prefix}RelNext_Series"; Scroll = "${prefix}RelScroll_Series"; ActiveVis = 'Visible';   InactiveVis = 'Collapsed' }
            )) {
                $navNode = $xml.SelectSingleNode("//*[@*[local-name()='Name']='$($navSpec.Nav)']")
                if (-not $navNode) { throw "$view missing $($navSpec.Nav) under-carousel button row" }
                $navXml = (($navNode.OuterXml -replace 'xmlns="[^"]*"', '') -replace '\{StaticResource MathConverter\}', '{StaticResource TestMath}') -replace 'BasedOn="\{StaticResource \{x:Type Button\}\}"', ''
                $relTestXaml = '<StackPanel xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:math="clr-namespace:HexInnovation;assembly=' + $mathAsm.GetName().Name + '">' +
                    '<StackPanel.Resources><math:MathConverter x:Key="TestMath" /></StackPanel.Resources>' +
                    "<FrameworkElement x:Name=`"${prefix}PanelRelatedActive`" Visibility=`"$($navSpec.ActiveVis)`" />" +
                    "<ScrollViewer x:Name=`"$($navSpec.Scroll)`" Width=`"600`" Height=`"120`" HorizontalScrollBarVisibility=`"Hidden`" VerticalScrollBarVisibility=`"Disabled`"><Border x:Name=`"RelContent`" Width=`"400`" Height=`"100`" /></ScrollViewer>" +
                    $navXml + '</StackPanel>'
                $relHost = [Windows.Markup.XamlReader]::Parse($relTestXaml)
                $relActive = $relHost.FindName("${prefix}PanelRelatedActive")
                $relSc = $relHost.FindName($navSpec.Scroll)
                $relContent = $relHost.FindName('RelContent')
                $relNav = $relHost.FindName($navSpec.Nav)
                $relPrev = $relHost.FindName($navSpec.Prev)
                $relNext = $relHost.FindName($navSpec.Next)
                if (-not $relPrev -or -not $relNext) { throw "$view missing $($navSpec.Prev) or $($navSpec.Next)" }
                if ($relPrev.Height -gt 32 -or $relNext.Height -gt 32) { throw "$view $($navSpec.Nav) buttons must be compact (<=32px tall)" }

                # 6a. Fits horizontally (ScrollableWidth = 0) -> button row Collapsed
                $relHost.Measure([Windows.Size]::new(600, 300)); $relHost.Arrange([Windows.Rect]::new(0, 0, 600, 300)); $relHost.UpdateLayout()
                [Windows.Input.CommandManager]::InvalidateRequerySuggested()
                $relHost.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::Background)
                Assert-Visibility $relNav Collapsed "$($theme.key)/$view $($navSpec.Nav) hidden when content fits"

                # 6b. Overflows horizontally (1200 > 600), offset 0 -> Visible, Prev disabled, Next enabled
                $relContent.Width = 1200
                $relHost.Measure([Windows.Size]::new(600, 300)); $relHost.Arrange([Windows.Rect]::new(0, 0, 600, 300)); $relHost.UpdateLayout()
                [Windows.Input.CommandManager]::InvalidateRequerySuggested()
                $relHost.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::Background)
                Assert-Visibility $relNav Visible "$($theme.key)/$view $($navSpec.Nav) visible when content overflows"
                if ($relPrev.IsEnabled) { throw "$view $($navSpec.Prev) must be disabled at left edge (offset=0)" }
                if (-not $relNext.IsEnabled) { throw "$view $($navSpec.Next) must be enabled at left edge (offset=0)" }

                # 6c. Mid-scroll (offset 200) -> both enabled
                $relSc.ScrollToHorizontalOffset(200)
                $relHost.UpdateLayout()
                $relHost.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::Background)
                if (-not $relPrev.IsEnabled -or -not $relNext.IsEnabled) { throw "$view $($navSpec.Nav) both buttons must be enabled mid-scroll" }

                # 6d. Right edge (offset = ScrollableWidth) -> Prev enabled, Next disabled
                $relSc.ScrollToHorizontalOffset($relSc.ScrollableWidth)
                $relHost.UpdateLayout()
                $relHost.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::Background)
                if (-not $relPrev.IsEnabled) { throw "$view $($navSpec.Prev) must be enabled at right edge" }
                if ($relNext.IsEnabled) { throw "$view $($navSpec.Next) must be disabled at right edge" }

                # 6e. Inactive tab state -> button row Collapsed even when overflowing
                $relActive.Visibility = $navSpec.InactiveVis
                $relHost.UpdateLayout()
                Assert-Visibility $relNav Collapsed "$($theme.key)/$view $($navSpec.Nav) hidden on inactive tab"
            }

            # 7. Sidebar AchievementsPanel: real WPF visibility gate + inline parity with GameActivityPanel
            $metaCol = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}MetadataColumn']")
            $gaPanel = if ($metaCol) { $metaCol.SelectSingleNode(".//*[@Tag='{DynamicResource ShowGameActivity}']") } else { $null }
            $achPanel = if ($metaCol) { $metaCol.SelectSingleNode(".//*[@*[local-name()='Name']='${prefix}AchievementsPanel']") } else { $null }
            if (-not $gaPanel -or -not $achPanel) {
                throw "$view missing GameActivityPanel or ${prefix}AchievementsPanel inside ${prefix}MetadataColumn"
            }
            if ($gaPanel.ParentNode -ne $achPanel.ParentNode) {
                throw "$view ${prefix}AchievementsPanel and GameActivityPanel must share the same metadata StackPanel"
            }
            $metaSibs = @($gaPanel.ParentNode.ChildNodes | Where-Object { $_.NodeType -eq 'Element' })
            if ([Array]::IndexOf($metaSibs, $achPanel) -gt [Array]::IndexOf($metaSibs, $gaPanel)) {
                throw "$view ${prefix}AchievementsPanel must sit above GameActivityPanel in ${prefix}MetadataColumn"
            }
            $gaBg = $gaPanel.GetAttribute('Background')
            $achBg = $achPanel.GetAttribute('Background')
            $achBorder = $achPanel.GetAttribute('BorderThickness')
            if ([string]::IsNullOrWhiteSpace($gaBg)) {
                if (-not [string]::IsNullOrWhiteSpace($achBg) -and $achBg -ne 'Transparent') {
                    throw "$view ${prefix}AchievementsPanel must be transparent like GameActivityPanel (got Background='$achBg')"
                }
                if (-not [string]::IsNullOrWhiteSpace($achBorder) -and $achBorder -ne '0') {
                    throw "$view ${prefix}AchievementsPanel must not have BorderThickness='$achBorder' when GameActivityPanel is borderless"
                }
            } elseif ($achBg -ne $gaBg) {
                throw "$view ${prefix}AchievementsPanel Background='$achBg' does not match GameActivityPanel Background='$gaBg'"
            }
            # A theme may set the title in its ribbon style (Umbralune: "GAME ACTIVITY"), so ignore case and spaces.
            $gaTitleNode = $gaPanel.SelectNodes(".//*[local-name()='TextBlock']") | Where-Object { ($_.GetAttribute('Text') -replace ' ', '') -eq 'GameActivity' } | Select-Object -First 1
            $achTitleNode = $achPanel.SelectNodes(".//*[local-name()='TextBlock']") | Where-Object { $_.GetAttribute('Text') -eq 'Achievements' } | Select-Object -First 1
            if (-not $gaTitleNode -or -not $achTitleNode) { throw "$view missing GameActivity or Achievements header TextBlock" }
            foreach ($attr in @('FontFamily', 'FontSize', 'FontWeight', 'Foreground')) {
                if ($gaTitleNode.GetAttribute($attr) -ne $achTitleNode.GetAttribute($attr)) {
                    throw "$view ${prefix}AchievementsPanel title ${attr}='$($achTitleNode.GetAttribute($attr))' != GameActivity '$($gaTitleNode.GetAttribute($attr))'"
                }
            }
            $gaDiv = $gaPanel.SelectSingleNode(".//*[local-name()='Border' and @Margin='0,12,0,0' and @IsHitTestVisible='False']")
            $achDiv = $achPanel.SelectSingleNode(".//*[local-name()='Border' and @Margin='0,12,0,0' and @IsHitTestVisible='False']")
            if ($gaDiv -and -not $achDiv) {
                throw "$view ${prefix}AchievementsPanel missing bottom divider matching GameActivityPanel"
            }
            $achStyle = $achPanel.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
            if (-not $achStyle) { throw "$view ${prefix}AchievementsPanel missing Border.Style visibility gate" }
            $achStyleText = $achStyle.OuterXml -replace '\{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme\.HasAchievements, FallbackValue=False\}', '{Binding HasAchievements}'
            $achStyleText = $achStyleText -replace '\{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme\.IsCompleted, FallbackValue=False\}', '{Binding IsCompleted}'
            $achEl = [Windows.Markup.XamlReader]::Parse('<Border xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"><Border.Style>' + $achStyleText + '</Border.Style></Border>')
            $achEl.DataContext = [pscustomobject]@{ HasAchievements = $false; IsCompleted = $false }
            Assert-Visibility $achEl Collapsed "$($theme.key)/$view AchievementsPanel stays Collapsed when HasAchievements=False (never flashes on non-achievement games)"
            $achEl.DataContext = [pscustomobject]@{ HasAchievements = $true; IsCompleted = $false }
            Assert-Visibility $achEl Visible "$($theme.key)/$view AchievementsPanel Visible when HasAchievements=True"

            # 8. Hero PART_ImageBackground stays Visible while inline Media trailer plays (Finding F19)
            $bgImg = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_ImageBackground"]')
            if ($bgImg -and $bgImg.ParentNode) {
                $bgWrapStyle = $bgImg.ParentNode.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
                if ($bgWrapStyle) {
                    $bgStyleText = $bgWrapStyle.OuterXml
                    $bgStyleText = $bgStyleText -replace '\{PluginSettings Plugin=BackgroundChanger, Path=HasDataBackground, FallbackValue=False\}', '{Binding HasDataBackground}'
                    $bgStyleText = $bgStyleText -replace '\{PluginSettings Plugin=BackgroundChanger, Path=EnableBackgroundImage, FallbackValue=False\}', '{Binding EnableBackgroundImage}'
                    $bgStyleText = $bgStyleText -replace '\{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False\}', '{Binding IsVideoPlaying}'
                    $bgEl = [Windows.Markup.XamlReader]::Parse('<Grid xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"><Grid.Style>' + $bgStyleText + '</Grid.Style></Grid>')
                    $bgEl.DataContext = [pscustomobject]@{ HasDataBackground = $false; EnableBackgroundImage = $false; IsVideoPlaying = $true }
                    Assert-Visibility $bgEl Visible "$($theme.key)/$view hero PART_ImageBackground stays visible when inline trailer plays"
                }
            }

            # 9. Smart MediaHeader visibility + disabled Steam/Trailer buttons (Finding F20)
            $mediaHeader = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}MediaHeader']")
            $srcSteamHost = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}SrcSteamHost']")
            $srcTrailerHost = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}SrcTrailerHost']")
            if (-not $mediaHeader -or -not $srcSteamHost -or -not $srcTrailerHost) {
                throw "$view missing ${prefix}MediaHeader / ${prefix}SrcSteamHost / ${prefix}SrcTrailerHost"
            }
            $mhStyle = $mediaHeader.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
            $shStyle = $srcSteamHost.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
            $thStyle = $srcTrailerHost.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
            if (-not $mhStyle -or -not $shStyle -or -not $thStyle) { throw "$view MediaHeader/SrcSteamHost/SrcTrailerHost missing Style" }

            $shStyleText = $shStyle.OuterXml -replace '\{PluginStatus [^}]+\}', '{Binding SteamInstalled}'
            $thStyleText = ($thStyle.OuterXml -replace '\{PluginStatus [^}]+\}', '{Binding EmlInstalled}') -replace '\{PluginSettings [^}]+\}', '{Binding EnableVideoPlayer}'
            $mediaTestXaml = '<StackPanel xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">' +
                "<FrameworkElement x:Name=`"${prefix}HasSteamMedia`" Visibility=`"{Binding HasSteam}`" />" +
                "<FrameworkElement x:Name=`"${prefix}HasTrailerMedia`" Visibility=`"{Binding HasTrailer}`" />" +
                "<FrameworkElement x:Name=`"${prefix}HasStoreMedia`" Visibility=`"{Binding HasStore}`" />" +
                "<FrameworkElement x:Name=`"${prefix}HasCapturesMedia`" Visibility=`"{Binding HasCaptures}`" />" +
                "<Grid x:Name=`"${prefix}SrcStoreHost`" Visibility=`"{Binding StoreHost}`" />" +
                "<Grid x:Name=`"${prefix}SrcCapturesHost`" Visibility=`"{Binding CapturesHost}`" />" +
                "<Grid x:Name=`"${prefix}SrcSteamHost`"><Grid.Style>" + $shStyleText + "</Grid.Style></Grid>" +
                "<Grid x:Name=`"${prefix}SrcTrailerHost`"><Grid.Style>" + $thStyleText + "</Grid.Style></Grid>" +
                "<DockPanel x:Name=`"${prefix}MediaHeader`"><DockPanel.Style>" + $mhStyle.OuterXml + "</DockPanel.Style></DockPanel>" +
                '</StackPanel>'
            $mediaHost = [Windows.Markup.XamlReader]::Parse($mediaTestXaml)
            $mhEl = $mediaHost.FindName("${prefix}MediaHeader")
            $shEl = $mediaHost.FindName("${prefix}SrcSteamHost")
            $thEl = $mediaHost.FindName("${prefix}SrcTrailerHost")

            # 9a. Loading / no media (even with both plugins installed) -> MediaHeader Collapsed (skeleton-only / empty)
            $mediaHost.DataContext = [pscustomobject]@{ SteamInstalled = $true; EmlInstalled = $true; EnableVideoPlayer = $true; HasSteam = 'Collapsed'; HasTrailer = 'Collapsed'; HasStore = 'Collapsed'; HasCaptures = 'Collapsed'; StoreHost = 'Collapsed'; CapturesHost = 'Collapsed' }
            Assert-Visibility $mhEl Collapsed "$($theme.key)/$view MediaHeader hidden when no media loaded"

            # 9b. Only ONE media plugin installed (Steam only, screenshots loaded) -> MediaHeader Collapsed (no title or tabs)
            $mediaHost.DataContext = [pscustomobject]@{ SteamInstalled = $true; EmlInstalled = $false; EnableVideoPlayer = $false; HasSteam = 'Visible'; HasTrailer = 'Collapsed'; HasStore = 'Collapsed'; HasCaptures = 'Collapsed'; StoreHost = 'Collapsed'; CapturesHost = 'Collapsed' }
            Assert-Visibility $mhEl Collapsed "$($theme.key)/$view MediaHeader hidden with single plugin"

            # 9c. Both Steam + Trailer plugins installed, ONLY Steam screenshots loaded -> MediaHeader Visible, Steam Enabled, Trailer Disabled
            $mediaHost.DataContext = [pscustomobject]@{ SteamInstalled = $true; EmlInstalled = $true; EnableVideoPlayer = $true; HasSteam = 'Visible'; HasTrailer = 'Collapsed'; HasStore = 'Collapsed'; HasCaptures = 'Collapsed'; StoreHost = 'Collapsed'; CapturesHost = 'Collapsed' }
            Assert-Visibility $mhEl Visible "$($theme.key)/$view MediaHeader visible with 2 plugins + Steam media"
            Assert-Visibility $shEl Visible "$($theme.key)/$view SrcSteamHost visible"
            Assert-Visibility $thEl Visible "$($theme.key)/$view SrcTrailerHost visible when disabled"
            if (-not $shEl.IsEnabled) { throw "$view SrcSteamHost expected IsEnabled=True when Steam media loaded" }
            if ($thEl.IsEnabled) { throw "$view SrcTrailerHost expected IsEnabled=False when Trailer unavailable" }

            # 9d. Both Steam + Trailer plugins installed, ONLY Trailer available -> MediaHeader Visible, Steam Disabled, Trailer Enabled
            $mediaHost.DataContext = [pscustomobject]@{ SteamInstalled = $true; EmlInstalled = $true; EnableVideoPlayer = $true; HasSteam = 'Collapsed'; HasTrailer = 'Visible'; HasStore = 'Collapsed'; HasCaptures = 'Collapsed'; StoreHost = 'Collapsed'; CapturesHost = 'Collapsed' }
            Assert-Visibility $mhEl Visible "$($theme.key)/$view MediaHeader visible with 2 plugins + Trailer media"
            if ($shEl.IsEnabled) { throw "$view SrcSteamHost expected IsEnabled=False when Steam screenshots unavailable" }
            if (-not $thEl.IsEnabled) { throw "$view SrcTrailerHost expected IsEnabled=True when Trailer available" }

            # 9e. HasSteamMedia is deterministic on SteamScreenshotsGameScope + PluginStatus (never waits on async IsControlVisible)
            $hasSteamNode = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}HasSteamMedia']")
            if (-not $hasSteamNode) { throw "$view missing ${prefix}HasSteamMedia" }
            if ($hasSteamNode.OuterXml -match 'IsControlVisible') { throw "$view ${prefix}HasSteamMedia must not depend on async IsControlVisible (causes tab flip/pop-in)" }
            $hsStyle = $hasSteamNode.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
            $hsStyleText = $hsStyle.OuterXml -replace '\{PluginStatus [^}]+\}', '{Binding SteamInstalled}'
            $hsHost = [Windows.Markup.XamlReader]::Parse('<StackPanel xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"><Grid x:Name="SteamScreenshotsGameScope" Visibility="{Binding Scope}" /><FrameworkElement x:Name="HS"><FrameworkElement.Style>' + $hsStyleText + '</FrameworkElement.Style></FrameworkElement></StackPanel>')
            $hsEl = $hsHost.FindName('HS')
            $hsHost.DataContext = [pscustomobject]@{ Scope = 'Visible'; SteamInstalled = $true }
            Assert-Visibility $hsEl Visible "$($theme.key)/$view HasSteamMedia visible immediately at t=0ms on Steam game"
            $hsHost.DataContext = [pscustomobject]@{ Scope = 'Collapsed'; SteamInstalled = $true }
            Assert-Visibility $hsEl Collapsed "$($theme.key)/$view HasSteamMedia collapsed immediately on non-Steam game"

            # 9f. TrailerHoldActive keeps HasTrailerMedia Visible during 0.65s game-switch check only when Trailer tab is active
            $holdNode = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}TrailerHoldActive']")
            $hasTrailerNode = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}HasTrailerMedia']")
            if (-not $holdNode -or -not $hasTrailerNode) { throw "$view missing ${prefix}TrailerHoldActive or ${prefix}HasTrailerMedia" }
            $holdStyleText = ($holdNode.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]').OuterXml -replace '\{PluginStatus [^}]+\}', '{Binding EmlInstalled}') -replace '\{PluginSettings [^}]+\}', '{Binding EnableVideoPlayer}'
            $htStyleText = ($hasTrailerNode.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]').OuterXml -replace '\{PluginSettings Plugin=ExtraMetadataLoader, Path=IsAnyVideoAvailable, FallbackValue=False\}', '{Binding IsAnyVideoAvailable}') -replace '\{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableVideoPlayer, FallbackValue=False\}', '{Binding EnableVideoPlayer}'
            $trHost = [Windows.Markup.XamlReader]::Parse(
                '<StackPanel xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">' +
                "<FrameworkElement x:Name=`"${prefix}TrailerCheckPending`" Visibility=`"{Binding Pending}`" />" +
                "<RadioButton x:Name=`"${prefix}SrcTrailer`" IsChecked=`"{Binding SrcTrailerChecked}`" />" +
                "<FrameworkElement x:Name=`"${prefix}TrailerHoldActive`"><FrameworkElement.Style>" + $holdStyleText + '</FrameworkElement.Style></FrameworkElement>' +
                "<FrameworkElement x:Name=`"${prefix}HasTrailerMedia`"><FrameworkElement.Style>" + $htStyleText + '</FrameworkElement.Style></FrameworkElement></StackPanel>'
            )
            $holdEl = $trHost.FindName("${prefix}TrailerHoldActive")
            $htEl = $trHost.FindName("${prefix}HasTrailerMedia")
            $trHost.DataContext = [pscustomobject]@{ Pending = 'Visible'; SrcTrailerChecked = $true; EmlInstalled = $true; EnableVideoPlayer = $true; IsAnyVideoAvailable = $false }
            Assert-Visibility $holdEl Visible "$($theme.key)/$view TrailerHoldActive stays Visible while EML checks new game"
            Assert-Visibility $htEl Visible "$($theme.key)/$view HasTrailerMedia stays Visible during hold (no Steam flash)"
            $trHost.DataContext = [pscustomobject]@{ Pending = 'Collapsed'; SrcTrailerChecked = $true; EmlInstalled = $true; EnableVideoPlayer = $true; IsAnyVideoAvailable = $false }
            Assert-Visibility $holdEl Collapsed "$($theme.key)/$view TrailerHoldActive drops after 0.65s"
            Assert-Visibility $htEl Collapsed "$($theme.key)/$view HasTrailerMedia collapses after hold when no trailer exists"
            $trHost.DataContext = [pscustomobject]@{ Pending = 'Visible'; SrcTrailerChecked = $false; EmlInstalled = $true; EnableVideoPlayer = $true; IsAnyVideoAvailable = $false }
            Assert-Visibility $holdEl Collapsed "$($theme.key)/$view TrailerHoldActive stays Collapsed when Steam tab is selected"
            Assert-Visibility $htEl Collapsed "$($theme.key)/$view HasTrailerMedia stays Collapsed when Steam tab is selected and no trailer"

            # 10. Full-width standard theme TabControl (HeaderOnly collapses content box & stretches HeaderBorder; TabItems clickable)
            $tabCtrlNode = $xml.SelectSingleNode("//*[local-name()='TabControl' and @*[local-name()='Name']='${prefix}TabControl']")
            if (-not $tabCtrlNode) { throw "$view missing standard theme <TabControl x:Name='${prefix}TabControl'>" }
            if ($tabCtrlNode.GetAttribute('Tag') -ne 'HeaderOnly' -or $tabCtrlNode.GetAttribute('HorizontalAlignment') -ne 'Stretch') {
                throw "$view ${prefix}TabControl must set Tag='HeaderOnly' and HorizontalAlignment='Stretch'"
            }
            $tabItems = @($tabCtrlNode.SelectNodes("./*[local-name()='TabItem']"))
            if ($tabItems.Count -ne 6) { throw "$view ${prefix}TabControl expected 6 TabItems, got $($tabItems.Count)" }
            foreach ($ti in $tabItems) {
                if ($ti.GetAttribute('Focusable') -eq 'False') { throw "$view <TabItem> inside ${prefix}TabControl must not set Focusable='False'" }
            }

            # 11. SteamDB overlay button workaround for NewsViewer cache-hit steamId bug (Finding F21)
            $sdbUrlNode = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}SteamDbUrl']")
            $sdbBtnNode = $xml.SelectSingleNode("//*[@*[local-name()='Name']='${prefix}SteamDbOverlayButton']")
            if (-not $sdbUrlNode -or -not $sdbBtnNode) { throw "$view missing ${prefix}SteamDbUrl or ${prefix}SteamDbOverlayButton (Finding F21)" }
            if ($sdbBtnNode.GetAttribute('Command') -notmatch 'GlobalCommands\.NavigateUrlCommand') {
                throw "$view ${prefix}SteamDbOverlayButton must use {x:Static GlobalCommands.NavigateUrlCommand}"
            }
            $sdbStyle = $sdbBtnNode.SelectSingleNode('./*[contains(local-name(),".Style")]/*[local-name()="Style"]')
            $sdbStyleText = ($sdbStyle.OuterXml -replace 'xmlns="[^"]*"', '') -replace '\{StaticResource MathConverter\}', '{StaticResource TestMath}'
            $sdbStyleText = $sdbStyleText -replace 'ActualWidth', 'Width'
            $sdbWrap = '<Grid xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:math="clr-namespace:HexInnovation;assembly=' + $mathAsm.GetName().Name + '"><Grid.Resources><math:MathConverter x:Key="TestMath" /></Grid.Resources>' +
                '<TextBlock x:Name="UrlEl" Visibility="Collapsed" Text="{Binding Game.GameId, StringFormat=''https://steamdb.info/app/{0}/graphs/''}" />' +
                '<Border x:Name="NewsViewer_PlayersInGameViewerControl" Width="{Binding PillWidth}" />' +
                '<Button x:Name="SdbBtn"><Button.Style>' + $sdbStyleText + '</Button.Style></Button></Grid>'
            $sdbHost = [Windows.Markup.XamlReader]::Parse($sdbWrap)
            $sdbBtn = $sdbHost.FindName('SdbBtn')
            $sdbUrl = $sdbHost.FindName('UrlEl')
            $sdbHost.DataContext = [pscustomobject]@{ PillWidth = 96.0; Game = [pscustomobject]@{ PluginId = [Guid]'cb91dfc9-b977-43bf-8e70-55f46e410fab'; GameId = '250900' } }
            Assert-Visibility $sdbBtn Visible "$($theme.key)/$view SteamDbOverlayButton visible on Steam game with loaded player count"
            if ($sdbUrl.Text -ne 'https://steamdb.info/app/250900/graphs/') { throw "$view SteamDbUrl formatted unexpected URL '$($sdbUrl.Text)'" }
            $sdbHost.DataContext = [pscustomobject]@{ PillWidth = 0.0; Game = [pscustomobject]@{ PluginId = [Guid]'cb91dfc9-b977-43bf-8e70-55f46e410fab'; GameId = '250900' } }
            Assert-Visibility $sdbBtn Collapsed "$($theme.key)/$view SteamDbOverlayButton collapsed while player count not loaded"
            $sdbHost.DataContext = [pscustomobject]@{ PillWidth = 96.0; Game = [pscustomobject]@{ PluginId = [Guid]'e3c26a3d-d695-4cb7-a769-5ff7612c7edd'; GameId = 'wow' } }
            Assert-Visibility $sdbBtn Collapsed "$($theme.key)/$view SteamDbOverlayButton collapsed on non-Steam game"
        }

        # 10b. DefaultControls/TabControl.xaml real WPF HeaderOnly single-row layout test (1 row at 520px with 6 wide tabs, ContentPanel collapsed, HeaderBorder stretched)
        $tcFile = Join-Path $srcDir 'DefaultControls/TabControl.xaml'
        [xml]$tcDoc = Get-Content $tcFile -Raw
        $tcStyle = $tcDoc.SelectSingleNode("//*[local-name()='Style' and (@TargetType='{x:Type TabControl}' or @TargetType='TabControl')]")
        if (-not $tcStyle) { throw "DefaultControls/TabControl.xaml missing TabControl Style" }
        $hdrTrigger = $tcStyle.SelectSingleNode(".//*[local-name()='Trigger' and @Property='Tag' and @Value='HeaderOnly']")
        if (-not $hdrTrigger) { throw "DefaultControls/TabControl.xaml missing Tag='HeaderOnly' Trigger" }
        $hdrTpl = $hdrTrigger.SelectSingleNode(".//*[local-name()='ControlTemplate']")
        if (-not $hdrTpl) { throw "DefaultControls/TabControl.xaml HeaderOnly trigger must supply a single-row ControlTemplate" }
        $viewboxNode = $hdrTpl.SelectSingleNode(".//*[local-name()='Viewbox' and @*[local-name()='Name']='HeaderSingleRowBox' and @StretchDirection='DownOnly']")
        if (-not $viewboxNode) { throw "DefaultControls/TabControl.xaml HeaderOnly template must wrap HeaderPanel in <Viewbox x:Name='HeaderSingleRowBox' StretchDirection='DownOnly'>" }
        if (-not $viewboxNode.SelectSingleNode(".//*[local-name()='TabPanel' and @IsItemsHost='True']")) {
            throw "DefaultControls/TabControl.xaml HeaderSingleRowBox must wrap <TabPanel IsItemsHost='True'>"
        }
        $hdrContentHost = $hdrTpl.SelectSingleNode(".//*[@*[local-name()='Name']='PART_SelectedContentHost']")
        $hdrContentCollapsed = $false
        $curNode = $hdrContentHost
        while ($curNode -and $curNode -ne $hdrTpl) {
            if ($curNode.GetAttribute -and $curNode.GetAttribute('Visibility') -eq 'Collapsed') { $hdrContentCollapsed = $true; break }
            $curNode = $curNode.ParentNode
        }
        if (-not $hdrContentCollapsed) { throw "DefaultControls/TabControl.xaml HeaderOnly template must collapse its content container" }
        $hdrBorder = $hdrTpl.SelectSingleNode(".//*[@*[local-name()='Name']='HeaderBorder']")
        if ($hdrBorder -and $hdrBorder.GetAttribute('HorizontalAlignment') -ne 'Stretch') {
            throw "DefaultControls/TabControl.xaml HeaderOnly template must stretch HeaderBorder to full width"
        }
        $hdrRule = $hdrTpl.SelectSingleNode(".//*[@*[local-name()='Name']='HeaderRule']")
        if ($hdrRule) {
            $hrMargin = $hdrRule.GetAttribute('Margin')
            if ($hrMargin -and $hrMargin -ne '0' -and $hrMargin -notmatch ',0$') {
                throw "DefaultControls/TabControl.xaml HeaderOnly HeaderRule must have bottom margin 0 (found '$hrMargin') so underlines stay aligned"
            }
        }
        # Live WPF layout assertion: instantiate the real HeaderOnly ControlTemplate at 520px with 6 wide tabs (780px total) and prove all 6 tabs stay on 1 single row
        $hdrTplXml = $hdrTpl.OuterXml -replace 'xmlns="[^"]*"', ''
        $tcTestHost = [Windows.Markup.XamlReader]::Parse(@"
<Grid xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
      xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
      Width="520">
  <TabControl x:Name="TcTest" Tag="HeaderOnly" HorizontalAlignment="Stretch" VerticalAlignment="Top" SelectedIndex="0">
    <TabControl.Template>
      $hdrTplXml
    </TabControl.Template>
    <TabItem><TabItem.Header><Border Width="130" Height="28" /></TabItem.Header></TabItem>
    <TabItem><TabItem.Header><Border Width="130" Height="28" /></TabItem.Header></TabItem>
    <TabItem><TabItem.Header><Border Width="130" Height="28" /></TabItem.Header></TabItem>
    <TabItem><TabItem.Header><Border Width="130" Height="28" /></TabItem.Header></TabItem>
    <TabItem><TabItem.Header><Border Width="130" Height="28" /></TabItem.Header></TabItem>
    <TabItem><TabItem.Header><Border Width="130" Height="28" /></TabItem.Header></TabItem>
  </TabControl>
</Grid>
"@)
        $tcTestHost.Measure([Windows.Size]::new(520, 400))
        $tcTestHost.Arrange([Windows.Rect]::new(0, 0, 520, 400))
        $tcTestHost.UpdateLayout()
        $tcTest = $tcTestHost.FindName('TcTest')
        $tabYs = @($tcTest.Items | ForEach-Object { $_.TranslatePoint([Windows.Point]::new(0, 0), $tcTest).Y })
        $ySpread = ($tabYs | Measure-Object -Maximum).Maximum - ($tabYs | Measure-Object -Minimum).Minimum
        if ($ySpread -gt 6 -or $tcTest.ActualHeight -gt 52) {
            throw "DefaultControls/TabControl.xaml HeaderOnly wrapped onto multiple rows at 520px (ySpread=$([math]::Round($ySpread,1)), height=$([math]::Round($tcTest.ActualHeight,1)), Ys=$(($tabYs | ForEach-Object { [math]::Round($_,1) }) -join ','))"
        }

        $count++
    } catch {
        $failures.Add("$($theme.key): $($_.Exception.Message)") | Out-Null
    }
}

if ($failures.Count) {
    $failures | ForEach-Object { Write-Host "FAIL: $_" }
    throw "$($failures.Count) theme(s) failed; $count passed."
}
Write-Host "PASS: $count theme(s) passed real WPF media height parity, trailer controls, recent achievements math, GameActivity expand click, ThemeModifier gates, and scroll-edge arrows."
