
$ports = @(3001, 3002, 3003, 3004, 3005, 5001, 5002, 5003, 5004)

Write-Host "========================================"
Write-Host "EAI SYSTEM - STOP ALL"
Write-Host "========================================"

$connections = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.LocalPort -in $ports } |
    Select-Object LocalPort, OwningProcess -Unique

$connections | Format-Table

$answer = Read-Host "Stop EAI Node.js services on these ports? (Y/N)"

if ($answer -ne "Y") {
    Write-Host "Cancelled."
    return
}

foreach ($port in $ports) {
    $listeners = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue

    if ($listeners) {
        $processIds = $listeners.OwningProcess | Select-Object -Unique

        foreach ($processId in $processIds) {
            $process = Get-Process -Id $processId -ErrorAction SilentlyContinue

            if ($process -and $process.ProcessName -eq "node") {
                Stop-Process -Id $processId -ErrorAction Stop
                Write-Host "Stopped port $port - PID $processId" -ForegroundColor Green
            } else {
                Write-Host "Skipped port $port - Not a Node.js process" -ForegroundColor Yellow
            }
        }
    } else {
        Write-Host "Port $port is not running"
    }
}

Write-Host "========================================"
Write-Host "Stop operation completed."
Write-Host "========================================"
