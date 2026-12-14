# Only the project-owned local processes recorded by our launcher.
$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
foreach($name in 'model','http','tls'){
 $file=".local/$name.pid"
 if(!(Test-Path -LiteralPath $file)){continue}
 $idNumber=[int](Get-Content -LiteralPath $file -TotalCount 1)
 $proc=Get-Process -Id $idNumber -ErrorAction SilentlyContinue
 if(!$proc){continue}
 if([math]::Abs(((Get-Item -LiteralPath $file).LastWriteTime-$proc.StartTime).TotalSeconds) -gt 8){continue}
 if(($name -eq 'model' -and $proc.Path -eq "$PWD\.local\llama\llama-server.exe") -or ($name -ne 'model' -and $proc.ProcessName -eq 'node')){
   Stop-Process -Id $idNumber
   Write-Output "Stopped KitRelay $name"
 }
}