# Chạy cả 3 ứng dụng (LMS, Finance, Notification), mỗi backend/frontend một cửa sổ PowerShell.
# Lần đầu sẽ tự chạy "npm install" nếu chưa có node_modules.
$root = $PSScriptRoot
$apps = @(
  @{ Name = 'LMS';          Backend = 3002; Frontend = 5002 },
  @{ Name = 'Finance';      Backend = 3003; Frontend = 5003 },
  @{ Name = 'Notification'; Backend = 3004; Frontend = 5004 }
)

foreach ($app in $apps) {
  foreach ($part in 'backend', 'frontend') {
    $dir = Join-Path $root "$($app.Name)\$part"
    $port = if ($part -eq 'backend') { $app.Backend } else { $app.Frontend }
    $title = "$($app.Name) $part :$port"
    $cmd = "`$Host.UI.RawUI.WindowTitle = '$title'; Set-Location '$dir'; " +
           "if (-not (Test-Path node_modules)) { npm install }; " +
           "if (-not (Test-Path .env) -and (Test-Path .env.example)) { Copy-Item .env.example .env }; " +
           "npm start"
    Start-Process powershell -ArgumentList '-NoExit', '-Command', $cmd
  }
}

Write-Host "Đã mở 6 cửa sổ. Giao diện: http://localhost:5002 (LMS), :5003 (Finance), :5004 (Notification)"
