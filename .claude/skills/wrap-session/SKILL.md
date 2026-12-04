---
name: wrap-session
description: End-of-session checklist for the HandK Realty test bed — verify the build, summarize progress and UAT findings for Trello, and remind the user of the done criteria. Use at the end of every working session on this project.
---

## Steps

1. Run `npm run typecheck` and `npm test`. Report pass/fail plainly; don't paper over a red result.
2. Summarize what changed in this session in 3 lines or fewer — concrete and specific (files/features touched), not generic.
3. List any new entries in `docs/uat-findings.md` from this session, each with its severity (S1–S4) and whether it's a Rectitude issue or a test-bed issue.
4. List which Trello card(s) this session's work relates to, and what each card's status should become (e.g. "move SMLS-50 to Done").
5. If a Trello connector/tool is available in this session, update the relevant card(s) directly and say what was changed. If not, print the summary in a form the user can paste into Trello themselves.
6. Name the concrete next step.
7. Remind the user of the done criteria in `CLAUDE.md`'s **Scope** section, and which of them are now met vs still open.
