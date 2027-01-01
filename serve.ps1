# Local test server for Dawnkeep: http://localhost:8771/ (to just play, open index.html)
$root = $PSScriptRoot
$mime = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'application/javascript; charset=utf-8' }
$l = New-Object Net.HttpListener
$l.Prefixes.Add('http://localhost:8771/')
$l.Start()
Write-Host 'Serving on http://localhost:8771/'
while ($l.IsListening) {
  $ctx = $l.GetContext(); $res = $ctx.Response
  try {
    $name = [IO.Path]::GetFileName($ctx.Request.Url.AbsolutePath); if (-not $name) { $name = 'index.html' }
    $full = Join-Path $root $name; $type = $mime[[IO.Path]::GetExtension($full).ToLower()]
    if ($type -and (Test-Path $full -PathType Leaf)) {
      $bytes = [IO.File]::ReadAllBytes($full); $res.ContentType = $type
      $res.Headers.Add('Cache-Control', 'no-store'); $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $res.StatusCode = 404 }
  } catch {} finally { try { $res.Close() } catch {} }
}
