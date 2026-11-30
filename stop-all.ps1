# LOCAL DEV: stops everything start-all.ps1 started (backend services, gateway, frontend).
# Docker containers (tomato-mongo, tomato-rabbitmq) are left running.
#
# Usage (from the project root, in PowerShell):
#   powershell -ExecutionPolicy Bypass -File .\stop-all.ps1

$all = Get-CimInstance Win32_Process
$root = [regex]::Escape($PSScriptRoot)

# The "npm run dev" processes for this project (tsx watch for the backend, vite for the frontend).
$targets = $all | Where-Object {
  $_.Name -eq 'node.exe' -and $_.CommandLine -match "$root\\(backend|frontend|services)\\" -and
  ($_.CommandLine -match 'concurrently|tsx|vite')
}

$kill = New-Object System.Collections.Generic.HashSet[int]
function Add-Tree([int]$id) {
  if ($kill.Add($id)) { $all | Where-Object { $_.ParentProcessId -eq $id } | ForEach-Object { Add-Tree $_.ProcessId } }
}
foreach ($t in $targets) {
  Add-Tree $t.ProcessId
  $parent = $all | Where-Object { $_.ProcessId -eq $t.ParentProcessId -and $_.CommandLine -match 'npm-cli\.js.*run dev' }
  if ($parent) { [void]$kill.Add($parent.ProcessId) }
}

if ($kill.Count -eq 0) { Write-Host "Nothing to stop." -ForegroundColor Yellow; exit 0 }

foreach ($id in $kill) { Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }
Write-Host "Stopped $($kill.Count) processes. You can close the tomato-* windows." -ForegroundColor Green
