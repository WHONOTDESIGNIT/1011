<#
.SYNOPSIS
  Save the current working tree (including uncommitted and untracked files)
  to a remote backup branch.

.DESCRIPTION
  A safety net for frequent edits: snapshot any time, so a mistaken branch
  delete, checkout or reset can always be undone.

  Two modes:
    Backup (default) - does NOT touch the working tree, the index or HEAD.
      Uses a throwaway index to build a commit object out of the working
      tree, then pushes that commit to refs/heads/backup/<branch>-<stamp>.
      The current branch is not modified in any way.
    Commit - actually commits and pushes the working tree on the current
      branch (the normal development flow).

  Backup mode uses the "temporary index" trick:
      GIT_INDEX_FILE=<tmp> git read-tree HEAD
      GIT_INDEX_FILE=<tmp> git add -A      # includes untracked, honours .gitignore
      GIT_INDEX_FILE=<tmp> git write-tree
      git commit-tree <tree> -p HEAD -m "note"
  Untracked files therefore land in the snapshot, while the real index and
  the staged content stay exactly as they were.

.EXAMPLE
  ops/git/snapshot.ps1                        # snapshot, working tree untouched
  ops/git/snapshot.ps1 -WhatIf                # show what would be pushed
  ops/git/snapshot.ps1 -Mode Commit -Message "wip: copy edits"

.NOTES
  Recover:
    git checkout backup/<branch>-<stamp> -- <path>
    git show --stat backup/<branch>-<stamp>
  The script locates the repository root itself and never writes an
  absolute path into the repository.
#>
[CmdletBinding(SupportsShouldProcess)]
param(
  [ValidateSet('Backup', 'Commit')]
  [string]$Mode = 'Backup',

  [string]$Message = '',

  [string]$Remote = 'origin',

  [string]$BackupPrefix = 'backup'
)

$ErrorActionPreference = 'Stop'

function Invoke-Git {
  param([string[]]$Arguments, [switch]$AllowFailure)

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
    if ($AllowFailure) { return $null }
    throw ('git ' + ($Arguments -join ' ') + ' failed:' + [Environment]::NewLine + ($out | Out-String))
  }
  return ($out | Out-String).Trim()
}

# --- locate the repository --------------------------------------------------
$repoRoot = Invoke-Git @('rev-parse', '--show-toplevel')
if (-not $repoRoot) { throw 'Not inside a git repository' }
Set-Location -LiteralPath $repoRoot

$branch = Invoke-Git @('rev-parse', '--abbrev-ref', 'HEAD')
if ($branch -eq 'HEAD') { $branch = 'detached' }
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$slug = ($branch -replace '[^A-Za-z0-9._-]', '-')
$backupRef = $BackupPrefix + '/' + $slug + '-' + $stamp

Write-Host ('repo:   ' + $repoRoot)
Write-Host ('branch: ' + $branch)
Write-Host ('mode:   ' + $Mode)

if ($Mode -eq 'Backup') {
  # --- build a commit object out of the working tree ------------------------
  $tempIndex = Join-Path ([System.IO.Path]::GetTempPath()) ('snapshot-index-' + $stamp)
  $savedIndex = $env:GIT_INDEX_FILE
  try {
    $env:GIT_INDEX_FILE = $tempIndex
    Invoke-Git @('read-tree', 'HEAD') | Out-Null

    # Exclude other worktrees: a nested git repository would be recorded by
    # git add as a gitlink (a submodule entry), which is wrong - a snapshot
    # should only contain the files of this working tree.
    $exclude = @()
    $wtList = Invoke-Git @('worktree', 'list', '--porcelain')
    foreach ($line in ($wtList -split [Environment]::NewLine)) {
      if ($line -match '^worktree (.+)$') {
        $wt = $Matches[1].Trim()
        if ($wt -and -not $wt.Equals($repoRoot, [StringComparison]::OrdinalIgnoreCase)) {
          if ($wt.StartsWith($repoRoot, [StringComparison]::OrdinalIgnoreCase)) {
            $rel = $wt.Substring($repoRoot.Length).TrimStart([char]'\', [char]'/')
            if ($rel) { $exclude += ':(exclude)' + ($rel -replace '\\', '/') }
          }
        }
      }
    }
    $addArgs = @('add', '-A', '--', '.') + $exclude
    Invoke-Git $addArgs | Out-Null

    $tree = Invoke-Git @('write-tree')
    $note = if ($Message) { $Message } else { ('wip snapshot of ' + $branch + ' at ' + $stamp) }
    $commit = Invoke-Git @('commit-tree', $tree, '-p', 'HEAD', '-m', $note)
  }
  finally {
    # -WhatIf:$false: the cleanup must run even in a WhatIf run, otherwise the
    # temporary index file is left behind on disk.
    if ($null -eq $savedIndex) { Remove-Item Env:\GIT_INDEX_FILE -ErrorAction SilentlyContinue -WhatIf:$false }
    else { $env:GIT_INDEX_FILE = $savedIndex }
    Remove-Item -LiteralPath $tempIndex -Force -ErrorAction SilentlyContinue -WhatIf:$false
  }

  if (-not $commit) { throw 'Failed to create the snapshot commit' }

  $changed = Invoke-Git @('status', '--porcelain')
  $changedCount = 0
  if ($changed) {
    $changedCount = @($changed -split [Environment]::NewLine | Where-Object { $_ }).Count
  }
  Write-Host ('changed files: ' + $changedCount)

  if ($changedCount -eq 0) {
    Write-Host 'Working tree is clean, nothing to snapshot.'
    exit 0
  }

  if (-not $PSCmdlet.ShouldProcess($backupRef, ('push snapshot ' + $commit))) {
    Write-Host ('[WhatIf] would push refs/heads/' + $backupRef)
    exit 0
  }

  $spec = $commit + ':refs/heads/' + $backupRef
  Invoke-Git @('push', $Remote, $spec) | Out-Null
  Write-Host ('OK: snapshot pushed to ' + $Remote + '/' + $backupRef)
  Write-Host ('    commit ' + $commit + ' (untracked files included; working tree and index untouched)')
  Write-Host ('    restore one file: git checkout ' + $backupRef + ' -- <path>')
  exit 0
}

# --- Commit mode ------------------------------------------------------------
if (-not $Message) { $Message = ('wip: ' + $branch + ' at ' + $stamp) }
if (-not $PSCmdlet.ShouldProcess($branch, 'commit and push the working tree')) {
  Write-Host ('[WhatIf] would commit and push: ' + $Message)
  exit 0
}
Invoke-Git @('add', '-A', '--', '.') | Out-Null
Invoke-Git @('commit', '-m', $Message) | Out-Null
Invoke-Git @('push', $Remote, ('HEAD:refs/heads/' + $branch)) | Out-Null
Write-Host ('OK: committed and pushed ' + $branch)
