# 1011 · project instructions for agents

Owner: WHONOTDESIGNIT. Remote: https://github.com/WHONOTDESIGNIT/1011

## Where things are

- **Repo root = this checkout.** Use relative paths (`astro/`, `ops/seo/`, `docs/`).
  Never hardcode a drive letter: this repo is cloned on more than one machine, and
  `clean_check.py` (the pre-commit hook) rejects commits that do.
- The site is `astro/` and **only** `astro/` — `netlify.toml` has `base = "astro/"`.
  The 22 live locale files are inside it: `astro/messages/*.json`. Nothing else under
  `astro/messages/` is live.
- Ops scripts + credentials: `ops/seo/` (read by the Windows scheduled tasks; don't move).
- **UI 模式卡在 `docs/research/components/`** —— 每个可复用交互一张卡（`Header.spec.md` /
  `Hero.spec.md` / `UspAccordion.spec.md` / `ProductStickyQuote.spec.md`）：触发条件、几何、
  DOM 契约、无障碍、踩过的坑。要复用某个交互，先读它的卡，不要逆向线上代码。

## Decisions already made (do not re-litigate)

- **2026-10-21 — repo root un-nested.** It used to live three directories deep under a
  triple `1011-main` path; it is now a single checkout at a plain path
  (`<repos>/1011` on the owner's machine). The old nested tree is kept frozen as a
  fallback until the new root has shipped a deploy; nothing new goes there.
- **2026-10-21 — rejected: flattening `astro/` to the repo root.**
  It would mean changing `base`, 22 `../../../messages` imports, ~34 script paths and a
  1,300 MB rebuild, to save one directory level.
- **2026-10-21 — `site-urls.txt` is a build artifact, not a tracked file.**
  `astro/scripts/generate-site-urls.mjs` rewrites it every build; `ops/seo` reads it from
  disk. A fresh clone must build once before the scheduled tasks run.
- **2026-10-21 — IndexNow failures are classified, not all-red.**
  4xx except 429 fails the build (our config is wrong); 429/5xx/network warn and pass.
- **2026-10-21 — moving the checkout is a local operation.**
  Netlify builds from the git repo and the repo-relative `netlify.toml`; the local path is
  irrelevant. What does break is anything with a hardcoded path: the scheduled tasks and
  `DSH_REPO_ROOT` in `ops/seo/.env`. See `ops/seo/MOVE-CHECKLIST.md`.
- **2026-10-21 — machine state lives next to the checkout, never in it.**
  `..\_machine\` (a sibling of the repo root, dated files) holds the scheduled-task XML
  exports, the machine-path note and build logs. Rejected: putting them in repo docs —
  `clean_check.py` rule R1 blocks absolute paths, and that is the intended behaviour.
  This folder is deliberately outside git and outside any archive: it is machine state, not
  project history.
- **2026-10-21 — one topic per branch and commit.**
  `chore/drop-strays` was meant to be deletions only, but carried the relocation docs
  (`d8f07676`). Not worth rewriting, but the next relocation-metadata change gets its own
  `chore/repo-relocation` branch instead of riding on an unrelated one.
- **2026-10-21 — every standard-conformance claim carries its evidence, or it goes.**
  Any claim of the form "complies with / is certified for / passes X" — MDL, IEC, CE, FDA,
  RoHS, whatever the next one is — must trace to the specs in
  `astro/messages/en.json` or to current documentary evidence held on file. A sentence that
  cannot be traced gets deleted, not softened. This applies to new content as much as to
  revived posts: the IEC 60335-2-113 and IEC 62471 pieces are covered by this rule without
  needing to be named.
- **2026-10-21 — the 22 Canadian MDL guides stay archived, permanently.**
  `canadian-mdl-ipl-device-guide` exists only in the archived
  `feature/blog-cooling-ipl-buying-guide` patches, and it never ships as-is. If it is ever
  revived, it must pass the conformance-claim rule above before it enters the content
  chain. Publishing is what triggers compliance risk, not sitting in an archive — but the
  archive is not a to-do list either.

## Retiring the old tree

No dependency on any deploy: Netlify never sees the local path. The old checkout may be
retired once it holds nothing unique — both commands must be empty:

```powershell
git -C <old-tree> log --oneline --not origin/main   # empty = no unpushed work
git -C <old-tree> status --porcelain                # empty = nothing uncommitted
```

The freeze markers sit *outside* the repo (one level and two levels above it), so they do
not dirty that tree. Retire into a bundle + delete, don't leave the copy around: a second
tree with real history is exactly the disease this cleanup removed.

## Rules for changes

- Branch → push → the owner merges. Don't push to `main` directly.
- Never create files at the repo root; scratch work goes outside the repo.
- Build must be green: `cd astro; npm run build` → `✅ all checks passed`, 3,433 pages.
- Guard failures: read `ops/RUNBOOK.md` first, never edit the guard to pass.
- One-time per clone: `git config core.hooksPath ops/seo/git-hooks`.
- Machine-specific values (paths, credentials) belong in untracked files, not in commits.
- Scripts self-locate and configuration has exactly one source: `ops/seo/run-task.ps1`
  resolves its own directory and reads the `.env` beside it, and the scheduled tasks pass
  only `-File`. Do not add per-task environment variables or a `WorkingDirectory` — that
  is exactly where a stale path would hide after a move.
- Before treating a branch as merged, check its `head.sha`, not just `state=merged`:
  a branch can be merged and then pushed to again, and the later commits are then
  stranded outside `main` (this happened on 2026-10-21 with PR #92).
- `site-urls.txt` is generated by the build and stays out of git. The reverse proposal —
  track it again and keep it fresh from a pre-commit hook — is rejected: a sync hook can
  drift silently, while a build always writes the current list. (Rejected branch:
  `18c95a40`, 2026-10-21.)
- Deleting a branch: `git branch --merged main` is the rule, but cherry-picked work breaks
  it — the SHAs change while the content lands. For those, delete on **content
  equivalence** and record it: `git diff <old-tip> <new-tip> -- <paths>` must show only
  later additions, never deletions. Mapping goes in `_machine\closed-branch-shas-*.txt`.
- A push's exit code is not proof the remote moved. Verify with
  `git ls-remote origin <branch>` and compare the SHA; GitHub connectivity here drops
  intermittently and a retry can look like success.
- After a path moves, prove the imports by **resolving** them, not by counting `../`
  segments: a grep for three levels also flags the *correct* three-level import once the
  file sits one directory deeper. Resolve every specifier to a real path and check that it
  exists; that is the only check that survives a move.
- In PowerShell, `Select-String -Path` treats `[slug]` as a wildcard. Files with brackets
  in the name need `-LiteralPath`, or the check silently returns nothing and looks clean.
- **One writer per checkout.** Do not run git writes or builds in a working tree another
  agent is using. Concurrent writes put commits on the wrong branch (that happened on
  2026-10-21: a commit landed on someone else's checked-out branch) and make build results
  untrustworthy — and this repo's acceptance is "build green is true". If parallelism is
  genuinely needed: `git worktree add ..\work\<name> -b <branch>`, remove it when done
  (no dangling registrations), and accept that each worktree needs its own `node_modules`
  (~10 minutes). Default: take turns. If you see changes you did not make: don't touch
  them, don't stash, don't commit — report.
  - `git commit` writes to whatever `HEAD` is, and a bare `git push` pushes whatever branch
    is checked out — both can move under you in a shared tree. That is why git writes
    belong in your own worktree, and why the push uses an explicit refspec:
    `git push origin HEAD:refs/heads/<branch>`, followed by `ls-remote` for **that same
    branch name**. A `push` that reports success while `ls-remote` disagrees means you
    verified the wrong branch.
  - Someone else's branch history is theirs, however messy. Don't tidy, rebase or
    force-push it unless they ask; record the problem and hand it over.

## Pending decisions (dated, so they cannot live forever)

- **`chore/citable-summary-pages`** (56 commits, 79 files; patches archived): decide by
  **2026-11-04** whether it ships, ships after rework, or is archived. Put it on the next
  content-planning agenda; if no decision is taken by that date, archive it.
- ~~`chore/english-only`~~ — judged dead on 2026-10-21: its CTA-gradient direction was
  superseded by the hero fixes. Branch deleted, patches kept in the archive.

## Working protocol for every agent

Read `.context/task.md` first if it exists. Use it to guide the task and assess
whether the work meets the intended outcome. Treat the latest user instructions
as authoritative.

Create or update `.context/task.md` to capture the ongoing task's goal, expected
behavior, scope, constraints, acceptance criteria, current state from user
requirements, and unresolved questions. Keep it concise and clarify their intent.
Distinguish explicit assumptions.

Record decisions with their reasons; mark superseded ones rather than deleting
them. Keep a `State` section on progress toward the goal: what is done and
verified, what remains, and any blockers. Keep a `Dead ends` section listing
failed approaches and why. Update `State` at milestones and before stopping.

When implementing, surface the aesthetic and design decisions you made that the
prompt did not specify. At the end, output those decisions together with the
alternatives you considered and rejected.

`.context/MEMORY.md` is the shared memory for every agent working in this repo:
read it before you start, and append durable lessons (verified commands, dead
ends, gotchas) to it when you finish. Read before you append; one writer per
file section at a time.

## Color theme (added 2026-12-27; v2 same day)

All site colors have a single source of truth: `astro/src/styles/tokens.css`
(primitives `--color-*` with paired `--rgb-*` channels → semantics `--ishine-*` →
legacy aliases). Components reference the semantic layer (`--ishine-*` or the
`ishine-*` Tailwind classes). `tailwind.config.mjs` uses a whitelist `theme.colors`
— default Tailwind color families (`sky`/`violet`/`emerald`/…) are removed and
banned by source guard.

Build guards:
- `astro/scripts/check-theme-tokens.mjs` (first in build chain): no hex outside
  tokens.css except in-palette SVG presentation attributes, no numeric `rgb/rgba`
  literals, no default Tailwind color classes or `ishine-*/*` slash classes, no
  undefined `var(--color-*)`/`var(--ishine-*)`, `--rgb-*` must equal hex channels.
- `astro/scripts/check-built-colors.mjs` (right after `astro build`): every hex in
  emitted `dist/**/*.css` must belong to the palette.
- `astro/scripts/check-page-tokens.mjs`: auto-discovers standalone pages from
  `src/pages` (no `<BaseLayout` tag) and checks their built HTML inlined tokens.
- Self-tests: `cd astro; npm run selftest:theme-guards` (20 positive/negative cases).
Spec: `docs/COLOR-THEME-SPEC.md`.
