
$root = $PSScriptRoot

$services = @(
    @{ Name = "LMS Backend"; Path = "LMS\backend"; Port = 3002; Cmd = "npm start" },
    @{ Name = "Finance Backend"; Path = "Finance\backend"; Port = 3003; Cmd = "npm start" },
    @{ Name = "Notification Backend"; Path = "Notification\backend"; Port = 3004; Cmd = "npm start" },
    @{ Name = "Integration Hub"; Path = "hub"; Port = 3005; Cmd = "npm start" },
    @{ Name = "Academic Backend"; Path = "academic"; Port = 3001; Cmd = "npm start" },
    @{ Name = "Academic Frontend"; Path = "academic\frontend"; Port = 5001; Cmd = "npm run dev -- --port 5001 --strictPort" },
    @{ Name = "LMS Frontend"; Path = "LMS\frontend"; Port = 5002; Cmd = "npm run dev -- --port 5002 --strictPort" },
    @{ Name = "Finance Frontend"; Path = "Finance\frontend"; Port = 5003; Cmd = "npm run dev -- --port 5003 --strictPort" },
    @{ Name = "Notification Frontend"; Path = "Notification\frontend"; Port = 5004; Cmd = "npm run dev -- --port 5004 --strictPort" }
)

# Install Point-to-Point dependencies
Push-Location (Join-Path $root "point-to-point")

if (-not (Test-Path "node_modules")) {
    npm install
    if ($LASTEXITCODE -ne 0) {
        Pop-Location
        throw "Point-to-Point installation failed"
    }
}

Pop-Location

# Start all services
foreach ($service in $services) {

    $dir = Join-Path $root $service.Path
    $title = $service.Name
    $run = $service.Cmd

    if (Get-NetTCPConnection -LocalPort $service.Port -State Listen -ErrorAction SilentlyContinue) {
        Write-Host "Skip $title - port already in use"
        continue
    }

    $cmd = @"
Set-Location '$dir'
`$Host.UI.RawUI.WindowTitle = '$title'

if (-not (Test-Path '.env') -and (Test-Path '.env.example')) {
    Copy-Item '.env.example' '.env'
}

if (-not (Test-Path 'node_modules')) {
    npm install
    if (`$LASTEXITCODE -ne 0) {
        throw 'Installation failed'
    }
}

$run
"@

    $encoded = [Convert]::ToBase64String(
        [Text.Encoding]::Unicode.GetBytes($cmd)
    )

    Start-Process powershell -ArgumentList "-NoExit", "-EncodedCommand", $encoded
}

Write-Host "========================================"
Write-Host "EAI SYSTEM - START ALL"
Write-Host "========================================"
Write-Host "Academic:     http://localhost:5001"
Write-Host "LMS:          http://localhost:5002"
Write-Host "Finance:      http://localhost:5003"
Write-Host "Notification: http://localhost:5004"
Write-Host "Hub Health:   http://localhost:3005/health"
Write-Host "========================================"
