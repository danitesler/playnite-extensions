# Step 1 of the Coinhop Block fonts (run by font.py): writes thickened glyph outlines as SVG paths.
#   pwsh -STA -File font-outline.ps1 <source.ttf> <codepoints.txt> <out.json>
param([string]$Font, [string]$Codes, [string]$Out)
Add-Type -AssemblyName PresentationCore, WindowsBase
$ci = [Globalization.CultureInfo]::InvariantCulture
$face = [Windows.Media.GlyphTypeface]::new([Uri]::new($Font))
function Grow($g, [double]$by, $join) {
    $pen = [Windows.Media.Pen]::new([Windows.Media.Brushes]::Black, $by * 2); $pen.LineJoin = $join; $pen.MiterLimit = 2
    [Windows.Media.Geometry]::Combine($g, $g.GetWidenedPathGeometry($pen, 0.5, 'Absolute'), 'Union', $null, 0.5, 'Absolute')
}
$res = [ordered]@{}; $n = 0
foreach ($line in [IO.File]::ReadAllLines($Codes)) {
    $cp, $angle, $dy = $line -split ' '
    $gi = [uint16]0
    if (-not $face.CharacterToGlyphMap.TryGetValue([int]$cp, [ref]$gi)) { continue }
    $adv = $face.AdvanceWidths[$gi] * 1000
    $g = $face.GetGlyphOutline($gi, 1000, 1000)
    $flat = ''; $tum = ''; $back = ''
    if (-not $g.IsEmpty()) {
        $front = Grow $g 24 'Miter'
        $flat = $front.ToString($ci)
        $t = [Windows.Media.TransformGroup]::new()
        $t.Children.Add([Windows.Media.RotateTransform]::new([double]::Parse($angle, $ci), $adv / 2, -350))
        $t.Children.Add([Windows.Media.TranslateTransform]::new(0, [double]::Parse($dy, $ci)))
        $tilted = [Windows.Media.Geometry]::Combine($front, [Windows.Media.Geometry]::Empty, 'Union', $t, 0.5, 'Absolute')
        $tum = $tilted.ToString($ci)
        # Black outline, then the same shape dragged down-right for the block's side
        $rim = Grow $tilted 58 'Round'; $sum = $rim
        foreach ($s in 14, 28, 42, 56, 70) { $sum = [Windows.Media.Geometry]::Combine($sum, $rim, 'Union', [Windows.Media.Transform]::Identity, 0.5, 'Absolute'); $m = $rim.Clone(); $m.Transform = [Windows.Media.TranslateTransform]::new($s, $s); $sum = [Windows.Media.Geometry]::Combine($sum, $m, 'Union', $null, 0.5, 'Absolute') }
        $back = $sum.ToString($ci)
    }
    $res[$cp] = @{ adv = $adv; flat = $flat; tum = $tum; back = $back }; $n++
}
$res | ConvertTo-Json -Compress -Depth 4 | Set-Content -Path $Out -Encoding utf8NoBOM
"$n glyphs"
