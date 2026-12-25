<#
.SYNOPSIS
  Locate gh (the GitHub CLI) and pass the arguments straight through.

.DESCRIPTION
  gh is often not on PATH: it lives in a tool cache, or only on another
  machine. This script looks in:
    1. PATH
    2. the usual install locations (Program Files / LOCALAPPDATA / scoop /
       chocolatey / winget)
    3. the user profile tool cache (Accio external-tools/remote-tools/*/gh.exe)
  It then hands the arguments over unchanged. If nothing is found it prints
  install instructions and exits non-zero.

.EXAMPLE
  ops/git/gh.ps1 --version
  ops/git/gh.ps1 auth status
  ops/git/gh.ps1 pr list --limit 5
#>
[CmdletBinding()]
param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$GhArgs = @()
)

$ErrorActionPreference = 'Stop'

function Find-Gh {
  $onPath = Get-Command gh -ErrorAction SilentlyContinue
  if ($onPath) { return $onPath.Source }

  $candidates = @(
    (Join-Path $env:ProgramFiles 'GitHub CLI\gh.exe'),
    (Join-Path $env:LOCALAPPDATA 'Programs\GitHub CLI\gh.exe'),
    (Join-Path $env:USERPROFILE 'scoop\shims\gh.exe'),
    (Join-Path $env:ProgramData 'chocolatey\bin\gh.exe'),
    (Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\gh.exe')
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path -LiteralPath $c)) { return $c }
  }

  # Tool cache (Accio / remote-tools style): versioned directories, one level
  # of recursion is enough.
  $cacheRoots = @(
    (Join-Path $env:APPDATA 'Accio\external-tools\remote-tools'),
    (Join-Path $env:LOCALAPPDATA 'Accio\external-tools\remote-tools')
  )
  foreach ($root in $cacheRoots) {
    if (-not (Test-Path -LiteralPath $root)) { continue }
    $hit = Get-ChildItem -LiteralPath $root -Filter 'gh.exe' -Recurse -ErrorAction SilentlyContinue |
           Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($hit) { return $hit.FullName }
  }
  return $null
}

$gh = Find-Gh
if (-not $gh) {
  Write-Host 'gh (GitHub CLI) was not found.'
  Write-Host ''
  Write-Host 'Install it with any of:'
  Write-Host '  winget install --id GitHub.cli'
  Write-Host '  scoop install gh'
  Write-Host '  choco install gh'
  Write-Host '  or download a release from https://github.com/cli/cli/releases and'
  Write-Host '  put gh.exe anywhere, then call it through this script.'
  exit 1
}

Write-Host ('using: ' + $gh) -ForegroundColor DarkGray
& $gh @GhArgs
exit $LASTEXITCODE
