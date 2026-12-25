<#
.SYNOPSIS
  List, and optionally delete, local branches already merged into origin/main.

.DESCRIPTION
  Merged branches pile up locally. That obscures which branch is actually
  live, and makes it look like there is unfinished work that is not there.
  At the time of writing: 15 remote branches, 89 local ones, 78 of them merged.

  The criterion follows the existing repository rule: a branch is merged when
  "git branch --merged origin/main" says so. Cherry-picked work breaks that
  judgement, so the SHA of every branch is recorded to
  _machine/closed-branch-shas-<date>.txt before deletion. A wrong deletion can
  be undone with that SHA.

  Dry run by default. Pass -Delete to actually delete.

.EXAMPLE
  ops/git/branch-cleanup.ps1                 # report only
  ops/git/branch-cleanup.ps1 -Delete         # really delete
#>
[CmdletBinding(SupportsShouldProcess)]
param(
  [string]$Remote = 'origin',
  [string]$Base = 'main',
  [switch]$Delete
)

$ErrorActionPreference = 'Stop'

function Invoke-Git {
  param([string[]]$Arguments)

  # PowerShell 5.1 turns a native command's stderr into a terminating error
  # when $ErrorActionPreference is 'Stop'. git writes harmless warnings there
  # (LF/CRLF notices, for instance), so the preference is relaxed around the
  # call and the exit code alone decides success.
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $out = & git @Arguments 2>&1
    $code = $LASTEXITCODE
  }
  finally {
    $ErrorActionPreference = $prev
  }

  if ($code -ne 0) {
    throw ('git ' + ($Arguments -join ' ') + ' failed:' + [Environment]::NewLine + ($out | Out-String))
  }
  return ($out | Out-String).Trim()
}

$repoRoot = Invoke-Git @('rev-parse', '--show-toplevel')
Set-Location -LiteralPath $repoRoot

$baseRef = $Remote + '/' + $Base
try { Invoke-Git @('rev-parse', '--verify', $baseRef) | Out-Null }
catch { throw ('base branch ' + $baseRef + ' not found, run fetch first') }

$current = Invoke-Git @('rev-parse', '--abbrev-ref', 'HEAD')

# Branches checked out in a worktree cannot be deleted; git would refuse, so
# filter them out here to keep the report clean.
$busy = @()
$worktrees = Invoke-Git @('worktree', 'list', '--porcelain')
foreach ($line in ($worktrees -split [Environment]::NewLine)) {
  if ($line -match '^branch refs/heads/(.+)$') { $busy += $Matches[1] }
}

$merged = Invoke-Git @('branch', '--merged', $baseRef, '--format=%(refname:short)|%(objectname)|%(committerdate:short)')
$rows = @()
foreach ($line in ($merged -split [Environment]::NewLine)) {
  if (-not $line) { continue }
  $parts = $line -split '\|'
  if ($parts.Count -lt 3) { continue }
  $name = $parts[0].Trim()
  $sha = $parts[1].Trim()
  $date = $parts[2].Trim()
  if ($name -eq $current) { continue }
  if ($busy -contains $name) { continue }
  $rows += [pscustomobject]@{ Branch = $name; Sha = $sha; Date = $date }
}

Write-Host ('base:    ' + $baseRef + '   current branch: ' + $current)
Write-Host ('merged local branches safe to delete: ' + $rows.Count)
Write-Host ''

if (-not $rows) {
  Write-Host 'Nothing to clean up.'
  exit 0
}

$rows | Sort-Object Date | ForEach-Object {
  Write-Host ('  {0,-52} {1}  {2}' -f $_.Branch, $_.Sha.Substring(0, 8), $_.Date)
}

if (-not $Delete) {
  Write-Host ''
  Write-Host '(dry run: add -Delete to actually delete)'
  exit 0
}

# Record the SHAs first - a wrong deletion is then recoverable.
$machineDir = Join-Path (Split-Path -Parent $repoRoot) '_machine'
$recordFile = Join-Path $machineDir ('closed-branch-shas-' + (Get-Date -Format 'yyyyMMdd') + '.txt')
New-Item -ItemType Directory -Path $machineDir -Force | Out-Null
$header = '# deleted local branches -> SHA (' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ')' + [Environment]::NewLine +
          '# base: ' + $baseRef + [Environment]::NewLine +
          '# restore: git branch <name> <sha>' + [Environment]::NewLine
if (-not (Test-Path -LiteralPath $recordFile)) {
  Set-Content -LiteralPath $recordFile -Value $header -Encoding UTF8
}
foreach ($r in $rows) {
  Add-Content -LiteralPath $recordFile -Value ($r.Sha + ' ' + $r.Branch) -Encoding UTF8
}
Write-Host ''
Write-Host ('SHAs recorded in: ' + $recordFile)

$deleted = 0
foreach ($r in $rows) {
  if ($PSCmdlet.ShouldProcess($r.Branch, 'delete local branch')) {
    & git branch -D $r.Branch | Out-Null
    if ($LASTEXITCODE -eq 0) { $deleted++ }
  }
}
Write-Host ''
Write-Host ('OK: deleted ' + $deleted + ' local branches (the remote is untouched)')
