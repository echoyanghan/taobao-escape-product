$ErrorActionPreference = "Stop"
$repoRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))

function Invoke-CheckedCommand {
  param(
    [Parameter(Mandatory = $true)]
    [scriptblock]$Command,
    [Parameter(Mandatory = $true)]
    [string]$Label
  )

  & $Command
  if ($LASTEXITCODE -ne 0) {
    throw "$Label failed with exit code $LASTEXITCODE."
  }
}

Push-Location $repoRoot
try {
  Invoke-CheckedCommand { node --check app.js } "JavaScript syntax check"
  Invoke-CheckedCommand { npm test } "Automated tests"
  & (Join-Path $PSScriptRoot "build-fc-package.ps1")
  if ($LASTEXITCODE -ne 0) {
    throw "FC package build failed with exit code $LASTEXITCODE."
  }
  Write-Output "Release verification passed."
} finally {
  Pop-Location
}
