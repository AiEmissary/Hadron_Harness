param([string]$RuntimeRoot = 'D:\Hadron-Video\runtime\animation', [string]$NodePath = '')
$ErrorActionPreference = 'Stop'
if (-not $NodePath) { $NodePath = (Get-Command node.exe -ErrorAction Stop).Source }
$npmCli = Join-Path (Split-Path $NodePath) 'node_modules\npm\bin\npm-cli.js'
if (-not (Test-Path -LiteralPath $npmCli)) { throw 'Node.js with npm is required. Supply -NodePath if it is not on PATH.' }
$runtimePath = [IO.Path]::GetFullPath($RuntimeRoot)
if ($runtimePath -eq [IO.Path]::GetPathRoot($runtimePath)) { throw 'Choose a dedicated runtime directory, not a drive root.' }
New-Item -ItemType Directory -Path $runtimePath -Force | Out-Null
if ([IO.Path]::GetFullPath($PSScriptRoot) -ne $runtimePath) {
  foreach ($name in @('package.json','package-lock.json','index.html','embed.html','vite.config.mjs','server.mjs','bridge-server.mjs','render.mjs','check.mjs','README.md','THIRD_PARTY_NOTICES.md','Start-Animation-Preview.ps1','lib','src','scripts','examples','test','skills')) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $runtimePath -Recurse -Force
  }
}
$dataRoot = if ($env:HADRON_ANIMATION_DATA) { $env:HADRON_ANIMATION_DATA } else { 'D:\Hadron-Video' }
$tempRoot = Join-Path $dataRoot 'temp'
New-Item -ItemType Directory -Path $tempRoot -Force | Out-Null
$oldTemp = $env:TEMP; $oldTmp = $env:TMP
try {
  $env:TEMP = $tempRoot; $env:TMP = $tempRoot
  Push-Location $runtimePath
  try {
    & $NodePath $npmCli ci ('--cache=' + (Join-Path $dataRoot 'cache\npm')) --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Animation dependency installation failed.' }
    & $NodePath 'node_modules\vite\bin\vite.js' build
    if ($LASTEXITCODE -ne 0) { throw 'Animation preview build failed.' }
    & $NodePath 'scripts\fetch-models.mjs'
    if ($LASTEXITCODE -ne 0) { throw 'Model download failed.' }
    & $NodePath 'scripts\create-fixtures.mjs'
    if ($LASTEXITCODE -ne 0) { throw 'Sample scene creation failed.' }
    & $NodePath --input-type=module -e "import {ensureBrowser} from '@remotion/renderer'; await ensureBrowser({logLevel:'warn'}); console.log('Local rendering browser ready');"
    if ($LASTEXITCODE -ne 0) { throw 'Local rendering browser setup failed.' }
  } finally { Pop-Location }
} finally { $env:TEMP = $oldTemp; $env:TMP = $oldTmp }
Write-Output ('Ready. Run ' + (Join-Path $runtimePath 'Start-Animation-Preview.ps1'))
