# Run with pwsh -STA -File tests/wpf/TopPanelLayoutRegressionTests.ps1.
param([string[]]$Keys = @())
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework
if ([Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') { throw 'Run this test with pwsh -STA.' }
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$themes = (Get-Content "$root/src/extensions.json" -Raw | ConvertFrom-Json).extensions | Where-Object kind -eq theme
if ($Keys.Count) { $themes = $themes | Where-Object key -in ($Keys -split ',') }
$runtimeOrder = @('SearchButton', 'GeneralViewSettings', 'FilterPresetsSelection', 'GroupSettings', 'SortSettings', 'SwitchDetailsView', 'SwitchGridView', 'SwitchListView', 'UpdateButton', 'SelectRandomGameButton', 'ViewSelectRandomGameButton', 'ExplorerSwitch')
foreach ($theme in $themes) {
    $topPath = "$root/$($theme.dir)/src/Views/TopPanel.xaml"
    if (-not (Test-Path -LiteralPath $topPath)) { continue }
    [xml]$xml = Get-Content $topPath -Raw
    $search = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_TextMainSearch"]')
    $filter = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_ToggleFilter"]')
    $searchHost = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="TopPanelSearchAndFilterHost"]')
    $searchOverlay = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="TopPanelSearchAndFilterOverlay"]')
    $hostGrid = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="TopPanelMainAndPluginHost"]')
    $panel = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_PanelMainItems"]')
    $pluginPanel = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_PanelMainPluginItems"]')
    if (-not $hostGrid) { throw "$($theme.key): missing TopPanelMainAndPluginHost" }
    if ($hostGrid.GetAttribute('Tag') -ne '{DynamicResource TopPanelItemsPosition}') { throw "$($theme.key): TopPanelMainAndPluginHost missing Tag={DynamicResource TopPanelItemsPosition}" }
    if (-not $searchOverlay -or -not $searchHost) { throw "$($theme.key): missing TopPanelSearchAndFilterOverlay / TopPanelSearchAndFilterHost" }
    if (-not $pluginPanel) { throw "$($theme.key): missing PART_PanelMainPluginItems" }
    if ($search.ParentNode -ne $searchHost -or $filter.ParentNode -ne $searchHost) { throw "$($theme.key): PART_TextMainSearch and PART_ToggleFilter must sit inside TopPanelSearchAndFilterHost" }
    $sfParts = @($searchHost.ChildNodes | Where-Object { $_ -is [Xml.XmlElement] } | ForEach-Object { $_.GetAttribute('Name', 'http://schemas.microsoft.com/winfx/2006/xaml') })
    if ($sfParts.Count -lt 2 -or $sfParts[0] -ne 'PART_TextMainSearch' -or $sfParts[1] -ne 'PART_ToggleFilter') { throw "$($theme.key): wrong search/filter order inside TopPanelSearchAndFilterHost" }
    $dockParts = @($hostGrid.ParentNode.ChildNodes | Where-Object { $_ -is [Xml.XmlElement] } | ForEach-Object { $_.GetAttribute('Name', 'http://schemas.microsoft.com/winfx/2006/xaml') })
    if ([array]::IndexOf($dockParts, 'TopPanelMainAndPluginHost') -ne ($dockParts.Count - 1)) { throw "$($theme.key): TopPanelMainAndPluginHost must be the last child of the top bar DockPanel so the update button aligns right" }
    if ($hostGrid.GetAttribute('DockPanel.Dock') -ne 'Left') { throw "$($theme.key): TopPanelMainAndPluginHost is not left-docked" }
    if ($pluginPanel.GetAttribute('DockPanel.Dock') -eq 'Right') { throw "$($theme.key): PART_PanelMainPluginItems must be on the left side, not DockPanel.Dock=Right" }
    $notif = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_ToggleNotifications"]')
    if ($notif -and $notif.GetAttribute('DockPanel.Dock') -ne 'Right') { throw "$($theme.key): PART_ToggleNotifications is not right-docked" }

    $height = [double]$panel.GetAttribute('Height')
    [xml]$items = Get-Content "$root/$($theme.dir)/src/CustomControls/TopPanelItem.xaml" -Raw
    $itemHeight = $items.SelectSingleNode('//*[local-name()="Style"]/*[local-name()="Setter" and @Property="Height"]').Value
    foreach ($key in 'TopPanelFilterToggle', 'TopPanelNotificationsToggle') {
        $toggleHeight = $xml.SelectSingleNode('//*[@*[local-name()="Key"]="' + $key + '"]/*[local-name()="Setter" and @Property="Height"]').Value
        if ([double]$toggleHeight -ne $height) { throw "$($theme.key): $key height differs" }
    }
    if ([double]$itemHeight -ne $height) { throw "$($theme.key): item height differs" }

    # Exercise the real TopPanelMainAndPluginHost (Search+Filter + PART_PanelMainItems + PART_PanelMainPluginItems + TopPanelItemsPosition).
    $hostClone = $hostGrid.CloneNode($true)
    $searchClone = $hostClone.SelectSingleNode('.//*[@*[local-name()="Name"]="PART_TextMainSearch"]')
    $searchStub = $xml.CreateElement('Border', 'http://schemas.microsoft.com/winfx/2006/xaml/presentation')
    $null = $searchStub.SetAttribute('Name', 'http://schemas.microsoft.com/winfx/2006/xaml', 'PART_TextMainSearch')
    $searchStub.SetAttribute('Width', '240')
    $searchStub.SetAttribute('Height', "$height")
    $searchStub.SetAttribute('Background', 'DimGray')
    $searchClone.ParentNode.ReplaceChild($searchStub, $searchClone) | Out-Null

    $filterClone = $hostClone.SelectSingleNode('.//*[@*[local-name()="Name"]="PART_ToggleFilter"]')
    $filterStub = $xml.CreateElement('Border', 'http://schemas.microsoft.com/winfx/2006/xaml/presentation')
    $null = $filterStub.SetAttribute('Name', 'http://schemas.microsoft.com/winfx/2006/xaml', 'PART_ToggleFilter')
    $filterStub.SetAttribute('Width', '36')
    $filterStub.SetAttribute('Height', "$height")
    $filterStub.SetAttribute('Margin', '4,0,0,0')
    $filterStub.SetAttribute('Background', 'Gray')
    $filterClone.ParentNode.ReplaceChild($filterStub, $filterClone) | Out-Null

    $text = $hostClone.OuterXml.Replace('{x:Type TopPanelItem}', '{x:Type ContentControl}')
    $templates = ($runtimeOrder | ForEach-Object { '<DataTemplate x:Key="TopPanel' + $_ + 'Template"><Border Width="16" Height="16" Background="Silver" /></DataTemplate>' }) -join ''
    $text = $text.Replace('<Grid.Resources>', '<Grid.Resources>' + $templates)
    $xaml = '<Border xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"><Border.Resources><HorizontalAlignment x:Key="TopPanelItemsPosition">Left</HorizontalAlignment><Style TargetType="ContentControl"><Setter Property="Width" Value="36" /></Style><SolidColorBrush x:Key="TopPanelSeparatorBrush" Color="Gray" /><SolidColorBrush x:Key="WindowPanelSeparatorBrush" Color="Gray" /></Border.Resources>' + $text + '</Border>'
    $testRoot = [Windows.Markup.XamlReader]::Parse($xaml)
    $hostEl = $testRoot.Child
    $searchEl = $hostEl.FindName('PART_TextMainSearch')
    $filterEl = $hostEl.FindName('PART_ToggleFilter')
    $grid = $hostEl.FindName('PART_PanelMainItems')
    $pluginStack = $hostEl.FindName('PART_PanelMainPluginItems')
    $pluginDivider = $hostEl.FindName('TopPanelPluginItemsDivider')
    $buttons = @{}
    foreach ($key in $runtimeOrder) {
        $button = [Windows.Controls.ContentControl]::new()
        $button.ContentTemplate = $grid.Resources["TopPanel${key}Template"]
        $grid.Children.Add($button) | Out-Null
        $buttons[$key] = $button
    }
    $addon1 = [Windows.Controls.Border]::new(); $addon1.Width = 32; $addon1.Height = $height; $addon1.Background = [Windows.Media.Brushes]::Teal
    $addon2 = [Windows.Controls.Border]::new(); $addon2.Width = 32; $addon2.Height = $height; $addon2.Background = [Windows.Media.Brushes]::Teal
    $pluginStack.Children.Add($addon1) | Out-Null
    $pluginStack.Children.Add($addon2) | Out-Null

    function Settle-TopBar($w) {
        foreach ($iter in 1..4) {
            $testRoot.Dispatcher.Invoke([Action]{}, [Windows.Threading.DispatcherPriority]::DataBind)
            $testRoot.Measure([Windows.Size]::new($w, 100))
            $testRoot.Arrange([Windows.Rect]::new(0, 0, $w, 100))
            $testRoot.UpdateLayout()
        }
    }

    foreach ($position in 'Left', 'Center', 'Right', 'Stretch') {
        $testRoot.Resources['TopPanelItemsPosition'] = [Windows.HorizontalAlignment]$position
        foreach ($hide in $false, $true) {
            foreach ($key in 'SearchButton', 'SwitchDetailsView', 'SwitchListView') { $buttons[$key].Visibility = $(if ($hide) { 'Collapsed' } else { 'Visible' }) }
            $buttons.UpdateButton.Visibility = 'Visible'
            Settle-TopBar 1600
            $hostW = $hostEl.ActualWidth
            $searchX = $searchEl.TranslatePoint([Windows.Point]::new(0, 0), $hostEl).X
            $searchRight = $searchX + $searchEl.ActualWidth
            $filterX = $filterEl.TranslatePoint([Windows.Point]::new(0, 0), $hostEl).X
            $filterRight = $filterX + $filterEl.ActualWidth
            $sortX = $buttons.SortSettings.TranslatePoint([Windows.Point]::new(0, 0), $hostEl).X
            $updX = $buttons.UpdateButton.TranslatePoint([Windows.Point]::new(0, 0), $hostEl).X
            $updW = $buttons.UpdateButton.ActualWidth
            $expRight = $buttons.ExplorerSwitch.TranslatePoint([Windows.Point]::new($buttons.ExplorerSwitch.ActualWidth, 0), $hostEl).X
            $pluginX = $pluginStack.TranslatePoint([Windows.Point]::new(0, 0), $hostEl).X
            $pluginRight = $pluginX + $pluginStack.ActualWidth
            $groupW = $pluginRight - $searchX

            if ($filterX -lt ($searchRight - 0.5) -or $filterX -gt ($searchRight + 24)) {
                throw "$($theme.key) ($position): filter is not directly after search (filterX=$filterX, searchRight=$searchRight)"
            }
            if ($sortX -lt ($filterRight - 0.5) -or $sortX -gt ($filterRight + 24)) {
                throw "$($theme.key) ($position): sorting is not directly after filter (sortX=$sortX, filterRight=$filterRight)"
            }
            if ($position -in 'Left', 'Stretch') {
                if ([math]::Abs($searchX) -gt 0.5) { throw "$($theme.key) ($position): search is not at left edge (searchX=$searchX)" }
            } elseif ($position -eq 'Center') {
                $expectedSearchX = ($hostW - $updW - $groupW) / 2.0
                if ([math]::Abs($searchX - $expectedSearchX) -gt 2.0) { throw "$($theme.key) (Center): unified search+filter+items group not centered (searchX=$searchX, expected=$expectedSearchX, hostW=$hostW, groupW=$groupW)" }
            } elseif ($position -eq 'Right') {
                if ([math]::Abs($pluginRight - $updX) -gt 2.0) { throw "$($theme.key) (Right): unified search+filter+items group not right-aligned beside UpdateButton (pluginRight=$pluginRight, updX=$updX)" }
            }
            foreach ($key in $runtimeOrder) {
                if ($buttons[$key].Visibility -eq 'Collapsed') { continue }
                if ([math]::Abs($buttons[$key].ActualHeight - $height) -gt 0.1) { throw "$($theme.key) ($position): $key shrank" }
                if ($key -ne 'SortSettings' -and $buttons[$key].TranslatePoint([Windows.Point]::new(0, 0), $hostEl).X -lt ($sortX + $buttons.SortSettings.ActualWidth - 0.1)) { throw "$($theme.key) ($position): $key overlaps sorting" }
            }
            if ([math]::Abs($updX - ($hostW - $updW)) -gt 2.0) { throw "$($theme.key) ($position): UpdateButton is not right-aligned (X=$updX, expected=$($hostW - $updW))" }
            if ($pluginX -lt ($expRight - 0.5) -or $pluginX -gt ($expRight + 60)) { throw "$($theme.key) ($position): PART_PanelMainPluginItems not directly after main items (pluginX=$pluginX, expRight=$expRight)" }
            if ($pluginDivider.Visibility -ne 'Visible') { throw "$($theme.key) ($position): divider should be visible when addon buttons exist" }
        }
    }

    # Verify hit-testing reaches Search, Filter, SortSettings, Addon1, and UpdateButton through the 3 shared layers.
    $testRoot.Resources['TopPanelItemsPosition'] = [Windows.HorizontalAlignment]::Center
    Settle-TopBar 1600
    foreach ($pair in @(@('Search', $searchEl), @('Filter', $filterEl), @('Sort', $buttons.SortSettings), @('Addon', $addon1), @('Update', $buttons.UpdateButton))) {
        $el = $pair[1]
        $pt = $el.TranslatePoint([Windows.Point]::new($el.ActualWidth / 2.0, $el.ActualHeight / 2.0), $testRoot)
        $hitResult = [Windows.Media.VisualTreeHelper]::HitTest($testRoot, $pt)
        $hit = if ($hitResult) { $hitResult.VisualHit } else { $null }
        $matched = $false
        while ($hit) {
            if ($hit -eq $el) { $matched = $true; break }
            $hit = [Windows.Media.VisualTreeHelper]::GetParent($hit)
        }
        if (-not $matched) { throw "$($theme.key): hit-test blocked for $($pair[0]) in Center mode" }
    }

    # When no addon buttons exist and no update is shown, divider collapses and all 3 alignments stay exact.
    foreach ($key in 'SearchButton', 'SwitchDetailsView', 'SwitchListView') { $buttons[$key].Visibility = 'Visible' }
    $pluginStack.Children.Clear()
    $buttons.UpdateButton.Visibility = 'Collapsed'
    foreach ($position in 'Left', 'Center', 'Right') {
        $testRoot.Resources['TopPanelItemsPosition'] = [Windows.HorizontalAlignment]$position
        Settle-TopBar 1600
        $hostW = $hostEl.ActualWidth
        $searchX = $searchEl.TranslatePoint([Windows.Point]::new(0, 0), $hostEl).X
        $expRight = $buttons.ExplorerSwitch.TranslatePoint([Windows.Point]::new($buttons.ExplorerSwitch.ActualWidth, 0), $hostEl).X
        $groupW = $expRight - $searchX
        if ($pluginDivider.Visibility -ne 'Collapsed') { throw "$($theme.key) ($position): divider did not collapse when PART_PanelMainPluginItems is empty" }
        if ($position -eq 'Left' -and [math]::Abs($searchX) -gt 0.5) { throw "$($theme.key) (Left, empty addons): searchX=$searchX" }
        if ($position -eq 'Center' -and [math]::Abs($searchX - ($hostW - $groupW) / 2.0) -gt 2.0) { throw "$($theme.key) (Center, empty addons): searchX=$searchX, expected=$(($hostW - $groupW) / 2.0)" }
        if ($position -eq 'Right' -and [math]::Abs($expRight - $hostW) -gt 2.0) { throw "$($theme.key) (Right, empty addons): expRight=$expRight, hostW=$hostW" }
    }
    # Narrow overflow: unified group clamps at X=0 instead of going negative in Center or Right modes.
    $pluginStack.Children.Add($addon1) | Out-Null
    foreach ($position in 'Left', 'Center', 'Right') {
        $testRoot.Resources['TopPanelItemsPosition'] = [Windows.HorizontalAlignment]$position
        Settle-TopBar 180
        $searchX = $searchEl.TranslatePoint([Windows.Point]::new(0, 0), $hostEl).X
        if ($searchX -lt -0.5) { throw "$($theme.key) ($position, narrow): searchX went negative ($searchX)" }
    }
    Write-Host "PASS: $($theme.key), unified Search+Filter+Main+Addons Left/Center/Right/Stretch alignment, hit-test, update right, matching ${height}px buttons."
}
Write-Host "PASS: all $(@($themes).Count) theme toolbars."

# The Cold Seat regression is visible on active plates, so exercise its real
# filter and item templates in both states, including their actual margins.
if ('coldseat' -in $themes.key) {
    [xml]$coldPanel = Get-Content "$root/src/themes/ColdSeat/src/Views/TopPanel.xaml" -Raw
    [xml]$coldItem = Get-Content "$root/src/themes/ColdSeat/src/CustomControls/TopPanelItem.xaml" -Raw
    $filterStyle = $coldPanel.SelectSingleNode('//*[@*[local-name()="Key"]="TopPanelFilterToggle"]').OuterXml
    $itemStyle = $coldItem.SelectSingleNode('//*[local-name()="Style"]').OuterXml.Replace('{x:Type TopPanelItem}', '{x:Type ToggleButton}').Replace('Property="IsToggled"', 'Property="IsChecked"')
    $xaml = '<Grid xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" xmlns:sys="clr-namespace:System;assembly=mscorlib"><Grid.Resources><sys:Boolean x:Key="True">True</sys:Boolean><sys:Boolean x:Key="False">False</sys:Boolean><sys:Double x:Key="IconSize">16</sys:Double>' + $filterStyle + $itemStyle + '</Grid.Resources><CheckBox Name="Filter" Style="{StaticResource TopPanelFilterToggle}" /><ToggleButton Name="Item" /></Grid>'
    $testRoot = [Windows.Markup.XamlReader]::Parse($xaml)
    $filterControl = $testRoot.FindName('Filter')
    $itemControl = $testRoot.FindName('Item')
    foreach ($active in $false, $true) {
        $filterControl.IsChecked = $active
        $filterControl.Tag = $active
        $itemControl.IsChecked = $active
        $testRoot.Measure([Windows.Size]::new(300, 48))
        $testRoot.Arrange([Windows.Rect]::new(0, 0, 300, 48))
        $testRoot.UpdateLayout()
        if ($filterControl.ActualHeight -ne 36 -or $itemControl.ActualHeight -ne 36) { throw 'Cold Seat active plates changed height' }
    }
    Write-Host 'PASS: Cold Seat filter and item plates stay 36px in idle and active states.'
}
