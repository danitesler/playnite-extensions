"""Writes Testbed's empty state (cube face + EmptyGameTemplate) into src/Common.xaml.

Edit this file, not the generated block, then run: python src/themes/Testbed/art/gen-empty.py
"""
import os

p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src', 'Common.xaml')
raw = open(p, 'rb').read()
bom = raw.startswith(b'\xef\xbb\xbf')
s = raw.decode('utf-8-sig')
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')

start = s.index('    <!-- Isometric weighted cube face')
end = s.index('    <!-- SteamScreenshots Plugin Loading Skeleton')

W, H = 400, 372
CX = 200
TY, BY = 72, 298           # portal middle lines
PW, PH = 196, 42           # portal oval
FALL = 1.8                 # one drop from mouth to mouth
P = 1.9                    # the next item leaves as soon as the last is gone; each of the two repeats every 2P
CYAN, ORANGE = 'LocalPortalCyanBrush', 'LocalRunningHighlightBrush'
WHITE, DARK, METAL = 'WindowArtForegroundBrush', 'SelectedBrush', 'NormalBorderBrush'


def res(k):
    return '{DynamicResource %s}' % k


def t(sec):
    return '0:0:%g' % round(sec, 3)


def lines(xs, pad=' ' * 20):
    return '\n'.join(pad + x for x in xs)


def stops(pairs):
    return ''.join(f'<GradientStop Color="#{a}FFFFFF" Offset="{o}" />' for a, o in pairs)


def radial(pairs):
    return f'<Ellipse.OpacityMask><RadialGradientBrush>{stops(pairs)}</RadialGradientBrush></Ellipse.OpacityMask>'


def ellipse(cx, cy, w, h, extra, body=''):
    head = f'<Ellipse Canvas.Left="{cx - w / 2:g}" Canvas.Top="{cy - h / 2:g}" Width="{w:g}" Height="{h:g}" {extra}'
    return head + (f'>{body}</Ellipse>' if body else ' />')


def glow(w, h, cy, brush, name, pairs, opacity):
    """A soft ellipse that can breathe (opacity) and swell a little (its own ScaleTransform)."""
    scale = f'<Ellipse.RenderTransform><ScaleTransform x:Name="{name}S" ScaleX="1" ScaleY="1" /></Ellipse.RenderTransform>'
    return ellipse(CX, cy, w, h, f'x:Name="{name}" Fill="{res(brush)}" Opacity="{opacity:g}" RenderTransformOrigin="0.5,0.5"',
                   radial(pairs) + scale)


# ---------------- portals ----------------
def aura(tag, cy, brush):
    return lines([
        glow(344, 120, cy, brush, tag + 'Bloom', [('FF', 0), ('B0', 0.46), ('48', 0.7), ('00', 1)], 0.55),
        glow(250, 68, cy, brush, tag + 'Corona', [('00', 0.52), ('FF', 0.76), ('58', 0.87), ('00', 1)], 0.75),
        # lifts once as something passes through
        glow(286, 84, cy, brush, tag + 'Lift', [('FF', 0.45), ('90', 0.68), ('00', 1)], 0),
    ])


def disc(cy, brush):
    skin = 'OpacityMask="{DynamicResource LocalPortalSkinMaskBrush}"'
    return lines([
        # solid fill with a still mottled surface and a darker lip, so it reads as an opening
        ellipse(CX, cy, PW, PH, f'Fill="{res(brush)}"'),
        ellipse(CX, cy, PW, PH, f'Fill="{res(WHITE)}" Opacity="0.2" {skin}'),
        ellipse(CX, cy, PW, PH, f'Fill="{res(DARK)}" Opacity="0.08" {skin} RenderTransformOrigin="0.5,0.5"',
                '<Ellipse.RenderTransform><RotateTransform Angle="180" /></Ellipse.RenderTransform>'),
        ellipse(CX, cy, PW, PH, f'Fill="{res(DARK)}" Opacity="0.16"', radial([('00', 0.6), ('FF', 1)])),
        ellipse(CX, cy, PW - 6, PH - 5, f'Stroke="{res(WHITE)}" StrokeThickness="0.8" Opacity="0.5"'),
        ellipse(CX, cy, PW, PH, f'Stroke="{res(brush)}" StrokeThickness="3"'),
    ])


def lip(cy, brush):
    """Still light spilling over the mouth: items sink into it instead of ending on a hard cut."""
    return lines([ellipse(CX, cy, PW - 36, 28, f'Fill="{res(brush)}" Opacity="0.92"', radial([('FF', 0.3), ('B0', 0.58), ('00', 1)]))])


# ---------------- items ----------------
def item(name, w, h, art):
    top = TY - 10 - h      # just above the top portal
    return f'''                    <Canvas x:Name="{name}" Canvas.Left="{CX - w / 2:g}" Canvas.Top="{top:g}" Width="{w}" Height="{h}" Opacity="0">
                        <Canvas.RenderTransform><TranslateTransform x:Name="{name}Fall" Y="0" /></Canvas.RenderTransform>
{art}
                    </Canvas>'''


def path(data, fill=None, stroke=None, th=None, op=None, round_=False, shade=None):
    """shade: (start, end, [(alpha, offset)]) fades the whole path along a line of its bounding box."""
    a = []
    if fill:
        a.append(f'Fill="{res(fill)}"')
    if stroke:
        a.append(f'Stroke="{res(stroke)}" StrokeThickness="{th}" StrokeLineJoin="Round"')
        if round_:
            a.append('StrokeStartLineCap="Round" StrokeEndLineCap="Round"')
    if op is not None:
        a.append(f'Opacity="{op}"')
    head = f'<Path {" ".join(a)} Data="{data}"'
    if not shade:
        return head + ' />'
    start_, end_, pairs = shade
    return f'{head}><Path.OpacityMask><LinearGradientBrush StartPoint="{start_}" EndPoint="{end_}">{stops(pairs)}</LinearGradientBrush></Path.OpacityMask></Path>'


def dot(x, y, w, h, brush, extra=''):
    return f'<Ellipse Canvas.Left="{x}" Canvas.Top="{y}" Width="{w}" Height="{h}" Fill="{res(brush)}" {extra}/>'


def halo(x, y, w, h):
    return (f'<Ellipse Canvas.Left="{x}" Canvas.Top="{y}" Width="{w}" Height="{h}" Fill="{res(CYAN)}" Opacity="0.55">'
            f'{radial([("FF", 0.2), ("00", 1)])}</Ellipse>')


PAD = ' ' * 24
DOWN = ('0,0', '0,1')
FADE_DOWN = [('00', 0.15), ('FF', 1)]
FADE_UP = [('FF', 0), ('00', 0.9)]


# isometric cube, 60x68: three faces carry the same 40x40 face art through an affine matrix
def face(matrix):
    return (f'<Control Width="40" Height="40" Template="{{DynamicResource LocalTestbedCubeFaceTemplate}}" Focusable="False" IsTabStop="False">'
            f'<Control.RenderTransform><MatrixTransform Matrix="{matrix}" /></Control.RenderTransform></Control>')


TOP = 'M2,17 L30,1 L58,17 L30,33 Z'
LEFT = 'M2,17 L30,33 L30,67 L2,51 Z'
RIGHT = 'M30,33 L58,17 L58,51 L30,67 Z'
cube_art = lines([
    face('0.7,-0.4,0.7,0.4,2,17'),
    face('0.7,0.4,0,0.85,2,17'),
    face('0.7,-0.4,0,0.85,30,33'),
    # one light from above and to the left
    path(TOP, fill=DARK, op=0.16, shade=('0,1', '1,0', [('00', 0.2), ('FF', 1)])),
    path(LEFT, fill=DARK, op=0.14),
    path(LEFT, fill=DARK, op=0.28, shade=(*DOWN, FADE_DOWN)),
    path(RIGHT, fill=DARK, op=0.36),
    path(RIGHT, fill=DARK, op=0.3, shade=(*DOWN, FADE_DOWN)),
    path('M2,17 L30,1 L58,17 L58,51 L30,67 L2,51 Z', stroke=DARK, th=0.9, op=0.75),
    path('M2.8,17.2 L30,32.8 L57.2,17.2', stroke=WHITE, th=0.9, op=0.75),
    path('M30,33.5 L30,66', stroke=WHITE, th=0.8, op=0.35),
], PAD)

# portal device in three-quarter view, 102x62: long pod, side energy tube, barrel and three claws towards the lower right
POD = 'M4,26 C4,16 13,10 27,9 L47,11 C57,13 63,18 64,24 L64,32 C60,37 52,40 41,40 L23,39 C11,38 4,34 4,26 Z'
GRIP = 'M23,36 L36,39 L29,60 L17,57 Z'
BARREL = 'M60,20 L82,24.5 C86,28 86,36 82,39 L60,36 Z'
SADDLE = 'M11,14 C19,3 41,2 58,14 L54,18 C42,11 25,10 14,18 Z'
gun_art = lines([
    # far claw
    path('M74,24 L88,18 L101,28 L98,30 L87,23 L77,29 Z', fill=DARK),
    path('M74,24 L88,18 L101,28 L98,30 L87,23 L77,29 Z', fill=WHITE, op=0.22),
    # grip: front and side faces, trigger guard
    path(GRIP, fill=DARK),
    path(GRIP, fill=WHITE, op=0.16, shade=('0,0', '1,0.4', FADE_UP)),
    path('M36,39 L41,37 L34,57 L29,60 Z', fill=DARK),
    path('M36,39 L41,37 L34,57 L29,60 Z', fill=METAL, op=0.28),
    path('M24,44 L33,46 M22,49 L31,51 M20,54 L29,56', stroke=METAL, th=0.7, op=0.45),
    path('M37,46 C44,48 49,44 48,39', stroke=DARK, th=1.8, round_=True),
    # feed cable from the pod to the barrel
    path('M45,39 C50,49 64,49 68,36', stroke=DARK, th=2.2, round_=True),
    # barrel: a cylinder, lit along the top and dark underneath, with two collars
    path(BARREL, fill=DARK),
    path(BARREL, fill=METAL, op=0.55, shade=(*DOWN, [('40', 0), ('FF', 0.22), ('00', 0.65)])),
    path('M69,22 C67,26 67,33 69,37.5 M75,23 C73,27 73,34 75,38', stroke=METAL, th=1.3, op=0.65),
    # pod: off-white shell shaded as a rounded body
    path(POD, fill=WHITE),
    path(POD, fill=DARK, op=0.07),
    path(POD, fill=DARK, op=0.46, shade=(*DOWN, [('00', 0.3), ('55', 0.68), ('FF', 1)])),
    path(POD, fill=DARK, op=0.2, shade=('0,0', '1,0', [('FF', 0), ('00', 0.4)])),
    path('M10,21 C17,17 33,16 54,21', stroke=WHITE, th=2.4, op=0.9, round_=True),
    path('M12,32.5 C24,35.5 44,35 62,28', stroke=DARK, th=0.6, op=0.45),
    # black rear cap
    path('M4,26 C4,20 7,16 13,13 C10,20 10,31 15,38 C8,36 4,32 4,26 Z', fill=DARK),
    path(POD, stroke=DARK, th=0.8, op=0.6),
    # front collar
    path('M55,14.5 C62,18 65,23 65,28 L65,32 C63,35 60,37 57,38 C60,30 60,22 55,14.5 Z', fill=DARK),
    path('M57.5,17 C61,23 61,30 59,36', stroke=METAL, th=0.8, op=0.6),
    # side energy tube set into the shell
    path('M22,26 L46,27.8', stroke=DARK, th=7, round_=True),
    halo(17, 18, 34, 18),
    path('M22,26 L46,27.8', stroke=CYAN, th=3.4, round_=True),
    path('M23,25.2 L45,26.9', stroke=WHITE, th=0.8, op=0.85, round_=True),
    path('M30,22.7 L29.4,29.9 M38,23.3 L37.4,30.5', stroke=DARK, th=1.2),
    # top saddle with its side wall and a soft sheen
    path(SADDLE, fill=DARK),
    path(SADDLE, fill=METAL, op=0.4, shade=(*DOWN, [('FF', 0), ('00', 0.55)])),
    path('M14,18 C25,10 42,11 54,18 L52,20 C41,15 27,14 16,20 Z', fill=DARK),
    path('M14,18 C25,10 42,11 54,18', stroke=METAL, th=0.7, op=0.7),
    # muzzle: elliptical end cap with a glowing bore
    f'<Ellipse Canvas.Left="78" Canvas.Top="23.5" Width="10" Height="17" Fill="{res(DARK)}" Stroke="{res(METAL)}" StrokeThickness="0.9" />',
    dot(80.5, 27, 6, 10, DARK),
    halo(77, 27, 13, 17),
    dot(82, 29.5, 3.5, 5.5, CYAN),
    # near claws
    path('M62,21 L76,11 L95,19 L92,22 L77,16 L67,25 Z', fill=DARK),
    path('M62.5,21 L76,11.5 L94.5,19', stroke=METAL, th=0.9, op=0.75),
    path('M63,34 L75,47 L96,43 L96,46.5 L74,52 L59,37 Z', fill=DARK),
    path('M63.5,34.5 L75,47 L95.5,43.2', stroke=METAL, th=0.9, op=0.75),
], PAD)


# ---------------- storyboard ----------------
def keys(target, prop, frames, begin=0.0, dur=P):
    """frames: (time, value, 'step' | None)"""
    out = [f'<DoubleAnimationUsingKeyFrames Storyboard.TargetName="{target}" Storyboard.TargetProperty="{prop}" BeginTime="{t(begin)}" Duration="{t(dur)}" RepeatBehavior="Forever">']
    for time, value, kind in frames:
        tag = 'Discrete' if kind == 'step' else 'Linear'
        out.append(f'    <{tag}DoubleKeyFrame KeyTime="{t(time)}" Value="{value:g}" />')
    out.append('</DoubleAnimationUsingKeyFrames>')
    return out


def sine(target, prop, a, b, secs, begin=0.0):
    return [f'<DoubleAnimation Storyboard.TargetName="{target}" Storyboard.TargetProperty="{prop}" From="{a:g}" To="{b:g}" BeginTime="{t(begin)}" Duration="{t(secs)}" AutoReverse="True" RepeatBehavior="Forever"><DoubleAnimation.EasingFunction><SineEase EasingMode="EaseInOut" /></DoubleAnimation.EasingFunction></DoubleAnimation>']


sb = []
for tag, shift in (('EmptyTop', 0.0), ('EmptyBottom', 0.7)):
    # slow breathing of the light outside the rim
    sb += sine(tag + 'Bloom', 'Opacity', 0.35, 0.8, 1.4, shift)
    sb += sine(tag + 'Corona', 'Opacity', 0.55, 0.95, 1.4, shift)
    for axis in ('X', 'Y'):
        sb += sine(tag + 'BloomS', 'Scale' + axis, 0.96, 1.07, 1.4, shift)
        sb += sine(tag + 'CoronaS', 'Scale' + axis, 0.99, 1.04, 1.4, shift)


def lift(tag, begin):
    """One quiet rise and fall of the light, repeating every drop."""
    return keys(tag + 'Lift', 'Opacity', [(0, 0, None), (0.22, 0.6, None), (0.4, 0.42, None), (0.62, 0.16, None), (0.85, 0, None)], begin)


def smooth(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def speed(u):
    """relative speed over one drop: already moving at the mouth, faster and faster to a peak, then braking"""
    peak = 0.6
    if u < peak:
        return 0.28 + 0.72 * (u / peak) ** 2
    return 0.14 + 0.86 * (1 - smooth((u - peak) / (1 - peak)))


STEPS, FINE = 45, 450
travel = [0.0]
for i in range(FINE):
    travel.append(travel[-1] + speed((i + 0.5) / FINE))
travel = [x / travel[-1] for x in travel]
START = 14                   # Y offset at t=0: the item's bottom edge is already showing
ENTER = BY - TY + 6          # Y offset at which its bottom edge reaches the bottom mouth


def y_at(i, h):
    sunk = BY - TY + 24 + h  # fully below the clip
    return START + (sunk - START) * travel[i * FINE // STEPS]


def item_event(name, h, begin):
    """Position only: the objects keep their size and attitude all the way down."""
    y = [(FALL * i / STEPS, round(y_at(i, h), 1), None) for i in range(STEPS + 1)]
    return (keys(name, 'Opacity', [(0, 1, 'step'), (FALL, 0, 'step')], begin, 2 * P)
            + keys(name + 'Fall', 'Y', y, begin, 2 * P))


CUBE_H, GUN_H = 68, 62
LAND = next(FALL * i / STEPS for i in range(STEPS + 1) if y_at(i, CUBE_H) >= ENTER)
sb += lift('EmptyTop', 0)
sb += lift('EmptyBottom', LAND - 0.1)
sb += item_event('EmptyCube', CUBE_H, 0)
sb += item_event('EmptyGun', GUN_H, P)

story = lines(sb, ' ' * 28)

clip = (f'M0,{TY} L{CX - PW / 2:g},{TY} C{CX - 66},{TY - 11} {CX + 66},{TY - 11} {CX + PW / 2:g},{TY} L{W},{TY} '
        f'L{W},{BY} L{CX + PW / 2:g},{BY} C{CX + 66},{BY + 12} {CX - 66},{BY + 12} {CX - PW / 2:g},{BY} L0,{BY} Z')

CORNERS = ('M0,0 H13 V4 L9,5 L5,9 L4,13 H0 Z M40,0 V13 H36 L35,9 L31,5 L27,4 V0 Z '
           'M40,40 H27 V36 L31,35 L35,31 L36,27 H40 Z M0,40 V27 H4 L5,31 L9,35 L13,36 V40 Z')
face_art = lines([
    f'<Rectangle Width="40" Height="40" Fill="{res(WHITE)}" />',
    f'<Rectangle Width="40" Height="40" Fill="{res(DARK)}" Opacity="0.1" />',
    f'<Rectangle Canvas.Left="3.5" Canvas.Top="3.5" Width="33" Height="33" RadiusX="3" RadiusY="3" Stroke="{res(DARK)}" StrokeThickness="0.8" Opacity="0.4" />',
    path('M20,4 V12 M20,28 V36 M4,20 H12 M28,20 H36', stroke=DARK, th=2.6, op=0.6),
    path('M20,4 V12 M20,28 V36 M4,20 H12 M28,20 H36', stroke=CYAN, th=0.7),
    path(CORNERS, fill=DARK, op=0.9),
    path('M13,4 L9,5 L5,9 L4,13 M36,13 L35,9 L31,5 L27,4 M27,36 L31,35 L35,31 L36,27 M4,27 L5,31 L9,35 L13,36', stroke=WHITE, th=0.7, op=0.7),
    dot(9, 9, 22, 22, DARK, 'Opacity="0.85" '),
    dot(11.5, 11.5, 17, 17, METAL),
    dot(14, 14, 12, 12, DARK, 'Opacity="0.8" '),
    halo(11, 11, 18, 18),
    dot(17, 17, 6, 6, CYAN),
    dot(18.2, 18, 2, 1.6, WHITE),
], ' ' * 12)

front_rim = (f'<Path Stroke="{res(ORANGE)}" StrokeThickness="3.5" StrokeStartLineCap="Round" StrokeEndLineCap="Round" '
             f'Data="M{CX - PW / 2:g},{BY} A{PW / 2:g},{PH / 2:g} 0 0 0 {CX + PW / 2:g},{BY}" />')

block = f'''    <!-- Isometric weighted cube face (40x40, mapped onto the three visible faces of the empty state's cube by a MatrixTransform each). -->
    <ControlTemplate x:Key="LocalTestbedCubeFaceTemplate" TargetType="Control">
        <Canvas Width="40" Height="40" IsHitTestVisible="False">
{face_art}
        </Canvas>
    </ControlTemplate>

    <!-- Empty game page, no tile card: cleanroom panel seams fading out across the page, a solid Portal Cyan portal above and a solid orange portal
         below, each with a still mottled surface and light breathing outside its rim. A shaded isometric test cube and a three-quarter portal device
         take turns falling straight from one to the other with no wait: already moving as they leave the top mouth, faster and faster, then braking
         into the bottom one. They only move (no squash, spin, trails or sparks); each portal's light lifts once as they pass. Items are clipped at
         both portals' middle lines under a still spill of light. Loops run only while visible. -->
    <ControlTemplate x:Key="EmptyGameTemplate" TargetType="Control">
        <StackPanel HorizontalAlignment="Center" VerticalAlignment="Center" Margin="28" IsHitTestVisible="False" SnapsToDevicePixels="True">
            <Grid Width="{W}" Height="{H}" HorizontalAlignment="Center">
                <Control Template="{{DynamicResource LocalPanelGridTemplate}}" Foreground="{{DynamicResource NormalBorderBrush}}" Opacity="0.4"
                         Focusable="False" IsHitTestVisible="False">
                    <Control.OpacityMask>
                        <RadialGradientBrush><GradientStop Color="#FFFFFFFF" Offset="0.2" /><GradientStop Color="#00FFFFFF" Offset="1" /></RadialGradientBrush>
                    </Control.OpacityMask>
                </Control>
                <!-- Light outside the rims -->
                <Canvas Width="{W}" Height="{H}">
{aura('EmptyTop', TY, CYAN)}
{aura('EmptyBottom', BY, ORANGE)}
                </Canvas>
                <!-- Solid portal ovals with a still surface texture -->
                <Canvas Width="{W}" Height="{H}">
{disc(TY, CYAN)}
{disc(BY, ORANGE)}
                </Canvas>
                <!-- Falling objects, visible only between the two portals' middle lines -->
                <Canvas Width="{W}" Height="{H}">
                    <Canvas.Clip><PathGeometry Figures="{clip}" /></Canvas.Clip>
                    <!-- Weighted test cube, isometric -->
{item('EmptyCube', 60, CUBE_H, cube_art)}
                    <!-- Portal device, three-quarter view -->
{item('EmptyGun', 102, GUN_H, gun_art)}
                </Canvas>
                <!-- Spill of light over both mouths, then the bottom near rim in front of everything -->
                <Canvas Width="{W}" Height="{H}">
{lip(TY - 3, CYAN)}
{lip(BY + 4, ORANGE)}
                    {front_rim}
                </Canvas>
            </Grid>
            <TextBlock Text="{{DynamicResource LOCErrorNoGameSelected}}"
                       FontFamily="{{DynamicResource HeadingFontFamily}}" FontSize="{{DynamicResource FontSizeLarger}}"
                       Foreground="{{DynamicResource HeadingForegroundBrush}}"
                       Margin="0,-14,0,0" HorizontalAlignment="Center" TextAlignment="Center" TextWrapping="Wrap" />
        </StackPanel>
        <ControlTemplate.Triggers>
            <Trigger Property="IsVisible" Value="True">
                <Trigger.EnterActions>
                    <BeginStoryboard x:Name="EmptyBoardIdle">
                        <Storyboard>
{story}
                        </Storyboard>
                    </BeginStoryboard>
                </Trigger.EnterActions>
                <Trigger.ExitActions>
                    <RemoveStoryboard BeginStoryboardName="EmptyBoardIdle" />
                </Trigger.ExitActions>
            </Trigger>
        </ControlTemplate.Triggers>
    </ControlTemplate>

'''
s = s[:start] + block + s[end:]
if crlf:
    s = s.replace('\n', '\r\n')
open(p, 'wb').write((b'\xef\xbb\xbf' if bom else b'') + s.encode('utf-8'))
print('empty state written; cube lands at', round(LAND, 2))
