param([string]$NodePath = '')
$ErrorActionPreference = 'Stop'
if (-not $NodePath) { $NodePath = (Get-Command node.exe -ErrorAction Stop).Source }
$previewUrl = 'http://127.0.0.1:43128/'
try {
  $response = Invoke-WebRequest -Uri $previewUrl -TimeoutSec 2
  if ($response.Content -match '<title>Hadron animation preview</title>') { Write-Output $previewUrl; exit 0 }
  throw 'Another application is using the animation preview port.'
} catch {
  if ($_.Exception.Message -match 'Another application') { throw }
}
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'dist\index.html'))) { throw 'Run Setup-Animation.ps1 first.' }
$dataRoot = if ($env:HADRON_ANIMATION_DATA) { $env:HADRON_ANIMATION_DATA } else { 'D:\Hadron-Video' }
$logs = Join-Path $dataRoot 'runtime\setup-logs'
New-Item -ItemType Directory -Path $logs -Force | Out-Null
$oldTemp = $env:TEMP; $oldTmp = $env:TMP
try {
  $env:TEMP = Join-Path $dataRoot 'temp'; $env:TMP = $env:TEMP
  $previewProcess = Start-Process -FilePath $NodePath -ArgumentList 'server.mjs' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'animation-preview.log') -RedirectStandardError (Join-Path $logs 'animation-preview-error.log') -PassThru
  $previewProcess.Id | Set-Content -LiteralPath (Join-Path $logs 'animation-preview.pid')
} finally { $env:TEMP = $oldTemp; $env:TMP = $oldTmp }
Write-Output $previewUrl
