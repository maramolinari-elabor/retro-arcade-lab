# Piccolo server locale (solo 127.0.0.1) per provare i giochi nel browser integrato.
# Uso: powershell -ExecutionPolicy Bypass -File tools\server.ps1 [porta]
param([int]$Porta = 8642)
$radice = Split-Path -Parent $PSScriptRoot
$tipi = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css'; '.png'='image/png'; '.json'='application/json'; '.svg'='image/svg+xml' }
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://127.0.0.1:$Porta/")
$l.Start()
Write-Host "Sala giochi su http://127.0.0.1:$Porta/"
while ($l.IsListening) {
  $c = $l.GetContext()
  try {
    $rel = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath.TrimStart('/'))
    if ($rel -eq '' -or $rel.EndsWith('/')) { $rel += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $radice $rel))
    if ($file.StartsWith($radice) -and (Test-Path $file -PathType Leaf)) {
      $b = [IO.File]::ReadAllBytes($file)
      $ext = [IO.Path]::GetExtension($file).ToLower()
      $c.Response.ContentType = $(if ($tipi[$ext]) { $tipi[$ext] } else { 'application/octet-stream' })
      $c.Response.OutputStream.Write($b, 0, $b.Length)
    } else { $c.Response.StatusCode = 404 }
  } catch { $c.Response.StatusCode = 500 }
  $c.Response.Close()
}
