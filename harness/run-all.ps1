$root = Split-Path $PSScriptRoot -Parent
$logs = Join-Path $root 'logs'
New-Item -ItemType Directory -Force $logs | Out-Null

$variants = @(
  @{Key='v1'; Dir='v1-mot-cau'},
  @{Key='v2'; Dir='v2-loi-giao-dai'},
  @{Key='v3'; Dir='v3-theo-spec'}
)

foreach ($v in $variants) {
  $app = Join-Path $root "$($v.Dir)\app"
  Remove-Item (Join-Path $app 'server\data.db') -ErrorAction SilentlyContinue
  $srv = Start-Process node -ArgumentList 'server/index.js' -WorkingDirectory $app -PassThru -WindowStyle Hidden
  Start-Sleep -Seconds 2
  try {
    $env:NODE_NO_WARNINGS = '1'
    Write-Output "========== $($v.Dir) =========="
    $out = node (Join-Path $PSScriptRoot 'check.mjs') $v.Key 2>&1
    $out | ForEach-Object { Write-Output $_ }
    $out | Out-File -Encoding utf8 (Join-Path $logs "check-$($v.Key).txt")
  } finally {
    Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 500
    Remove-Item (Join-Path $app 'server\data.db') -ErrorAction SilentlyContinue
  }
}
