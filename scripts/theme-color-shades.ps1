[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$Extension
)
<#
    Lists every surface a theme paints that no ThemeModifier Colors picker reaches (Test-ThemeColorCoverage) and
    suggests the fix for each, so one picker moves every shade of its zone:
      - expose      a family master painted opaque: list it in Colors (generated, or in a # custom thememodifier.yaml)
      - rewire      a member that matches its master: point its XAML at the master (no visual change)
      - overlay     a member that is a shade of its master: give it the printed translucent value, layered over the master
    It also lists opaque hex literals in the theme's source XAML; one that paints a surface (not an icon, logo or
    status mark) becomes the master plus a translucent overlay. See docs/themes/reference.md#thememodifier.

    pwsh scripts/theme-color-shades.ps1 -Extension greenfieldxp
#>

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "lib/extension-profiles.ps1")
. (Join-Path $PSScriptRoot "lib/theme-tools.ps1")

function Get-Overlay {
    # Best translucent layer over $m that composites to $t: pure white/black when within 8/255, else the exact color
    # at the lowest alpha that keeps every channel in range.
    param($m, $t)
    $best = $null
    foreach ($ink in @(255, 0)) {
        foreach ($a in 1..242) {
            $f = $a / 255.0
            $err = 0
            foreach ($ch in "R", "G", "B") {
                $v = $ink * $f + $m.$ch * (1 - $f)
                $err = [Math]::Max($err, [Math]::Abs($v - $t.$ch))
            }
            if (-not $best -or $err -lt $best.Err) { $best = @{ Err = $err; A = $a; Ink = $ink } }
        }
    }
    # White/black follows any master color; a strong tint freezes the hue. Accept up to 24/255 off the design.
    if ($best.Err -le 24) {
        $hex = if ($best.Ink -eq 255) { "FFFFFF" } else { "000000" }
        return "#{0:X2}{1} ({2} {3:N0}%, off by {4:N0})" -f $best.A, $hex, $(if ($best.Ink -eq 255) { "white" } else { "black" }), ($best.A / 2.55), $best.Err
    }
    foreach ($a in 40..242) {
        $f = $a / 255.0
        $o = @{}
        $ok = $true
        foreach ($ch in "R", "G", "B") {
            $v = ($t.$ch - $m.$ch * (1 - $f)) / $f
            if ($v -lt -0.5 -or $v -gt 255.5) { $ok = $false; break }
            $o[$ch] = [int][Math]::Round([Math]::Min(255, [Math]::Max(0, $v)))
        }
        if ($ok) {
            $note = if ($a -gt 102) { "; above 40% it barely follows the picker: prefer a white/black step or the master itself" } else { "" }
            return "#{0:X2}{1:X2}{2:X2}{3:X2} (tinted, {4:N0}% over the master{5})" -f $a, $o.R, $o.G, $o.B, ($a / 2.55), $note
        }
    }
    return "no overlay fits; expose it or redesign the shade"
}

function Format-Hex { param($c) if ($c) { "#{0:X2}{1:X2}{2:X2}{3:X2}" -f $c.A, $c.R, $c.G, $c.B } else { "(gradient)" } }

$profile = Get-ExtensionProfile -Extension $Extension
$scratch = Join-Path ([System.IO.Path]::GetTempPath()) ("playnite-theme-shades-" + [guid]::NewGuid().ToString("N"))
try {
    Invoke-ThemeBuild -Profile $profile -OutDir $scratch | Out-Null
    $catalog = Get-ThemeKeyCatalog
    $brushes = Get-ThemeBrushArgbMap -Directory $scratch
    $failures = @(Test-ThemeColorCoverage -Directory $scratch -Catalog $catalog)
    $masters = @($catalog.ColorMasters | Where-Object { $brushes[$_] -and $brushes[$_].A -ge 242 })

    Write-Host "$($profile.name): $($failures.Count) unreachable surface(s)"
    foreach ($failure in $failures) {
        if ($failure -notmatch "^Colors: (?:master )?'([A-Za-z0-9_]+)'") { Write-Host "  $failure"; continue }
        $key = $Matches[1]
        $c = $brushes[$key]
        if ($catalog.ColorMasters -contains $key) {
            Write-Host ("  {0} {1}: expose (family master)" -f $key, (Format-Hex $c))
            continue
        }
        # A shade sits over some master: its family's, or the surface under it (a row hover over the library, a top bar
        # item over the bar). Suggest the nearest opaque master; the family master wins ties. Check the template.
        $family = if ($catalog.ColorFamilyOf.ContainsKey($key)) { $catalog.ColorFamilyOf[$key] } else { $null }
        $candidates = @(@($family) + $masters | Where-Object { $_ } | Select-Object -Unique)
        $master = $null
        $diff = 999
        foreach ($m in $candidates) {
            $d = Get-ThemeColorMaxDiff $brushes[$m] $c
            if ($d -lt $diff) { $diff = $d; $master = $m }
        }
        if (-not $c -or -not $master -or -not $brushes[$master]) {
            Write-Host ("  {0} {1}: point it at {2}, or rebuild it as an overlay" -f $key, (Format-Hex $c), ($candidates -join "/"))
        } elseif ($diff -le 6) {
            Write-Host ("  {0} {1}: rewire to {2} {3} (same color)" -f $key, (Format-Hex $c), $master, (Format-Hex $brushes[$master]))
        } else {
            Write-Host ("  {0} {1}: overlay over {2} {3} -> {4}" -f $key, (Format-Hex $c), $master, (Format-Hex $brushes[$master]), (Get-Overlay $brushes[$master] $c))
            if ($family -and $family -ne $master -and $brushes[$family]) {
                Write-Host ("      or over its family master {0} {1} -> {2}" -f $family, (Format-Hex $brushes[$family]), (Get-Overlay $brushes[$family] $c))
            }
        }
    }

    Write-Host "Opaque hex literals in source XAML (surfaces only need fixing):"
    $src = Join-Path $profile.dir "src"
    foreach ($f in Get-ChildItem -Path $src -Recurse -Filter "*.xaml" -File | Where-Object { $_.Name -notlike "Constants*" } | Sort-Object FullName) {
        $rel = (Get-RelativePathCompat -Root $src -Path $f.FullName) -replace '\\', '/'
        $n = 0
        foreach ($line in Get-Content -LiteralPath $f.FullName) {
            $n++
            if ($line -match '^\s*<!--') { continue }
            foreach ($m in [regex]::Matches($line, '(\w+)="#(?:FF|ff)?([0-9A-Fa-f]{6})"')) {
                if ($m.Value -match '"#[0-9A-Fa-f]{8}"' -and $m.Value -notmatch '"#(FF|ff)') { continue }
                Write-Host ("  {0}:{1} {2}=#{3}" -f $rel, $n, $m.Groups[1].Value, $m.Groups[2].Value.ToUpperInvariant())
            }
        }
    }
} finally {
    if (Test-Path -LiteralPath $scratch) { Remove-Item -LiteralPath $scratch -Recurse -Force }
}
