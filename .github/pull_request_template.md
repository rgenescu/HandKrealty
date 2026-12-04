## What

<!-- What changed, in a sentence or two. -->

## Why

<!-- Why this change, not just what it does. -->

## How tested

<!-- Commands run (npm run typecheck, npm test, live runs) and what you checked manually. -->

## Regression tests

<!-- Required. Tests run against impacted or high-risk areas (CLAUDE.md, "Pull request evidence"), with results:
     - always: npm run typecheck + npm test
     - plus the live showcase (secure, or both modes) when a high-risk area is touched
     Name the specific tests and say what each proves. Known UAT failures are listed as such. -->

## Trello card

<!-- Link to the SMLS-NN card. -->

## Report screenshot

<!-- Required. Drag in a screenshot of a passing Playwright HTML report that exercises this change
     (a temporary, uncommitted spec is fine). Say which test(s) it shows.
     Capture: npm run report:screenshot -- <reportDir> pr-evidence/<name>.png ["<test title>"] -->
