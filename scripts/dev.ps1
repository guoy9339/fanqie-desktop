$ErrorActionPreference='Stop'
& "$PSScriptRoot\build.ps1" -Mode Dev
$dev=Join-Path (Split-Path -Parent $PSScriptRoot) 'build\Dev'
Start-Process -FilePath "$dev\番茄清单.exe" -WorkingDirectory $dev -WindowStyle Normal
