param(
  [string]$OutputDirectory = "artifacts/build"
)

$ErrorActionPreference = "Stop"
$repoRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$outputRoot = [System.IO.Path]::GetFullPath((Join-Path $repoRoot $OutputDirectory))
if (-not $outputRoot.StartsWith($repoRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
  throw "OutputDirectory must remain inside the repository."
}

$commit = (& git -C $repoRoot rev-parse --short=8 HEAD).Trim()
if (-not $commit) { throw "Unable to resolve the Git commit." }
$staging = Join-Path ([System.IO.Path]::GetTempPath()) "taobao-escape-analytics-fc-build-$PID"

try {
  New-Item -ItemType Directory -Path $staging -Force | Out-Null
  New-Item -ItemType Directory -Path $outputRoot -Force | Out-Null
  Copy-Item -LiteralPath (Join-Path $repoRoot "analytics-fc/fc_handler.mjs") -Destination $staging
  Copy-Item -LiteralPath (Join-Path $repoRoot "analytics-fc/package.json") -Destination $staging

  $archive = Join-Path $outputRoot "taobao-escape-analytics-fc-$commit.zip"
  if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive -Force }
  Compress-Archive -Path (Join-Path $staging "*") -DestinationPath $archive -CompressionLevel Optimal
  $hash = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash
  Write-Output "Package: $archive"
  Write-Output "SHA256: $hash"
} finally {
  if (Test-Path -LiteralPath $staging) { Remove-Item -LiteralPath $staging -Recurse -Force }
}
