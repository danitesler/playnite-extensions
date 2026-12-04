# Shared helpers for Playnite theme add-ons (kind = "theme" in src/extensions.json).
# Dot-source after extension-profiles.ps1.
#
# A theme is standalone: everything it ships lives under src/themes/<Theme>/ (AGENTS.md, info/, src/). Nothing is shared
# between themes at build time except the key vocabulary (data/theme-keys.json): every theme names its resources with
# Playnite's keys and the shared keys listed there, so a key means the same thing in every theme.

$script:ThemeApiDataPath = Join-Path $PSScriptRoot "../data/playnite-theme-api.json"
$script:ThemeKeysPath = Join-Path $PSScriptRoot "../data/theme-keys.json"
$script:XamlNamespace = "http://schemas.microsoft.com/winfx/2006/xaml"
$script:Invariant = [System.Globalization.CultureInfo]::InvariantCulture
$script:ThemeApiCache = @{}
$script:ThemeCatalogCache = $null
$script:ThemeCatalogTicks = -1L
$script:XamlEntryCache = [System.Collections.Generic.Dictionary[string, object]]::new([System.StringComparer]::OrdinalIgnoreCase)
$script:PinnedThemeDirectories = [System.Collections.Generic.Dictionary[string, object]]::new([System.StringComparer]::OrdinalIgnoreCase)

function Get-RelativePathCompat {
    # [IO.Path]::GetRelativePath is .NET Core only; these scripts also run under Windows PowerShell 5.1.
    param([Parameter(Mandatory = $true)] [string]$Root, [Parameter(Mandatory = $true)] [string]$Path)

    $rootFull = [System.IO.Path]::GetFullPath($Root).TrimEnd('\', '/') + [System.IO.Path]::DirectorySeparatorChar
    $full = [System.IO.Path]::GetFullPath($Path)
    if (-not $full.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "$Path is not under $Root"
    }

    return $full.Substring($rootFull.Length)
}

function Get-CachedXamlEntry {
    param([Parameter(Mandatory = $true)] [string]$Path)
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $null }
    $full = [System.IO.Path]::GetFullPath($Path)
    foreach ($pinnedDir in $script:PinnedThemeDirectories.Keys) {
        if ($full.StartsWith($pinnedDir, [System.StringComparison]::OrdinalIgnoreCase) -and $script:XamlEntryCache.ContainsKey($full)) {
            return $script:XamlEntryCache[$full]
        }
    }
    $raw = [System.IO.File]::ReadAllText($full)
    if ($script:XamlEntryCache.ContainsKey($full)) {
        $existing = $script:XamlEntryCache[$full]
        if ($existing.Raw -ceq $raw) { return $existing }
    }
    $clean = [regex]::Replace($raw, '<!--.*?-->', '', [System.Text.RegularExpressions.RegexOptions]::Singleline)
    $doc = New-Object System.Xml.XmlDocument
    $parseError = $null
    try {
        $doc.LoadXml($raw)
    }
    catch {
        $doc = $null
        $parseError = $_.Exception.Message
        if ($_.Exception.InnerException) { $parseError = $_.Exception.InnerException.Message }
    }
    $entry = [pscustomobject]@{
        FullName   = $full
        Name       = [System.IO.Path]::GetFileName($full)
        Raw        = $raw
        Clean      = $clean
        Doc        = $doc
        ParseError = $parseError
    }
    $script:XamlEntryCache[$full] = $entry
    return $entry
}

function Read-XamlDocument {
    param([string]$Path)
    $entry = Get-CachedXamlEntry -Path $Path
    if ($null -eq $entry) { return $null }
    return $entry.Doc
}

function Get-CachedThemeXamlEntries {
    param([Parameter(Mandatory = $true)] [string]$Directory)
    $dirFull = [System.IO.Path]::GetFullPath($Directory).TrimEnd('\', '/') + [System.IO.Path]::DirectorySeparatorChar
    if ($script:PinnedThemeDirectories.ContainsKey($dirFull)) {
        return $script:PinnedThemeDirectories[$dirFull]
    }
    $entries = [System.Collections.Generic.List[object]]::new()
    foreach ($file in Get-ChildItem -Path $Directory -Recurse -File -Filter "*.xaml") {
        $entry = Get-CachedXamlEntry -Path $file.FullName
        if ($null -ne $entry) {
            $entries.Add([pscustomobject]@{
                FullName   = $entry.FullName
                Name       = $entry.Name
                Relative   = ((Get-RelativePathCompat -Root $Directory -Path $entry.FullName) -replace "\\", "/")
                Raw        = $entry.Raw
                Clean      = $entry.Clean
                Doc        = $entry.Doc
                ParseError = $entry.ParseError
            }) | Out-Null
        }
    }
    return $entries.ToArray()
}

function Invoke-WithPinnedThemeDirectory {
    param(
        [Parameter(Mandatory = $true)] [string]$Directory,
        [Parameter(Mandatory = $true)] [scriptblock]$ScriptBlock
    )
    $dirFull = [System.IO.Path]::GetFullPath($Directory).TrimEnd('\', '/') + [System.IO.Path]::DirectorySeparatorChar
    $entries = @(Get-CachedThemeXamlEntries -Directory $Directory)
    $script:PinnedThemeDirectories[$dirFull] = $entries
    try {
        & $ScriptBlock
    }
    finally {
        [void]$script:PinnedThemeDirectories.Remove($dirFull)
    }
}

function Get-PlayniteThemeApiData {
    param([ValidateSet("Desktop", "Fullscreen")] [string]$Mode = "Desktop")

    if (-not (Test-Path $script:ThemeApiDataPath)) {
        throw "Playnite theme API data not found at $script:ThemeApiDataPath. Run scripts/update-playnite-theme-api.ps1."
    }

    $ticks = (Get-Item -LiteralPath $script:ThemeApiDataPath).LastWriteTimeUtc.Ticks
    $cacheKey = "$Mode|$ticks"
    if ($script:ThemeApiCache.ContainsKey($cacheKey)) {
        return $script:ThemeApiCache[$cacheKey]
    }

    $data = Get-Content -Raw -Path $script:ThemeApiDataPath | ConvertFrom-Json
    $modeData = $data.modes.$Mode
    if (-not $modeData) {
        throw "No '$Mode' theme data in $script:ThemeApiDataPath. Run scripts/update-playnite-theme-api.ps1 -Mode $Mode."
    }

    $result = [pscustomobject]@{
        PlayniteVersion = $data.playniteVersion
        ApiVersion      = $modeData.apiVersion
        Files           = @($modeData.files)
        Keys            = @($modeData.keys) + @($data.globalKeys)
    }
    $script:ThemeApiCache[$cacheKey] = $result
    return $result
}

function Get-ThemeKeyCatalog {
    <#
        The shared key vocabulary (data/theme-keys.json): every key a theme may define besides Playnite's own, with its
        type, group, description, and whether every theme must define it.
    #>
    if (-not (Test-Path $script:ThemeKeysPath)) {
        throw "Shared theme keys not found at $script:ThemeKeysPath."
    }

    $ticks = (Get-Item -LiteralPath $script:ThemeKeysPath).LastWriteTimeUtc.Ticks
    if ($null -ne $script:ThemeCatalogCache -and $script:ThemeCatalogTicks -eq $ticks) {
        return $script:ThemeCatalogCache
    }

    $data = Get-Content -Raw -Path $script:ThemeKeysPath | ConvertFrom-Json
    $byKey = [System.Collections.Generic.Dictionary[string, object]]::new([System.StringComparer]::Ordinal)
    foreach ($entry in $data.keys) {
        if ($byKey.ContainsKey($entry.key)) {
            throw "data/theme-keys.json lists '$($entry.key)' twice."
        }
        if (-not ($data.types.PSObject.Properties.Name -contains $entry.type)) {
            throw "data/theme-keys.json: '$($entry.key)' has unknown type '$($entry.type)'."
        }
        $byKey[$entry.key] = $entry
    }

    $paletteConstants = @()
    if ($data.playnitePaletteConstants) {
        foreach ($prop in $data.playnitePaletteConstants.PSObject.Properties) {
            $label = $data.playnitePalette.$($prop.Name)
            if (-not $label) {
                throw "data/theme-keys.json: playnitePaletteConstants lists '$($prop.Name)', which is not in playnitePalette."
            }
            if (-not (@($data.groups) -contains $prop.Value)) {
                throw "data/theme-keys.json: playnitePaletteConstants puts '$($prop.Name)' in unknown group '$($prop.Value)'."
            }
            $paletteConstants += [pscustomobject]@{ key = $prop.Name; type = "Brush"; group = $prop.Value; description = $label }
        }
    }

    # colorFamilies: master -> member keys, in ThemeModifier picker order ("_comment" is documentation).
    $familyMasters = [System.Collections.Generic.List[string]]::new()
    $familyOf = [System.Collections.Generic.Dictionary[string, string]]::new([System.StringComparer]::Ordinal)
    if ($data.colorFamilies) {
        foreach ($prop in $data.colorFamilies.PSObject.Properties) {
            if ($prop.Name -like "_*") { continue }
            $familyMasters.Add($prop.Name) | Out-Null
            $familyOf[$prop.Name] = $prop.Name
            foreach ($member in @($prop.Value)) {
                if ($familyOf.ContainsKey($member)) {
                    throw "data/theme-keys.json: colorFamilies lists '$member' twice."
                }
                $familyOf[$member] = $prop.Name
            }
        }
    }

    $script:ThemeCatalogCache = [pscustomobject]@{
        Entries          = @($data.keys)
        ByKey            = $byKey
        Types            = $data.types
        Groups           = @($data.groups)
        PaletteConstants = @($paletteConstants)
        ColorMasters     = @($familyMasters)
        ColorFamilyOf    = $familyOf
    }
    $script:ThemeCatalogTicks = $ticks
    return $script:ThemeCatalogCache
}

function Get-ThemeKeyDefinitions {
    # Every keyed resource in a built theme folder: key -> @{ File; Element (local name) }. Later files win, like Playnite.
    param([Parameter(Mandatory = $true)] [string]$Directory)

    $defs = [System.Collections.Generic.Dictionary[string, object]]::new([System.StringComparer]::Ordinal)
    foreach ($entry in Get-CachedThemeXamlEntries -Directory $Directory) {
        $doc = $entry.Doc
        if (-not $doc) { continue }
        $ns = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
        $ns.AddNamespace("x", $script:XamlNamespace)
        foreach ($node in $doc.SelectNodes("//*[@x:Key]", $ns)) {
            $key = $node.GetAttribute("Key", $script:XamlNamespace)
            if ($key -match "[{}]") { continue }
            $defs[$key] = [pscustomobject]@{ File = $entry.Relative; Element = $node.LocalName }
        }
    }
    return $defs
}

function Get-ThemeMissingRequiredKeys {
    # Shared keys every theme defines (required in data/theme-keys.json) that this built theme lacks.
    param([Parameter(Mandatory = $true)] [string]$Directory)

    $catalog = Get-ThemeKeyCatalog
    $defs = Get-ThemeKeyDefinitions -Directory $Directory
    return @($catalog.Entries | Where-Object { $_.required -and -not $defs.ContainsKey($_.key) } | ForEach-Object { $_.key })
}

function ConvertFrom-ThemeHexArgb {
    param([string]$Value)

    if ([string]::IsNullOrWhiteSpace($Value)) { return $null }
    $v = $Value.Trim()
    if ($v -eq "Transparent") { return @{ A = 0; R = 0; G = 0; B = 0 } }
    if ($v -match '^#([0-9A-Fa-f]{6})$') {
        $h = $Matches[1]
        return @{
            A = 255
            R = [Convert]::ToInt32($h.Substring(0, 2), 16)
            G = [Convert]::ToInt32($h.Substring(2, 2), 16)
            B = [Convert]::ToInt32($h.Substring(4, 2), 16)
        }
    }
    if ($v -match '^#([0-9A-Fa-f]{8})$') {
        $h = $Matches[1]
        return @{
            A = [Convert]::ToInt32($h.Substring(0, 2), 16)
            R = [Convert]::ToInt32($h.Substring(2, 2), 16)
            G = [Convert]::ToInt32($h.Substring(4, 2), 16)
            B = [Convert]::ToInt32($h.Substring(6, 2), 16)
        }
    }
    return $null
}

function Get-ThemeBrushArgbMap {
    param([Parameter(Mandatory = $true)] [string]$Directory)

    $constPath = Join-Path $Directory "Constants.xaml"
    $brushes = @{}
    if (-not (Test-Path -LiteralPath $constPath -PathType Leaf)) { return $brushes }

    try { [xml]$doc = Get-Content -Raw -Path $constPath } catch { return $brushes }
    $ns = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
    $ns.AddNamespace("x", $script:XamlNamespace)

    $colors = @{}
    foreach ($node in $doc.SelectNodes("//*[@x:Key]", $ns)) {
        if ($node.LocalName -eq "Color") {
            $k = $node.GetAttribute("Key", $script:XamlNamespace)
            $c = ConvertFrom-ThemeHexArgb -Value $node.InnerText
            if ($c) { $colors[$k] = $c }
        }
    }
    foreach ($node in $doc.SelectNodes("//*[@x:Key]", $ns)) {
        if ($node.LocalName -eq "SolidColorBrush") {
            $k = $node.GetAttribute("Key", $script:XamlNamespace)
            $attr = $node.GetAttribute("Color")
            if ($attr -match '^\{(?:Dynamic|Static)Resource\s+([^}\s]+)\}$') {
                $ref = $Matches[1]
                if ($colors.ContainsKey($ref)) { $brushes[$k] = $colors[$ref] }
            } else {
                $c = ConvertFrom-ThemeHexArgb -Value $attr
                if ($c) { $brushes[$k] = $c }
            }
        }
    }
    return $brushes
}

function Get-ThemeColorMaxDiff {
    param($A, $B)
    if (-not $A -or -not $B) { return 999 }
    return [Math]::Max([Math]::Abs($A.R - $B.R), [Math]::Max([Math]::Abs($A.G - $B.G), [Math]::Abs($A.B - $B.B)))
}

function Get-ThemeColorSaturation {
    param($C)
    if (-not $C) { return 0.0 }
    $mx = [Math]::Max($C.R, [Math]::Max($C.G, $C.B))
    $mn = [Math]::Min($C.R, [Math]::Min($C.G, $C.B))
    if ($mx -eq 0) { return 0.0 }
    return ($mx - $mn) / [double]$mx
}

function Get-ThemeXamlBrushUsage {
    param([Parameter(Mandatory = $true)] [string]$Directory)
    $all = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
    $byFile = @{}
    if (-not (Test-Path -LiteralPath $Directory -PathType Container)) {
        return [pscustomobject]@{ All = $all; ByFile = $byFile }
    }
    $pat = '\{(?:Dynamic|Static)Resource\s+([A-Za-z0-9_]+Brush(?:Dark)?)\s*\}'
    foreach ($f in Get-ChildItem -Path $Directory -Recurse -Filter "*.xaml" -File) {
        if ($f.Name -eq "Constants.xaml") { continue }
        $rel = (Get-RelativePathCompat -Root $Directory -Path $f.FullName) -replace '\\', '/'
        $raw = Get-Content -Raw -Path $f.FullName
        $set = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
        foreach ($m in [regex]::Matches($raw, $pat)) {
            $bk = $m.Groups[1].Value
            $all.Add($bk) | Out-Null
            $set.Add($bk) | Out-Null
        }
        $byFile[$rel] = $set
    }
    return [pscustomobject]@{ All = $all; ByFile = $byFile }
}

function Get-ThemeGradientBrushMap {
    <#
        Gradient brushes in a built theme's Constants.xaml: key -> @{ Type; MinAlpha } where MinAlpha is the lowest
        alpha among literal stop colors (255 when every literal stop is opaque, -1 when no stop is a literal).
    #>
    param([Parameter(Mandatory = $true)] [string]$Directory)

    $map = @{}
    $constPath = Join-Path $Directory "Constants.xaml"
    if (-not (Test-Path -LiteralPath $constPath -PathType Leaf)) { return $map }
    try { [xml]$doc = Get-Content -Raw -Path $constPath } catch { return $map }
    $ns = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
    $ns.AddNamespace("x", $script:XamlNamespace)
    foreach ($node in $doc.SelectNodes("//*[@x:Key]", $ns)) {
        if ($node.LocalName -notin @("LinearGradientBrush", "RadialGradientBrush")) { continue }
        $k = $node.GetAttribute("Key", $script:XamlNamespace)
        $min = -1
        foreach ($stop in $node.GetElementsByTagName("GradientStop")) {
            $c = ConvertFrom-ThemeHexArgb -Value $stop.GetAttribute("Color")
            if ($c) { $min = if ($min -lt 0) { $c.A } else { [Math]::Min($min, $c.A) } }
        }
        $opacity = $node.GetAttribute("Opacity")
        if ($opacity -and $min -gt 0) { $min = [int]($min * [double]::Parse($opacity, [Globalization.CultureInfo]::InvariantCulture)) }
        $map[$k] = @{ Type = $node.LocalName; MinAlpha = $min }
    }
    return $map
}

function Test-ThemeSurfaceBrushOpaque {
    # True when a brush key paints an opaque surface: a solid color with alpha >= 242, or a gradient whose literal stops are all opaque.
    param([string]$Key, $Brushes, $Gradients)
    $c = $Brushes[$Key]
    if ($c) { return $c.A -ge 242 }
    $g = $Gradients[$Key]
    if ($g) { return $g.MinAlpha -ge 242 }
    return $false
}

function Get-ThemeModifierExpectedEntries {
    <#
        Returns the curated ThemeModifier Edit constants entries for a built theme.
        Configuration & sizing sections come first (Game page, Spacing), followed by Colors.
        Colors: one picker per color family (data/theme-keys.json colorFamilies). A family master is exposed when the
        theme paints it as an opaque surface in its XAML; every other surface of that family is the master itself or a
        translucent overlay layered over it (Test-ThemeColorCoverage), so one picker moves every shade of its zone.
    #>
    param(
        [Parameter(Mandatory = $true)] [string]$Directory,
        $Catalog,
        $DefinedKeys
    )

    $brushes = Get-ThemeBrushArgbMap -Directory $Directory
    $gradients = Get-ThemeGradientBrushMap -Directory $Directory
    $usage = Get-ThemeXamlBrushUsage -Directory $Directory

    $topUsed = $usage.ByFile["Views/TopPanel.xaml"]
    $sideUsed = $usage.ByFile["Views/Sidebar.xaml"]
    $ovUsed = $usage.ByFile["Views/DetailsViewGameOverview.xaml"]
    $playUsed = $usage.ByFile["DerivedStyles/PlayButton.xaml"]
    $masters = @($Catalog.ColorMasters)

    $candidates = @($Catalog.PaletteConstants) + @($Catalog.Entries | Where-Object { $_.themeModifier })
    $kept = [System.Collections.Generic.List[object]]::new()
    foreach ($entry in $candidates) {
        if ($entry.group -notin $Catalog.Groups) { continue }
        if (-not $DefinedKeys.Contains($entry.key)) { continue }
        if ($entry.type -notin @("Brush", "Double", "Int32", "Boolean", "HorizontalAlignment")) { continue }

        $desc = $entry.description
        if ($entry.type -eq "Brush") {
            if ($entry.key -notin $masters) { continue }
            # ThemeModifier edits solid and linear-gradient constants only.
            $g = $gradients[$entry.key]
            if ($g -and $g.Type -ne "LinearGradientBrush") { continue }
            if ($entry.key -ne "WindowBackgourndBrush") {
                if (-not $usage.All.Contains($entry.key)) { continue }
                if (-not (Test-ThemeSurfaceBrushOpaque -Key $entry.key -Brushes $brushes -Gradients $gradients)) { continue }
            }
            switch ($entry.key) {
                "ShellBackgroundBrush" {
                    if ($topUsed -and $topUsed.Contains("ShellBackgroundBrush")) { $desc = "Top bar & sidebar" }
                }
                "TopPanelBackgroundBrush" {
                    if ($sideUsed -and $sideUsed.Contains("TopPanelBackgroundBrush")) { $desc = "Top bar & sidebar" }
                }
                "ContentBackgroundBrush" {
                    if ($ovUsed -and $ovUsed.Contains("ContentBackgroundBrush")) { $desc = "Library & game page" }
                }
                "ParchmentBrush" {
                    if ($ovUsed -and $ovUsed.Contains("ParchmentBrush")) { $desc = "Cards & page paper" }
                }
                "GlyphBrush" {
                    if ($playUsed -and $playUsed.Contains("GlyphBrush") -and -not $playUsed.Contains("PrimaryButtonBackgroundBrush")) { $desc = "Accent & Play button" }
                }
            }
        }
        $kept.Add([pscustomobject]@{
            key = $entry.key
            type = $entry.type
            group = $entry.group
            themeModifier = $entry.themeModifier
            description = $desc
        }) | Out-Null
    }

    # Colors in family order (theme-keys.json colorFamilies), everything else in catalog order.
    $colorEntries = @($kept | Where-Object { $_.group -eq "Colors" } | Sort-Object { [Array]::IndexOf($masters, $_.key) })
    if ($colorEntries.Count -eq 1 -and $colorEntries[0].key -eq "WindowBackgourndBrush") {
        $colorEntries[0].description = "Theme color (all shades)"
    }
    return @(@($kept | Where-Object { $_.group -ne "Colors" }) + $colorEntries)
}

function Write-ThemeModifierManifest {
    <#
        Writes thememodifier.yaml next to theme.yaml. ThemeModifier edits Playnite's palette brushes on its own; this
        file adds the theme's color family masters (one picker per family) and layout/spacing sliders to its "Edit constants"
        tab, grouped and labelled from data/theme-keys.json. A name that is not a resource shows as a title.
    #>
    param([Parameter(Mandatory = $true)] [string]$Directory)

    $catalog = Get-ThemeKeyCatalog
    $defs = Get-ThemeKeyDefinitions -Directory $Directory
    $definedSet = [System.Collections.Generic.HashSet[string]]::new([string[]]$defs.Keys, [System.StringComparer]::Ordinal)
    $quote = { param([string]$s) '"' + ($s -replace '\\', '\\' -replace '"', '\"') + '"' }

    $lines = [System.Collections.Generic.List[string]]::new()
    $lines.Add("# Generated by scripts/build-theme.ps1 from scripts/data/theme-keys.json.") | Out-Null
    $lines.Add("# ThemeModifier lists these under Edit constants; Playnite's other palette brushes are in its Editor tab.") | Out-Null
    $lines.Add("Constants:") | Out-Null
    $entries = @(Get-ThemeModifierExpectedEntries -Directory $Directory -Catalog $catalog -DefinedKeys $definedSet)

    # ThemeModifier 3.0.2 preallocates 105 rows. Headings after the first also take a spacer row.
    # Overflow can crash when setting a spacer height or stack controls in the final row.
    $rowLimit = 105
    if ($entries.Count -gt $rowLimit) {
        throw "ThemeModifier has $($entries.Count) editable constants, exceeding its $rowLimit-row limit."
    }
    $groupCount = @($entries.group | Sort-Object -Unique).Count
    $useHeadings = ($entries.Count + 2 * $groupCount - 1) -le $rowLimit

    foreach ($group in $catalog.Groups) {
        $groupEntries = @($entries | Where-Object { $_.group -eq $group })
        if ($groupEntries.Count -eq 0) { continue }
        if ($useHeadings) { $lines.Add("  - " + (& $quote $group)) | Out-Null }
        foreach ($entry in $groupEntries) {
            $name = if ($entry.type -in @("Double", "Int32")) { "$($entry.key)($($entry.themeModifier))" } else { $entry.key }
            $label = if ($useHeadings) { $entry.description } else { "$group — $($entry.description)" }
            $lines.Add("  - " + (& $quote $name) + ": " + (& $quote $label)) | Out-Null
        }
    }

    Set-Content -Path (Join-Path $Directory "thememodifier.yaml") -Value ($lines -join "`n") -Encoding utf8
}

# ---------------------------------------------------------------------------------------------------------------
# Tokens: src/themes/<Theme>/src/tokens.css holds the design system's CSS custom properties under their own names
# ---------------------------------------------------------------------------------------------------------------

function Read-ThemeTokens {
    <#
        Reads CSS custom properties from a theme's tokens.css. Declarations in :root and @theme blocks are the base;
        blocks whose selector mentions "dark" (.dark, [data-theme="dark"], [data-color-mode="dark"], ...) override
        them, because every theme here is dark. Returns an ordered name -> raw value map without the leading "--".
    #>
    param([Parameter(Mandatory = $true)] [string]$Path)

    if (-not (Test-Path $Path)) {
        throw "Tokens not found at $Path"
    }

    $css = Get-Content -Raw -Path $Path
    $css = [regex]::Replace($css, "/\*.*?\*/", "", [System.Text.RegularExpressions.RegexOptions]::Singleline)

    $base = [ordered]@{}
    $dark = [ordered]@{}
    foreach ($block in [regex]::Matches($css, "([^{}]+)\{([^{}]*)\}")) {
        # The text before "{" can carry earlier statements (@import ...;); the selector is what follows the last ";".
        $selector = ($block.Groups[1].Value -split ";")[-1].Trim()
        $target = $null
        if ($selector -match "dark") { $target = $dark }
        elseif ($selector -match "(^|,)\s*:root\b" -or $selector -match "^@theme\b") { $target = $base }
        if ($null -eq $target) { continue }

        foreach ($decl in [regex]::Matches($block.Groups[2].Value, "--([A-Za-z0-9_-]+)\s*:\s*([^;]+);?")) {
            $target[$decl.Groups[1].Value] = $decl.Groups[2].Value.Trim()
        }
    }

    foreach ($name in $dark.Keys) {
        $base[$name] = $dark[$name]
    }

    return $base
}

function New-Rgba {
    param([double]$R, [double]$G, [double]$B, [double]$A = 1.0)

    # Doubles on purpose: [Math]::Max(0, 0.1) binds the Int32 overload in PowerShell and returns 0.
    $clamp = { param([double]$v, [double]$max) [Math]::Min($max, [Math]::Max([double]0, $v)) }
    return [pscustomobject]@{
        R = [int][Math]::Round((& $clamp $R 255))
        G = [int][Math]::Round((& $clamp $G 255))
        B = [int][Math]::Round((& $clamp $B 255))
        A = [double](& $clamp $A 1)
    }
}

function ConvertTo-CssNumber {
    param([string]$Text, [double]$PercentScale = 1.0)

    $t = $Text.Trim()
    if ($t -eq "none") { return 0.0 }
    if ($t.EndsWith("%")) {
        return [double]::Parse($t.TrimEnd("%"), $script:Invariant) / 100.0 * $PercentScale
    }
    if ($t -match "^(-?[\d.]+)deg$") {
        return [double]::Parse($Matches[1], $script:Invariant)
    }
    return [double]::Parse($t, $script:Invariant)
}

function Split-CssColorArgs {
    # "0.14 0.005 285 / 10%" or "240, 10%, 3.9%, 0.5" -> channel strings + optional alpha string
    param([string]$Inner)

    $alpha = $null
    $parts = $Inner
    if ($Inner -match "^(.*)/(.*)$") {
        $parts = $Matches[1]
        $alpha = $Matches[2].Trim()
    }

    $channels = @($parts -split "[,\s]+" | Where-Object { $_ -ne "" })
    if (-not $alpha -and $channels.Count -eq 4) {
        $alpha = $channels[3]
        $channels = $channels[0..2]
    }

    return [pscustomobject]@{ Channels = $channels; Alpha = $alpha }
}

function ConvertFrom-Oklch {
    param([double]$L, [double]$C, [double]$H, [double]$A = 1.0)

    # OKLCH -> OKLab -> linear sRGB -> sRGB (Björn Ottosson). Out-of-gamut channels are clamped.
    # PowerShell variables are case-insensitive: keep locals clear of the L/C/H/A parameters.
    $hueRad = $H * [Math]::PI / 180.0
    $labA = $C * [Math]::Cos($hueRad)
    $labB = $C * [Math]::Sin($hueRad)

    $l1 = $L + 0.3963377774 * $labA + 0.2158037573 * $labB
    $m1 = $L - 0.1055613458 * $labA - 0.0638541728 * $labB
    $s1 = $L - 0.0894841775 * $labA - 1.2914855480 * $labB
    $l3 = $l1 * $l1 * $l1
    $m3 = $m1 * $m1 * $m1
    $s3 = $s1 * $s1 * $s1

    $linear = @(
        (4.0767416621 * $l3 - 3.3077115913 * $m3 + 0.2309699292 * $s3),
        (-1.2684380046 * $l3 + 2.6097574011 * $m3 - 0.3413193965 * $s3),
        (-0.0041960863 * $l3 - 0.7034186147 * $m3 + 1.7076147010 * $s3)
    )

    $srgb = foreach ($x in $linear) {
        $x = [Math]::Min(1.0, [Math]::Max(0.0, $x))
        if ($x -le 0.0031308) { 12.92 * $x } else { 1.055 * [Math]::Pow($x, 1.0 / 2.4) - 0.055 }
    }

    return New-Rgba ($srgb[0] * 255) ($srgb[1] * 255) ($srgb[2] * 255) $A
}

function ConvertFrom-Hsl {
    param([double]$H, [double]$S, [double]$L, [double]$A = 1.0)

    $hn = (($H % 360) + 360) % 360 / 360.0
    if ($S -eq 0) {
        return New-Rgba ($L * 255) ($L * 255) ($L * 255) $A
    }

    $q = if ($L -lt 0.5) { $L * (1 + $S) } else { $L + $S - $L * $S }
    $p = 2 * $L - $q
    $hue = {
        param($t)
        if ($t -lt 0) { $t += 1 }
        if ($t -gt 1) { $t -= 1 }
        if ($t -lt 1 / 6) { return $p + ($q - $p) * 6 * $t }
        if ($t -lt 1 / 2) { return $q }
        if ($t -lt 2 / 3) { return $p + ($q - $p) * (2 / 3 - $t) * 6 }
        return $p
    }

    return New-Rgba ((& $hue ($hn + 1 / 3)) * 255) ((& $hue $hn) * 255) ((& $hue ($hn - 1 / 3)) * 255) $A
}

function ConvertFrom-CssColor {
    <#
        Parses CSS colors: #hex (3, 4, 6, 8 digits), oklch(), hsl(), rgb(), bare "H S% L%" channels (shadcn v3 style),
        transparent, and var(--name) references into $Tokens.
    #>
    param(
        [Parameter(Mandatory = $true)] [string]$Value,
        $Tokens = $null,
        [int]$Depth = 0
    )

    $v = $Value.Trim()
    if ($Depth -gt 8) { throw "Color reference loop at '$Value'" }

    if ($v -match "^var\(\s*--([A-Za-z0-9_-]+)\s*(?:,\s*(.+))?\)$") {
        $ref = $Matches[1]
        $fallback = $Matches[2]
        if ($Tokens -and $Tokens.Contains($ref)) {
            return ConvertFrom-CssColor -Value $Tokens[$ref] -Tokens $Tokens -Depth ($Depth + 1)
        }
        if ($fallback) {
            return ConvertFrom-CssColor -Value $fallback -Tokens $Tokens -Depth ($Depth + 1)
        }
        throw "Unresolved var(--$ref)"
    }

    if ($v -eq "transparent") { return New-Rgba 0 0 0 0 }

    if ($v -match "^#([0-9a-fA-F]{3,8})$") {
        $hex = $Matches[1]
        if ($hex.Length -in 3, 4) { $hex = -join ($hex.ToCharArray() | ForEach-Object { "$_$_" }) }
        if ($hex.Length -notin 6, 8) { throw "Invalid hex color '$Value'" }
        $alpha = if ($hex.Length -eq 8) { [Convert]::ToInt32($hex.Substring(6, 2), 16) / 255.0 } else { 1.0 }
        return New-Rgba ([Convert]::ToInt32($hex.Substring(0, 2), 16)) ([Convert]::ToInt32($hex.Substring(2, 2), 16)) ([Convert]::ToInt32($hex.Substring(4, 2), 16)) $alpha
    }

    if ($v -match "^(oklch|hsla?|rgba?)\((.*)\)$") {
        $fn = $Matches[1].ToLowerInvariant()
        $parsed = Split-CssColorArgs $Matches[2]
        if ($parsed.Channels.Count -ne 3) { throw "Expected 3 channels in '$Value'" }
        $alpha = if ($parsed.Alpha) { ConvertTo-CssNumber $parsed.Alpha } else { 1.0 }
        $c = $parsed.Channels
        switch -Regex ($fn) {
            "^oklch$" { return ConvertFrom-Oklch (ConvertTo-CssNumber $c[0]) (ConvertTo-CssNumber $c[1] 0.4) (ConvertTo-CssNumber $c[2]) $alpha }
            "^hsla?$" { return ConvertFrom-Hsl (ConvertTo-CssNumber $c[0]) (ConvertTo-CssNumber $c[1]) (ConvertTo-CssNumber $c[2]) $alpha }
            "^rgba?$" { return New-Rgba (ConvertTo-CssNumber $c[0] 255) (ConvertTo-CssNumber $c[1] 255) (ConvertTo-CssNumber $c[2] 255) $alpha }
        }
    }

    # Bare HSL channels (shadcn v3 stored colors this way): --background: 240 10% 3.9%;
    if ($v -match "^-?[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%(\s*/\s*[\d.]+%?)?$") {
        $parsed = Split-CssColorArgs $v
        $alpha = if ($parsed.Alpha) { ConvertTo-CssNumber $parsed.Alpha } else { 1.0 }
        return ConvertFrom-Hsl (ConvertTo-CssNumber $parsed.Channels[0]) (ConvertTo-CssNumber $parsed.Channels[1]) (ConvertTo-CssNumber $parsed.Channels[2]) $alpha
    }

    throw "Unsupported color '$Value'"
}

function Merge-RgbaOver {
    param([Parameter(Mandatory = $true)] $Top, [Parameter(Mandatory = $true)] $Bottom)

    $a = $Top.A
    return New-Rgba ($Top.R * $a + $Bottom.R * (1 - $a)) ($Top.G * $a + $Bottom.G * (1 - $a)) ($Top.B * $a + $Bottom.B * (1 - $a)) 1.0
}

function Format-XamlColor {
    param([Parameter(Mandatory = $true)] $Rgba)

    $alpha = [int][Math]::Round($Rgba.A * 255)
    return "#{0:X2}{1:X2}{2:X2}{3:X2}" -f $alpha, $Rgba.R, $Rgba.G, $Rgba.B
}

function ConvertTo-Px {
    <#
        Length token -> px: rem (16px), px, bare numbers, var(--name) and calc() over those with + - * / and
        parentheses (shadcn's radius scale is calc(var(--radius) - 4px)).
    #>
    param(
        [Parameter(Mandatory = $true)] [string]$Value,
        $Tokens = $null,
        [int]$Depth = 0
    )

    if ($Depth -gt 8) { throw "Length reference loop at '$Value'" }

    $errors = [System.Collections.Generic.List[string]]::new()
    $expr = [regex]::Replace($Value.Trim(), "var\(\s*--([A-Za-z0-9_-]+)\s*(?:,\s*([^()]+))?\)", {
            param($m)
            $ref = $m.Groups[1].Value
            if ($Tokens -and $Tokens.Contains($ref)) {
                return (ConvertTo-Px -Value $Tokens[$ref] -Tokens $Tokens -Depth ($Depth + 1)).ToString($script:Invariant)
            }
            if ($m.Groups[2].Success) {
                return (ConvertTo-Px -Value $m.Groups[2].Value -Tokens $Tokens -Depth ($Depth + 1)).ToString($script:Invariant)
            }
            $errors.Add("unresolved var(--$ref)") | Out-Null
            return "0"
        })
    if ($errors.Count -gt 0) { throw ($errors -join "; ") }

    $expr = $expr -replace "calc\(", "("
    $expr = [regex]::Replace($expr, "(\d*\.?\d+)rem\b", { param($m) ([double]::Parse($m.Groups[1].Value, $script:Invariant) * 16).ToString($script:Invariant) })
    $expr = [regex]::Replace($expr, "(\d*\.?\d+)px\b", '$1')
    if ($expr -notmatch "^[\d.\s+\-*/()]+$") {
        throw "Unsupported length '$Value' (use rem, px, var() or calc())"
    }

    return [double][System.Data.DataTable]::new().Compute($expr, "")
}

# ---------------------------------------------------------------------------------------------------------------
# Template rendering (*.template.xaml + tokens.css -> *.xaml)
# ---------------------------------------------------------------------------------------------------------------

function Resolve-TemplateColor {
    # One color alternative: name, then @surface flattening (last surface first), then /NN alpha.
    param($Name, [string[]]$Surfaces, $AlphaPercent, $Tokens, [switch]$Literal)

    $color = if ($Literal) { ConvertFrom-CssColor -Value $Name } else { ConvertFrom-CssColor -Value $Tokens[$Name] -Tokens $Tokens }

    if ($Surfaces.Count -gt 0 -and $color.A -lt 1 -and $color.A -gt 0) {
        # Flatten onto the surface the color sits on. A translucent surface needs its own base after it:
        # {{divider@paper@background}} = divider over (paper over background). Fully transparent stays transparent.
        $surface = ConvertFrom-CssColor -Value $Tokens[$Surfaces[-1]] -Tokens $Tokens
        if ($surface.A -lt 1) {
            throw "surface --$($Surfaces[-1]) is translucent; name the surface under it too (@$($Surfaces[-1])@<opaque token>)"
        }
        for ($i = $Surfaces.Count - 2; $i -ge 0; $i--) {
            $surface = Merge-RgbaOver -Top (ConvertFrom-CssColor -Value $Tokens[$Surfaces[$i]] -Tokens $Tokens) -Bottom $surface
        }
        $color = Merge-RgbaOver -Top $color -Bottom $surface
    }

    if ($AlphaPercent) {
        # Tailwind "/NN" semantics: scales whatever alpha the color already has.
        $color = New-Rgba $color.R $color.G $color.B ($color.A * [int]$AlphaPercent / 100.0)
    }

    return $color
}

function Format-TemplateText {
    <#
        {{text:}} value -> XML-escaped text. The value is read as a comma-separated list (a CSS font stack): each
        name loses its quotes and the names are joined with ", ". WPF reads a FontFamily string as given, so the CSS
        stack "Sora", "Segoe UI" must render as Sora, Segoe UI; trimming only the outer quotes left Sora", "Segoe UI.
    #>
    param([Parameter(Mandatory = $true)] [AllowEmptyString()] [string]$Value)

    $names = @($Value -split "," | ForEach-Object { $_.Trim('"', "'", ' ', "`t", "`r", "`n") } | Where-Object { $_ })
    return [System.Security.SecurityElement]::Escape($names -join ", ")
}

function Expand-ThemeTemplate {
    <#
        Fills the double-brace placeholders of a *.template.xaml from a token map (Read-ThemeTokens).

          {{name}}               color from --name, alpha kept (#hex, oklch(), hsl(), rgb(), var(), transparent)
          {{name@surface}}       translucent --name flattened onto --surface (chain surfaces: @paper@background)
          {{name/60}}            alpha scaled to 60% (Tailwind "/60")
          {{a?b@card?c/50}}      first alternative whose tokens all exist
          {{name|#F59E0B}}       literal CSS color when no alternative exists (optionally "|#hex/NN")
          {{px:name}}            length token in px as a plain number (rem, px, var(), calc(); below 0 clamps to 0)
          {{text:name|Segoe UI}} font stack from --name (or the fallback): names unquoted, joined with ", ", XML-escaped

        Throws with every unresolved placeholder listed, each with its line and the x:Key on that line.
    #>
    param(
        [Parameter(Mandatory = $true)] [string]$Template,
        [Parameter(Mandatory = $true)] $Tokens,
        [string]$SourceName = "template"
    )

    $errors = [System.Collections.Generic.List[string]]::new()
    $fail = {
        param($Match, [string]$Reason)
        $line = ([regex]::Matches($Template.Substring(0, $Match.Index), "\n")).Count + 1
        $lineText = ($Template -split "\n")[$line - 1]
        $key = if ($lineText -match 'x:Key="([^"]+)"') { " ($($Matches[1]))" } else { "" }
        $errors.Add("${SourceName}:$line$key $($Match.Value): $Reason") | Out-Null
        return $Match.Value
    }

    $result = [regex]::Replace($Template, "\{\{\s*(.+?)\s*\}\}", {
            param($match)
            $expr = $match.Groups[1].Value

            if ($expr -eq "TODO") {
                return (& $fail $match "not mapped yet; name the design system's token for this key")
            }

            if ($expr -match "^px:(?<name>[A-Za-z0-9_-]+)(?:\|(?<fallback>-?[\d.]+))?$") {
                $name = $Matches["name"]
                $fallback = $Matches["fallback"]
                try {
                    $px = if ($Tokens.Contains($name)) { ConvertTo-Px -Value $Tokens[$name] -Tokens $Tokens }
                    elseif ($fallback) { [double]::Parse($fallback, $script:Invariant) }
                    else { return (& $fail $match "missing --$name") }
                    return ([Math]::Max([double]0, $px)).ToString($script:Invariant)
                }
                catch {
                    return (& $fail $match $_.Exception.Message)
                }
            }

            if ($expr -match "^text:(?<name>[A-Za-z0-9_-]+)(?:\|(?<fallback>.*))?$") {
                $name = $Matches["name"]
                if ($Tokens.Contains($name)) { return Format-TemplateText -Value $Tokens[$name] }
                if ($Matches["fallback"]) { return Format-TemplateText -Value $Matches["fallback"] }
                return (& $fail $match "missing --$name")
            }

            # expr = alt ( "?" alt )* ( "|" literal )?     alt = name ( "@" surface )* ( "/" NN )?
            $parts = $expr -split "\|", 2
            $alts = @($parts[0] -split "\?")
            $literal = if ($parts.Count -gt 1) { $parts[1] } else { $null }
            $altPattern = "^(?<name>[A-Za-z0-9_-]+)(?<surfaces>(?:@[A-Za-z0-9_-]+)*)(?:/(?<alpha>\d{1,3}))?$"
            $parsedAlts = foreach ($alt in $alts) {
                if ($alt -notmatch $altPattern) {
                    return (& $fail $match "unrecognized placeholder syntax")
                }
                [pscustomobject]@{
                    Name     = $Matches["name"]
                    Surfaces = @($Matches["surfaces"] -split "@" | Where-Object { $_ })
                    Alpha    = $Matches["alpha"]
                }
            }

            try {
                foreach ($alt in $parsedAlts) {
                    $names = @($alt.Name) + $alt.Surfaces
                    if (@($names | Where-Object { -not $Tokens.Contains($_) }).Count -eq 0) {
                        return Format-XamlColor (Resolve-TemplateColor -Name $alt.Name -Surfaces $alt.Surfaces -AlphaPercent $alt.Alpha -Tokens $Tokens)
                    }
                }
                if ($literal) {
                    $literalParts = $literal -split "/", 2
                    $alpha = if ($literalParts.Count -gt 1) { $literalParts[1] } else { $null }
                    return Format-XamlColor (Resolve-TemplateColor -Name $literalParts[0] -Surfaces @() -AlphaPercent $alpha -Tokens $Tokens -Literal)
                }
            }
            catch {
                return (& $fail $match $_.Exception.Message)
            }

            $wanted = $parsedAlts | ForEach-Object { (@($_.Name) + $_.Surfaces | ForEach-Object { "--$_" }) -join " + " }
            return (& $fail $match ("missing " + ($wanted -join " / ")))
        })

    if ($errors.Count -gt 0) {
        throw ("Template rendering failed:`n  - " + ($errors -join "`n  - "))
    }

    return $result
}

# ---------------------------------------------------------------------------------------------------------------
# Build + checks
# ---------------------------------------------------------------------------------------------------------------

function Invoke-ThemeBuild {
    <#
        Builds a loadable Playnite theme folder from one theme's sources (src/themes/<Theme>/):
          1. every file under themeSource at the same relative path, except tokens.css and *.template.xaml
          2. each *.template.xaml rendered with themeSource/tokens.css into the same path without ".template"
          3. shared default overlays from scripts/templates/theme-defaults/ for any file the theme does not override
          4. info/LICENSE*.txt and NOTICE*.txt third-party notices, at the theme root
          5. thememodifier.yaml (the theme's shared brushes for ThemeModifier) and theme.yaml
    #>
    param(
        [Parameter(Mandatory = $true)] $Profile,
        [Parameter(Mandatory = $true)] [string]$OutDir
    )

    $manifest = Get-ExtensionManifestInfo -Profile $Profile
    $source = Join-RepoPath $Profile.themeSource
    if (-not (Test-Path $source)) {
        throw "Theme sources not found at $source"
    }

    if (Test-Path $OutDir) {
        Get-ChildItem -Path $OutDir -Force | Remove-Item -Recurse -Force
    }
    New-Item -ItemType Directory -Path $OutDir -Force | Out-Null

    $templates = [System.Collections.Generic.List[object]]::new()
    foreach ($file in Get-ChildItem -Path $source -Recurse -File) {
        $relative = Get-RelativePathCompat -Root $source -Path $file.FullName
        if ($file.Name -eq "tokens.css") { continue }
        if ($file.Name -like "*.template.xaml") {
            $templates.Add($file) | Out-Null
            continue
        }
        $target = Join-Path $OutDir $relative
        New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
        Copy-Item -Path $file.FullName -Destination $target -Force
    }

    if ($templates.Count -gt 0) {
        $tokensPath = Join-Path $source "tokens.css"
        $tokens = Read-ThemeTokens -Path $tokensPath
        $tokensRel = ($Profile.themeSource.TrimEnd('/', '\')) + "/tokens.css"
        foreach ($templateFile in $templates) {
            $relative = Get-RelativePathCompat -Root $source -Path $templateFile.FullName
            $outRelative = $relative -replace "\.template\.xaml$", ".xaml"
            $target = Join-Path $OutDir $outRelative
            if (Test-Path $target) {
                throw "Both $outRelative and $relative exist in $($Profile.themeSource); keep one."
            }
            $sourceRel = ($Profile.themeSource.TrimEnd('/', '\')) + "/" + ($relative -replace "\\", "/")
            $rendered = Expand-ThemeTemplate -Template (Get-Content -Raw -Path $templateFile.FullName) -Tokens $tokens -SourceName $sourceRel
            $header = "<!-- Generated by scripts/build-theme.ps1 from $sourceRel and $tokensRel. Edit those, not this file. -->`n"
            New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
            Set-Content -Path $target -Value ($header + $rendered) -NoNewline -Encoding utf8
        }
    }

    $defaultsDir = Join-Path (Split-Path $PSScriptRoot -Parent) "templates/theme-defaults"
    if (Test-Path -LiteralPath $defaultsDir -PathType Container) {
        foreach ($defaultFile in Get-ChildItem -Path $defaultsDir -Recurse -File) {
            $relative = Get-RelativePathCompat -Root $defaultsDir -Path $defaultFile.FullName
            $target = Join-Path $OutDir $relative
            if (-not (Test-Path -LiteralPath $target)) {
                New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
                Copy-Item -Path $defaultFile.FullName -Destination $target -Force
            }
        }
    }

    # Third-party notices (Playnite's Default theme, icon sets) ship inside the package.
    $infoDir = Split-Path -Parent $manifest.Path
    foreach ($notice in Get-ChildItem -Path $infoDir -File | Where-Object { $_.Name -like "LICENSE*.txt" -or $_.Name -like "NOTICE*.txt" }) {
        Copy-Item -Path $notice.FullName -Destination (Join-Path $OutDir $notice.Name) -Force
    }

    if (-not (Test-Path -LiteralPath (Join-Path $OutDir "thememodifier.yaml") -PathType Leaf)) {
        Write-ThemeModifierManifest -Directory $OutDir
    }
    Copy-Item -Path $manifest.Path -Destination (Join-Path $OutDir "theme.yaml") -Force
    return $OutDir
}

function Test-ThemeModifierManifest {
    param([string]$Directory, $Catalog, $DefinedKeys)

    $path = Join-Path $Directory "thememodifier.yaml"
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        return "thememodifier.yaml is missing from the theme root."
    }

    $lines = @(Get-Content -LiteralPath $path -Encoding UTF8)
    $isCustom = $lines.Count -gt 0 -and $lines[0] -match '^\s*#\s*custom\b'

    $expected = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
    if (-not $isCustom) {
        foreach ($entry in @(Get-ThemeModifierExpectedEntries -Directory $Directory -Catalog $Catalog -DefinedKeys $DefinedKeys)) {
            $name = if ($entry.type -in @("Double", "Int32")) { "$($entry.key)($($entry.themeModifier))" } else { $entry.key }
            $null = $expected.Add($name)
        }
    }

    $seen = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
    $rows = 0
    foreach ($line in $lines) {
        if ($line -match '^  - "([^"]+)": ".+"$') {
            $name = $Matches[1]
            if (-not $seen.Add($name)) { "thememodifier.yaml lists '$name' more than once." }
            if ($isCustom) {
                $keyOnly = $name -replace '\([^)]*\)$', ''
                if (-not $DefinedKeys.Contains($keyOnly)) { "thememodifier.yaml lists '$name', which is not defined by this theme." }
            } elseif (-not $expected.Remove($name)) {
                "thememodifier.yaml lists '$name', which is not an opted-in resource defined by this theme."
            }
            $rows++
        } elseif ($line -match '^  - "[^"]+"$') {
            if ($rows -gt 0) { $rows++ }
            $rows++
        } elseif ($line -notmatch '^\s*(#.*|Constants:)?$') {
            "thememodifier.yaml has an invalid entry: $line"
        }
    }
    if (-not $isCustom) {
        foreach ($name in $expected) { "thememodifier.yaml is missing opted-in resource '$name'." }
    }
    if ($rows -gt 105) { "thememodifier.yaml needs $rows rows, but ThemeModifier 3.0.2 supports 105." }
}

function Test-ThemeSurfaceContrast {
    <#
        Plugins and Playnite dialogs (such as Playnite Achievements modals) paint their surfaces with
        WindowBackgourndBrush or PopupBackgroundBrush and their text with TextBrush. Both surfaces must hold
        at least 4.5:1 WCAG AA contrast against TextBrush so modal pages never render light-on-light or dark-on-dark.
    #>
    param(
        [Parameter(Mandatory = $true)] [string]$Directory
    )

    $errors = New-Object System.Collections.Generic.List[string]
    $brushes = Get-ThemeBrushArgbMap -Directory $Directory
    if (-not $brushes.ContainsKey("TextBrush")) { return @() }

    $luminance = {
        param($c)
        $vals = @($c.R, $c.G, $c.B) | ForEach-Object {
            $v = $_ / 255.0
            if ($v -le 0.03928) { $v / 12.92 } else { [Math]::Pow(($v + 0.055) / 1.055, 2.4) }
        }
        return 0.2126 * $vals[0] + 0.7152 * $vals[1] + 0.0722 * $vals[2]
    }
    $fmtHex = {
        param($c)
        "#{0:X2}{1:X2}{2:X2}" -f $c.R, $c.G, $c.B
    }

    $text = $brushes["TextBrush"]
    if (-not $text) { return @() }
    $win = if ($brushes.ContainsKey("WindowBackgourndBrush")) { $brushes["WindowBackgourndBrush"] } else { $null }

    foreach ($surfaceKey in @("WindowBackgourndBrush", "PopupBackgroundBrush")) {
        if (-not $brushes.ContainsKey($surfaceKey)) { continue }
        $surf = $brushes[$surfaceKey]
        if (-not $surf) { continue }
        if ($surf.A -lt 255 -and $win) {
            $a = $surf.A / 255.0
            $surf = @{
                A = 255
                R = [int][Math]::Round($surf.R * $a + $win.R * (1.0 - $a))
                G = [int][Math]::Round($surf.G * $a + $win.G * (1.0 - $a))
                B = [int][Math]::Round($surf.B * $a + $win.B * (1.0 - $a))
            }
        }
        $l1 = & $luminance $text
        $l2 = & $luminance $surf
        $ratio = ([Math]::Max($l1, $l2) + 0.05) / ([Math]::Min($l1, $l2) + 0.05)
        if ($ratio -lt 4.5) {
            $errors.Add("Constants.xaml: TextBrush ($(& $fmtHex $text)) on $surfaceKey ($(& $fmtHex $surf)) has contrast ratio $([Math]::Round($ratio, 2)):1 (< 4.5:1). Align $surfaceKey with the main page background tone so plugin modals (e.g. Playnite Achievements) remain readable.") | Out-Null
        }
    }

    return @($errors)
}

function Test-ThemeColorCoverage {
    <#
        Every surface the theme paints must follow a ThemeModifier Colors picker (docs/themes/reference.md#thememodifier).
        For each brush the theme XAML (outside Constants.xaml) reads that paints an opaque surface:
          - a family master (data/theme-keys.json colorFamilies) must be a Colors picker in thememodifier.yaml;
          - a family member, or a theme-only Local*Brush named like a surface, fails: point the element at its master,
            or make the brush a translucent white/black (or master-tinted) overlay layered over the master.
        A Local brush that is not a recolorable surface (art letterbox, logo plate) is exempted in Constants.template.xaml
        with a comment: <!-- ThemeModifier fixed: LocalFooBrush, LocalBarBrush (reason) -->.
    #>
    param(
        [Parameter(Mandatory = $true)] [string]$Directory,
        $Catalog
    )

    $brushes = Get-ThemeBrushArgbMap -Directory $Directory
    $gradients = Get-ThemeGradientBrushMap -Directory $Directory
    $usage = Get-ThemeXamlBrushUsage -Directory $Directory

    $fixed = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
    $constPath = Join-Path $Directory "Constants.xaml"
    if (Test-Path -LiteralPath $constPath -PathType Leaf) {
        foreach ($m in [regex]::Matches((Get-Content -Raw -Path $constPath), '<!--\s*ThemeModifier fixed:\s*([^(>]+?)(?:\([^)]*\))?\s*-->')) {
            foreach ($k in $m.Groups[1].Value -split '[,\s]+') { if ($k) { $null = $fixed.Add($k) } }
        }
    }

    $exposed = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
    $yamlPath = Join-Path $Directory "thememodifier.yaml"
    if (Test-Path -LiteralPath $yamlPath -PathType Leaf) {
        foreach ($line in Get-Content -LiteralPath $yamlPath -Encoding UTF8) {
            if ($line -match '^  - "([A-Za-z0-9_]+Brush)": ".+"$') { $null = $exposed.Add($Matches[1]) }
        }
    }

    $localSurface = '^Local\w*(Background|Surface|Face|Fill|Plate|Board|Card|Panel|Band|Paper|Tile|Sheet)Brush$'
    foreach ($key in @($usage.All | Sort-Object)) {
        $isLocal = $key -match $localSurface
        if (-not $Catalog.ColorFamilyOf.ContainsKey($key) -and -not $isLocal) { continue }
        if ($fixed.Contains($key)) { continue }
        if (-not (Test-ThemeSurfaceBrushOpaque -Key $key -Brushes $brushes -Gradients $gradients)) { continue }

        $files = @($usage.ByFile.Keys | Where-Object { $usage.ByFile[$_].Contains($key) } | Sort-Object)
        $where = ($files | Select-Object -First 4) -join ", "
        if ($files.Count -gt 4) { $where += ", +$($files.Count - 4) more" }
        $g = $gradients[$key]
        if ($Catalog.ColorMasters -contains $key) {
            if ($g -and $g.Type -ne "LinearGradientBrush") {
                "Colors: master '$key' is a $($g.Type); ThemeModifier edits only solid and linear-gradient brushes. Make it a SolidColorBrush and draw the gradient as a translucent overlay ($where)."
            } elseif (-not $exposed.Contains($key)) {
                "Colors: '$key' paints an opaque surface ($where) but thememodifier.yaml has no picker for it. Add it to Colors, or point those elements at another master."
            }
        } else {
            $master = if ($isLocal) { "its family master" } else { "'$($Catalog.ColorFamilyOf[$key])'" }
            "Colors: '$key' paints an opaque surface ($where) that no picker reaches. Point those elements at $master, or make '$key' a translucent overlay layered over the master."
        }
    }
}

function Test-ThemeBuild {
    <#
        Static checks for a built theme folder. Playnite fails quietly on most of these, so they are the closest
        thing to a compile step a theme has. Returns a list of error strings (empty = pass).
        Keys: a theme defines only Playnite's keys and the shared keys in data/theme-keys.json (with the type listed
        there), and its XAML outside Constants.xaml reads brushes, never Color keys: ThemeModifier replaces brushes,
        so a Color reference would ignore its edits. Missing required keys: Get-ThemeMissingRequiredKeys.
    #>
    param(
        [Parameter(Mandatory = $true)] [string]$Directory,
        [ValidateSet("Desktop", "Fullscreen")] [string]$Mode = "Desktop"
    )

    $api = Get-PlayniteThemeApiData -Mode $Mode
    $catalog = Get-ThemeKeyCatalog
    $errors = [System.Collections.Generic.List[string]]::new()
    $acceptedFiles = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
    foreach ($f in $api.Files) { $acceptedFiles.Add(($f -replace "\\", "/")) | Out-Null }
    $playniteKeys = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
    foreach ($k in $api.Keys) { $playniteKeys.Add($k) | Out-Null }

    $xamlEntries = @(Get-CachedThemeXamlEntries -Directory $Directory)
    $definedByFile = @{}
    $allOverlayKeys = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
    $colorKeys = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
    foreach ($k in $api.Keys) { if ($k -cmatch 'Color$') { $colorKeys.Add($k) | Out-Null } }
    $refPattern = '\{(StaticResource|DynamicResource)\s+([^\s{}]+)\s*\}'

    foreach ($fileEntry in $xamlEntries) {
        $relative = $fileEntry.Relative
        $text = $fileEntry.Raw

        if (-not $acceptedFiles.Contains($relative)) {
            $errors.Add("$relative is not a Playnite $Mode theme file (API $($api.ApiVersion)); Playnite never loads it.") | Out-Null
        }

        if ($text -match "\{\{") {
            $errors.Add("$relative still contains an unrendered {{placeholder}}.") | Out-Null
        }

        $doc = $fileEntry.Doc
        if (-not $doc) {
            $errors.Add("$relative is not well-formed XML: $($fileEntry.ParseError)") | Out-Null
            continue
        }

        $ns = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
        $ns.AddNamespace("x", $script:XamlNamespace)
        $keys = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
        foreach ($node in $doc.SelectNodes("//*[@x:Key]", $ns)) {
            $key = $node.GetAttribute("Key", $script:XamlNamespace)
            if ($key -match "[{}]") { continue }
            $keys.Add($key) | Out-Null
            $allOverlayKeys.Add($key) | Out-Null
            if ($node.LocalName -eq "Color") { $colorKeys.Add($key) | Out-Null }
            if ($playniteKeys.Contains($key)) { continue }
            # ThemeExtras reads its star brushes by these names; the overview defines them on the plugin's host.
            if ($key -cmatch '^Extras_(Filled|Empty)StarBrush$') { continue }
            # Theme-local decorative templates, geometries, and styles stay out of theme-keys.json.
            if ($key -cmatch '^Local[A-Z0-9]' -and $node.LocalName -ne "Color") { continue }

            if (-not $catalog.ByKey.ContainsKey($key)) {
                $errors.Add("$relative defines '$key', which is neither a Playnite key nor a shared key. Use the role's name from scripts/data/theme-keys.json, prefix a theme-only decorative resource with 'Local', or add a shared role there; design-system names stay in tokens.css.") | Out-Null
                continue
            }
            $entry = $catalog.ByKey[$key]
            $allowed = @($catalog.Types.($entry.type))
            if ($allowed -notcontains $node.LocalName) {
                $errors.Add("$relative defines '$key' as $($node.LocalName); scripts/data/theme-keys.json lists it as $($entry.type) ($($allowed -join ' or ')).") | Out-Null
            }
        }
        $definedByFile[$relative] = $keys
    }

    foreach ($fileEntry in $xamlEntries) {
        $relative = $fileEntry.Relative
        if (-not $definedByFile.ContainsKey($relative)) { continue }
        $text = $fileEntry.Raw

        foreach ($m in [regex]::Matches($text, $refPattern)) {
            $kind = $m.Groups[1].Value
            $key = $m.Groups[2].Value
            if ($key.StartsWith("LOC")) { continue }

            $known = $playniteKeys.Contains($key) -or $allOverlayKeys.Contains($key)
            if (-not $known) {
                $errors.Add("$relative references unknown resource '$key' ($kind). Typo, or a key this Playnite version does not define.") | Out-Null
                continue
            }

            if ($kind -eq "StaticResource" -and -not $playniteKeys.Contains($key) -and -not $definedByFile[$relative].Contains($key)) {
                $errors.Add("$relative uses {StaticResource $key}, but '$key' only exists in another theme file. Playnite parses each theme file alone before merging, so this breaks the theme; use DynamicResource.") | Out-Null
            }

            # HtmlTextView's HtmlForeground and LinkForeground only take a Color (there is no brush property), and Playnite's
            # own views set them from TextColor / GlyphColor, so those two attributes are the one place a Color is read.
            $before = $text.Substring([Math]::Max(0, $m.Index - 40), [Math]::Min(40, $m.Index))
            $colorOnlyProperty = $before -match '(HtmlForeground|LinkForeground)\s*=\s*"\s*$'
            if ($relative -ne "Constants.xaml" -and $colorKeys.Contains($key) -and -not $colorOnlyProperty) {
                $errors.Add("$relative reads the Color '$key'. Theme XAML reads brushes (Playnite's or a shared one): ThemeModifier replaces brushes, so this spot would ignore its edits. For a gradient, fill with the brush and put the gradient in an OpacityMask.") | Out-Null
            }
        }
    }

    $fontsDir = Join-Path $Directory "Fonts"
    if (Test-Path $fontsDir) {
        $errors.Add("Fonts/ exists, but Toolbox pack skips that folder, so the fonts would not ship. Use another folder name.") | Out-Null
    }

    if (-not (Test-Path (Join-Path $Directory "theme.yaml"))) {
        $errors.Add("theme.yaml is missing from the theme root.") | Out-Null
    }

    $errors.AddRange([string[]]@(Test-ThemeModifierManifest -Directory $Directory -Catalog $catalog -DefinedKeys $allOverlayKeys))
    $errors.AddRange([string[]]@(Test-ThemeColorCoverage -Directory $Directory -Catalog $catalog))
    $errors.AddRange([string[]]@(Test-ThemeSurfaceContrast -Directory $Directory))

    return @($errors | Select-Object -Unique)
}

function Get-PlayniteDataPath {
    param(
        [string]$DataPath = "",
        [string]$DeployPath = ""
    )

    if ($DataPath -and (Test-Path $DataPath)) {
        return (Resolve-Path $DataPath).Path
    }
    if ($DeployPath) {
        # An explicit folder that is not a Playnite data root must not fall through to %AppData%.
        $parent = Split-Path $DeployPath -Parent
        if ($parent -and (Test-Path (Join-Path $parent "config.json"))) {
            return (Resolve-Path $parent).Path
        }
        return $null
    }
    if ($env:APPDATA) {
        $candidate = Join-Path $env:APPDATA "Playnite"
        if (Test-Path $candidate) {
            return (Resolve-Path $candidate).Path
        }
    }

    return $null
}

function Get-PlayniteExePath {
    param(
        [string]$PlayniteExe = "",
        [ValidateSet("Desktop", "Fullscreen")] [string]$Mode = "Desktop",
        [string]$DataPath = ""
    )

    if ($PlayniteExe -and (Test-Path $PlayniteExe)) {
        return (Resolve-Path $PlayniteExe).Path
    }

    $exeName = if ($Mode -eq "Fullscreen") { "Playnite.FullscreenApp.exe" } else { "Playnite.DesktopApp.exe" }
    $candidates = @()
    if ($DataPath) {
        $candidates += (Join-Path $DataPath $exeName)
    }
    if ($env:LOCALAPPDATA) {
        $candidates += (Join-Path $env:LOCALAPPDATA "Playnite\$exeName")
        $candidates += (Join-Path $env:LOCALAPPDATA "Programs\Playnite\$exeName")
    }
    if ($env:ProgramFiles) {
        $candidates += (Join-Path $env:ProgramFiles "Playnite\$exeName")
    }
    if (${env:ProgramFiles(x86)}) {
        $candidates += (Join-Path ${env:ProgramFiles(x86)} "Playnite\$exeName")
    }

    foreach ($c in $candidates) {
        if ($c -and (Test-Path $c)) {
            return (Resolve-Path $c).Path
        }
    }

    return $null
}

function Get-PlayniteProcess {
    param(
        [ValidateSet("Desktop", "Fullscreen", "Any")] [string]$Mode = "Any",
        [string]$InstallPath = ""
    )

    $names = switch ($Mode) {
        "Desktop"    { @("Playnite.DesktopApp", "Playnite.BrowserProcess") }
        "Fullscreen" { @("Playnite.FullscreenApp", "Playnite.BrowserProcess") }
        default      { @("Playnite.DesktopApp", "Playnite.FullscreenApp", "Playnite.BrowserProcess") }
    }

    $processes = @(Get-Process -Name $names -ErrorAction SilentlyContinue)
    if ($InstallPath) {
        $root = [IO.Path]::GetFullPath($InstallPath).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
        $processes = @($processes | Where-Object { $p = $_.Path; $p -and $p.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) })
    }
    return $processes
}

function Stop-PlayniteApp {
    param(
        [string]$PlayniteExe = "",
        [string]$DataPath = "",
        [int]$TimeoutSeconds = 15
    )

    $installPath = if ($PlayniteExe) { Split-Path $PlayniteExe -Parent } else { "" }
    $running = @(Get-PlayniteProcess -InstallPath $installPath)
    if ($running.Count -eq 0) { return }

    Write-Host "Playnite is currently open. Closing gracefully..."
    if ($PlayniteExe -and (Test-Path $PlayniteExe)) {
        $mainProcesses = @($running | Where-Object { $_.ProcessName -in @("Playnite.DesktopApp", "Playnite.FullscreenApp") })
        foreach ($process in $mainProcesses) {
            Start-Process -FilePath $process.Path -ArgumentList "--shutdown" -WindowStyle Hidden -ErrorAction SilentlyContinue | Out-Null
        }
    } else {
        $running | ForEach-Object { $_.CloseMainWindow() | Out-Null }
    }

    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        $stillRunning = @(Get-PlayniteProcess -InstallPath $installPath)
        if ($stillRunning.Count -eq 0) { break }
        Start-Sleep -Milliseconds 300
    }

    $stillRunning = @(Get-PlayniteProcess -InstallPath $installPath)
    if ($stillRunning.Count -gt 0) {
        Write-Host "Playnite did not close within $TimeoutSeconds seconds; stopping forcefully..."
        $stillRunning | Stop-Process -Force -ErrorAction SilentlyContinue
    }
    Start-Sleep -Milliseconds 800

    if (@(Get-PlayniteProcess -InstallPath $installPath).Count -gt 0) { throw "Playnite did not exit; deployment cancelled." }
    $dp = if ($DataPath) { $DataPath } else { Get-PlayniteDataPath }
    if ($dp) {
        $flag = Join-Path $dp "safestart.flag"
        if (Test-Path $flag) { Remove-Item $flag -Force -ErrorAction SilentlyContinue }
    }
}

function Set-PlayniteActiveTheme {
    param(
        [Parameter(Mandatory = $true)] [string]$ThemeId,
        [ValidateSet("Desktop", "Fullscreen")] [string]$Mode = "Desktop",
        [string]$DataPath = "",
        [string]$PlayniteExe = ""
    )

    $resolvedDataPath = if ($DataPath) { $DataPath } else { Get-PlayniteDataPath }
    if (-not $resolvedDataPath) {
        Write-Warning "Could not find Playnite data folder to set active theme."
        return $false
    }

    $configPath = Join-Path $resolvedDataPath "config.json"
    if (-not (Test-Path $configPath)) {
        Write-Warning "config.json not found at $configPath."
        return $false
    }

    $installPath = if ($PlayniteExe) { Split-Path $PlayniteExe -Parent } else { "" }
    $running = @(Get-PlayniteProcess -InstallPath $installPath | Where-Object {
        $_.ProcessName -in @("Playnite.DesktopApp", "Playnite.FullscreenApp")
    })
    if ($running.Count -gt 0) {
        Write-Warning "Playnite is currently running. Changes to config.json would be overwritten on shutdown. Stop Playnite first or use -Restart."
        return $false
    }

    try {
        $cfg = Get-Content $configPath -Raw | ConvertFrom-Json
        $propName = if ($Mode -eq "Fullscreen") { "FullscreenTheme" } else { "Theme" }
        $cfg | Add-Member -MemberType NoteProperty -Name $propName -Value $ThemeId -Force
        $json = $cfg | ConvertTo-Json -Depth 32
        [System.IO.File]::WriteAllText($configPath, $json, [System.Text.UTF8Encoding]::new($false))
        return $true
    }
    catch {
        Write-Warning "Failed to update active theme in $($configPath): $_"
        return $false
    }
}

function Start-PlayniteApp {
    param(
        [string]$PlayniteExe = "",
        [ValidateSet("Desktop", "Fullscreen")] [string]$Mode = "Desktop",
        [string]$DataPath = ""
    )

    $resolvedExe = if ($PlayniteExe) { $PlayniteExe } else { Get-PlayniteExePath -PlayniteExe $PlayniteExe -Mode $Mode -DataPath $DataPath }
    if (-not $resolvedExe -or -not (Test-Path $resolvedExe)) {
        Write-Warning "Playnite executable not found. Pass -PlayniteExe <path>."
        return $false
    }

    # Ensure any lingering process has completely exited so mutex is released
    $timeout = (Get-Date).AddSeconds(5)
    while ((Get-Date) -lt $timeout) {
        $lingering = @(Get-PlayniteProcess -Mode $Mode -InstallPath (Split-Path $resolvedExe -Parent) |
            Where-Object { $_.ProcessName -ne "Playnite.BrowserProcess" })
        if ($lingering.Count -eq 0) { break }
        Start-Sleep -Milliseconds 300
    }

    # Remove safestart.flag if left behind so Playnite launches normally without a crash prompt
    $dp = if ($DataPath) { $DataPath } else { Get-PlayniteDataPath }
    if ($dp) {
        $flag = Join-Path $dp "safestart.flag"
        if (Test-Path $flag) { Remove-Item $flag -Force -ErrorAction SilentlyContinue }
    }

    $workDir = Split-Path $resolvedExe -Parent
    Write-Host "Launching Playnite ($resolvedExe)..."

    # Launch detached via WMI so Playnite survives after the calling PowerShell/agent process terminates
    $launched = $false
    try {
        $cmdLine = "`"$resolvedExe`""
        $result = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
            CommandLine      = $cmdLine
            CurrentDirectory = $workDir
        } -ErrorAction Stop
        if ($result.ReturnValue -eq 0) {
            $launched = $true
        }
    }
    catch {
        # Fall back to Start-Process if WMI is unavailable
    }

    if (-not $launched) {
        Start-Process -FilePath $resolvedExe -WorkingDirectory $workDir
    }

    return $true
}

