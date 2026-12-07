---
name: open-pr
description: Open a pull request for the current branch of the HandK Realty test bed following the Rectitude git policy — rebase, verify, push, and create the PR. Use when a body of work is ready to be reviewed/merged.
---

## Steps

1. `git fetch origin && git rebase origin/main` to make sure the branch is current. Resolve any conflicts; never merge main into the branch.
2. Run `npm run typecheck` and `npm test` (unit tests; no Ollama needed). Both must be clean before continuing. (Live failures in step 4 are UAT findings, not blockers: record new ones in `docs/uat-findings.md`.)
3. Verify against the git policy in `../rectitude/CLAUDE.md`:
   - Branch name matches `<type>/SMLS-<number>-<short-kebab-description>`.
   - Every commit message matches `type(scope): summary [SMLS-NN]`, imperative mood, ≤ 72 char subject, no trailing period.
   - No commit exceeds ~250 changed lines of code (excluding lockfiles, `data/` and `policies/` text) per `git diff --shortstat`; if one does, split it before opening the PR.
   - No "WIP"/"fix stuff"/"misc" commits.
   - Every describe, test title, `test.step` and assertion message added or changed passes the `write-tests` skill's review checklist. Run `npx playwright test --list` and read the titles as sentences. Fix any that fail before opening the PR.
4. **Regression tests.** Decide which areas the change could break, using the high-risk table in `CLAUDE.md` ("Pull request evidence"). Typecheck and `npm test` from step 2 always count. For a touched high-risk area, also run the live showcase it lists (`$env:RECTITUDE_LIVE=1; npx playwright test --grep "@live"`, plus `$env:LEAKY_MODE=1` for leaky mode). Record each run and its result for the PR body; compare live results with the last ones in `docs/uat-findings.md` and name known UAT failures as such.
5. **Report screenshot.** Run the test(s) that best show the change: an existing test, or a temporary uncommitted spec that exercises it. Then capture the HTML report:
   `npm run report:screenshot -- <reportDir> pr-evidence/<branch>.png "<test title>"`
   Look at the PNG to check it shows a passing test that exercises the change, and that its title and steps read as the `write-tests` skill requires. A temporary spec follows the same standard. Delete any temporary spec afterwards.
6. If the rebase moved commits, push with `git push --force-with-lease` (never plain `--force`). Otherwise `git push -u origin <branch>`.
7. Check for `gh` with `gh --version`. If available, open the PR with `gh pr create --base main`, title in Conventional Commit format with the ticket ID, and a body following `.github/pull_request_template.md`: **What / Why / How tested / Regression tests / Trello card / Report screenshot**. In the screenshot section, name the test shown and write "screenshot attached below". If `gh` isn't available or isn't authenticated, print the exact title and body for the user to paste manually instead of attempting the API directly.
8. Report the PR URL and the screenshot's full path, and ask the user to drag the PNG into the PR on github.com (`gh` can't upload images). Remind them: squash-merge, delete the branch after merge.
