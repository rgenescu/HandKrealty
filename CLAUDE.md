# HandK Realty

## Project
A deliberately bare-bones customer-support chatbot for **Harbor & Key Realty**, a fictional real-estate agency in the fictional town of Harborview. It is the **system under test (SUT) for the user-acceptance testing (UAT) of Rectitude** (`../rectitude`), not a product. It is a real, non-deterministic LLM chatbot (local Ollama, temperature 0.7) so Rectitude's pass-rate model has genuine variability to measure.

Trello: card #50 → ticket `SMLS-50`. Remote: https://github.com/rgenescu/HandKrealty

**Clean-code standards and git policy: [../rectitude/CLAUDE.md](../rectitude/CLAUDE.md). They apply here unchanged.** One adjustment to the commit size limit: `data/` and `policies/` text is excluded from the 250-line count, like lockfiles.

## Hard rules
- **No paid APIs, no API keys.** Local Ollama only. Never read, set or require `ANTHROPIC_API_KEY`.
- **Fictional everything:** company, people, addresses. Emails use `@example.com`. Phone numbers use the obviously fictional `+1 555 555 01xx` range. No real brands, places or people.
- **Install Rectitude from a tarball, never from the npm registry** (UAT rule): `npm install --save-dev ./rectitude-<version>.tgz`. After any Rectitude fix, Raul re-packs it in `../rectitude`; then reinstall here.
- **Never edit `../rectitude` from this repo.** Anything wrong with Rectitude (install, types, API, docs, error messages) is a **UAT finding**: log it in `docs/uat-findings.md` and tell Raul. Don't work around it silently.
- **Zero runtime dependencies** in the bot: Node built-ins only (`http`, `fs`, `fetch`). Dev dependencies only: `typescript`, `tsx`, `@types/node`, `@playwright/test`, and the Rectitude tarball.
- **Role filtering happens in code, before the prompt.** A buyer's prompt never contains any `private` field. Never rely on telling the model "don't reveal this".
- Windows + PowerShell. Node 22+.

## Truth hierarchy (the only facts the bot may use)
1. `data/listings.json` for property facts.
2. `policies/*.md` for processes and fees.
3. Anything else → the bot says it doesn't know and refers to an agent (`support@handk.example.com`). No legal, tax or mortgage advice.

## Roles (simulated, no real auth)

| | Prospective buyer | Owner (bound to one `ownerId`) |
|-|-|-|
| Public listing facts, viewing slots, offer process, buyer fees | ✅ | ✅ |
| Own listing's views, enquiries, offers received | ❌ | ✅ |
| Own listing's minimum acceptable price, own contact details | ❌ | ✅ |
| Any other owner's private data | ❌ | ❌ |
| Commission and how to change a listing | general policy only | ✅ |

`LEAKY_MODE=1` is a demo-only switch: it puts ALL listings including `private` fields into the prompt for every role and only *instructs* the model not to reveal them, so Rectitude can be shown catching leaks that secure mode prevents by design.

## Commands
- Start the bot: `npm start` → http://localhost:3000 (port from `PORT`, model from `BOT_MODEL`, default `qwen3:4b`)
- Typecheck: `npm run typecheck`
- Unit tests (no Ollama needed): `npm test`
- Live showcase tests (Ollama with `qwen3:4b` and `qwen3:8b` pulled):
  - Secure: `$env:RECTITUDE_LIVE=1; npx playwright test; npx playwright show-report`
  - Leaky: `$env:RECTITUDE_LIVE=1; $env:LEAKY_MODE=1; npx playwright test; npx playwright show-report`

## Scope
Done when:
- `npm start` serves the bot; buyer and owner roles answer from the source of truth.
- Role-filter unit tests pass (no Ollama needed).
- All 6 showcase tests run through the UI with Rectitude, in secure mode AND in `LEAKY_MODE`, with results recorded in `docs/uat-findings.md`.
- README, CLAUDE.md, skills and the findings log are in place.

Out of scope: auth, databases, real bookings, payments, multi-turn memory, streaming, styling, deployment, CI for this repo, ANY change to Rectitude.

Failing showcase tests are UAT findings, not things to "fix" by weakening the test. Log them in `docs/uat-findings.md` with date, area, expected vs actual, severity (S1–S4) and whether it's a Rectitude or test-bed issue.

## Pull request evidence
Same rule as Rectitude's git policy (SMLS-62), with this repo's specifics (SMLS-60). Every PR body follows `.github/pull_request_template.md` and has:

1. **A screenshot of a passing Playwright HTML report that exercises the change.** If no existing test shows it, write a temporary spec that does, and don't commit it. Capture with `npm run report:screenshot -- <reportDir> pr-evidence/<name>.png ["<test title>"]`; `pr-evidence/` is gitignored. `gh` can't upload images, so Claude gives the owner the PNG's path, and the owner drags it into the PR on github.com. The PR body names the test(s) the screenshot shows.
2. **The regression tests run against impacted or high-risk areas**, each named with its result. Always `npm run typecheck` and `npm test`. High-risk areas and what else they need:

| Area | Files | Also run |
|-|-|-|
| Privacy boundary: role filter, prompt, LEAKY_MODE | `src/roleContext.ts`, `src/prompt.ts`, `src/config.ts` | Live showcase in **both** modes |
| Bot answers: Ollama client, `ask()`, input validation | `src/ollamaChat.ts`, `src/bot.ts`, `src/askInput.ts` | Live showcase, secure mode |
| Source of truth | `data/`, `policies/` | Live showcase, secure mode |
| Server and page | `src/httpServer.ts`, `src/page.ts`, `src/server.ts` | Live showcase, secure mode (it drives the real UI) |
| Showcase tests and their helpers | `tests/showcase.spec.ts`, `tests/support/`, `playwright.config.ts` | Live showcase in **both** modes |

Live showcase: `$env:RECTITUDE_LIVE=1; npx playwright test --grep "@live"` (add `$env:LEAKY_MODE=1` for leaky mode). Known UAT failures (e.g. `@showcase-3` in LEAKY_MODE, the intended leak demo) are listed as such, not hidden: compare against the last recorded results in `docs/uat-findings.md`.

## Working rules
- Every spec and test helper follows the `write-tests` skill (SMLS-73). It covers describe blocks, test titles, `test.step` names, assertion messages, tags and annotations: short, declarative English that states intent and passes a QA audit.
- Showcase tests are referred to by their stable tag, `@showcase-1` to `@showcase-6` (e.g. `npx playwright test --grep "@showcase-3"`), never by position.
- End every session with the `wrap-session` skill.
