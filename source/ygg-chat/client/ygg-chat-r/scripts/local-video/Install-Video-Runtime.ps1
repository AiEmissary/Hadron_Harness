$ErrorActionPreference='Stop'
$videoRoot='D:\Hadron-Video'
$logRoot=Join-Path $videoRoot 'runtime\setup-logs'
New-Item -ItemType Directory -Path $logRoot -Force | Out-Null
$statusPath=Join-Path $logRoot 'install-status.json'
$status=[ordered]@{started=(Get-Date).ToString('o');stage='preflight';success=$false;root=$videoRoot}
function Save-InstallStatus { $status | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $statusPath -Encoding utf8 }
function Invoke-VideoPip([string]$Stage,[string]$LogName,[string[]]$PipArguments) {
 $status.stage=$Stage;Save-InstallStatus
 & $python -m pip @PipArguments --disable-pip-version-check --progress-bar off 2>&1 | Out-File -LiteralPath (Join-Path $logRoot $LogName) -Encoding utf8
 if($LASTEXITCODE -ne 0){throw "The $Stage step failed. See $LogName."}
}
try {
 if((Get-Volume -DriveLetter D).HealthStatus -ne 'Healthy'){throw 'D: is not healthy. Setup was stopped.'}
 $python=Join-Path $videoRoot 'runtime\framepack-venv\Scripts\python.exe'
 if(-not (Test-Path -LiteralPath $python)){throw 'The separate video Python environment is missing.'}
 $env:PIP_CACHE_DIR=Join-Path $videoRoot 'cache\pip'
 $env:TEMP=Join-Path $videoRoot 'temp';$env:TMP=$env:TEMP
 $env:HF_HOME=Join-Path $videoRoot 'models'
 $env:HF_HUB_DISABLE_TELEMETRY='1'
 $env:GRADIO_ANALYTICS_ENABLED='False'
 Invoke-VideoPip -Stage 'installing GPU runtime' -LogName 'torch-install.log' -PipArguments @('install','torch==2.6.0','torchvision==0.21.0','torchaudio==2.6.0','--index-url','https://download.pytorch.org/whl/cu118')
 Invoke-VideoPip -Stage 'installing video dependencies' -LogName 'dependencies-install.log' -PipArguments @('install','--only-binary=:all:','-r',(Join-Path $videoRoot 'runtime\FramePack\requirements.txt'),'safetensors==0.8.0','huggingface_hub==0.36.2')
 $status.stage='checking installed dependencies';Save-InstallStatus
 & $python -m pip check 2>&1 | Out-File -LiteralPath (Join-Path $logRoot 'pip-check.log') -Encoding utf8
 if($LASTEXITCODE -ne 0){throw 'The isolated video environment has dependency conflicts.'}
 $status.stage='runtime installed';$status.success=$true
}catch{$status.error=$_.Exception.Message}
finally{$status.finished=(Get-Date).ToString('o');Save-InstallStatus}
