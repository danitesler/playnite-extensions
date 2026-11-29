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
    $hostGrid = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="TopPanelMainAndPluginHost"]')
    $panel = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_PanelMainItems"]')
    $pluginPanel = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_PanelMainPluginItems"]')
    if (-not $hostGrid) { throw "$($theme.key): missing TopPanelMainAndPluginHost" }
    if (-not $pluginPanel) { throw "$($theme.key): missing PART_PanelMainPluginItems" }
    if ($search.ParentNode -ne $filter.ParentNode -or $filter.ParentNode -ne $hostGrid.ParentNode) { throw "$($theme.key): controls have different parents" }
    $parts = @($search.ParentNode.ChildNodes | Where-Object { $_ -is [Xml.XmlElement] } | ForEach-Object { $_.GetAttribute('Name', 'http://schemas.microsoft.com/winfx/2006/xaml') })
    if ([array]::IndexOf($parts, 'PART_ToggleFilter') -ne [array]::IndexOf($parts, 'PART_TextMainSearch') + 1 -or [array]::IndexOf($parts, 'TopPanelMainAndPluginHost') -ne [array]::IndexOf($parts, 'PART_ToggleFilter') + 1) { throw "$($theme.key): wrong control order" }
    if ([array]::IndexOf($parts, 'TopPanelMainAndPluginHost') -ne ($parts.Count - 1)) { throw "$($theme.key): TopPanelMainAndPluginHost must be the last child of the top bar DockPanel so the update button aligns right" }
    if ($pluginPanel.GetAttribute('DockPanel.Dock') -eq 'Right') { throw "$($theme.key): PART_PanelMainPluginItems must be on the left side, not DockPanel.Dock=Right" }
    $notif = $xml.SelectSingleNode('//*[@*[local-name()="Name"]="PART_ToggleNotifications"]')
    if ($notif -and $notif.GetAttribute('DockPanel.Dock') -ne 'Right') { throw "$($theme.key): PART_ToggleNotifications is not right-docked" }
    foreach ($part in $search, $filter, $hostGrid) {
        if ($part.GetAttribute('DockPanel.Dock') -ne 'Left') { throw "$($theme.key): part is not left-docked" }
    }
    $height = [double]$panel.GetAttribute('Height')
    [xml]$items = Get-Content "$root/$($theme.dir)/src/CustomControls/TopPanelItem.xaml" -Raw
    $itemHeight = $items.SelectSingleNode('//*[local-name()="Style"]/*[local-name()="Setter" and @Property="Height"]').Value
    foreach ($key in 'TopPanelFilterToggle', 'TopPanelNotificationsToggle') {
        $toggleHeight = $xml.SelectSingleNode('//*[@*[local-name()="Key"]="' + $key + '"]/*[local-name()="Setter" and @Property="Height"]').Value
        if ([double]$toggleHeight -ne $height) { throw "$($theme.key): $key height differs" }
    }
    if ([double]$itemHeight -ne $height) { throw "$($theme.key): item height differs" }
    # Exercise the real TopPanelMainAndPluginHost (PART_PanelMainItems + left PART_PanelMainPluginItems overlay).
    $text = $hostGrid.OuterXml.Replace('{x:Type TopPanelItem}', '{x:Type ContentControl}')
    $templates = ($runtimeOrder | ForEach-Object { '<DataTemplate x:Key="TopPanel' + $_ + 'Template"><Border Width="16" Height="16" /></DataTemplate>' }) -join ''
    $text = $text.Replace('<Grid.Resources>', '<Grid.Resources>' + $templates)
    $xaml = '<Border xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"><Border.Resources><Style TargetType="ContentControl"><Setter Property="Width" Value="36" /></Style><SolidColorBrush x:Key="TopPanelSeparatorBrush" Color="Gray" /><SolidColorBrush x:Key="WindowPanelSeparatorBrush" Color="Gray" /></Border.Resources>' + $text + '</Border>'
    $testRoot = [Windows.Markup.XamlReader]::Parse($xaml)
    $hostEl = $testRoot.Child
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
    # Add two mock addon buttons to PART_PanelMainPluginItems
    $addon1 = [Windows.Controls.Border]::new(); $addon1.Width = 32; $addon1.Height = $height
    $addon2 = [Windows.Controls.Border]::new(); $addon2.Width = 32; $addon2.Height = $height
    $pluginStack.Children.Add($addon1) | Out-Null
    $pluginStack.Children.Add($addon2) | Out-Null

    foreach ($hide in $false, $true) {
        foreach ($key in 'SearchButton', 'SwitchDetailsView', 'SwitchListView') { $buttons[$key].Visibility = $(if ($hide) { 'Collapsed' } else { 'Visible' }) }
        $testRoot.Measure([Windows.Size]::new(1600, 100))
        $testRoot.Arrange([Windows.Rect]::new(0, 0, 1600, 100))
        $testRoot.UpdateLayout()
        $sortX = $buttons.SortSettings.TranslatePoint([Windows.Point]::new(0, 0), $grid).X
        if ($sortX -ne 0) { throw "$($theme.key): sorting is not first" }
        foreach ($key in $runtimeOrder) {
            if ($buttons[$key].Visibility -eq 'Collapsed') { continue }
            if ([math]::Abs($buttons[$key].ActualHeight - $height) -gt 0.1) { throw "$($theme.key): $key shrank" }
            if ($key -ne 'SortSettings' -and $buttons[$key].TranslatePoint([Windows.Point]::new(0, 0), $grid).X -lt $buttons.SortSettings.ActualWidth) { throw "$($theme.key): $key overlaps sorting" }
        }
        $updX = $buttons.UpdateButton.TranslatePoint([Windows.Point]::new(0, 0), $grid).X
        if ($updX -lt 1200) { throw "$($theme.key): UpdateButton is not right-aligned (X=$updX)" }
        $expRight = $buttons.ExplorerSwitch.TranslatePoint([Windows.Point]::new($buttons.ExplorerSwitch.ActualWidth, 0), $hostEl).X
        $pluginX = $pluginStack.TranslatePoint([Windows.Point]::new(0, 0), $hostEl).X
        if ($pluginX -lt $expRight -or $pluginX -gt ($expRight + 60)) { throw "$($theme.key): PART_PanelMainPluginItems not directly after left items (pluginX=$pluginX, expRight=$expRight)" }
        if ($pluginDivider.Visibility -ne 'Visible') { throw "$($theme.key): divider should be visible when addon buttons exist" }
    }
    # When no addon buttons exist, the divider must collapse
    $pluginStack.Children.Clear()
    $testRoot.Measure([Windows.Size]::new(1600, 100))
    $testRoot.Arrange([Windows.Rect]::new(0, 0, 1600, 100))
    $testRoot.UpdateLayout()
    if ($pluginDivider.Visibility -ne 'Collapsed') { throw "$($theme.key): divider did not collapse when PART_PanelMainPluginItems is empty" }
    Write-Host "PASS: $($theme.key), sorting first, addons left with divider, update right, matching ${height}px buttons."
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
