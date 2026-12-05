# A long game title grows down from its first line (both game pages, every GameActionButtonsPosition):
# the icon, the title's first line, the buttons and the player-count pill stay exactly where a one-line
# title puts them; only what sits under the header moves down, by the extra lines, and nothing overlaps.
# Uses each theme's real icon + title row (plugin-only markup stripped) and probes for the buttons and pill.
# Run with pwsh -STA -File tests/wpf/TitleOverflowRegressionTests.ps1.
param([string]$PlaynitePath = (Join-Path $env:LOCALAPPDATA 'Playnite'), [string[]]$Keys = @())
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore
if ([Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') { throw 'Run with pwsh -STA.' }
[Reflection.Assembly]::LoadFrom((Join-Path $PlaynitePath 'MathConverter.dll')) | Out-Null
$converterAssembly = [HexInnovation.MathConverter].Assembly.GetName().Name
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$themes = (Get-Content "$root/src/extensions.json" -Raw | ConvertFrom-Json).extensions | Where-Object kind -eq theme
if ($Keys.Count) { $themes = $themes | Where-Object key -in ($Keys -split ',') }

$ns = 'http://schemas.microsoft.com/winfx/2006/xaml/presentation'
$xNs = 'http://schemas.microsoft.com/winfx/2006/xaml'
# Markup that only resolves inside Playnite (plugin state, settings, theme files, static members, theme styles).
$foreign = '\{(PluginSettings|PluginStatus|Settings|ThemeFile|MainViewModel|x:Static)\b|StaticResource (?!MathConverter)'

function Get-Named($node, [string]$name) { $node.SelectSingleNode(".//*[@*[local-name()='Name']='$name']") }

function Remove-Foreign($node) {
    foreach ($el in @($node.SelectNodes('.//*'))) {
        if (-not $el.ParentNode) { continue }
        if ($el.NamespaceURI -ne $ns) { $el.ParentNode.RemoveChild($el) | Out-Null; continue }
        if ($el.LocalName.Contains('.') -and $el.OuterXml -match $foreign) { $el.ParentNode.RemoveChild($el) | Out-Null; continue }
        foreach ($attr in @($el.Attributes)) {
            if (($attr.NamespaceURI -and $attr.NamespaceURI -notin $xNs, 'http://www.w3.org/2000/xmlns/') -or $attr.Value -match $foreign) {
                $el.Attributes.Remove($attr) | Out-Null
            }
        }
    }
}

function Settle($control, [double]$width) {
    foreach ($i in 1..6) {
        $control.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::DataBind)
        $control.Measure([Windows.Size]::new($width, 4000))
        $control.Arrange([Windows.Rect]::new(0, 0, $width, $control.DesiredSize.Height))
        $control.UpdateLayout()
    }
}

$short = 'Dota 2'
$long = 'World of Warcraft: Forever and the Endless Chronicle of Azeroth Legends Remastered Collection Definitive Edition'
$failures = [Collections.Generic.List[string]]::new()
$checks = 0
foreach ($theme in $themes) {
    foreach ($spec in @(@('Details', 'Views/DetailsViewGameOverview.xaml', 1100.0), @('Grid', 'Views/GridViewGameOverview.xaml', 640.0))) {
        $prefix, $rel, $viewportW = $spec
        $where = "$($theme.key) $prefix"
        [xml]$xml = Get-Content "$root/$($theme.dir)/src/$rel" -Raw
        $layoutNode = Get-Named $xml "${prefix}HeroHeaderLayout"
        $titleNode = if ($layoutNode) { Get-Named $layoutNode "${prefix}HeroTitleHost" }
        $actionsNode = if ($layoutNode) { Get-Named $layoutNode "${prefix}HeroActionsHost" }
        if (-not $titleNode -or -not $actionsNode -or -not (Get-Named $titleNode 'PART_TextDisplayName')) {
            $failures.Add("${where}: missing ${prefix}HeroHeaderLayout / HeroTitleHost / HeroActionsHost / PART_TextDisplayName"); continue
        }

        $layoutClone = $layoutNode.CloneNode($false)
        foreach ($a in 'Margin', 'MaxWidth', 'Grid.Row', 'Grid.Column', 'Grid.RowSpan', 'Grid.ColumnSpan', 'DockPanel.Dock', 'VerticalAlignment') { $layoutClone.RemoveAttribute($a) }
        foreach ($child in $layoutNode.ChildNodes) { if ($child -is [Xml.XmlElement] -and $child.LocalName.Contains('.') -and -not $child.LocalName.EndsWith('.Margin')) { $layoutClone.AppendChild($child.CloneNode($true)) | Out-Null } }

        # The real title block; the player-count pill and the icon become fixed-size stand-ins.
        $titleClone = $titleNode.CloneNode($true)
        $pill = Get-Named $titleClone "${prefix}PlayersInGamePillHost"
        if ($pill) {
            $probe = $xml.CreateElement('Border', $ns)
            foreach ($a in 'Name', 'Margin') { $v = $pill.GetAttribute($a); if (-not $v) { $v = $pill.GetAttribute($a, $xNs) }; if ($v) { $probe.SetAttribute($a, $v) } }
            $probe.SetAttribute('Name', "${prefix}PlayersInGamePillHost"); $probe.SetAttribute('Width', '160'); $probe.SetAttribute('Height', '23'); $probe.SetAttribute('HorizontalAlignment', 'Left')
            $pill.ParentNode.ReplaceChild($probe, $pill) | Out-Null
        }
        foreach ($echo in @($titleClone.SelectNodes(".//*[local-name()='TextBlock'][contains(@Text,'ElementName=PART_TextDisplayName')]"))) {
            $echo.SetAttribute('Text', ($echo.GetAttribute('Text') -replace ',\s*Converter=\{StaticResource \w+\}', ''))
        }
        Remove-Foreign $titleClone
        $icon = Get-Named $titleClone 'PART_ImageIcon'
        if ($icon) { $icon.SetAttribute('Width', '48'); $icon.SetAttribute('Height', '48') }
        $titleText = Get-Named $titleClone 'PART_TextDisplayName'
        $titleText.SetAttribute('FontSize', $(if ($titleText.GetAttribute('FontSize') -match '^\d') { $titleText.GetAttribute('FontSize') } else { '36' }))

        # The real actions host (mirrors included) with the button box swapped for a 240x56 probe.
        $actionsClone = $actionsNode.CloneNode($true)
        $stack = Get-Named $actionsClone "${prefix}HeroActionsStack"
        $boxes = @($stack.ChildNodes | Where-Object { $_ -is [Xml.XmlElement] -and -not $_.LocalName.Contains('.') -and $_.GetAttribute('Name', $xNs) -notlike "${prefix}HeroActionsMirror*" })
        $inset = Get-Named $titleClone "${prefix}HeroTitleInset"
        $buttonsName = if ($inset -and $inset.GetAttribute('Height') -match 'ElementName=(\w+)') { $Matches[1] } else { 'ActionsProbe' }
        $boxProbe = $xml.CreateElement('Border', $ns)
        $boxProbe.SetAttribute('Name', $buttonsName); $boxProbe.SetAttribute('Width', '240'); $boxProbe.SetAttribute('Height', '56')
        $stack.ReplaceChild($boxProbe, $boxes[0]) | Out-Null
        Remove-Foreign $actionsClone

        $layoutClone.AppendChild($titleClone) | Out-Null
        $layoutClone.AppendChild($actionsClone) | Out-Null
        $markup = '<ContentControl xmlns="' + $ns + '" xmlns:x="' + $xNs + '" xmlns:sys="clr-namespace:System;assembly=mscorlib" xmlns:math="clr-namespace:HexInnovation;assembly=' + $converterAssembly + '">' +
            '<ContentControl.Resources><math:MathConverter x:Key="MathConverter" /><sys:Int32 x:Key="GameActionButtonsPosition">2</sys:Int32>' +
            '<sys:Double x:Key="FontSizeLargest">36</sys:Double><sys:Double x:Key="FontSizeLarger">24</sys:Double></ContentControl.Resources>' +
            '<ContentControl.Template><ControlTemplate TargetType="ContentControl"><StackPanel VerticalAlignment="Top">' +
            $layoutClone.OuterXml + '<Border x:Name="BelowProbe" Height="10" />' +
            '</StackPanel></ControlTemplate></ContentControl.Template></ContentControl>'
        try { $host_ = [Windows.Markup.XamlReader]::Parse($markup) } catch { $failures.Add("${where}: test tree did not load: $($_.Exception.Message)"); continue }
        $host_.ApplyTemplate() | Out-Null
        $find = { param($n) $host_.Template.FindName($n, $host_) }
        $layout = & $find "${prefix}HeroHeaderLayout"
        $text = & $find 'PART_TextDisplayName'
        # What the user sees: the overlay Grid of the title and its echo layers when there is one.
        $vis = & $find "${prefix}HeroTitleText"
        if (-not $vis) { $vis = $text }
        $line = & $find "${prefix}HeroTitleLine"
        $tracked = [ordered]@{ icon = (& $find 'PART_ImageIcon'); pill = (& $find "${prefix}PlayersInGamePillHost"); buttons = (& $find $buttonsName); title = $text }
        $top = { param($el) $el.TranslatePoint([Windows.Point]::new(0, 0), $layout).Y }
        # Drawn height in layout units (a title block may carry a LayoutTransform scale).
        $hgt = { param($el) $el.TransformToAncestor($layout).TransformBounds([Windows.Rect]::new(0, 0, $el.ActualWidth, $el.ActualHeight)).Height }

        foreach ($pos in 0, 1, 2, 3) {
            $host_.Resources['GameActionButtonsPosition'] = [int]$pos
            $text.Text = $short
            Settle $host_ $viewportW
            $lineH = $line.ActualHeight
            # A one-line title reserves nothing: the line reference matches it (overlays may add a constant nudge).
            $shortH = (& $hgt $vis)
            $reserved = (& $find "${prefix}HeroTitleOverflow").ActualHeight
            if ($reserved -gt 0.5 -or [math]::Abs($text.ActualHeight - $lineH) -gt 1) {
                $failures.Add("$where pos=${pos}: a one-line title reserves $reserved px (title $($text.ActualHeight) px, ${prefix}HeroTitleLine $lineH px)"); continue
            }
            $before = @{}
            foreach ($k in $tracked.Keys) { if ($tracked[$k] -and $tracked[$k].IsVisible) { $before[$k] = & $top $tracked[$k] } }
            $belowBefore = & $top (& $find 'BelowProbe')
            # Some themes nudge the title a pixel or two past its row on purpose; a long title may not hang further.
            $hangBelow = [math]::Max(0, (& $top $vis) + (& $hgt $vis) - $belowBefore)
            $hangButtons = [math]::Max(0, (& $top $vis) + (& $hgt $vis) - (& $top $tracked.buttons))

            # Anything drawn under the title inside the title block (subtitle, tagline) must move down with the extra lines.
            $titleHostEl = & $find "${prefix}HeroTitleHost"
            $shortBottom = (& $top $vis) + (& $hgt $vis)
            $skip = @($text, $line, (& $find "${prefix}HeroTitleOverflow"))
            for ($p = $vis; $p; $p = [Windows.Media.VisualTreeHelper]::GetParent($p)) { $skip += $p }
            $under = [Collections.Generic.List[object]]::new()
            $walk = [Collections.Generic.Queue[object]]::new(); $walk.Enqueue($titleHostEl)
            while ($walk.Count) {
                $el = $walk.Dequeue()
                for ($i = 0; $i -lt [Windows.Media.VisualTreeHelper]::GetChildrenCount($el); $i++) { $walk.Enqueue([Windows.Media.VisualTreeHelper]::GetChild($el, $i)) }
                if ($el -isnot [Windows.Controls.TextBlock] -or $skip -contains $el -or -not $el.IsVisible -or $el.ActualHeight -le 0) { continue }
                if ($el.Text -eq $text.Text) { continue }  # echo layers (shadow, outline) of the title
                $y = & $top $el
                if ($y -ge $shortBottom - 0.5) { $under.Add(@($el, $y)) }
            }

            $text.Text = $long
            Settle $host_ $viewportW
            $fullH = (& $hgt $vis)
            if ($text.TextWrapping -ne 'Wrap') {
                # Single-line by design (NoWrap / trimming): nothing may move.
                if ([math]::Abs($fullH - $shortH) -gt 1) { $failures.Add("$where pos=${pos}: non-wrapping title grew from $shortH to $fullH px") }
                $checks++; continue
            }
            if ($text.ActualHeight -lt $lineH * 1.8) { $failures.Add("$where pos=${pos}: long title did not wrap ($($text.ActualHeight) vs line $lineH px)"); continue }
            # The pages count whole lines in whole units (see titleOverflowExpr), so allow up to half a unit a line.
            $slack = [math]::Max(1.5, 0.5 * $text.ActualHeight / $lineH)
            foreach ($u in $under) {
                $d = (& $top $u[0]) - $u[1]
                if ($d -lt $fullH - $shortH - $slack) { $failures.Add("$where pos=${pos}: '$($u[0].Text)' under the title moved $([math]::Round($d, 1)) px, so the wrapped title covers it (needs $([math]::Round($fullH - $shortH, 1)))") }
            }
            foreach ($k in $before.Keys) {
                $d = (& $top $tracked[$k]) - $before[$k]
                if ([math]::Abs($d) -gt 1) { $failures.Add("$where pos=${pos}: $k moved $([math]::Round($d, 1)) px when the title wrapped (should stay on the first line)") }
            }
            $textBottom = (& $top $vis) + $fullH
            $belowAfter = & $top (& $find 'BelowProbe')
            $grow = $belowAfter - $belowBefore
            if ([math]::Abs($grow - ($fullH - $shortH)) -gt $slack) { $failures.Add("$where pos=${pos}: content below moved $([math]::Round($grow, 1)) px, expected the extra lines $([math]::Round($fullH - $shortH, 1)) px") }
            if ($textBottom -gt $belowAfter + $hangBelow + $slack) { $failures.Add("$where pos=${pos}: wrapped title runs $([math]::Round($textBottom - $belowAfter, 1)) px past the header") }
            $buttonsTop = & $top $tracked.buttons
            if ($pos -eq 0 -and $textBottom -gt $buttonsTop + $hangButtons + 0.5) { $failures.Add("$where pos=0: wrapped title covers the buttons under it ($([math]::Round($textBottom - $buttonsTop, 1)) px)") }
            $checks++
        }
    }
}

# A header anchored Bottom or Center beside the cover must not climb when the title wraps: the real row and
# anchor margins are laid out with a stand-in cover (shorter and taller than the header) and a growing overflow block.
$anchored = 0
foreach ($theme in $themes) {
    foreach ($spec in @(@('Details', 'Views/DetailsViewGameOverview.xaml'), @('Grid', 'Views/GridViewGameOverview.xaml'))) {
        $prefix, $rel = $spec
        $where = "$($theme.key) $prefix"
        [xml]$xml = Get-Content "$root/$($theme.dir)/src/$rel" -Raw
        $anchor = Get-Named $xml "${prefix}HeroHeaderLayout"
        $siblings = @()
        while ($anchor -and $anchor.ParentNode -is [Xml.XmlElement]) {
            $siblings = @($anchor.ParentNode.ChildNodes | Where-Object { $_ -is [Xml.XmlElement] -and -not $_.LocalName.Contains('.') })
            if ($anchor.GetAttribute('VerticalAlignment') -cmatch '^(Bottom|Center)$' -and $anchor.ParentNode.LocalName -eq 'DockPanel' -and $siblings.Count -gt 1) { break }
            $anchor = $anchor.ParentNode
        }
        if (-not $anchor -or $anchor.ParentNode -isnot [Xml.XmlElement]) { continue }
        $row = $anchor.ParentNode
        $margins = foreach ($node in $row, $anchor) {
            $m = $node.ChildNodes | Where-Object { $_.LocalName -eq "$($node.LocalName).Margin" } | Select-Object -First 1
            if (-not $m -or $m.OuterXml -notmatch "${prefix}HeroTitleOverflow") { $null } else { $m }
        }
        if (@($margins | Where-Object { $_ }).Count -ne 2) { $failures.Add("${where}: the header is anchored beside the cover but its margins ignore ${prefix}HeroTitleOverflow"); continue }
        $rowClone = $row.CloneNode($false)
        foreach ($a in @($rowClone.Attributes)) { if ($a.LocalName -notin 'LastChildFill', 'xmlns') { $rowClone.Attributes.Remove($a) | Out-Null } }
        $rowClone.AppendChild($margins[0].CloneNode($true)) | Out-Null
        $anchorClone = $anchor.CloneNode($false)
        foreach ($a in @($anchorClone.Attributes)) { if ($a.LocalName -notin 'VerticalAlignment', 'HorizontalAlignment', 'Dock', 'DockPanel.Dock', 'xmlns') { $anchorClone.Attributes.Remove($a) | Out-Null } }
        $anchorClone.AppendChild($margins[1].CloneNode($true)) | Out-Null
        $content = $xml.CreateElement('StackPanel', $ns)
        foreach ($part in @(@('TitleProbe', '40'), @("${prefix}HeroTitleOverflow", '0'))) {
            $b = $xml.CreateElement('Border', $ns); $b.SetAttribute('Name', $part[0]); $b.SetAttribute('Height', $part[1]); $b.SetAttribute('Width', '300')
            $content.AppendChild($b) | Out-Null
        }
        $anchorClone.AppendChild($content) | Out-Null
        foreach ($child in $siblings) {
            if ($child -eq $anchor) { $rowClone.AppendChild($anchorClone) | Out-Null; continue }
            $cover = $xml.CreateElement('Border', $ns)
            $cover.SetAttribute('Name', 'CoverProbe'); $cover.SetAttribute('Width', '100')
            foreach ($a in 'DockPanel.Dock', 'VerticalAlignment', 'Margin') { if ($child.GetAttribute($a)) { $cover.SetAttribute($a, $child.GetAttribute($a)) } }
            $rowClone.AppendChild($cover) | Out-Null
        }
        $markup = '<ContentControl xmlns="' + $ns + '" xmlns:x="' + $xNs + '" xmlns:math="clr-namespace:HexInnovation;assembly=' + $converterAssembly + '">' +
            '<ContentControl.Resources><math:MathConverter x:Key="MathConverter" /></ContentControl.Resources>' +
            '<ContentControl.Template><ControlTemplate TargetType="ContentControl"><StackPanel VerticalAlignment="Top">' +
            $rowClone.OuterXml + '<Border x:Name="BelowProbe" Height="10" /></StackPanel></ControlTemplate></ContentControl.Template></ContentControl>'
        try { $host_ = [Windows.Markup.XamlReader]::Parse($markup) } catch { $failures.Add("${where}: anchored row did not load: $($_.Exception.Message)"); continue }
        $host_.ApplyTemplate() | Out-Null
        $find = { param($n) $host_.Template.FindName($n, $host_) }
        $top = { param($n) (& $find $n).TranslatePoint([Windows.Point]::new(0, 0), $host_).Y }
        $block = & $find "${prefix}HeroTitleOverflow"
        foreach ($coverH in 20, 400) {
            (& $find 'CoverProbe').Height = $coverH
            $block.Height = 0; Settle $host_ 900
            $t0 = & $top 'TitleProbe'; $c0 = & $top 'CoverProbe'; $b0 = & $top 'BelowProbe'
            $block.Height = 60; Settle $host_ 900
            $dt = (& $top 'TitleProbe') - $t0; $dc = (& $top 'CoverProbe') - $c0; $db = (& $top 'BelowProbe') - $b0
            if ([math]::Abs($dt) -gt 0.5 -or [math]::Abs($dc) -gt 0.5 -or [math]::Abs($db - 60) -gt 0.5) {
                $failures.Add("${where} cover=${coverH}: with 60px of extra title lines the title moved $dt, the cover $dc, the content below $db (want 0, 0, 60)")
            }
            $anchored++
        }
    }
}

if ($failures.Count) { $failures | ForEach-Object { Write-Host "FAIL: $_" }; throw "$($failures.Count) title overflow failure(s)." }
Write-Host "PASS: $(@($themes).Count) themes, $checks live Details/Grid long-title checks and $anchored cover-anchored header checks (icon, buttons and pill stay on the first line; content below moves by the extra lines)."
