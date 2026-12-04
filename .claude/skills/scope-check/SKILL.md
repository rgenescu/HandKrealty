---
name: scope-check
description: Check a proposed change to the HandK Realty test bed against its scope and out-of-scope list before building it. Use before starting any non-trivial task, and whenever a request seems to expand beyond what was asked.
---

## Inputs
A short description of the proposed change or task.

## Steps

1. Read `CLAUDE.md`'s **Scope** section for the done criteria and the out-of-scope list.
2. Classify the proposed change as one of:
   - **In scope** — directly serves the test bed's done criteria (a bot that Rectitude can be UAT'd against).
   - **Partially in scope** — part of it serves the test bed, part doesn't.
   - **Out of scope** — on the out-of-scope list (auth, databases, real bookings, payments, multi-turn memory, streaming, styling, deployment, CI, any change to Rectitude) or makes the bot more of a product than a test bed.
3. Output the verdict with one line of reasoning tied to the specific done criterion or out-of-scope item it maps to.
4. Anything that needs a change in Rectitude is out of scope by definition: it becomes an entry in `docs/uat-findings.md`, never a code change here.
5. If out of scope (fully or partially), suggest a one-line Trello card title for the "Later / Parking lot" list, and recommend proceeding only with the in-scope portion unless told otherwise.
