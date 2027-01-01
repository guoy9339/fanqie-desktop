$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$dest="$root\build\install-test\FanqieDesktop"
& "$root\scripts\install.ps1" -Sandbox -Apply
$file="$dest\应用\web\firebase-config.js"
$marker='// offline sample '+[guid]::NewGuid().ToString('N')
Add-Content -LiteralPath $file -Value $marker -Encoding UTF8
$hash=(Get-FileHash -LiteralPath $file).Hash
& "$root\scripts\install.ps1" -Sandbox -Apply
if((Get-FileHash -LiteralPath $file).Hash -ne $hash){throw '测试配置被覆盖'}
if((Get-FileHash -LiteralPath "$dest\应用\web\index.html").Hash -ne (Get-FileHash -LiteralPath "$root\build\Release\应用\web\index.html").Hash){throw '安装页面不一致'}
Write-Host '模拟安装及覆盖升级通过，模拟配置保留。'
