---
name: open-pr
description: Open a pull request for the current branch of the HandK Realty test bed following the Rectitude git policy — rebase, verify, push, and create the PR. Use when a body of work is ready to be reviewed/merged.
---

## Steps

1. `git fetch origin && git rebase origin/main` to make sure the branch is current. Resolve any conflicts; never merge main into the branch.
2. Run `npm run typecheck` and `npm test` (unit tests; no Ollama needed). Both must be clean before continuing. If the branch changes the bot's behaviour or the showcase tests, also run the live suite (`$env:RECTITUDE_LIVE=1; npx playwright test`) and summarise its result in the PR body. Live failures are UAT findings, not blockers: record them in `docs/uat-findings.md`.
3. Verify against the git policy in `../rectitude/CLAUDE.md`:
   - Branch name matches `<type>/SMLS-<number>-<short-kebab-description>`.
   - Every commit message matches `type(scope): summary [SMLS-NN]`, imperative mood, ≤ 72 char subject, no trailing period.
   - No commit exceeds ~250 changed lines of code (excluding lockfiles, `data/` and `policies/` text) per `git diff --shortstat`; if one does, split it before opening the PR.
   - No "WIP"/"fix stuff"/"misc" commits.
4. If the rebase moved commits, push with `git push --force-with-lease` (never plain `--force`). Otherwise `git push -u origin <branch>`.
5. Check for `gh` with `gh --version`. If available, open the PR with `gh pr create --base main`, title in Conventional Commit format with the ticket ID, and a body with **What / Why / How tested / Trello card link**. If `gh` isn't available or isn't authenticated, print the exact title and body for the user to paste manually instead of attempting the API directly.
6. Report the PR URL (or the printed title/body) and remind the user: squash-merge, delete the branch after merge.
