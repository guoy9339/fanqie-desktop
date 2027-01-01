[CmdletBinding()]
param([switch]$Apply,[switch]$Sandbox)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
& "$PSScriptRoot\build.ps1" -Mode Release
$release=Join-Path $root 'build\Release'
$list=Get-Content -LiteralPath "$root\build\Release.files.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$base=if($Sandbox){Join-Path $root 'build\install-test'}else{Join-Path $HOME 'AppData\Local\Programs'}
$target=Join-Path $base 'FanqieDesktop'
if(!$Apply){Write-Host "预演完成，未安装。目标 $target，保留已有 firebase-config.js 和用户数据。";return}
function Assert-Closed {
    if(!$Sandbox -and (Get-Process -Name '番茄清单' -ErrorAction SilentlyContinue)){throw '请先退出番茄清单。'}
}
Assert-Closed
[IO.Directory]::CreateDirectory($base) | Out-Null
$base=(Resolve-Path -LiteralPath $base).Path
$token=[guid]::NewGuid().ToString('N')
$stage=Join-Path $base "FanqieDesktop-stage-$token"
$backup=Join-Path $base ("FanqieDesktop-backup-"+(Get-Date -Format 'yyyyMMdd-HHmmss')+"-"+$token.Substring(0,6))
$exists=Test-Path -LiteralPath $target
if($exists){
    if(!(Test-Path -LiteralPath "$target\番茄清单.exe") -or !(Test-Path -LiteralPath "$target\应用\web\index.html")){throw '目标不是已知安装目录。'}
    if(((Get-Item -LiteralPath $target).Attributes -band [IO.FileAttributes]::ReparsePoint) -or
       (Get-ChildItem -LiteralPath $target -Force -Recurse -Attributes ReparsePoint)){throw '安装目录内有重解析点，请核对。'}
    Copy-Item -LiteralPath $target -Destination $stage -Recurse -Force
}else{[IO.Directory]::CreateDirectory($stage) | Out-Null}
foreach($entry in $list){
    $dest=Join-Path $stage $entry.path
    if($entry.path -eq '应用\web\firebase-config.js' -and (Test-Path -LiteralPath $dest)){
        if((Get-FileHash -LiteralPath $dest).Hash -ne (Get-FileHash -LiteralPath "$target\应用\web\firebase-config.js").Hash){throw '本机配置校验失败'}
        continue
    }
    [IO.Directory]::CreateDirectory((Split-Path -Parent $dest)) | Out-Null
    Copy-Item -LiteralPath (Join-Path $release $entry.path) -Destination $dest -Force
    if((Get-FileHash -LiteralPath $dest).Hash -ne $entry.sha256){throw "校验失败 $dest"}
}
function Assert-ProgramPath([string]$path){
    $resolved=(Resolve-Path -LiteralPath $path).Path
    if((Split-Path -Parent $resolved) -ne $base -or (Split-Path -Leaf $resolved) -notmatch '^FanqieDesktop(-stage-[0-9a-f]+|-backup-[0-9-]+[0-9a-f]+)?$'){throw '非预期的程序目录'}
}
Assert-ProgramPath $stage
Assert-Closed
if($exists){
    Assert-ProgramPath $target
    Move-Item -LiteralPath $target -Destination $backup
    Write-Host "旧程序备份 $backup"
}
try {
    Move-Item -LiteralPath $stage -Destination $target
}catch{
    if($exists -and !(Test-Path -LiteralPath $target)){
        Assert-ProgramPath $backup
        Move-Item -LiteralPath $backup -Destination $target
    }
    throw
}
Write-Host "已安装到 $target"
