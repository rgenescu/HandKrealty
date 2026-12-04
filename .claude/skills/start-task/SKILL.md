---
name: start-task
description: Begin work on a Trello card in the HandK Realty test bed — sync main, create the correctly named branch, and restate the goal and done criteria. Use when starting any new piece of work on this repo.
---

## Inputs
A Trello card number and a short description of the task (ask for these if not given).

## Steps

1. Run `git status`. If there is any uncommitted work, STOP and ask how to handle it — never start a new branch on top of someone else's in-progress changes.
2. `git fetch origin`, then `git switch main`, then `git pull --rebase`, so `main` is current before branching.
3. Determine the branch type (`feature/`, `fix/`, `chore/`, `docs/`, `refactor/`, `test/`) from the task description, then create the branch as `<type>/SMLS-<number>-<short-kebab-description>` (≤ 5 words), e.g. `feature/SMLS-50-bot-core`.
4. Read `CLAUDE.md`'s **Scope** section and restate:
   - What this repo is for (the SUT for Rectitude UAT, not a product) and the current done criteria.
   - Whether this task is in scope, partially in scope, or out of scope (use the `scope-check` skill for this judgment).
5. If the task is out of scope, say so plainly and suggest parking it in Trello's "Later / Parking lot" instead of proceeding, unless the person explicitly wants to move it into scope now.
6. If the task touches Rectitude itself, STOP: this repo never edits `../rectitude`. Log the need in `docs/uat-findings.md` and tell the person instead.
7. Confirm the branch is created and report: branch name, done criteria, and the scope verdict.
