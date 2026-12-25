# ops/git · 版本管理工具

给「改动频繁」准备的三个工具：快照保险丝、分支清理、以及一份可执行的日常流程。
全部脚本自定位仓库根，不依赖当前目录，也不写任何绝对路径。

| 脚本 | 干什么 | 危险度 |
| --- | --- | --- |
| `snapshot.ps1` | 把当前工作区（含未提交改动与未跟踪文件）存成远端备份分支 | 默认不动工作区 |
| `branch-cleanup.ps1` | 列出/清理已合并进 `origin/main` 的本地分支 | 默认 dry-run |
| `gh.ps1` | 解析 `gh` 可执行文件并透传命令（PATH 里没有 gh 时也能用） | 无 |

---

## 1. snapshot.ps1 —— 改到一半先存一��

**什么时候用**：任何"还没做完但怕丢"的时刻。比如改完 21 个语种的语言包还没验证、
或者准备跑一个可能崩的构建之前。

```powershell
# 存一份快照到远端：backup/<分支>-<时间戳>
ops/git/snapshot.ps1

# 先看看会存什么（不推）
ops/git/snapshot.ps1 -WhatIf

# 正常提交并推送（日常开发流）
ops/git/snapshot.ps1 -Mode Commit -Message "fix(i18n): 21 语种补齐标题"
```

**为什么不是 `git stash`**：`git stash` 会动你的工作区（把改动收起来），万一中途出岔子，
东西就"在 stash 里"而不是"在你眼前"。快照模式用一份**临时索引**把工作树打成提交对象，
原工作区、暂存区、HEAD 一个字节都不变，**未跟踪的新文件也在快照里**。

**怎么找回**：

```powershell
# 取回单个文件
git checkout backup/<分支>-<时间戳> -- astro/messages/en.json

# 或先看看快照里有什么
git show --stat backup/<分支>-<时间戳>

# 想整个回到某个快照：先建个分支兜住，再切过去
git branch rescue/<日期> backup/<分支>-<时间戳>
git switch rescue/<日期>
```

---

## 2. branch-cleanup.ps1 —— 僵尸分支清退

合并完的分支留在本地不动，会让"现在到底在哪个分支上"变得难以判断。
本脚本按仓库既有规则（`git branch --merged origin/main`）判定，
删之前把每个分支的 SHA 记到 `_machine/closed-branch-shas-<日期>.txt`，删错可按 SHA 找回。

```powershell
ops/git/branch-cleanup.ps1           # 只报告
ops/git/branch-cleanup.ps1 -Delete   # 真删
```

**注意**：靠 cherry-pick 进来的工作会破坏"已合并"这个判定 —— 那种分支内容其实已经进了 main，
但 git 不知道。所以脚本会留下 SHA 记录。

---

## 3. gh.ps1 —— 找不到 gh 的时候

`gh`（GitHub CLI）常常不在 PATH 里（装在工具缓存、或者只装在别的机器上）。
本脚本按顺序找：PATH → 常见安装位置 → 工具缓存目录。

```powershell
ops/git/gh.ps1 --version
ops/git/gh.ps1 auth status
ops/git/gh.ps1 pr list
ops/git/gh.ps1 api repos/WHONOTDESIGNIT/1011
```

首次使用需要登录（浏览器设备码流程）：

```powershell
ops/git/gh.ps1 auth login --web
```

---

## 4. 日常流程

改动频繁的人最容易丢东西的不是"忘了提交"，而是"不知道该提交在哪"。
这个仓库的规则是固定的，照做就行：

1. **一个主题一个分支**。名字带上日期和主题：`fix/<主题>-<YYYYMMDD>`。
   不要在一个分支上连做三件事 —— 出问题时你分不清哪部分是哪部分。
2. **改之前先 `git status`**。如果工作区不是干净的，先判断那是不是别人的活。
3. **提交前跑守卫**：`python ops/seo/clean_check.py --staged`（pre-commit 钩子也会自动跑）。
4. **推送用显式 refspec**：`git push origin HEAD:refs/heads/<分支>`。
   然后用 `git ls-remote origin refs/heads/<分支>` 核对 SHA —— push 的退出码不等于远端动了。
5. **PR 的 deploy preview 必须绿才合并**。棘轮类守卫（meta-length、页数、URL 分解）
   只有在 preview 里才跑得到；红的 preview 合进去 = 线上部署红掉。
6. **合并后清理**：`ops/git/branch-cleanup.ps1 -Delete`。
7. **拿不准就快照**：`ops/git/snapshot.ps1`。

### 不在主 checkout 上干活

主 checkout 常常有你自己的未提交改动，也有别人的。
**不要在里面切分支、拉取、提交别人的文件。** 要并行干活就开工作树：

```powershell
git worktree add ..\work\<名字> -b <分支> origin/main
```

注意每个工作树要自己装依赖（`npm install`），大约 10 分钟。工作树放在仓库外面（`../work/<名字>`），不要放进仓库里。

---

*维护：本目录随仓库走，改动请写在提交信息里。*
