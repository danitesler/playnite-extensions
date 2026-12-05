# Run with pwsh -STA -File tests/wpf/SidebarScrollRegressionTests.ps1 [-Keys medallion].
# The icon rail must scroll when add-on items overflow and must not show a scrollbar: Auto/Visible
# reserves the bar's width inside the rail and shifts every icon. Hidden keeps wheel, touch and
# keyboard scrolling and takes no space.
param([string[]]$Keys = @())
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
if ([Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') { throw 'Run with pwsh -STA.' }
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$themes = (Get-Content "$root/src/extensions.json" -Raw | ConvertFrom-Json).extensions | Where-Object kind -eq theme
$Keys = @($Keys | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
if ($Keys.Count) { $themes = $themes | Where-Object key -in $Keys }
$failures = [Collections.Generic.List[string]]::new()
$checked = 0

foreach ($theme in $themes) {
    $path = "$root/$($theme.dir)/src/Views/Sidebar.xaml"
    if (-not (Test-Path $path)) { $failures.Add("$($theme.key): no Views/Sidebar.xaml"); continue }
    [xml]$doc = Get-Content $path -Raw
    $scroller = $doc.SelectSingleNode("//*[local-name()='ScrollViewer'][@*[local-name()='Name']='ScrollSidebarItems']")
    if (-not $scroller) {
        $panel = $doc.SelectSingleNode("//*[@*[local-name()='Name']='PART_PanelSideBarItems']")
        if ($panel -and $panel.ParentNode.LocalName -eq 'ScrollViewer') { $scroller = $panel.ParentNode }
    }
    if (-not $scroller) { $failures.Add("$($theme.key): no ScrollSidebarItems"); continue }
    foreach ($axis in @('HorizontalScrollBarVisibility', 'VerticalScrollBarVisibility')) {
        $value = $scroller.GetAttribute($axis)
        if ($value -notin @('Hidden', 'Disabled')) {
            $shown = if ($value) { $value } else { 'Auto (unset)' }
            $failures.Add("$($theme.key): ScrollSidebarItems $axis is $shown")
        }
        foreach ($setter in $doc.SelectNodes("//*[local-name()='Setter'][@Property='$axis'][@TargetName='ScrollSidebarItems']")) {
            if ($setter.GetAttribute('Value') -notin @('Hidden', 'Disabled')) {
                $failures.Add("$($theme.key): trigger sets $axis to '$($setter.GetAttribute('Value'))'")
            }
        }
    }
    $checked++
}

function Measure-Rail {
    param([System.Windows.Controls.ScrollViewer]$Viewer, [double]$Width, [double]$Height)
    $Viewer.Width = $Width
    $Viewer.Height = $Height
    $frame = [System.Windows.Controls.Border]::new()
    $frame.Width = $Width
    $frame.Height = $Height
    $frame.Child = $Viewer
    $frame.Measure([System.Windows.Size]::new($Width, $Height))
    $frame.Arrange([System.Windows.Rect]::new(0, 0, $Width, $Height))
    $frame.UpdateLayout()
    $bar = $Viewer.Template.FindName('PART_VerticalScrollBar', $Viewer)
    $presenter = $Viewer.Template.FindName('PART_ScrollContentPresenter', $Viewer)
    $Viewer.ScrollToVerticalOffset(80)
    $Viewer.UpdateLayout()
    [pscustomobject]@{
        Bar = if ($bar) { [string]$bar.Visibility } else { 'missing' }
        BarWidth = if ($bar) { [math]::Round($bar.ActualWidth, 2) } else { -1 }
        PresenterWidth = if ($presenter) { [math]::Round($presenter.ActualWidth, 2) } else { -1 }
        Offset = [math]::Round($Viewer.VerticalOffset, 2)
    }
}

function New-Overflow {
    param([string]$Visibility)
    $items = [System.Windows.Controls.StackPanel]::new()
    1..12 | ForEach-Object {
        $icon = [System.Windows.Controls.Border]::new()
        $icon.Width = 16
        $icon.Height = 16
        $icon.Background = [System.Windows.Media.Brushes]::White
        $icon.HorizontalAlignment = 'Center'
        $row = [System.Windows.Controls.Border]::new()
        $row.Height = 36
        $row.Child = $icon
        $items.Children.Add($row) | Out-Null
    }
    $viewer = [System.Windows.Controls.ScrollViewer]::new()
    $viewer.HorizontalScrollBarVisibility = 'Disabled'
    $viewer.VerticalScrollBarVisibility = $Visibility
    $viewer.Content = $items
    $viewer
}

# Hidden must scroll and must not reserve a bar. Auto is the shift this rule removes.
$hidden = Measure-Rail (New-Overflow 'Hidden') 44 200
$auto = Measure-Rail (New-Overflow 'Auto') 44 200
if ($hidden.Bar -ne 'Collapsed' -or $hidden.BarWidth -ne 0) {
    $failures.Add("Hidden rail still shows a vertical bar ($($hidden.Bar), width $($hidden.BarWidth))")
}
if ($hidden.PresenterWidth -lt 44) {
    $failures.Add("Hidden rail shifted the icons: presenter is $($hidden.PresenterWidth)px in a 44px rail")
}
if ($hidden.Offset -le 0) {
    $failures.Add("Hidden rail does not scroll (offset $($hidden.Offset))")
}
if ($auto.PresenterWidth -ge 44) {
    $failures.Add("Auto rail did not shift, so this test no longer detects the bug (presenter $($auto.PresenterWidth))")
}

# The Witcher rail (Medallion) uses its own ScrollViewer template. Same contract.
if (-not $Keys.Count -or 'medallion' -in $Keys) {
    $xaml = [IO.File]::ReadAllText("$root/src/themes/Medallion/src/DefaultControls/ScrollViewer.xaml")
    $xaml = $xaml.Replace(' BasedOn="{StaticResource BaseStyle}"', '')
    $xaml = $xaml.Replace('</ResourceDictionary>', @'
<SolidColorBrush x:Key="ScrollBarThumbBrush" Color="#5E4D43" />
<SolidColorBrush x:Key="ScrollBarThumbHoverBrush" Color="#A18869" />
<CornerRadius x:Key="CornerRadiusSmall">2</CornerRadius>
</ResourceDictionary>
'@)
    $dict = [Windows.Markup.XamlReader]::Parse($xaml)
    $style = $dict[[System.Windows.Controls.ScrollViewer]]
    $viewer = New-Overflow 'Hidden'
    if (-not $style) { $failures.Add('medallion: ScrollViewer style did not load') }
    else {
        $viewer.Style = $style
        $themed = Measure-Rail $viewer 44 200
        if ($themed.Bar -ne 'Collapsed' -or $themed.BarWidth -ne 0) {
            $failures.Add("medallion template still shows a vertical bar ($($themed.Bar), width $($themed.BarWidth))")
        }
        if ($themed.PresenterWidth -lt 44) {
            $failures.Add("medallion template shifted the icons: presenter is $($themed.PresenterWidth)px in a 44px rail")
        }
        if ($themed.Offset -le 0) {
            $failures.Add("medallion template does not scroll (offset $($themed.Offset))")
        }
    }
}

if ($failures.Count) {
    $failures | ForEach-Object { Write-Host "FAIL $_" }
    throw "$($failures.Count) sidebar scroll failure(s) in $checked theme(s)."
}
Write-Host "PASS: $checked sidebar(s) scroll with no bar; Hidden keeps the 44px rail and still scrolls, Auto shifts it."
