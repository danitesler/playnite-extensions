# Verifies every theme's DetailsViewGameOverview and GridViewGameOverview honor GameActionButtonsPosition
# (0 = Bottom under title [default], 1 = Left of title, 2 = Right of title, 3 = Top above title) dynamically
# via ThemeModifier, with zero overlap, clean alignment, and no fixed-height ancestor clipping.
# Run with pwsh -STA -File tests/wpf/ActionButtonsPositionRegressionTests.ps1.
param([string[]]$Keys = @())
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore
if ([Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') { throw 'Run with pwsh -STA.' }
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$themes = (Get-Content "$root/src/extensions.json" -Raw | ConvertFrom-Json).extensions | Where-Object kind -eq theme
if ($Keys.Count) { $themes = $themes | Where-Object key -in ($Keys -split ',') }

$ns = 'http://schemas.microsoft.com/winfx/2006/xaml/presentation'
$xNs = 'http://schemas.microsoft.com/winfx/2006/xaml'

function Keep-Properties($source, $clone) {
    foreach ($child in $source.ChildNodes) {
        if ($child -is [Xml.XmlElement] -and $child.LocalName.Contains('.')) {
            $clone.AppendChild($child.CloneNode($true)) | Out-Null
        }
    }
}

function Add-Probe($parent, [string]$name, [double]$width, [double]$height, [string]$margin) {
    $probe = $parent.OwnerDocument.CreateElement('Border', $ns)
    $probe.SetAttribute('Name', $name)
    $probe.SetAttribute($(if ($name -like '*Pill*' -or $name -eq 'TitleProbe') { 'MinWidth' } else { 'Width' }), "$width")
    $probe.SetAttribute('Height', "$height")
    if ($name -like '*Pill*') { $probe.SetAttribute('HorizontalAlignment', 'Left') }
    if ($margin) { $probe.SetAttribute('Margin', $margin) }
    $parent.AppendChild($probe)
}

function Get-CenterY($element, $relativeTo) {
    $element.TranslatePoint([Windows.Point]::new(0, 0), $relativeTo).Y + $element.ActualHeight / 2
}

function Settle($control, [double]$width) {
    foreach ($i in 1..5) {
        $control.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::DataBind)
        $control.Measure([Windows.Size]::new($width, 600))
        $control.Arrange([Windows.Rect]::new(0, 0, $width, 600))
        $control.UpdateLayout()
    }
}

$layoutChecks = 0
foreach ($theme in $themes) {
    foreach ($spec in @(@('Details', 'Views/DetailsViewGameOverview.xaml', 1100.0), @('Grid', 'Views/GridViewGameOverview.xaml', 520.0))) {
        $prefix = $spec[0]
        $rel = $spec[1]
        $viewportW = [double]$spec[2]
        [xml]$xml = Get-Content "$root/$($theme.dir)/src/$rel" -Raw
        $layoutName = "${prefix}HeroHeaderLayout"
        $titleName = "${prefix}HeroTitleHost"
        $actionsName = "${prefix}HeroActionsHost"
        $layoutNode = $xml.SelectSingleNode("//*[@*[local-name()='Name']='$layoutName']")
        $titleNode = if ($layoutNode) { $layoutNode.SelectSingleNode(".//*[@*[local-name()='Name']='$titleName']") } else { $null }
        $actionsNode = if ($layoutNode) { $layoutNode.SelectSingleNode(".//*[@*[local-name()='Name']='$actionsName']") } else { $null }
        if (-not $layoutNode -or -not $titleNode -or -not $actionsNode) {
            throw "$($theme.key) $prefix`: missing $layoutName / $titleName / $actionsName"
        }

        # Build live WPF test tree using the theme's exact HeroHeaderLayout, HeroTitleHost style, and HeroActionsHost style.
        $layoutClone = $layoutNode.CloneNode($false)
        $layoutClone.RemoveAttribute('Margin')
        $layoutClone.RemoveAttribute('MaxWidth')
        $layoutClone.RemoveAttribute('Grid.Row')
        $layoutClone.RemoveAttribute('Grid.Column')
        $layoutClone.RemoveAttribute('DockPanel.Dock')
        Keep-Properties $layoutNode $layoutClone
        # The cover-anchor margin needs its row (TitleOverflowRegressionTests covers it).
        foreach ($m in @($layoutClone.ChildNodes | Where-Object { $_.LocalName.EndsWith('.Margin') })) { $layoutClone.RemoveChild($m) | Out-Null }

        # The title block as themes stack it: player-count pill, the icon + title row, then any title companion.
        $titleClone = $titleNode.CloneNode($false)
        Keep-Properties $titleNode $titleClone
        $titleStackProbe = $xml.CreateElement('StackPanel', $ns)
        $pillNode = $titleNode.SelectSingleNode(".//*[@*[local-name()='Name']='${prefix}PlayersInGamePillHost']")
        if ($pillNode) { Add-Probe $titleStackProbe "${prefix}PlayersInGamePillHost" 160 23 $pillNode.GetAttribute('Margin') | Out-Null }
        $insetNode = $titleNode.SelectSingleNode(".//*[@*[local-name()='Name']='${prefix}HeroTitleInset']")
        if (-not $insetNode) { throw "$($theme.key) $prefix`: missing ${prefix}HeroTitleInset (run scripts/game-action-buttons-position.mjs)" }
        $rowProbe = $xml.CreateElement('DockPanel', $ns)
        $rowProbe.AppendChild($insetNode.CloneNode($true)) | Out-Null
        Add-Probe $rowProbe 'TitleProbe' 160 44 '' | Out-Null
        $titleStackProbe.AppendChild($rowProbe) | Out-Null
        $titleClone.AppendChild($titleStackProbe) | Out-Null
        $companionNode = $titleNode.SelectSingleNode(".//*[@*[local-name()='Name']='${prefix}HeroTitleCompanion']")
        if ($companionNode) { Add-Probe $titleClone "${prefix}HeroTitleCompanion" 120 16 $companionNode.GetAttribute('Margin') | Out-Null }

        # The real actions host (mirrors included) with the button box swapped for a buttons row + HLTB bar.
        $actionsClone = $actionsNode.CloneNode($true)
        $stackNode = $actionsClone.SelectSingleNode(".//*[@*[local-name()='Name']='${prefix}HeroActionsStack']")
        if (-not $stackNode) { throw "$($theme.key) $prefix`: missing ${prefix}HeroActionsStack (run scripts/game-action-buttons-position.mjs)" }
        $hltbNode = $stackNode.SelectSingleNode(".//*[@*[local-name()='Name']='HowLongToBeat_PluginProgressBar']/..")
        $hltbName = if ($hltbNode) { $hltbNode.GetAttribute('Name', $xNs) } else { '' }
        if ($hltbNode -and -not $hltbName) { throw "$($theme.key) $prefix`: HowLongToBeat bar wrapper needs a name so Left/Right can mirror it" }
        $boxes = @($stackNode.ChildNodes | Where-Object { $_ -is [Xml.XmlElement] -and -not $_.LocalName.Contains('.') -and $_.GetAttribute('Name', $xNs) -notlike "${prefix}HeroActionsMirror*" })
        if ($boxes.Count -ne 1) { throw "$($theme.key) $prefix`: expected one button box in ${prefix}HeroActionsStack, found $($boxes.Count)" }
        $boxProbe = $xml.CreateElement('StackPanel', $ns)
        # The element the title inset measures: either the box itself or the button row above the HLTB bar.
        if ($insetNode.GetAttribute('Height') -notmatch 'ElementName=(\w+)') { throw "$($theme.key) $prefix`: ${prefix}HeroTitleInset must follow the button row height" }
        $buttonsName = $Matches[1]
        $buttonsNode = $stackNode.SelectSingleNode(".//*[@*[local-name()='Name']='$buttonsName']")
        if (-not $buttonsNode) { throw "$($theme.key) $prefix`: ${prefix}HeroTitleInset measures '$buttonsName', which is not in the button box" }
        if ($buttonsNode -eq $boxes[0]) {
            $boxProbe.SetAttribute('Name', $buttonsName)
            Add-Probe $boxProbe 'ActionsProbe' 240 48 '' | Out-Null
        } else {
            $buttonsProbe = $xml.CreateElement('StackPanel', $ns)
            $buttonsProbe.SetAttribute('Name', $buttonsName)
            Add-Probe $buttonsProbe 'ActionsProbe' 240 48 '' | Out-Null
            $boxProbe.AppendChild($buttonsProbe) | Out-Null
        }
        if ($hltbNode) { Add-Probe $boxProbe $hltbName 240 18 $hltbNode.GetAttribute('Margin') | Out-Null }
        $stackNode.ReplaceChild($boxProbe, $boxes[0]) | Out-Null

        $layoutClone.AppendChild($titleClone) | Out-Null
        $layoutClone.AppendChild($actionsClone) | Out-Null

        $markup = '<ContentControl xmlns="' + $ns + '" xmlns:x="' + $xNs + '" xmlns:sys="clr-namespace:System;assembly=mscorlib">' +
            '<ContentControl.Resources><sys:Int32 x:Key="GameActionButtonsPosition">0</sys:Int32></ContentControl.Resources>' +
            '<ContentControl.Template><ControlTemplate TargetType="ContentControl"><Grid VerticalAlignment="Top">' +
            $layoutClone.OuterXml +
            '</Grid></ControlTemplate></ContentControl.Template></ContentControl>'

        $hostControl = [Windows.Markup.XamlReader]::Parse($markup)
        $hostControl.ApplyTemplate() | Out-Null
        $layout = $hostControl.Template.FindName($layoutName, $hostControl)
        $titleHost = $hostControl.Template.FindName($titleName, $hostControl)
        $actionsHost = $hostControl.Template.FindName($actionsName, $hostControl)

        foreach ($pos in 0, 1, 2, 3, 0) {
            $hostControl.Resources['GameActionButtonsPosition'] = [int]$pos
            Settle $hostControl $viewportW

            $tp = $titleHost.TranslatePoint([Windows.Point]::new(0, 0), $layout)
            $ap = $actionsHost.TranslatePoint([Windows.Point]::new(0, 0), $layout)
            $tw = $titleHost.ActualWidth; $th = $titleHost.ActualHeight
            $aw = $actionsHost.ActualWidth; $ah = $actionsHost.ActualHeight
            $lw = $layout.ActualWidth; $lh = $layout.ActualHeight

            if ($tw -le 0 -or $th -le 0 -or $aw -lt 239.5 -or $ah -le 0) {
                throw "$($theme.key) $prefix pos=$pos`: collapsed host (title=${tw}x${th}, actions=${aw}x${ah})"
            }
            if ([math]::Abs($lw - $viewportW) -gt 0.5) {
                throw "$($theme.key) $prefix pos=$pos`: HeroHeaderLayout did not stretch to viewport ($lw vs $viewportW)"
            }

            switch ($pos) {
                0 {
                    # Bottom (default): actions below title, left-aligned
                    if ($ap.Y -lt $tp.Y + $th + 10 -or $ap.X -gt 0.5 -or $tp.X -gt 0.5) {
                        throw "$($theme.key) $prefix pos=0 (Bottom): expected actions under title at left (title=$tp ${tw}x${th}, actions=$ap ${aw}x${ah})"
                    }
                    if ($lh -lt $th + $ah + 10) {
                        throw "$($theme.key) $prefix pos=0 (Bottom): layout height clipped ($lh)"
                    }
                }
                1 {
                    # Left: actions left of the icon + title row, player-count pill over the buttons
                    $rowX = $hostControl.Template.FindName('TitleProbe', $hostControl).TranslatePoint([Windows.Point]::new(0, 0), $layout).X
                    $pill = $hostControl.Template.FindName("${prefix}PlayersInGamePillHost", $hostControl)
                    if ($pill) {
                        $pp = $pill.TranslatePoint([Windows.Point]::new(0, 0), $layout)
                        $bp = $hostControl.Template.FindName('ActionsProbe', $hostControl).TranslatePoint([Windows.Point]::new(0, 0), $layout)
                        if ([math]::Abs($pp.X) -gt 0.5 -or $pp.Y + $pill.ActualHeight -gt $bp.Y + 0.5) {
                            throw "$($theme.key) $prefix pos=1 (Left): expected the player-count pill over the buttons (pill=$pp, buttons=$bp)"
                        }
                    }
                    # Grid view reserves a 38px slot left of Play for the close X (LeftSidePanelCloseButton).
                    $slot = if ($prefix -eq 'Grid') { 38 } else { 0 }
                    if ($ap.X -gt $slot + 0.5 -or $rowX -lt $ap.X + $aw + 14) {
                        throw "$($theme.key) $prefix pos=1 (Left): expected actions left of title (title=$tp ${tw}x${th}, actions=$ap ${aw}x${ah})"
                    }
                }
                2 {
                    # Right: actions right of title, aligned flush right
                    if ($tp.X -gt 0.5 -or $ap.X -lt $tp.X + $tw + 14 -or [math]::Abs(($ap.X + $aw) - $lw) -gt 0.5) {
                        throw "$($theme.key) $prefix pos=2 (Right): expected actions right-aligned across from title (title=$tp ${tw}x${th}, actions=$ap ${aw}x${ah}, layoutW=$lw)"
                    }
                }
                3 {
                    # Top: actions above title, left-aligned
                    if ($tp.Y -lt $ap.Y + $ah + 10 -or $ap.X -gt 0.5 -or $tp.X -gt 0.5) {
                        throw "$($theme.key) $prefix pos=3 (Top): expected actions above title at left (title=$tp ${tw}x${th}, actions=$ap ${aw}x${ah})"
                    }
                    if ($lh -lt $th + $ah + 10) {
                        throw "$($theme.key) $prefix pos=3 (Top): layout height clipped ($lh)"
                    }
                }
            }
            if ($pos -in 1, 2) {
                # Buttons stay centered on the icon + title row whatever is stacked around it.
                $row = $hostControl.Template.FindName('TitleProbe', $hostControl)
                $buttons = $hostControl.Template.FindName('ActionsProbe', $hostControl)
                $optional = @("${prefix}PlayersInGamePillHost", $hltbName, "${prefix}HeroTitleCompanion" | Where-Object { $_ } |
                    ForEach-Object { $hostControl.Template.FindName($_, $hostControl) } | Where-Object { $_ })
                foreach ($mask in 0..([math]::Pow(2, $optional.Count) - 1)) {
                    for ($n = 0; $n -lt $optional.Count; $n++) {
                        $optional[$n].Visibility = if ($mask -band (1 -shl $n)) { 'Collapsed' } else { 'Visible' }
                    }
                    Settle $hostControl $viewportW
                    $off = (Get-CenterY $buttons $layout) - (Get-CenterY $row $layout)
                    if ([math]::Abs($off) -gt 1) {
                        throw "$($theme.key) $prefix pos=$pos mask=$mask`: buttons are $off px off the icon + title row center"
                    }
                    $pill = $hostControl.Template.FindName("${prefix}PlayersInGamePillHost", $hostControl)
                    if ($pos -eq 1 -and $pill -and $pill.Visibility -eq 'Visible') {
                        foreach ($buttonHeight in 72, 48) {
                            $buttons.Height = $buttonHeight
                            Settle $hostControl $viewportW
                            $gap = $buttons.TranslatePoint([Windows.Point]::new(0, 0), $layout).Y -
                                $pill.TranslatePoint([Windows.Point]::new(0, 0), $layout).Y - $pill.ActualHeight
                            $off = (Get-CenterY $buttons $layout) - (Get-CenterY $row $layout)
                            if ($gap -lt 13.5 -or [math]::Abs($off) -gt 1) {
                                throw "$($theme.key) $prefix mask=$mask buttons=$buttonHeight`: player-count pill gap $gap (need 14+), center offset $off"
                            }
                        }
                    }
                    $layoutChecks++
                }
                foreach ($element in $optional) { $element.Visibility = 'Visible' }
            }
            $layoutChecks++
        }
    }
}

Write-Host "PASS: $(@($themes).Count) themes, $layoutChecks live Details/Grid action-button position checks (Bottom/Left/Right/Top)."
