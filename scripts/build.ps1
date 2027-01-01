[CmdletBinding()]
param([ValidateSet('Dev','Release')][string]$Mode='Dev')
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$src=Join-Path $root 'src'
$out=Join-Path $root ('build\'+$Mode)
$web=Join-Path $out '应用\web'
$csc=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if(!(Test-Path -LiteralPath $csc)){throw '需要 Windows x64 和 .NET Framework 4.8。'}
foreach($dir in @($web,"$web\room","$out\浏览器联动\扩展")){
    [System.IO.Directory]::CreateDirectory($dir) | Out-Null
}
# Explicit file list doubles as the package allowlist. Never recursively copy a profile.
$files=New-Object 'System.Collections.Generic.List[string]'
function Copy-Asset([string]$source,[string]$relative){
    Copy-Item -LiteralPath (Join-Path $src $source) -Destination (Join-Path $out $relative) -Force
    $files.Add($relative)
}
foreach($name in @('fanqie.ico','Firebase-LICENSE.txt','Sortable-LICENSE.txt','WebView2-LICENSE.txt','WebView2-NOTICE.txt',
                  'Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll')){
    Copy-Asset "runtime\$name" "应用\$name"
}
foreach($name in @('Sortable.min.js','firebase-app-compat.js','firebase-auth-compat.js','firebase-firestore-compat.js',
                  'icon-192.png','icon-512.png','icon-maskable.png','note.html','room.css','room.js','slip.css')){
    Copy-Asset "web\$name" "应用\web\$name"
}
foreach($name in @('LICENSE','ASSETS-LICENSE.md','campfire.mp3','forest.mp3','night.mp3','ocean.mp3','rain.mp3','stream.mp3',
                  'study-anime-night.jpg','study-anime-summer.jpg','study-forest.jpg','study-rain.jpg','study-sakura.jpg','study-snow.jpg')){
    Copy-Asset "web\room\$name" "应用\web\room\$name"
}
foreach($name in @('bridge.js','handoff.js','manifest.json')){
    Copy-Asset "browser\扩展\$name" "浏览器联动\扩展\$name"
}
Copy-Asset 'desktop\番茄清单.exe.config' '番茄清单.exe.config'
$blank=Get-Content -LiteralPath "$src\web\firebase-config.example.js" -Raw -Encoding utf8
$clean=$blank -replace '(?m)^\s*//[^\r\n]*','' -replace '\s',''
if($clean -ne 'window.FANQIE_FIREBASE={apiKey:"",authDomain:"",projectId:"",storageBucket:"",messagingSenderId:"",appId:""};'){throw '仅允许空白 Firebase 模板。'}
Copy-Asset 'web\firebase-config.example.js' '应用\web\firebase-config.js'
# Preserve the closure scope of the original web app and its installed byte layout.
$html=[IO.File]::ReadAllText("$src\web\index.html")
foreach($file in @('detail.css','detail-preview.js','desktop.js')){
    $marker=if($file -like '*.css'){"/* @include $file */"}else{"  // @include $file"}
    if(([regex]::Matches($html,[regex]::Escape($marker))).Count -ne 1){throw "模板标记缺失或重复 $file"}
    $part=[IO.File]::ReadAllText("$src\web\$file").TrimEnd([char[]]@(13,10)) -replace '\r?\n',([Environment]::NewLine)
    $html=$html.Replace($marker,$part)
}
[IO.File]::WriteAllText("$web\index.html",$html,(New-Object System.Text.UTF8Encoding($false)))
$files.Add('应用\web\index.html')
$common=@('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/r:System.Web.Extensions.dll',"/win32icon:$src\runtime\fanqie.ico")
$opts=$common+@("/r:$src\runtime\Microsoft.Web.WebView2.Core.dll","/r:$src\runtime\Microsoft.Web.WebView2.WinForms.dll")
if($Mode -eq 'Dev'){$opts+='/define:TEST'}
& $csc @opts "/out:$out\番茄清单.exe" "$src\desktop\Desktop.cs"
if($LASTEXITCODE){throw '主程序编译失败，请先关闭同一构建目录的测试程序。'}
& $csc @common "/out:$out\浏览器联动\设置联动.exe" "$src\desktop\Bridge.cs"
if($LASTEXITCODE){throw '联动程序编译失败'}
$files.Add('番茄清单.exe')
$files.Add('浏览器联动\设置联动.exe')
Copy-Item -LiteralPath "$root\使用说明.txt" -Destination "$out\使用说明.txt" -Force
$files.Add('使用说明.txt')
$manifest=foreach($relative in $files){
    [pscustomobject]@{path=$relative;sha256=(Get-FileHash -LiteralPath (Join-Path $out $relative)).Hash}
}
$manifest | ConvertTo-Json | Set-Content -LiteralPath "$root\build\$Mode.files.json" -Encoding UTF8
Write-Host "构建完成 $Mode   $out   ($($files.Count) 个文件)"
