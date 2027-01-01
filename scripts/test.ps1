[CmdletBinding()]
param([switch]$Quick)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
& "$PSScriptRoot\build.ps1" -Mode Dev
& "$PSScriptRoot\build.ps1" -Mode Release
& "$root\tests\verify.ps1"
if($Quick){return}
$oldPath=$env:NODE_PATH
Push-Location $root
try {
    $bundled=Join-Path $HOME '.cache\codex-runtimes\codex-primary-runtime\dependencies\node'
    if(Test-Path -LiteralPath "$root\node_modules\playwright\package.json"){
        $node=(Get-Command node -CommandType Application).Source
    }elseif(Test-Path -LiteralPath "$bundled\node_modules\playwright\package.json"){
        $node="$bundled\bin\node.exe"
        $env:NODE_PATH="$bundled\node_modules"
    }else{
        $node=(Get-Command node -CommandType Application).Source
    }
    & $node "$root\tests\run.cjs"
    if($LASTEXITCODE){throw '界面回归未通过，请查看上方输出。'}
}finally{
    $env:NODE_PATH=$oldPath
    Pop-Location
}
