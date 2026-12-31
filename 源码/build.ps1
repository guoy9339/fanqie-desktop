$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
if (!(Test-Path -LiteralPath '应用\web\firebase-config.js')) {
    Copy-Item -LiteralPath '应用\web\firebase-config.example.js' -Destination '应用\web\firebase-config.js'
}
$options=@('/nologo','/out:番茄清单.exe','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/r:System.Web.Extensions.dll','/r:应用\Microsoft.Web.WebView2.Core.dll','/r:应用\Microsoft.Web.WebView2.WinForms.dll','/win32icon:应用\fanqie.ico')
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" @options '源码\Desktop.cs'
if($LASTEXITCODE){throw "编译失败"}


& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /r:System.Web.Extensions.dll "/out:浏览器联动\设置联动.exe" "/win32icon:应用\fanqie.ico" "源码\Bridge.cs"
if($LASTEXITCODE){throw "联动程序编译失败"}

