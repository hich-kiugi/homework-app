Add-Type -AssemblyName System.Drawing

function New-HomeworkIcon {
    param([string]$OutPath, [int]$Size, [bool]$Maskable = $false)

    $bmp = New-Object System.Drawing.Bitmap $Size, $Size
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

    $bgColor = [System.Drawing.Color]::FromArgb(0xff, 0x1a, 0x1a, 0x1a)
    $brush = New-Object System.Drawing.SolidBrush($bgColor)

    if ($Maskable) {
        # 전체 채움 — 마스크 안전 영역 (중앙 80%)에 콘텐츠 배치
        $g.Clear($bgColor)
        $insetFraction = 0.30
    } else {
        # 둥근 사각형 배경
        $g.Clear([System.Drawing.Color]::Transparent)
        $r = [int]($Size * 0.18)
        $path = New-Object System.Drawing.Drawing2D.GraphicsPath
        $path.AddArc(0, 0, $r * 2, $r * 2, 180, 90)
        $path.AddArc($Size - $r * 2, 0, $r * 2, $r * 2, 270, 90)
        $path.AddArc($Size - $r * 2, $Size - $r * 2, $r * 2, $r * 2, 0, 90)
        $path.AddArc(0, $Size - $r * 2, $r * 2, $r * 2, 90, 90)
        $path.CloseFigure()
        $g.FillPath($brush, $path)
        $path.Dispose()
        $insetFraction = 0.22
    }

    # 흰색 노트 라인 3개
    $strokeWidth = $Size * 0.085
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, $strokeWidth)
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

    $inset = $Size * $insetFraction
    $left = $inset
    $right = $Size - $inset

    $contentTop = $Size * 0.34
    $contentBottom = $Size * 0.66
    $gap = ($contentBottom - $contentTop) / 2

    # 3줄 — 점점 짧아짐
    $g.DrawLine($pen, [single]$left, [single]$contentTop, [single]$right, [single]$contentTop)
    $g.DrawLine($pen, [single]$left, [single]($contentTop + $gap), [single]($right - $Size * 0.12), [single]($contentTop + $gap))
    $g.DrawLine($pen, [single]$left, [single]$contentBottom, [single]($right - $Size * 0.26), [single]$contentBottom)

    $pen.Dispose()
    $brush.Dispose()
    $g.Dispose()
    $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()

    Write-Host "Wrote $OutPath ($Size x $Size$(if ($Maskable) { ' maskable' } else { '' }))"
}

$root = Split-Path -Parent $PSScriptRoot
$static = Join-Path $root "static"

New-HomeworkIcon -OutPath (Join-Path $static "icon-192.png") -Size 192 -Maskable $false
New-HomeworkIcon -OutPath (Join-Path $static "icon-512.png") -Size 512 -Maskable $false
New-HomeworkIcon -OutPath (Join-Path $static "icon-maskable.png") -Size 512 -Maskable $true
