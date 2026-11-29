# Renders a theme's main menu mark (docs/themes/menu-mark.md) in its states to one PNG, with real WPF animations.
# Pure WPF (no Playnite assemblies), so 64-bit Windows PowerShell works:
#   powershell.exe -NoProfile -STA -File tests\wpf\MenuMarkRender.ps1 -Key fluence -Out <png> [-Scale 6]
# Cells, left to right: rest | hover (settled) | open +100ms | open +350ms | open settled (1.4s) | closing +90ms | hover+open.
# The template's IsMouseOver trigger is driven by Tag="hover" and its ContextMenu.IsOpen trigger by Uid="open" in the copy
# rendered here, so no real mouse or menu is needed. Exit code 1 when the template fails to load.
param(
    [Parameter(Mandatory)] [string]$Key,
    [string]$Out,
    [int]$Scale = 6,
    [string]$Repo
)
if (-not $Repo) { $Repo = Split-Path (Split-Path (Split-Path $MyInvocation.MyCommand.Path -Parent) -Parent) -Parent }
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Xaml
$fam = Get-Content (Join-Path $Repo 'scripts\data\menu-mark-families.json') -Raw | ConvertFrom-Json
$t = $null
foreach ($f in 'door', 'bananas') { if ($fam.$f.PSObject.Properties.Name -contains $Key) { $t = $fam.$f.$Key } }
if (-not $t) { Write-Host "no mark entry for $Key"; exit 1 }
$backdrop = @{ fluence = '#292929'; silver98 = '#C0C0C0'; greenfieldxp = '#3C9C3E'; skyglass7 = '#23588E'; baylight = '#2B2928'; pinstripex = '#3B6CB7' }
$bg = if ($backdrop.ContainsKey($Key)) { $backdrop[$Key] } else { '#202020' }
$fg = if ($Key -eq 'silver98') { '#000000' } else { '#FFFFFF' }

$common = [IO.File]::ReadAllText((Join-Path $Repo ("src\themes\" + $t.dir + '\src\Common.xaml')))
$m = [regex]::Match($common, "<!-- menu-mark begin $($t.key) -->(.*?)<!-- menu-mark end $($t.key) -->", 'Singleline')
if (-not $m.Success) { Write-Host "markers missing for $($t.key)"; exit 1 }
$tpl = $m.Groups[1].Value
$tpl = $tpl.Replace('<Trigger Property="IsMouseOver" Value="True">', '<Trigger Property="Tag" Value="hover">')
$tpl = $tpl.Replace('Binding="{Binding ContextMenu.IsOpen, RelativeSource={RelativeSource AncestorType={x:Type Border}}}"', 'Binding="{Binding Uid, RelativeSource={RelativeSource Self}}"').Replace('Value="True">' + "`r`n" + '                <DataTrigger.EnterActions>', 'Value="open">' + "`r`n" + '                <DataTrigger.EnterActions>')
$tpl = [regex]::Replace($tpl, '(<DataTrigger Binding="\{Binding Uid[^"]*"[^>]*?)Value="True">', '$1Value="open">')
$dict = '<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">' + $tpl + '</ResourceDictionary>'
try { $res = [Windows.Markup.XamlReader]::Parse($dict) } catch { Write-Host "template failed to load: $($_.Exception.Message)"; exit 1 }
$template = $res[$t.key]

$cells = 7
$panel = [Windows.Controls.StackPanel]::new(); $panel.Orientation = 'Horizontal'
$panel.Background = [Windows.Media.BrushConverter]::new().ConvertFromString($bg)
$ctrls = @()
for ($i = 0; $i -lt $cells; $i++) {
    $b = [Windows.Controls.Border]::new(); $b.Width = 56; $b.Height = 56
    $c = [Windows.Controls.Control]::new(); $c.Template = $template; $c.Foreground = [Windows.Media.BrushConverter]::new().ConvertFromString($fg)
    $b.Child = $c; $panel.Children.Add($b) | Out-Null; $ctrls += $c
}
$win = [Windows.Window]::new(); $win.WindowStyle = 'None'; $win.ShowInTaskbar = $false; $win.Left = 40; $win.Top = 40
$win.SizeToContent = 'WidthAndHeight'; $win.Content = $panel; $win.AllowsTransparency = $false
$win.Show()
function Pump([int]$ms) {
    $sw = [Diagnostics.Stopwatch]::StartNew()
    while ($sw.ElapsedMilliseconds -lt $ms) { [Windows.Threading.Dispatcher]::CurrentDispatcher.Invoke([Windows.Threading.DispatcherPriority]::Background, [Action]{}); Start-Sleep -Milliseconds 3 }
}
Pump 300
$T = 1400
$events = @(
    @{ at = 0; i = 1; p = 'Tag'; v = 'hover' }, @{ at = 0; i = 4; p = 'Uid'; v = 'open' }, @{ at = 0; i = 5; p = 'Uid'; v = 'open' },
    @{ at = 0; i = 6; p = 'Tag'; v = 'hover' }, @{ at = 0; i = 6; p = 'Uid'; v = 'open' },
    @{ at = $T - 350; i = 3; p = 'Uid'; v = 'open' }, @{ at = $T - 100; i = 2; p = 'Uid'; v = 'open' }, @{ at = $T - 90; i = 5; p = 'Uid'; v = '' }
) | Sort-Object { $_.at }
$sw = [Diagnostics.Stopwatch]::StartNew()
foreach ($e in $events) {
    while ($sw.ElapsedMilliseconds -lt $e.at) { [Windows.Threading.Dispatcher]::CurrentDispatcher.Invoke([Windows.Threading.DispatcherPriority]::Background, [Action]{}); Start-Sleep -Milliseconds 1 }
    if ($e.p -eq 'Tag') { $ctrls[$e.i].Tag = $e.v } else { $ctrls[$e.i].Uid = $e.v }
}
while ($sw.ElapsedMilliseconds -lt $T) { [Windows.Threading.Dispatcher]::CurrentDispatcher.Invoke([Windows.Threading.DispatcherPriority]::Background, [Action]{}); Start-Sleep -Milliseconds 1 }
$w = [int]$panel.ActualWidth; $h = [int]$panel.ActualHeight
$rtb = [Windows.Media.Imaging.RenderTargetBitmap]::new($w * $Scale, $h * $Scale, 96 * $Scale, 96 * $Scale, [Windows.Media.PixelFormats]::Pbgra32)
$rtb.Render($panel)
if ($Out) {
    $enc = [Windows.Media.Imaging.PngBitmapEncoder]::new(); $enc.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($rtb))
    $fs = [IO.File]::Create($Out); $enc.Save($fs); $fs.Close(); Write-Host "wrote $Out"
}
$win.Close()
Write-Host "ok $Key"
