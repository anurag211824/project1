# LOCAL DEV: starts Docker infra + every backend service + the API gateway + the frontend,
# each in its own window. Anything already listening on its port is skipped, so it's
# safe to run again. (For the all-in-Docker setup use: docker compose up -d --build)
#
# Usage (from the project root, in PowerShell):
#   powershell -ExecutionPolicy Bypass -File .\start-all.ps1

$root = $PSScriptRoot

if (-not (Test-Path "$root\backend\services")) {
  Write-Host "backend\services not found. Move the old 'services' folder first (see LOCAL_SETUP.md)." -ForegroundColor Red
  exit 1
}

Write-Host "Starting Docker containers (MongoDB, RabbitMQ)..." -ForegroundColor Cyan
docker start tomato-mongo tomato-rabbitmq | Out-Null
Start-Sleep -Seconds 3

# Order matters: realtime first, RabbitMQ consumers after the broker, gateway after the services.
$apps = @(
  @{ Name = "realtime";   Dir = "backend\services\realtime";   Port = 5004 },
  @{ Name = "auth";       Dir = "backend\services\auth";       Port = 5000 },
  @{ Name = "restaurant"; Dir = "backend\services\restaurant"; Port = 5001 },
  @{ Name = "utils";      Dir = "backend\services\utils";      Port = 5002 },
  @{ Name = "rider";      Dir = "backend\services\rider";      Port = 5005 },
  @{ Name = "admin";      Dir = "backend\services\admin";      Port = 5006 },
  @{ Name = "gateway";    Dir = "backend\gateway";             Port = 8000 },
  @{ Name = "frontend";   Dir = "frontend";                    Port = 5173 }
)

$logDir = Join-Path $root "logs"
New-Item -ItemType Directory -Force $logDir | Out-Null

foreach ($app in $apps) {
  $inUse = Get-NetTCPConnection -LocalPort $app.Port -State Listen -ErrorAction SilentlyContinue
  if ($inUse) {
    Write-Host ("  {0,-11} already running on port {1}, skipped" -f $app.Name, $app.Port) -ForegroundColor Yellow
    continue
  }
  $dir = Join-Path $root $app.Dir
  $title = "tomato-$($app.Name)"
  $log = Join-Path $logDir "$($app.Name).log"
  # Output goes to the window AND to logs\<name>.log (UTF-8), so errors can be read later.
  $cmd = "`$host.UI.RawUI.WindowTitle='$title'; cd '$dir'; `$env:FORCE_COLOR='0'; " +
         "cmd /c 'npm run dev 2>&1' | ForEach-Object { `$_; Add-Content -Path '$log' -Value `$_ -Encoding utf8 }"
  Set-Content -Path $log -Value "=== $title started $(Get-Date -Format s) ===" -Encoding utf8
  Start-Process powershell -ArgumentList "-NoExit", "-Command", $cmd
  Write-Host ("  {0,-11} starting on port {1}" -f $app.Name, $app.Port) -ForegroundColor Green
  Start-Sleep -Seconds 2
}

Write-Host ""
Write-Host "Done. Keep the windows open (Ctrl+C or closing a window stops that service)." -ForegroundColor Cyan
Write-Host "App:     http://localhost:5173"
Write-Host "Gateway: http://localhost:8000/health"
Write-Host "Logs:    $logDir\<name>.log"
