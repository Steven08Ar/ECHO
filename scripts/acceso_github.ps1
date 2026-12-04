# Crea en la carpeta del proyecto un acceso directo al repositorio de GitHub.
param([Parameter(Mandatory)][ValidatePattern('^https://github\.com/')][string]$Url)
$ErrorActionPreference = 'Stop'
$config = Join-Path $PSScriptRoot 'ruta_drive.local.txt'
if (-not (Test-Path -LiteralPath $config)) { throw "Falta $config con la ruta de la carpeta del proyecto en Drive" }
$proyecto = (Get-Content -LiteralPath $config -TotalCount 1 -Encoding UTF8).Trim()
Set-Content -LiteralPath (Join-Path $proyecto 'Repositorio GitHub.url') -Value "[InternetShortcut]`r`nURL=$Url" -Encoding ascii
Write-Host 'Acceso directo creado'
