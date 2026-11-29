param([string]$BasePython='C:\Python312\python.exe')
$ErrorActionPreference='Stop'
$videoRoot='D:\Hadron-Video'
$revision='97fe5dbe06ac1f337ece08935b1076a35eefeeb9'
$sourceDirectory=$PSScriptRoot
if((Get-Volume -DriveLetter D).HealthStatus -ne 'Healthy'){throw 'The D: drive must be healthy before installing the optional video prototype.'}
if(-not (Test-Path -LiteralPath $BasePython)){throw 'Pass the path to an existing Python 3.12 interpreter using -BasePython.'}
$pythonVersion=& $BasePython -c 'import sys; print(str(sys.version_info.major)+"."+str(sys.version_info.minor))'
if($LASTEXITCODE -ne 0 -or $pythonVersion -ne '3.12'){throw 'The optional video runtime requires a separate Python 3.12 interpreter.'}
$modelReceipt=Join-Path $videoRoot 'runtime\setup-logs\model-download-status.json'
if(-not (Test-Path -LiteralPath $modelReceipt) -and (Get-Volume -DriveLetter D).SizeRemaining -lt 70GB){throw 'Allow at least 70 GB of free space on D: for the initial runtime and models.'}
foreach($name in @('models','runtime','cache','projects','outputs','temp','runtime\setup-logs')){
 New-Item -ItemType Directory -Path (Join-Path $videoRoot $name) -Force | Out-Null
}
$runtime=Join-Path $videoRoot 'runtime'
$env:TEMP=Join-Path $videoRoot 'temp';$env:TMP=$env:TEMP
$env:PIP_CACHE_DIR=Join-Path $videoRoot 'cache\pip'
$files=@('Install-Video-Runtime.ps1','Download-Video-Models.py','Run-Video-Job.py','Decode-Video-Job.py','Supervise-Video-Test.py','low_memory_models.py','video_outputs.py','video_state.py','video_lock.py','Generate-Scene-Image.py','Create-Test-Scene.py','Test-Atomic-Progress.py')
foreach($name in $files){
 $source=Join-Path $sourceDirectory $name;$destination=Join-Path $runtime $name
 if([IO.Path]::GetFullPath($source) -ne [IO.Path]::GetFullPath($destination)){
  if(Test-Path -LiteralPath $destination){
   if((Get-FileHash -LiteralPath $source).Hash -ne (Get-FileHash -LiteralPath $destination).Hash){
    $backup=Join-Path $runtime ('script-backups\'+(Get-Date -Format 'yyyyMMdd-HHmmss'))
    New-Item -ItemType Directory -Path $backup -Force | Out-Null
    Copy-Item -LiteralPath $destination -Destination (Join-Path $backup $name)
   }
  }
  Copy-Item -LiteralPath $source -Destination $destination -Force
 }
}
foreach($name in @('model-download-manifest.json','initial-image-model-manifest.json')){
 $source=Join-Path $sourceDirectory $name
 if(-not (Test-Path -LiteralPath $source)){$source=Join-Path $runtime ('setup-logs\'+$name)}
 $destination=Join-Path $runtime ('setup-logs\'+$name)
 if([IO.Path]::GetFullPath($source) -ne [IO.Path]::GetFullPath($destination)){
  Copy-Item -LiteralPath $source -Destination $destination -Force
 }
}
$checkout=Join-Path $runtime 'FramePack'
if(-not (Test-Path -LiteralPath $checkout)){
 git clone --depth 1 https://github.com/lllyasviel/FramePack.git $checkout
 if($LASTEXITCODE -ne 0){throw 'The upstream video source download failed.'}
}
if(git -C $checkout status --porcelain --untracked-files=no){throw 'The upstream FramePack checkout has local changes. Preserve them before updating.'}
$head=git -C $checkout rev-parse HEAD
if($head -ne $revision){
 git -C $checkout fetch --depth 1 origin $revision
 if($LASTEXITCODE -ne 0){throw 'The pinned upstream revision could not be downloaded.'}
 git -C $checkout checkout --detach $revision
 if($LASTEXITCODE -ne 0){throw 'The upstream revision could not be selected.'}
}
$python=Join-Path $runtime 'framepack-venv\Scripts\python.exe'
if(-not (Test-Path -LiteralPath $python)){
 & $BasePython -m venv (Join-Path $runtime 'framepack-venv')
 if($LASTEXITCODE -ne 0){throw 'The separate video environment could not be created.'}
}
& (Join-Path $runtime 'Install-Video-Runtime.ps1')
$installed=Get-Content -LiteralPath (Join-Path $runtime 'setup-logs\install-status.json') -Raw | ConvertFrom-Json
if(-not $installed.success){throw 'Runtime setup failed; see runtime\setup-logs.'}
& $python (Join-Path $runtime 'Download-Video-Models.py')
if($LASTEXITCODE -ne 0){throw 'The video model download did not verify.'}
& $python (Join-Path $runtime 'Download-Video-Models.py') --manifest initial-image-model-manifest.json --status initial-image-model-status.json
if($LASTEXITCODE -ne 0){throw 'The starting-image model download did not verify.'}
Write-Output 'The optional local video prototype is installed. It is separate from the Hadron desktop chat interface.'
