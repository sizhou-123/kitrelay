$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$env:TEMP="$PWD\.cache"
$env:TMP=$env:TEMP
$env:LLAMA_CACHE="$PWD\.local"
$mod = '.local\Qwen3-0.6B-Q8_0.gguf'
if ((Get-FileHash $mod).Hash -ne '9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031'){ throw 'Wrong model checksum' }
if ((Get-FileHash .local/llama.zip).Hash -ne '5d91f747a77f5418ba825ec7f6b7a51c31fdbada720a51ad6ba3c3982525fbef'){ throw 'Wrong llama.cpp archive' }
if(!(Get-NetTCPConnection -LocalPort 18449 -State Listen -ErrorAction SilentlyContinue)){
 $arguments=@('-m',$mod,'--alias','qwen3-0.6b','--host','127.0.0.1','--port','18449','-t','6','-c','6144','-np','3','--no-webui','--no-warmup','--log-disable')
 $p=Start-Process -FilePath "$PWD\.local\llama\llama-server.exe" -ArgumentList $arguments -WindowStyle Hidden -WorkingDirectory $PWD -PassThru -RedirectStandardError "$PWD\.local\model.err" -RedirectStandardOutput "$PWD\.local\model.out"
 $p.Id | Set-Content .local/model.pid
}
for($i=0;$i -lt 35;$i++){
 try{if((Invoke-RestMethod http://127.0.0.1:18449/health -TimeoutSec 2).status -eq 'ok'){Write-Output "Qwen ready"; return}}catch{}
 Start-Sleep -Milliseconds 600
}
throw 'Qwen startup failed. Check .local/model.err'