# Native WPF check that every metadata caption sits on the same baseline as the first line of its value, in both
# game-page views of every theme, and that no caption is clipped. Loads each theme's resources from its build drop
# and the overview from src, instantiates the page template, forces the metadata rows visible and fills them the way
# Playnite does. Needs Playnite installed and build drops; relaunches itself under 32-bit Windows PowerShell:
#   pwsh -STA -File tests/wpf/MetadataAlignmentRegressionTests.ps1 [-Keys stormrift,brushlight] [-Report out.json]
param(
    [string]$PlaynitePath = (Join-Path $env:LOCALAPPDATA 'Playnite'),
    [string[]]$Keys = @(),
    [string]$Report = ''
)
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$wow = Join-Path $env:WINDIR 'SysWOW64\WindowsPowerShell\v1.0\powershell.exe'
if ($PSVersionTable.PSEdition -ne 'Desktop' -or [Environment]::Is64BitProcess) {
    $relay = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-STA', '-File', $PSCommandPath, '-PlaynitePath', $PlaynitePath)
    if ($Keys.Count) { $relay += @('-Keys', ($Keys -join ',')) }
    if ($Report) { $relay += @('-Report', $Report) }
    & $wow @relay
    exit $LASTEXITCODE
}
if ($Keys.Count -eq 1) { $Keys = $Keys[0] -split ',' }
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Xaml
foreach ($file in @(Get-ChildItem -LiteralPath $PlaynitePath -Filter *.dll) + @(Get-Item -LiteralPath (Join-Path $PlaynitePath 'Playnite.DesktopApp.exe'))) {
    try { [Reflection.Assembly]::LoadFrom($file.FullName) | Out-Null } catch { }
}
$app = [Windows.Application]::new()
$app.ShutdownMode = 'OnExplicitShutdown'
function Read-ThemeXaml([string]$path, [string]$themeRoot) {
    $context = [Windows.Markup.ParserContext]::new()
    $context.BaseUri = [Uri]::new($path)
    $text = [IO.File]::ReadAllText($path)
    if ($themeRoot -and $text.Contains('{ThemeFile')) {
        $text = [regex]::Replace($text, "\{ThemeFile\s+'([^']+)'\}", {
            param($m) ([Uri]::new((Join-Path $themeRoot $m.Groups[1].Value))).AbsoluteUri
        })
    }
    # Playnite's live markup extensions need a running application; unbound stand-ins keep the page loadable.
    $text = [regex]::Replace($text, '\{(PluginSettings|PluginStatus|Settings|MainViewModel|Api)\s(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}', '{Binding Path=Unbound}')
    $stream = [IO.MemoryStream]::new([Text.Encoding]::UTF8.GetBytes($text))
    try { [Windows.Markup.XamlReader]::Load($stream, $context) } finally { $stream.Close() }
}
$app.Resources.MergedDictionaries.Add([Windows.Markup.XamlReader]::Parse(@'
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:sys="clr-namespace:System;assembly=mscorlib" xmlns:math="clr-namespace:HexInnovation;assembly=MathConverter" xmlns:pc="clr-namespace:Playnite.Converters;assembly=Playnite">
  <sys:Boolean x:Key="True">True</sys:Boolean>
  <sys:Boolean x:Key="False">False</sys:Boolean>
  <pc:ObjectToStringConverter x:Key="ObjectToStringConverter" />
  <pc:StringToUpperCaseConverter x:Key="StringToUpperCaseConverter" />
  <math:MathConverter x:Key="MathConverter" />
  <BooleanToVisibilityConverter x:Key="BooleanToVisibilityConverter" />
  <FontFamily x:Key="FontIcoFont">Segoe MDL2 Assets</FontFamily>
</ResourceDictionary>
'@))
# Converters Playnite keeps in its application resources, under their type names.
foreach ($assembly in [AppDomain]::CurrentDomain.GetAssemblies() | Where-Object { $_.GetName().Name -like 'Playnite*' }) {
    try { $types = $assembly.GetTypes() } catch { $types = $_.Exception.InnerException.Types }
    foreach ($type in $types) {
        if (-not $type -or $type.IsAbstract -or $app.Resources.Contains($type.Name)) { continue }
        if (-not ([Windows.Data.IValueConverter].IsAssignableFrom($type) -or [Windows.Data.IMultiValueConverter].IsAssignableFrom($type))) { continue }
        try { $app.Resources.Add($type.Name, [Activator]::CreateInstance($type)) } catch { }
    }
}
foreach ($file in Get-ChildItem -LiteralPath (Join-Path $PlaynitePath 'Themes\Desktop\Default') -Recurse -Filter *.xaml) {
    try { $app.Resources.MergedDictionaries.Add((Read-ThemeXaml $file.FullName)) } catch { }
}
# Playnite's English captions (compiled into the app, so repeated here) to measure wrapping and clipping.
foreach ($pair in ('LOCAgeRatingLabel=Age Rating;LOCCategoriesLabel=Categories;LOCCategoryLabel=Category;LOCCommunityScore=Community Score;' +
        'LOCCompletionStatus=Completion Status;LOCCriticScore=Critic Score;LOCDateAddedLabel=Date Added;LOCDeveloperLabel=Developer;' +
        'LOCDevelopersLabel=Developers;LOCFeaturesLabel=Features;LOCGameCategoriesTitle=Category;LOCGameInstallDirTitle=Installation Folder;' +
        'LOCGameProviderTitle=Library;LOCGameReleaseDateTitle=Release Date;LOCGenreLabel=Genre;LOCGenresLabel=Genres;' +
        'LOCInstallSizeLabel=Install Size;LOCLastPlayed=Last Played;LOCLinksLabel=Links;LOCPlatformTitle=Platform;LOCPlatformsTitle=Platforms;' +
        'LOCPublisherLabel=Publisher;LOCPublishersLabel=Publishers;LOCRecentActivityLabel=Recent Activity;LOCRegionLabel=Region;' +
        'LOCSeriesLabel=Series;LOCSourceLabel=Source;LOCTagsLabel=Tags;LOCTimePlayed=Time Played;LOCUserScore=User Score;' +
        'LOCVersionLabel=Version;LOCGameFavoriteTitle=Favorite;LOCGameHiddenTitle=Hidden') -split ';') {
    $key, $text = $pair -split '=', 2
    $app.Resources[$key] = $text
}

function Get-Logical($node) {
    if ($node -isnot [Windows.DependencyObject]) { return }
    $node
    foreach ($child in [Windows.LogicalTreeHelper]::GetChildren($node)) { Get-Logical $child }
}
function Get-Visual($node) {
    $node
    $n = [Windows.Media.VisualTreeHelper]::GetChildrenCount($node)
    for ($i = 0; $i -lt $n; $i++) { Get-Visual ([Windows.Media.VisualTreeHelper]::GetChild($node, $i)) }
}
function Get-Chain($node, $stop) {
    $chain = [Collections.Generic.List[object]]::new()
    while ($node -and $node -ne $stop) { $chain.Add($node); $node = [Windows.Media.VisualTreeHelper]::GetParent($node) }
    $chain.Reverse()
    return ,$chain
}
function Test-Shown($node, $stop) {
    while ($node -and $node -ne $stop) {
        if ($node -is [Windows.UIElement] -and $node.Visibility -ne 'Visible') { return $false }
        $node = [Windows.Media.VisualTreeHelper]::GetParent($node)
    }
    return $true
}
# AccessText and inline captions keep their string in Inlines, not Text.
function Get-String($text) {
    if ($text.Text) { return $text.Text }
    return [Windows.Documents.TextRange]::new($text.ContentStart, $text.ContentEnd).Text
}
function Get-Texts($scope, $row) {
    @(Get-Visual $scope | Where-Object { $_ -is [Windows.Controls.TextBlock] -and (Test-Shown $_ $row) -and $_.ActualHeight -gt 0 -and (Get-String $_).Trim() })
}
function Get-Formatted($text) {
    $value = Get-String $text
    if (-not $value) { $value = 'Hg' }
    [Windows.Media.FormattedText]::new($value, [Globalization.CultureInfo]::InvariantCulture, 'LeftToRight',
        [Windows.Media.Typeface]::new($text.FontFamily, $text.FontStyle, $text.FontWeight, $text.FontStretch), $text.FontSize, [Windows.Media.Brushes]::Black)
}
# Baseline of the first line, read from a one-line probe in the same font: TextBlock.BaselineOffset reports the
# last line once the text wraps, and a stretched TextBlock still draws from its top.
function Get-Baseline($text, $row) {
    $origin = $text.TransformToAncestor($row).Transform([Windows.Point]::new(0, 0))
    $probe = [Windows.Controls.TextBlock]::new()
    foreach ($name in 'FontFamily', 'FontSize', 'FontWeight', 'FontStyle', 'FontStretch', 'LineHeight', 'LineStackingStrategy') { $probe.$name = $text.$name }
    $probe.Text = 'Hg'
    $probe.Measure([Windows.Size]::new([double]::PositiveInfinity, [double]::PositiveInfinity))
    $probe.Arrange([Windows.Rect]::new($probe.DesiredSize))
    return $origin.Y + $text.Padding.Top + $probe.BaselineOffset
}

# Stand-ins for what ThemeExtras puts into its hosts: an empty UserControl with a view model (settable properties),
# a star row that paints with the Extras_* brushes (UserRating) and an ItemsControl of links (Links).
Add-Type -TypeDefinition @'
public class ExtrasNamed { string n; public ExtrasNamed(string name) { n = name; } public string Name { get { return n; } } public string Url { get { return "https://example.com"; } } public object Icon { get { return null; } } }
public class ExtrasStub {
    object[] options = new object[] { new ExtrasNamed(""), new ExtrasNamed("Played"), new ExtrasNamed("Not Played") };
    public object[] CompletionStatusOptions { get { return options; } }
    object value; public object Value { get { return value; } set { this.value = value; } }
}
'@
$extraRows = [ordered]@{ CompletionStatus = 'ThemeExtras_SettableCompletionStatus'; ExtrasUserRating = 'ThemeExtras_UserRating'
    ExtrasFavorite = 'ThemeExtras_SettableFavorite'; ExtrasHidden = 'ThemeExtras_SettableHidden'; Links = 'ThemeExtras_Links' }
function Add-Extra($field, $control) {
    $stub = [ExtrasStub]::new()
    $stub.Value = if ($field -eq 'CompletionStatus') { $stub.CompletionStatusOptions[1] } else { $true }
    if ($field -in 'CompletionStatus', 'ExtrasFavorite', 'ExtrasHidden') {
        $inner = [Windows.Controls.UserControl]::new(); $inner.DataContext = $stub; $control.Content = $inner
    } elseif ($field -eq 'ExtrasUserRating') {
        $stars = [Windows.Controls.TextBlock]::new(); $stars.Text = [string]::new([char]0x2605, 5)
        $stars.SetResourceReference([Windows.Controls.TextBlock]::FontSizeProperty, 'FontSizeLarge')
        $stars.SetResourceReference([Windows.Controls.TextBlock]::ForegroundProperty, 'Extras_FilledStarBrush')
        $control.Content = $stars
    } else {
        $list = [Windows.Controls.ItemsControl]::new(); $list.ItemsSource = @([ExtrasNamed]::new('Official Website'), [ExtrasNamed]::new('Wikipedia'))
        $control.Content = $list
    }
}

# Nothing may slice a control: WPF clips an element to an ancestor's bounds when a negative margin or a fixed height
# pushes it outside. Walks up to the scrolling viewport and reports how much of the control is cut away and by what.
function Test-Uncut($control, $what, [switch]$Vertical) {
    if (-not $control -or $control.ActualHeight -le 0) { return }
    $seen = [Windows.Rect]::new(0, 0, $control.ActualWidth, $control.ActualHeight)
    $node = $control
    while ($node -and $node -isnot [Windows.Controls.ScrollContentPresenter]) {
        if ($node -is [Windows.FrameworkElement]) {
            foreach ($clip in [Windows.Controls.Primitives.LayoutInformation]::GetLayoutClip($node), [Windows.Media.VisualTreeHelper]::GetClip($node)) {
                if (-not $clip) { continue }
                $bounds = if ($node -eq $control) { $clip.Bounds } else { $node.TransformToDescendant($control).TransformBounds($clip.Bounds) }
                $before = $seen
                $seen = [Windows.Rect]::Intersect($seen, $bounds)
                $top = if ($seen.IsEmpty) { $before.Height } else { $seen.Top - $before.Top }
                $bottom = if ($seen.IsEmpty) { 0 } else { $before.Bottom - $seen.Bottom }
                $side = if ($seen.IsEmpty -or $Vertical) { 0 } else { $before.Width - $seen.Width }
                if ($top -gt 0.6 -or $bottom -gt 0.6 -or $side -gt 0.6) { $failures.Add("$label $what : cut off (top $([Math]::Round($top, 1)), bottom $([Math]::Round($bottom, 1)), side $([Math]::Round($side, 1))) by $($node.GetType().Name) '$($node.Name)'"); return }
            }
        }
        $node = [Windows.Media.VisualTreeHelper]::GetParent($node)
    }
}

function Measure-Row($target) {
    $field = $target.field; $row = $target.row; $value = $target.value
    if ($row.ActualHeight -le 0) { if ($target.state -eq 'extras') { $failures.Add("$label $field : ThemeExtras row has no height") }; return }
    $inside = @{}; foreach ($t in Get-Visual $value) { $inside[$t.GetHashCode()] = $true }
    $captions = @(Get-Texts $row $row | Where-Object { -not $inside.ContainsKey($_.GetHashCode()) })
    if (-not $captions.Count) { if ($target.state -eq 'extras') { $failures.Add("$label $field : no caption") }; return }
    $caption = $captions[0]
    $valueTexts = Get-Texts $value $row
    $captionTop = $caption.TransformToAncestor($row).Transform([Windows.Point]::new(0, 0)).Y
    $captionBase = Get-Baseline $caption $row
    Test-Uncut $caption "$field caption" -Vertical
    # A checkbox or a star row has no baseline to share: centre it on the caption's first line instead.
    $centred = $field -in 'ExtrasUserRating', 'ExtrasFavorite', 'ExtrasHidden'
    if ($centred) {
        $box = if ($valueTexts.Count) { $valueTexts[0] } else { @(Get-Visual $value | Where-Object { $_ -is [Windows.Controls.CheckBox] })[0] }
        if (-not $box -or $box.ActualHeight -le 0) { $failures.Add("$label $field : the control did not draw"); return }
        $top = $box.TransformToAncestor($row).Transform([Windows.Point]::new(0, 0)).Y
        $line = (Get-Formatted $caption).Height / [Math]::Max(1, ((Get-Formatted $caption).Text -split "`n").Count)
        $probe = [Windows.Media.FormattedText]::new('H', [Globalization.CultureInfo]::InvariantCulture, 'LeftToRight',
            [Windows.Media.Typeface]::new($caption.FontFamily, $caption.FontStyle, $caption.FontWeight, $caption.FontStretch), $caption.FontSize, [Windows.Media.Brushes]::Black)
        $delta = ($top + $box.ActualHeight / 2) - ($captionTop + $caption.Padding.Top + $probe.Height / 2)
        $stacked = $top -ge ($captionTop + $caption.ActualHeight - 2)
        $limit = 2.01
    } else {
        if (-not $valueTexts.Count) { if ($target.state -eq 'extras') { $failures.Add("$label $field : the control did not draw text") }; return }
        $text = $valueTexts[0]
        Test-Uncut $text "$field value" -Vertical
        $delta = (Get-Baseline $text $row) - $captionBase
        $valueTop = $text.TransformToAncestor($row).Transform([Windows.Point]::new(0, 0)).Y
        $stacked = $valueTop -ge ($captionTop + $caption.ActualHeight - 2) -or $captionTop -ge ($valueTop + $text.ActualHeight - 2)
        $limit = if ($target.state -eq 'extras') { 2.01 } else { 1.01 }
    }
    # Caption element: the caption's ancestor sitting directly under the container it shares with the value.
    $captionChain = Get-Chain $caption $row
    $valueChain = Get-Chain $value $row
    $i = 0
    while ($i -lt $captionChain.Count -and $i -lt $valueChain.Count -and $captionChain[$i] -eq $valueChain[$i]) { $i++ }
    $holder = $captionChain[[Math]::Min($i, $captionChain.Count - 1)]
    $free = Get-Formatted $caption
    $slot = [Windows.Controls.Primitives.LayoutInformation]::GetLayoutSlot($holder)
    $room = $slot.Width - $holder.Margin.Left - $holder.Margin.Right
    $clipped = $caption.TextWrapping -eq 'NoWrap' -and $caption.TextTrimming -eq 'None' -and $free.Width -gt ($room + 1)
    $m = $holder.Margin
    $delta = [Math]::Round($delta, 2)
    $rows.Add([pscustomobject]@{ theme = $theme.key; dir = (Split-Path $theme.dir -Leaf); view = $view; field = $field; state = $target.state; delta = $delta; stacked = [bool]$stacked; clipped = [bool]$clipped
        valueHeight = [Math]::Round($value.ActualHeight, 1); rowHeight = [Math]::Round($row.ActualHeight, 1); captionHeight = [Math]::Round($caption.ActualHeight, 1)
        caption = (Get-String $caption); holder = $holder.GetType().Name; align = "$($holder.VerticalAlignment)"; margin = @($m.Left, $m.Top, $m.Right, $m.Bottom) })
    if (-not $stacked -and [Math]::Abs($delta) -gt $limit) { $failures.Add("$label $field ($($target.state)) : caption is $delta px off its value") }
    if ($clipped) { $failures.Add("$label $field : caption '$(Get-String $caption)' is clipped") }
}

$fields = 'CompletionStatus', 'PlayTime', 'LastPlayed', 'RecentActivity', 'Added', 'CommunityScore', 'CriticScore', 'UserScore',
    'Developers', 'Publishers', 'ReleaseDate', 'Series', 'AgeRating', 'Region', 'Platform', 'Genres', 'Categories', 'Features', 'Tags',
    'Library', 'Source', 'Version', 'InstallSize', 'InstallDirectory', 'Links'
$sample = @{ CompletionStatus = 'Played'; PlayTime = '10h 26m'; LastPlayed = 'Tuesday'; RecentActivity = 'Today'; Added = '01-Oct-25'
    CommunityScore = '88'; CriticScore = '95'; UserScore = '80'; InstallSize = '1.555 GB'; InstallDirectory = 'E:\SteamLibrary\steamapps\common\The Binding of Isaac Rebirth'; Version = '1.0' }
$themes = (Get-Content (Join-Path $root 'src/extensions.json') -Raw -Encoding UTF8 | ConvertFrom-Json).extensions | Where-Object kind -eq theme
if ($Keys.Count) { $themes = @($themes | Where-Object { $Keys -contains $_.key }) }
# Rows whose value part Playnite names differently from the row itself.
$valueStem = @{ LastPlayed = 'LastActivity'; AgeRating = 'AgeRatings'; Region = 'Regions'; Platform = 'Platforms' }
$rows = [Collections.Generic.List[object]]::new()
$failures = [Collections.Generic.List[string]]::new()
$checked = 0
foreach ($theme in $themes) {
    $drop = Join-Path $root "artifacts/builds/themes/$($theme.key)"
    if (-not (Test-Path -LiteralPath (Join-Path $drop 'theme.yaml'))) { $failures.Add("$($theme.key): no build drop (run build-theme.ps1 -NoDeploy)"); continue }
    $drop = (Resolve-Path -LiteralPath $drop).Path
    $added = [Collections.Generic.List[object]]::new()
    $pending = @(Get-ChildItem -LiteralPath $drop -Recurse -Filter *.xaml | Where-Object { $_.Name -notlike '*GameOverview.xaml' } |
        Sort-Object @{ e = { if ($_.Name -eq 'Constants.xaml') { 0 } elseif ($_.Name -in 'Common.xaml', 'Media.xaml') { 1 } elseif ($_.FullName -like '*DefaultControls*') { 2 } else { 3 } } }, FullName)
    foreach ($pass in 1, 2) {
        $retry = @()
        foreach ($file in $pending) {
            try {
                $dictionary = Read-ThemeXaml $file.FullName $drop
                if ($dictionary -is [Windows.ResourceDictionary]) { $app.Resources.MergedDictionaries.Add($dictionary); $added.Add($dictionary) }
            } catch { $retry += $file }
        }
        $pending = $retry
    }
    foreach ($view in 'Details', 'Grid') {
        $label = "$($theme.key)/$view"
        try {
            $path = Join-Path $root "src/themes/$(Split-Path $theme.dir -Leaf)/src/Views/${view}ViewGameOverview.xaml"
            if (-not (Test-Path -LiteralPath $path)) { $path = Join-Path $drop "Views\${view}ViewGameOverview.xaml" }
            $overview = Read-ThemeXaml $path $drop
            $template = $null
            foreach ($key in $overview.Keys) {
                $style = $overview[$key]
                if ($style -isnot [Windows.Style]) { continue }
                # The page itself: a theme file may also carry templated styles for its own parts.
                if ($style.TargetType.Name -ne "${view}ViewGameOverview") { continue }
                foreach ($setter in $style.Setters) { if ($setter.Value -is [Windows.Controls.ControlTemplate]) { $template = $setter.Value } }
            }
            if (-not $template) { throw 'no page template' }
            $app.Resources.MergedDictionaries.Add($overview); $added.Add($overview)
            $page = $template.LoadContent()
            $named = @{}
            foreach ($node in Get-Logical $page) { if ($node -is [Windows.FrameworkElement] -and $node.Name -and -not $named.ContainsKey($node.Name)) { $named[$node.Name] = $node } }
            $present = @($fields | Where-Object { $named.ContainsKey("PART_Elem$_") })
            if (-not $present.Count) { throw 'no metadata rows' }
            foreach ($field in $present) {
                $node = $named["PART_Elem$field"]
                $stem = if ($valueStem.ContainsKey($field)) { $valueStem[$field] } else { $field }
                while ($node -is [Windows.FrameworkElement]) { $node.Visibility = 'Visible'; $node = $node.Parent }
                foreach ($prefix in 'PART_Button', 'PART_Text', 'PART_Items') {
                    foreach ($name in @($named.Keys | Where-Object { $_ -eq "$prefix$stem" })) {
                        $value = $named[$name]
                        $value.Visibility = 'Visible'
                        $content = if ($sample.ContainsKey($field)) { $sample[$field] } else { 'Nicalis, Inc.' }
                        if ($value -is [Windows.Controls.TextBlock]) { $value.Text = $content }
                        elseif ($value -is [Windows.Controls.ItemsControl]) {
                            if (-not $value.Items.Count) {
                                $button = [Windows.Controls.Button]::new(); $button.Content = $content
                                $button.SetResourceReference([Windows.FrameworkElement]::StyleProperty, 'PropertyItemButton')
                                [void]$value.Items.Add($button)
                            }
                        } elseif ($value -is [Windows.Controls.ContentControl]) { $value.Content = $content }
                    }
                }
            }
            $window = [Windows.Window]::new()
            $window.WindowStyle = 'None'; $window.ShowInTaskbar = $false; $window.ShowActivated = $false
            $window.Left = -20000; $window.Top = -20000; $window.Width = 1200; $window.Height = 900
            # Scrolled like in Playnite, so rows below the window edge are laid out in full rather than cut by the window.
            $scroll = [Windows.Controls.ScrollViewer]::new(); $scroll.Content = $page
            $window.Content = $scroll
            $window.Show()
            $window.UpdateLayout()
            $window.Dispatcher.Invoke([Action] {}, [Windows.Threading.DispatcherPriority]::ContextIdle)
            $window.UpdateLayout()
            $targets = [Collections.Generic.List[object]]::new()
            foreach ($field in $present) {
                $value = $null
                $stem = if ($valueStem.ContainsKey($field)) { $valueStem[$field] } else { $field }
                foreach ($prefix in 'PART_Button', 'PART_Text', 'PART_Items') { if ($named.ContainsKey("$prefix$stem")) { $value = $named["$prefix$stem"]; break } }
                if ($value) { $targets.Add(@{ field = $field; row = $named["PART_Elem$field"]; value = $value; state = 'native' }) }
                else { $failures.Add("$label $field : no value part found, so the row is not measured") }
            }
            foreach ($target in $targets) { Measure-Row $target }
            # Same page again as it looks with ThemeExtras installed.
            $prefixName = @($named.Keys | Where-Object { $_ -match '^\w+ExtrasStatusCell$' })[0]
            if (-not $prefixName) { $failures.Add("$label : no ThemeExtras controls (run node scripts/theme-extras.mjs)") }
            else {
                $prefixName = $prefixName -replace 'ExtrasStatusCell$', ''
                $installed = [Collections.Generic.List[object]]::new()
                foreach ($field in $extraRows.Keys) {
                    $hostName = $extraRows[$field]
                    if (-not $named.ContainsKey($hostName)) { $failures.Add("$label : missing $hostName"); continue }
                    $control = $named[$hostName]
                    $rowName = if ($field -like 'Extras*') { "$prefixName$field" } else { "PART_Elem$field" }
                    $node = $control; while ($node -is [Windows.FrameworkElement]) { $node.Visibility = 'Visible'; $node = $node.Parent }
                    foreach ($sibling in @($control.Parent.Children | Where-Object { $_ -ne $control -and $field -notlike 'Extras*' })) { $sibling.Visibility = 'Collapsed' }
                    Add-Extra $field $control
                    $installed.Add(@{ field = $field; row = $named[$rowName]; value = $control; state = 'extras' })
                }
                $window.UpdateLayout()
                $window.Dispatcher.Invoke([Action] {}, [Windows.Threading.DispatcherPriority]::ContextIdle)
                $window.UpdateLayout()
                foreach ($target in $installed) { Measure-Row $target }
                foreach ($field in $extraRows.Keys) {
                    $hostName = $extraRows[$field]
                    if (-not $named.ContainsKey($hostName)) { continue }
                    foreach ($inner in @(Get-Visual $named[$hostName] | Where-Object { $_ -is [Windows.Controls.ComboBox] -or $_ -is [Windows.Controls.CheckBox] -or $_ -is [Windows.Controls.TextBlock] -or $_ -is [Windows.Controls.Button] })) {
                        Test-Uncut $inner "$field $($inner.GetType().Name)"
                    }
                }
                # The plugin lists an unnamed "no status" option first; the open dropdown must not show it.
                $combo = @(Get-Visual $named['ThemeExtras_SettableCompletionStatus'] | Where-Object { $_ -is [Windows.Controls.ComboBox] })[0]
                if (-not $combo) { $failures.Add("$label : no status dropdown") }
                else {
                    $combo.IsDropDownOpen = $true
                    $window.Dispatcher.Invoke([Action] {}, [Windows.Threading.DispatcherPriority]::ContextIdle)
                    $blank = $combo.ItemContainerGenerator.ContainerFromIndex(0); $next = $combo.ItemContainerGenerator.ContainerFromIndex(1)
                    if (-not $blank -or -not $next) { $failures.Add("$label : the status dropdown made no rows") }
                    elseif ($blank.Visibility -ne 'Collapsed' -or $next.Visibility -ne 'Visible') { $failures.Add("$label : the status dropdown shows the blank option (blank=$($blank.Visibility), next=$($next.Visibility))") }
                    $combo.IsDropDownOpen = $false
                }
                if ($named.ContainsKey('ThemeExtras_UserRating')) {
                    $brush = $named['ThemeExtras_UserRating'].TryFindResource('Extras_FilledStarBrush')
                    $paint = if ($brush -is [Windows.Media.DrawingBrush]) { $brush.Drawing.Brush } else { $brush }
                    if (-not $paint -or ($paint -is [Windows.Media.SolidColorBrush] -and $paint.Color.A -eq 0)) { $failures.Add("$label : the rating stars resolve to no colour") }
                }
            }
            $window.Close()
            $checked++
        } catch {
            $e = $_.Exception; while ($e.InnerException) { $e = $e.InnerException }
            $failures.Add("$label : $($e.Message) [line $($_.InvocationInfo.ScriptLineNumber)]")
        }
    }
    foreach ($dictionary in $added) { [void]$app.Resources.MergedDictionaries.Remove($dictionary) }
}
if ($Report) { [IO.File]::WriteAllText($Report, ($rows | ConvertTo-Json -Depth 4 -Compress)) }
if ($failures.Count) {
    $failures | Select-Object -First 80 | ForEach-Object { Write-Host $_ }
    Write-Host "Metadata alignment: $($failures.Count) failure(s) over $checked page(s), $($rows.Count) row(s)."
    exit 1
}
Write-Host "Metadata alignment: $($rows.Count) rows on $checked pages are aligned."
