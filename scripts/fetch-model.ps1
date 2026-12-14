$ErrorActionPreference="Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)
New-Item -ItemType Directory -Force -Path .cache,.local | Out-Null
$env:TEMP="$PWD\.cache"
$env:TMP=$env:TEMP
function Get-CheckedAsset([string]$url,[string]$out,[string]$digest) {
 if (!(Test-Path -LiteralPath $out)) {
  curl.exe -fL --retry 3 -C - -o "$out.download" $url
  if ($LASTEXITCODE -ne 0 -or (Get-FileHash -LiteralPath "$out.download").Hash -ne $digest){throw "Download or checksum failure for $out"}
  Move-Item -LiteralPath "$out.download" -Destination $out
 }
 if ((Get-FileHash -LiteralPath $out).Hash -ne $digest){throw "Invalid archive or model"}
}
Get-CheckedAsset 'https://github.com/ggml-org/llama.cpp/releases/download/b13171/llama-b13171-bin-win-cpu-x64.zip' '.local/llama.zip' '5d91f747a77f5418ba825ec7f6b7a51c31fdbada720a51ad6ba3c3982525fbef'
if(!(Test-Path .local/llama/llama-server.exe)){Expand-Archive -LiteralPath .local/llama.zip -DestinationPath .local/llama}
Get-CheckedAsset 'https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/23749fefcc72300e3a2ad315e1317431b06b590a/Qwen3-0.6B-Q8_0.gguf?download=true' '.local/Qwen3-0.6B-Q8_0.gguf' '9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031'