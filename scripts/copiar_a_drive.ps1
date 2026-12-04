# Copia el codigo (sin dependencias ni secretos) a la carpeta del proyecto en Drive.
$ErrorActionPreference = 'Stop'
$origen = Split-Path $PSScriptRoot -Parent
$config = Join-Path $PSScriptRoot 'ruta_drive.local.txt'
if (-not (Test-Path -LiteralPath $config)) { throw "Falta $config con la ruta de la carpeta del proyecto en Drive" }
$proyecto = (Get-Content -LiteralPath $config -TotalCount 1 -Encoding UTF8).Trim()
$destino = Join-Path $proyecto '03 - Arquitectura y Prototipo\codigo'
robocopy $origen $destino /MIR /XD node_modules .venv .expo dist .git qr __pycache__ .pytest_cache .agentes /XF .env .env.local desktop.ini ruta_drive.local.txt /NFL /NDL /NJH /NP
if ($LASTEXITCODE -ge 8) { throw "robocopy fallo ($LASTEXITCODE)" }
Write-Host "Copia actualizada en $destino"
exit 0
