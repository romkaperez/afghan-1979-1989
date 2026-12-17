# Draws the game icon at one size: a dusk sky with the sun, two ridges of mountains and a helicopter in silhouette
param([int]$S, [string]$Out)
Add-Type -AssemblyName System.Drawing
$b = New-Object System.Drawing.Bitmap $S, $S
$g = [System.Drawing.Graphics]::FromImage($b)
$g.SmoothingMode = 'AntiAlias'; $g.Clear([System.Drawing.Color]::Transparent)
function P([double]$x, [double]$y) { New-Object System.Drawing.PointF ([float]($x * $S)), ([float]($y * $S)) }

# a rounded square to hold it all
$r = 0.18 * $S; $path = New-Object System.Drawing.Drawing2D.GraphicsPath
$path.AddArc(0, 0, $r, $r, 180, 90); $path.AddArc($S - $r - 1, 0, $r, $r, 270, 90)
$path.AddArc($S - $r - 1, $S - $r - 1, $r, $r, 0, 90); $path.AddArc(0, $S - $r - 1, $r, $r, 90, 90); $path.CloseFigure()
$g.SetClip($path)

# the sky: deep blue at the top to hot orange at the horizon
$sky = New-Object System.Drawing.Drawing2D.LinearGradientBrush (P 0 0), (P 0 0.75), ([System.Drawing.Color]::FromArgb(255, 38, 44, 72)), ([System.Drawing.Color]::FromArgb(255, 236, 140, 60))
$g.FillRectangle($sky, 0, 0, $S, $S)
# the sun low over the ridge
$sun = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 255, 214, 120))
$g.FillEllipse($sun, [float](0.52 * $S), [float](0.36 * $S), [float](0.3 * $S), [float](0.3 * $S))

# the far ridge, hazy, and the near one, dark
$far = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 150, 92, 58))
$g.FillPolygon($far, [System.Drawing.PointF[]]@((P 0 0.66), (P 0.16 0.5), (P 0.3 0.6), (P 0.46 0.44), (P 0.62 0.58), (P 0.78 0.48), (P 1 0.62), (P 1 1), (P 0 1)))
$near = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 70, 50, 36))
$g.FillPolygon($near, [System.Drawing.PointF[]]@((P 0 0.78), (P 0.2 0.64), (P 0.36 0.74), (P 0.56 0.62), (P 0.74 0.76), (P 0.9 0.68), (P 1 0.74), (P 1 1), (P 0 1)))

# the helicopter: body, tail boom, fin, skids and the rotor
$k = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 22, 20, 18))
$g.FillEllipse($k, [float](0.2 * $S), [float](0.24 * $S), [float](0.3 * $S), [float](0.13 * $S))
$g.FillPolygon($k, [System.Drawing.PointF[]]@((P 0.46 0.27), (P 0.8 0.29), (P 0.8 0.315), (P 0.46 0.34)))
$g.FillPolygon($k, [System.Drawing.PointF[]]@((P 0.76 0.3), (P 0.81 0.2), (P 0.84 0.2), (P 0.81 0.31)))
$pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 22, 20, 18)), ([float][Math]::Max(1, 0.02 * $S))
$g.DrawLine($pen, (P 0.1 0.2), (P 0.62 0.2)); $g.DrawLine($pen, (P 0.35 0.2), (P 0.35 0.245))
$g.DrawLine($pen, (P 0.24 0.41), (P 0.48 0.41)); $g.DrawLine($pen, (P 0.29 0.36), (P 0.28 0.41)); $g.DrawLine($pen, (P 0.42 0.36), (P 0.43 0.41))

$g.Dispose(); $b.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png); $b.Dispose()
