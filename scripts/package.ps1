[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
& "$PSScriptRoot\build.ps1" -Mode Release
Add-Type -AssemblyName System.IO.Compression.FileSystem
$release=Join-Path $root 'build\Release'
$list=Get-Content -LiteralPath "$root\build\Release.files.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$dist=Join-Path $root 'dist'
[IO.Directory]::CreateDirectory($dist) | Out-Null
$zipPath=Join-Path $dist ('Fanqie-Windows-x64-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.zip')
$zip=[IO.Compression.ZipFile]::Open($zipPath,'Create')
try {
    foreach($entry in $list){
        $file=Join-Path $release $entry.path
        if((Get-FileHash -LiteralPath $file).Hash -ne $entry.sha256){throw "文件已变动 $file"}
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file,('番茄清单/'+$entry.path.Replace('\','/'))) | Out-Null
    }
}finally{$zip.Dispose()}
$check=[IO.Compression.ZipFile]::OpenRead($zipPath)
try {
    if($check.Entries.Count -ne $list.Count){throw '文件总数不一致'}
    foreach($entry in $list){
        $stream=$check.GetEntry('番茄清单/'+$entry.path.Replace('\','/')).Open()
        try{if((Get-FileHash -InputStream $stream).Hash -ne $entry.sha256){throw $entry.path}}finally{$stream.Dispose()}
    }
}finally{$check.Dispose()}
Write-Host "本地压缩包已校验 $zipPath"
