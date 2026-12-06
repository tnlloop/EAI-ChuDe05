# Tắt các tiến trình đang lắng nghe ở cổng của 3 ứng dụng (chỉ đúng các cổng này, không đụng tiến trình khác).
$ports = 3002, 3003, 3004, 5002, 5003, 5004
foreach ($p in $ports) {
  $conns = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue
  foreach ($c in $conns) {
    Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
    Write-Host "Đã tắt tiến trình $($c.OwningProcess) ở cổng $p"
  }
}
