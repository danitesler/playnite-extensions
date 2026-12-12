[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$Name,

    [Parameter(Mandatory = $true)]
    [string]$Key,

    # The design system's name, for comments and AGENTS.md (defaults to Name without "Theme"). Resource keys do not
    # carry it: every theme uses Playnite's keys and the shared keys in scripts/data/theme-keys.json.
    [string]$DesignSystem = "",

    # Optional: a stylesheet with the design system's CSS custom properties (its published dark theme CSS, a
    # generated globals.css, ...). Copied verbatim into src/tokens.css; otherwise tokens.css starts empty.
    [string]$TokensCss = "",

    [ValidateSet("Desktop")]
    [string]$Mode = "Desktop",

    [string]$Author = $(if ($env:USERNAME) { $env:USERNAME } else { $env:USER }),
    [string]$Description = "A dark Playnite desktop theme.",
    [string]$Version = "0.1.0",

    # 2.9.0 = Playnite 10.45+. Raise it only when the theme starts using something newer.
    [string]$ThemeApiVersion = "2.9.0",

    # Creative ambition written into BRIEF.md (docs/themes/creative-direction.md):
    # Showcase = games, films, fictional UIs; Faithful = real design systems and OS UIs; Hybrid = a game whose UI is a clean system.
    [ValidateSet("Showcase", "Hybrid", "Faithful")]
    [string]$Ambition = "Showcase"
)

# Scaffolds a standalone theme: the folder layout every theme here shares (AGENTS.md, info/, src/), its manifests,
# and a Constants template listing Playnite's palette keys and the required shared keys as {{TODO}} placeholders.
# It copies nothing from other themes: tokens, shell and controls come from the new design system's own spec; only the
# key names are shared (scripts/data/theme-keys.json).

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "lib/extension-profiles.ps1")
. (Join-Path $PSScriptRoot "lib/theme-tools.ps1")

$repoRoot = Get-RepoRoot
# "Material UI" -> MaterialUi: all-caps words become Pascal case, like the existing folders.
$dirName = -join (($Name -split "[^A-Za-z0-9]+" | Where-Object { $_ }) | ForEach-Object {
        if ($_.Length -gt 1 -and $_ -ceq $_.ToUpperInvariant()) { $_.Substring(0, 1) + $_.Substring(1).ToLowerInvariant() }
        else { $_.Substring(0, 1).ToUpperInvariant() + $_.Substring(1) }
    })
if (-not $dirName -or $dirName[0] -match "[0-9]") {
    throw "Name '$Name' must start with a letter."
}
if (-not $DesignSystem) {
    $DesignSystem = ($Name -replace "\s*Theme$", "").Trim()
}
$Key = $Key.ToLowerInvariant()
$themeRoot = Join-Path $repoRoot "src/themes/$dirName"
if (Test-Path $themeRoot) {
    throw "Theme directory already exists at $themeRoot"
}

$index = Get-ExtensionIndex
if ($index.extensions | Where-Object { $_.key -eq $Key }) {
    throw "An extension with key '$Key' already exists."
}
if ($TokensCss) {
    Read-ThemeTokens -Path $TokensCss | Out-Null
}

$addonId = "{0}_{1}" -f $dirName, (([guid]::NewGuid()).ToString("N").Substring(0, 8).ToUpperInvariant())

if ($index.extensions | Where-Object { $_.addonId -eq $addonId }) {
    throw "Generated AddonId '$addonId' already exists."
}

# The index row holds only what cannot be derived; paths and URLs below come from the completed profile.
$newProfile = [pscustomobject][ordered]@{
    key                = $Key
    name               = $Name
    kind               = "theme"
    dir                = "src/themes/$dirName"
    addonId            = $addonId
    requiredApiVersion = $ThemeApiVersion
}
$profile = Complete-ExtensionProfile -Profile ($newProfile.PSObject.Copy()) -Index $index
$sourceUrl = $profile.sourceUrl
$issuesUrl = "$($index.repository.TrimEnd('/'))/issues"
$rawBaseUrl = $profile.rawBaseUrl
$infoRel = "$($profile.dir)/info"
$sourceRel = $profile.themeSource
$manifestRel = $profile.extensionManifest
$installerRel = $profile.installerManifest
$databaseRel = $profile.databaseManifest
$packageUrl = Get-ExpectedPackageUrl -Profile $profile -AddonId $addonId -Version $Version

$artRel = "$($profile.dir)/art"
New-Item -ItemType Directory -Path (Join-Path $repoRoot $infoRel) -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $repoRoot $sourceRel) -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $repoRoot $artRel) -Force | Out-Null


# Theme XAML starts from Playnite's Default theme files (MIT); the notice ships inside the package.
Copy-Item -Path (Join-Path $PSScriptRoot "data/LICENSE-Playnite.txt") -Destination (Join-Path $repoRoot "$infoRel/LICENSE-Playnite.txt")

@"
Id: $addonId
Name: $Name
Author: $Author
Version: $Version
Mode: $Mode
ThemeApiVersion: $ThemeApiVersion
Links:
  - Name: github
    Url: $sourceUrl
  - Name: issues
    Url: $issuesUrl
"@ | Set-Content -Path (Join-Path $repoRoot $manifestRel) -Encoding utf8

@"
AddonId: $addonId
Packages:
  - Version: $Version
    RequiredApiVersion: $ThemeApiVersion
    ReleaseDate: $((Get-Date).ToString("yyyy-MM-dd"))
    PackageUrl: $packageUrl
    Changelog:
      - Initial release
"@ | Set-Content -Path (Join-Path $repoRoot $installerRel) -Encoding utf8

@"
AddonId: $addonId
Type: Theme$Mode
Name: $Name
Author: $Author
ShortDescription: '$($Description -replace "'", "''")'
InstallerManifestUrl: $rawBaseUrl/$installerRel
SourceUrl: $sourceUrl
Description: |
  $Description
Tags: [Dark, $Mode]
IconUrl: $rawBaseUrl/$infoRel/icon.png
Screenshots:
  - Thumbnail: $rawBaseUrl/$artRel/screenshot-details.png
    Image: $rawBaseUrl/$artRel/screenshot-details.png
  - Thumbnail: $rawBaseUrl/$artRel/screenshot-settings.png
    Image: $rawBaseUrl/$artRel/screenshot-settings.png
Links:
  Theme homepage: $sourceUrl
  Report issue: $issuesUrl
"@ | Set-Content -Path (Join-Path $repoRoot $databaseRel) -Encoding utf8

$tokensTarget = Join-Path $repoRoot "$sourceRel/tokens.css"
if ($TokensCss) {
    Copy-Item -Path $TokensCss -Destination $tokensTarget
}
else {
    @"
/*
 * $Name tokens: $DesignSystem's own CSS custom properties, under the names $DesignSystem publishes them with.
 * Source: <package, file and version the values come from>
 *
 * :root and @theme blocks hold scheme-independent tokens (radii, spacing, font stacks); .dark holds the dark
 * values and wins. Constants.template.xaml reads them with {{token}} placeholders.
 */

:root {
}

.dark {
}
"@ | Set-Content -Path $tokensTarget -Encoding utf8
}

# Required shared brushes, straight from the vocabulary so the scaffold never drifts from the build check.
$catalog = Get-ThemeKeyCatalog
$sharedLines = foreach ($group in $catalog.Groups) {
    $entries = @($catalog.Entries | Where-Object { $_.group -eq $group -and $_.required -and $_.type -eq "Brush" })
    if ($entries.Count -eq 0) { continue }
    "    <!-- $group -->"
    foreach ($entry in $entries) {
        '    <SolidColorBrush x:Key="{0}" Color="{{{{TODO}}}}" />  <!-- {1} -->' -f $entry.key, $entry.description
    }
}
$sharedBlock = $sharedLines -join "`n"

@"
<!--
    $Name`: Constants.xaml template. scripts/build-theme.ps1 renders it with tokens.css into Constants.xaml.

    Keys are the shared theme vocabulary (scripts/data/theme-keys.json), the same in every theme of this repo.
    $DesignSystem's token names stay in tokens.css; here each placeholder names the token that plays the key's role.
    1. Playnite's palette keys: every view and control the theme does not restyle reads them, and ThemeModifier edits
       them. Map each to $DesignSystem's token for that role.
    2. Shared keys: the required ones are listed; add optional ones from theme-keys.json as the controls need them.
       Use a Playnite key whenever the design uses that key's token for the role; a shared key otherwise.
    Each TODO placeholder fails the build until it names a token. Theme XAML reads brushes only, never Color keys.

    Placeholder syntax: docs/themes/reference.md. Keep double braces out of comments here: the build renders
    them too.
-->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
                    xmlns:sys="clr-namespace:System;assembly=mscorlib">

    <!-- Typography (Playnite keys): $DesignSystem's type scale and font stack. A face Windows lacks is bundled in
         src/Typography (only the weights used) and leads its stack as ./Typography/#Family: see reference.md, Bundled fonts. -->
    <sys:Double x:Key="FontSizeSmall">12</sys:Double>
    <sys:Double x:Key="FontSize">14</sys:Double>
    <sys:Double x:Key="FontSizeLarge">15</sys:Double>
    <sys:Double x:Key="FontSizeLarger">20</sys:Double>
    <sys:Double x:Key="FontSizeLargest">29</sys:Double>
    <FontFamily x:Key="FontFamily">Segoe UI</FontFamily>
    <FontFamily x:Key="MonospaceFontFamily">Consolas</FontFamily>

    <!-- Details page centered max width (ThemeModifier 600..3000; default 1200). -->
    <sys:Double x:Key="GameDetailsMaxWidth">1200</sys:Double>
    <!-- Usable metadata content width; apply inside the pane's horizontal padding and frame. -->
    <sys:Double x:Key="GameDetailsPaneWidth">300</sys:Double>
    <sys:Double x:Key="GridDetailsPaneWidth">300</sys:Double>
    <!-- Game page metadata pane: Left, Center / Stretch (full-width divider-free 3/2/1-col item grid above content), or Right. ThemeModifier edits it. -->
    <HorizontalAlignment x:Key="GameDetailsPanePosition">Right</HorizontalAlignment>
    <!-- Game page action buttons position: 0 Bottom, 1 Left, 2 Right (of title, default), 3 Top. ThemeModifier edits it. -->
    <sys:Int32 x:Key="GameActionButtonsPosition">2</sys:Int32>
    <!-- Game page cover: Left (default, above the title), Center/Stretch (centered above the title), or Right (above the action buttons; beside the title when the buttons are not on its right). ThemeModifier edits it. -->
    <HorizontalAlignment x:Key="GameCoverPosition">Left</HorizontalAlignment>
    <sys:Boolean x:Key="ShowGameActivity">True</sys:Boolean>
    <sys:Boolean x:Key="ShowDuplicateHiderIcons">True</sys:Boolean>
    <sys:Boolean x:Key="ShowGridPlayerCount">True</sys:Boolean>
    <!-- Top bar toolbar & addon items alignment: Left (default), Center, or Right. ThemeModifier edits it. -->
    <HorizontalAlignment x:Key="TopPanelItemsPosition">Left</HorizontalAlignment>

    <!-- Shape (Playnite keys). ControlCornerRadius is the medium step of the radius scale. -->
    <Thickness x:Key="PopupBorderThickness">1</Thickness>
    <Thickness x:Key="ControlBorderThickness">1</Thickness>
    <sys:Double x:Key="EllipseBorderThickness">1</sys:Double>
    <CornerRadius x:Key="ControlCornerRadius">{{TODO}}</CornerRadius> <!-- a px placeholder on the medium radius token -->
    <Thickness x:Key="SidebarItemPadding">8</Thickness>

    <!-- Radius scale (shared, as the design needs them): CornerRadiusSmall, CornerRadiusLarge, CornerRadiusXLarge, CornerRadiusFull -->

    <!-- Playnite palette -->
    <Color x:Key="BlackColor">#FF000000</Color>
    <Color x:Key="WhiteColor">#FFFFFFFF</Color>
    <Color x:Key="TextColor">{{TODO}}</Color>                  <!-- default text -->
    <Color x:Key="TextColorDarker">{{TODO}}</Color>            <!-- secondary / muted text -->
    <Color x:Key="TextColorDark">{{TODO}}</Color>              <!-- text on GlyphColor fills (selected rows, play button) -->
    <Color x:Key="MainColor">{{TODO}}</Color>                  <!-- control fill -->
    <Color x:Key="MainColorDark">{{TODO}}</Color>              <!-- raised surface (panels, cards) -->
    <Color x:Key="HoverColor">{{TODO}}</Color>                 <!-- hover fill -->
    <Color x:Key="GlyphColor">{{TODO}}</Color>                 <!-- accent: selection, checked, links -->
    <Color x:Key="HighlightGlyphColor">{{TODO}}</Color>        <!-- accent at partial strength -->
    <Color x:Key="PopupBackgroundColor">{{TODO}}</Color>       <!-- menus, popovers, dropdowns -->
    <Color x:Key="PopupBorderColor">{{TODO}}</Color>           <!-- popup edge; flatten translucent strokes onto the popup (@surface) -->
    <Color x:Key="BackgroundToneColor">{{TODO}}</Color>        <!-- tinted areas in Playnite's views -->
    <Color x:Key="GridItemBackgroundColor">#00000000</Color>   <!-- frame around covers; transparent = no frame -->
    <Color x:Key="PanelSeparatorColor">#00000000</Color>       <!-- lines between library panels -->
    <Color x:Key="WindowPanelSeparatorColor">{{TODO}}</Color>  <!-- dividers and card edges -->
    <Color x:Key="DataChangeNotifColor">{{TODO}}</Color>       <!-- "data changed" warning text -->

    <SolidColorBrush x:Key="ControlBackgroundBrush" Color="Transparent" />
    <SolidColorBrush x:Key="TextBrush" Color="{DynamicResource TextColor}" />
    <SolidColorBrush x:Key="TextBrushDarker" Color="{DynamicResource TextColorDarker}" />
    <SolidColorBrush x:Key="TextBrushDark" Color="{DynamicResource TextColorDark}" />
    <SolidColorBrush x:Key="NormalBrush" Color="{DynamicResource MainColor}" />
    <SolidColorBrush x:Key="NormalBrushDark" Color="{DynamicResource MainColorDark}" />
    <SolidColorBrush x:Key="NormalBorderBrush" Color="{{TODO}}" />       <!-- control edge -->
    <SolidColorBrush x:Key="HoverBrush" Color="{DynamicResource HoverColor}" />
    <SolidColorBrush x:Key="GlyphBrush" Color="{DynamicResource GlyphColor}" />
    <SolidColorBrush x:Key="HighlightGlyphBrush" Color="{DynamicResource HighlightGlyphColor}" />
    <SolidColorBrush x:Key="PopupBorderBrush" Color="{DynamicResource PopupBorderColor}" />
    <SolidColorBrush x:Key="TooltipBackgroundBrush" Color="{{TODO}}" />  <!-- tooltip fill -->
    <SolidColorBrush x:Key="ButtonBackgroundBrush" Color="{{TODO}}" />   <!-- button fill -->
    <SolidColorBrush x:Key="GridItemBackgroundBrush" Color="{DynamicResource GridItemBackgroundColor}" />
    <SolidColorBrush x:Key="PanelSeparatorBrush" Color="{DynamicResource PanelSeparatorColor}" />
    <SolidColorBrush x:Key="WindowPanelSeparatorBrush" Color="{DynamicResource WindowPanelSeparatorColor}" />
    <SolidColorBrush x:Key="PopupBackgroundBrush" Color="{DynamicResource PopupBackgroundColor}" />
    <SolidColorBrush x:Key="CheckBoxCheckMarkBkBrush" Color="{{TODO}}" /> <!-- unchecked check box and radio fill -->
    <SolidColorBrush x:Key="DataChangeNotifBrush" Color="{DynamicResource DataChangeNotifColor}" />

    <SolidColorBrush x:Key="PositiveRatingBrush" Color="{{TODO}}" />     <!-- success -->
    <SolidColorBrush x:Key="NegativeRatingBrush" Color="{{TODO}}" />     <!-- danger -->
    <SolidColorBrush x:Key="MixedRatingBrush" Color="{{TODO}}" />        <!-- warning -->

    <SolidColorBrush x:Key="WarningBrush" Color="{{TODO}}" />            <!-- warnings, errors, the update icon -->

    <SolidColorBrush x:Key="ExpanderBackgroundBrush" Color="{{TODO}}" /> <!-- cards: group boxes and expanders -->
    <SolidColorBrush x:Key="WindowBackgourndBrush" Color="{{TODO}}" />   <!-- window background (Playnite's spelling) -->

    <!-- Shared keys cover roles outside the Playnite palette. ThemeModifier lists the keys opted in through the shared catalog. -->
$sharedBlock
</ResourceDictionary>
"@ | Set-Content -Path (Join-Path $repoRoot "$sourceRel/Constants.template.xaml") -Encoding utf8

@"
# $Name — theme notes

## What this is

Playnite **$Mode** theme (``ThemeApiVersion`` $ThemeApiVersion) in the style of **$DesignSystem**. TODO: version and dark variant.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **``../AGENTS.md``**. Loading rules and build checks: **``docs/themes/reference.md``**.

## Sources

Reference notes, measurements, and asset sources are documented in [``RESEARCH.md``](RESEARCH.md). Creative brief (ambition, source DNA, game element map, signature moments, motion language, branding): [``BRIEF.md``](BRIEF.md).

## Tokens

Which $DesignSystem token plays each key (Playnite palette first, then shared keys), radii and fonts.

| Token | Key | Used for |
|-------|-----|----------|
| TODO | | |

## ThemeModifier

ThemeModifier's Edit constants list puts configuration and sizing sections first (``Game page``, ``Top bar``, ``Spacing``), followed right after by ``Colors`` (auto-generated from ``scripts/data/theme-keys.json`` with layout-aware labels, or a ``# custom`` ``src/thememodifier.yaml`` in the same order). Colors has one picker per color family (``colorFamilies`` in ``scripts/data/theme-keys.json``), shown when the theme paints that master opaque. Every other surface of a family (hover, pressed, checked, light/deep steps, title bars, search boxes, chips, tooltips, Local faces and gloss) is the master itself or a translucent ``#AARRGGBB`` white/black overlay drawn over it, so one picker moves every shade of its zone. Check with ``pwsh scripts/theme-color-shades.ps1 -Extension <key>``; ``validate-extension.ps1`` fails an unreachable surface. Keep ``PopupBackgroundBrush``, ``TooltipBackgroundBrush``, and light-theme controls opaque, and bind ``WindowArtSwatch`` / ``PageRoot`` fade stops to opaque ``WindowBackgourndBrush``.

## Component spacing (``src/Common.xaml``)

| Key | Value | $DesignSystem |
|-----|-------|---------------|
| TODO | | |

## Shell

| File | What it draws |
|------|---------------|
| TODO | |

## Components

Both game overview files must include a designed empty state using ``LOCErrorNoGameSelected``. Keep the details ``PART_ScrollViewHost`` explicitly ``Visibility="Visible"`` so the inherited ``DetailsScrollViewer`` style cannot hide it on a null DataContext. Verify an initially empty selection, selected game -> grid -> details with selection cleared, and selecting a game again. See the theme-development reference's Interactive layer.

``GameDetailsMaxWidth`` defaults to 1200 (ThemeModifier ``600,3000``) and centers the details view hero header and ``DetailsOverviewBody`` over the full-width ``HeroArt`` while keeping every responsive breakpoint active (written by ``scripts/game-page-breakpoints.mjs``). ``TopPanelItemsPosition`` defaults to ``Left`` (ThemeModifier ``Left``, ``Center``, ``Right``) and aligns the top bar's search box, filter toggle, main toolbar items, and addon buttons together inside ``TopPanelMainAndPluginHost`` while keeping main menu left (when shown) and update/progress/notifications right.

``GameDetailsPaneWidth`` and ``GridDetailsPaneWidth`` both default to 300px of usable metadata content. Apply them inside horizontal padding and borders so the outer frame can size to content without shrinking the labels and properties. Preserve the exterior column gap and dynamic resizing through ThemeModifier.

Apply the responsive game-page breakpoints in both overview files. Keep metadata at the side when the body fits the preferred pane width, the theme's gap and 400px for content. Below that, use the full width under the content with three metadata columns at 900px+ of usable inner width, two columns at 560–899px, and one below 560px. See the theme-development reference's Responsive game pages section.

Both overview views honour ``GameDetailsPanePosition`` (ThemeModifier dropdown: Left, Center/Stretch, Right; default Right). Left puts metadata left of screenshots and description; Center and Stretch stretch it full-width above them and hide group dividers so every visible metadata item flows sequentially in 3 / 2 / 1 columns without blank space. On narrow pages Left, Center and Stretch stack metadata first, then screenshots and description. ``scripts/game-page-breakpoints.mjs`` writes this; never hard-code the pane to one place.

Both overview views honour ``GameActionButtonsPosition`` (ThemeModifier integer slider ``0,3``, snapped in ``DefaultControls/Slider.xaml``; ``0`` = Bottom under title, ``1`` = Left of title, ``2`` = Right of title default, ``3`` = Top above title) via ``{prefix}HeroHeaderLayout``, ``{prefix}HeroTitleHost``, and ``{prefix}HeroActionsHost``. ``scripts/game-action-buttons-position.mjs`` writes this; never hard-code Play/More/Edit to one side.

| Playnite file | $DesignSystem component |
|---------------|-------------------------|
| TODO | |

## Previews

``art/preview-details.html`` and ``art/preview-settings.html`` are scaffold placeholders until rewritten (see ``docs/themes/previews.md``). Signature motifs drawn: TODO. Stand-in fonts: TODO.

## Deviations

## Not verified yet
"@ | Set-Content -Path (Join-Path $themeRoot "AGENTS.md") -Encoding utf8

@"
# $Name — research & sources

## Visual captures inspected (saved in scratch)

| Capture | Source URL / origin | What it shows (UI parts, states, lighting) |
|---------|---------------------|--------------------------------------------|
| Title / start screen | TODO | TODO |
| Pause / settings / inventory menu | TODO | TODO |
| HUD / dialog / tooltip | TODO | TODO |

## Measured visual anatomy

- **Value ladder & accent budget (pixel-sampled or spec hex):** lightest -> mid -> deep ground -> ink -> accent % of area: TODO
- **Material & edge anatomy:** border weights, bevels, corner geometry, surface texture/grain/sheen/scanlines, shadows (or lack of): TODO
- **Typography voice:** display vs body families (+ OFL stand-ins), case rules, tracking, weight contrast, tabular numerals: TODO
- **Proportions & negative space:** density, padding rhythm, alignment: TODO
- **Observed UI parts & state transitions (idle -> hover -> selected -> pressed):** TODO

## Sources

| What | Where (package, URL, version, license) |
|------|----------------------------------------|
| Tokens / palette | TODO |
| Components / captures | TODO |
| Icons | TODO (license file in ``info/``) |
"@ | Set-Content -Path (Join-Path $themeRoot "RESEARCH.md") -Encoding utf8

# Creative brief: what the theme does with the research. Sections and bar: docs/themes/creative-direction.md.
@"
# $Name — creative brief

Mode: **$Ambition**. Grounded directly in ``RESEARCH.md`` captures (``docs/themes/creative-direction.md``); the reviewed Pass 2 previews are the real spec.

- **Candidate lenses (3 -> pick 1:** Diegetic/Artifact, HUD/Telemetry, Title/Pause Menu; contrast with last 5 themes in ``src/themes/AGENTS.md``): TODO
- **Source DNA (5 measured traits -> capture -> Playnite surface):** TODO
- **Focal hierarchy (1–2 unmistakable hero focal pieces):** TODO
- **Observed UI translations (4–6 source UI parts -> Playnite surfaces, 3+ recognizable on sight):** TODO
- **Material & FX plan (flat vector vs ``art/sprites.py`` white-mask textures/blooms built in Phase A):** TODO
- **Signature levers (hero transition, Play button, metadata container/group break, chip & score silhouette, row/cover selection mark, 28x28 close plate):** TODO
- **Interactive moments & motion (hero + cohesive secondary states; fast/base/slow durations, easing, entrance, stagger):** TODO
- **Brand (original name, custom vector mark, title band, empty page, ``GameBannerTintBrush``):** TODO
- **Restraint & anti-slop rules (what stays quiet + generic clichés forbidden for this source):** TODO
"@ | Set-Content -Path (Join-Path $themeRoot "BRIEF.md") -Encoding utf8

# Previews start from scripts/templates (generic placeholders: rewrite per docs/themes/previews.md).
foreach ($previewName in @("details", "settings")) {
    $previewHtml = (Get-Content -Raw -Path (Join-Path $PSScriptRoot "templates/preview-$previewName.html")).Replace("{{NAME}}", $Name)
    Set-Content -Path (Join-Path $repoRoot "$artRel/preview-$previewName.html") -Value $previewHtml -Encoding utf8
}

# Menu item icons start from a neutral recipe: restyle it from the theme's source, then render (docs/themes/menu-icons.md).
$iconRecipe = (Get-Content -Raw -Path (Join-Path $PSScriptRoot "templates/menu-icons.json")).Replace("{{DIR}}", $dirName)
Set-Content -Path (Join-Path $repoRoot "$artRel/menu-icons.json") -Value $iconRecipe -Encoding ascii

# Shared control/grid defaults (ComboBoxList, FilterSelectionBox, NumericBoxes, PathSelectionBox, DatePicker,
# Expander, LibraryGridView, SliderEx, GameMenu, GameGroupMenu, TrayContextMenu) are injected from
# scripts/templates/theme-defaults/ during build unless overridden in src/.

$index.extensions += $newProfile
Save-ExtensionIndex -Index $index

Write-Host "Created theme '$Name' at $themeRoot"
Write-Host "Next steps (details: .agents/skills/playnite-new-theme/SKILL.md):"
Write-Host "  1. Phase A — Visual research: collect & inspect 3-6 real UI captures in scratch, sample colors, fill RESEARCH.md and BRIEF.md ($Ambition; docs/themes/creative-direction.md)."
Write-Host "  2. src/tokens.css (+ art/sprites.py masks if the source needs texture/grain/brushwork/glow): $DesignSystem's measured tokens under their own names."
Write-Host "  3. Before any XAML: write art/preview-details.html and art/preview-settings.html from scratch (var(--token) colors), run .\scripts\take-screenshots.ps1 -Extension $Key,"
Write-Host "     compare side-by-side against the captures per docs/themes/theme-preview-review.md, and run a Pass 2 visual revision to remove any generic/off-model tells. Do not spawn a reviewer."
Write-Host "  4. src/Constants.template.xaml: replace every {{TODO}} with the token for that key's role."
Write-Host "  5. Common.xaml, Media.xaml, the shell, then controls, each from Playnite's Default file at the tag in scripts/data/playnite-theme-api.json."
Write-Host "     Keys come from scripts/data/theme-keys.json; the build lists required ones still missing."
Write-Host "     Menu item icons: restyle art/menu-icons.json from the theme's own source (pure icon style, fill/finish, palette, metaphor variants; no background badges), then"
Write-Host "     node scripts/render-menu-icons.mjs $dirName --sheet. No other theme may share the set (docs/themes/menu-icons.md; validate-extension.ps1 enforces it)."
Write-Host "     In DefaultControls/Button.xaml add the ThemeModifier icon-button trigger: Width == 41 -> internal Height/MinWidth/MinHeight/MaxWidth/MaxHeight 41, Padding 0, content Center, FontSize 16, uniform LayoutTransform ScaleX/ScaleY 0.7804878048780488 (32/41) for 32x32 with proportional content (src/themes/AGENTS.md: Control corner radii and shapes; validate-extension.ps1 enforces it)."
Write-Host "     Window background (src/themes/AGENTS.md): Views/Library.xaml shows PART_ImageBackground at full strength (no scrim, tint, mask, blur); a"
Write-Host "     {Settings ShowBackgroundImageOnWindow} trigger turns the top bar, side panels and game pages see-through and collapses HeroArt;"
Write-Host "     DefaultControls/Slider.xaml disables ThemeModifier's GameBannerHeight slider while it is on."
Write-Host "     ThemeModifier Colors: every surface follows one family picker; hover/pressed/checked shades are translucent overlays over the master"
Write-Host "     (docs/themes/reference.md#thememodifier). .\scripts\theme-color-shades.ps1 -Extension $Key lists what no picker reaches."
Write-Host "  6. Add info/icon.png (512x512), then .\scripts\build-theme.ps1 -Extension $Key (deploys and restarts Playnite if running)."

