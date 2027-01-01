$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
foreach($mode in @('Dev','Release')){
    $folder="$root\build\$mode"
    $list=Get-Content -LiteralPath "$root\build\$mode.files.json" -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach($entry in $list){
        if((Get-FileHash -LiteralPath (Join-Path $folder $entry.path)).Hash -ne $entry.sha256){throw $entry.path}
        if($entry.path -match '(^|\\)(test-profile|webview|node_modules|\.git|note\.json|.*\.ldb)(\\|$)'){throw '文件清单包含个人数据目录'}
    }
    $bytes=[IO.File]::ReadAllBytes("$folder\番茄清单.exe")
    $strings=[Text.Encoding]::Unicode.GetString($bytes)+[Text.Encoding]::Unicode.GetString($bytes,1,$bytes.Length-1)
    if($strings.Contains('test-profile') -ne ($mode -eq 'Dev') -or
       $strings.Contains('Local\Fanqie.Desktop.2026') -ne ($mode -eq 'Release')){throw "构建隔离错误 $mode"}
    $web="$folder\应用\web"
    $html=[IO.File]::ReadAllText("$web\index.html")
    foreach($key in @('pomodoro-todo:state','pomodoro-todo:timer','function decoratePreview','function requestNoteRefresh','task-detail-style','dNotesSplit')){
        if(!$html.Contains($key)){throw "页面缺少 $key"}
    }
    if($html.Contains('@include ')){throw '模板未处理完毕'}
    if((Get-FileHash -LiteralPath "$web\firebase-config.js").Hash -ne (Get-FileHash -LiteralPath "$root\src\web\firebase-config.example.js").Hash){throw '测试与分发包仅允许空配置'}
    if(!(Test-Path -LiteralPath "$folder\浏览器联动\设置联动.exe")){throw '缺少联动程序'}
}
if((Get-FileHash -LiteralPath "$root\build\Dev\应用\web\index.html").Hash -ne (Get-FileHash -LiteralPath "$root\build\Release\应用\web\index.html").Hash){throw '开发与发布页面不一致'}
Write-Host '构建文件、入口、空配置和两种数据目录隔离检查通过。'
