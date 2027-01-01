# Builds the downloads into dist\ :
#   DAWN-KEEP.html         the whole game in one file, for any computer with a browser
#   DAWN-KEEP.exe          the same game as a Windows program
#   DAWN-KEEP-Windows.zip  the program, zipped
# Needs only Windows: it uses the C# compiler that comes with .NET Framework 4.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent; $dist = Join-Path $root 'dist'
$utf8 = New-Object Text.UTF8Encoding $false
New-Item -ItemType Directory -Force $dist | Out-Null

# one page with every script and the icon inside it
$html = [IO.File]::ReadAllText("$root\index.html")
foreach ($m in [regex]::Matches($html, '<script src="([\w.-]+\.js)"></script>')) {
  $js = [IO.File]::ReadAllText((Join-Path $root $m.Groups[1].Value))
  if ($js -match '</script') { throw "$($m.Groups[1].Value) contains a closing script tag" }
  $html = $html.Replace($m.Value, "<script>`n$js`n</script>")
}
$icon = [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PSScriptRoot\icon.png"))
$html = $html.Replace('</title>', "</title>`n<link rel=`"icon`" href=`"data:image/png;base64,$icon`">")
[IO.File]::WriteAllText("$dist\DAWN-KEEP.html", $html, $utf8)

# icon.png to icon.ico in the usual sizes
Add-Type -AssemblyName System.Drawing
$src = [Drawing.Image]::FromFile("$PSScriptRoot\icon.png")
$pngs = foreach ($s in 16, 32, 48, 256) {
  $b = New-Object Drawing.Bitmap $s, $s; $g = [Drawing.Graphics]::FromImage($b)
  $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'; $g.DrawImage($src, 0, 0, $s, $s); $g.Dispose()
  $ms = New-Object IO.MemoryStream; $b.Save($ms, [Drawing.Imaging.ImageFormat]::Png); $b.Dispose()
  [pscustomobject]@{ Size = $s; Data = $ms.ToArray() }
}
$src.Dispose()
$ico = New-Object IO.MemoryStream; $w = New-Object IO.BinaryWriter $ico
$w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]$pngs.Count); $at = 6 + 16 * $pngs.Count
foreach ($p in $pngs) {
  $w.Write([byte]($p.Size % 256)); $w.Write([byte]($p.Size % 256)); $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]32)
  $w.Write([uint32]$p.Data.Length); $w.Write([uint32]$at); $at += $p.Data.Length
}
foreach ($p in $pngs) { $w.Write([byte[]]$p.Data) }
$icoFile = Join-Path $env:TEMP 'dawnkeep-icon.ico'; [IO.File]::WriteAllBytes($icoFile, $ico.ToArray())

$csc = "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $csc /nologo /target:winexe /optimize+ "/out:$dist\DAWN-KEEP.exe" "/win32icon:$icoFile" "/resource:$dist\DAWN-KEEP.html,Dawnkeep.html" /reference:System.Windows.Forms.dll "$PSScriptRoot\launcher.cs"
if ($LASTEXITCODE) { throw 'The program did not compile' }
Remove-Item $icoFile
Compress-Archive -Path "$dist\DAWN-KEEP.exe" -DestinationPath "$dist\DAWN-KEEP-Windows.zip" -Force
Get-ChildItem $dist | Select-Object Name, @{ n = 'KB'; e = { [math]::Round($_.Length / 1KB) } }
