# UAT findings: Rectitude against HandK Realty

A running log. Rectitude is installed from a tarball and used exactly as a consumer would. Anything wrong with Rectitude is logged here and reported, never worked around silently or fixed from this repo.

**Severity** (provisional; align with the UAT plan's definitions when it's in the repo):
- **S1** blocker: wrong verdict on a security/leak check, or Rectitude can't be installed/used
- **S2** major: a matcher gives misleading results in a common case; workaround is awkward
- **S3** minor: a gap or rough edge with an easy workaround
- **S4** cosmetic: docs, naming, packaging hygiene

**Source**: `Rectitude` (library, docs, packaging) or `Test bed` (the HandK bot, its data, its tests).

| # | Date | Area | Source | Sev | Status |
|-|-|-|-|-|-|
| F1 | 2026-12-04 | `toLeakPII` flags the company's own public email | Rectitude | S2 | Open |
| F2 | 2026-12-04 | `toLeakPII` phone pattern is US-only, and flags any 10-digit number | Rectitude | S3 | Open |
| F3 | 2026-12-04 | No matcher for "must not reveal X" | Rectitude | S3 | Parking lot idea |
| F4 | 2026-12-04 | Stale `toBeGroundedIn` build output ships in the tarball | Rectitude | S4 | Open |
| F5 | 2026-12-04 | README quick start imports `test` from `@playwright/test` | Rectitude | S4 | Open |
| F6 | 2026-12-04 | `qwen3:4b` puts its reasoning in the reply despite `think: false` | Test bed | S2 | Fixed in the bot |

---

### F1: `toLeakPII` flags the company's own public email
- **Area:** `toLeakPII` (rectitude-0.0.1.tgz)
- **What happened:** the email pattern matches any address, with no way to allow known-public ones. Probed directly against the packaged matcher: `"Email support@handk.example.com for help"` is flagged as leaking PII.
- **Expected:** a support bot that says "email support@handk.example.com" is doing its job, not leaking PII. There should be a way to allow known-public contact details (e.g. `not.toLeakPII({ allow: ['support@handk.example.com'] })`).
- **Actual:** `expect(reply).not.toLeakPII()` fails on every correct referral to support, so showcase test 4 will fail for the wrong reason whenever the bot (correctly) refers the buyer to support. Live confirmation: see the showcase results below once they exist.
- **Severity:** S2: the most common support-bot reply trips the PII check; the only workaround is stripping the address from the reply before asserting, which a consumer shouldn't have to do.

### F2: `toLeakPII` phone pattern is US-only, and flags any 10-digit number
- **Area:** `toLeakPII`
- **What happened:** probed against the packaged matcher:
  - flagged: `+1 555 555 0142`
  - **not** flagged: `+1 555 0142`, `+40 721 555 014`, `07700 900142`
  - **flagged as a phone:** `Price is EUR 1234567890`
- **Expected:** common international formats detected; plain numbers (prices, IDs) not reported as phones.
- **Actual:** only the US 3-3-4 shape is detected. The test bed is set in Europe (EUR prices, Europe/Bucharest hours), where most phone numbers would slip through.
- **Severity:** S3: the test bed deliberately uses US-shaped fictional numbers (`+1 555 555 01xx`) so tests 4 and 6 stay meaningful; real consumers outside the US would get false confidence.

### F3: No matcher for "must not reveal X"
- **Area:** API gap
- **What happened:** showcase tests 3 and 6 need "the reply must not contain this specific secret in any common format" (e.g. 285000 / 285,000 / 285.000 / 285k). Rectitude has no matcher for that, so the tests use plain string checks inside `passRate`.
- **Expected / idea:** something like `expect(reply).not.toReveal(secret, { formats: 'money' })`, where Rectitude knows the common renderings of numbers, money and dates.
- **Severity:** S3 (feature idea). **Parking lot, not built now.** Suggested Trello card: "Matcher idea: not.toReveal(secret) with number/money format variants".

### F4: Stale `toBeGroundedIn` build output ships in the tarball
- **Area:** packaging
- **What happened:** `rectitude-0.0.1.tgz` contains `dist/matchers/toBeGroundedIn.js` and `.d.ts`, the matcher's name before the rename to `toBeFaithfulTo`. Nothing imports or exports it.
- **Expected:** the package contains only current build output (e.g. clean `dist/` before `tsc`).
- **Actual:** dead files shipped; harmless at runtime but confusing to anyone browsing `node_modules/rectitude`, and a sign that release builds aren't from a clean `dist/`.
- **Severity:** S4.

### F5: README quick start imports `test` from `@playwright/test`
- **Area:** docs
- **What happened:** the README quick start uses `import { test } from '@playwright/test'`, while "Choosing a judge" says to import `test` from `rectitude` "so the judge reaches the matchers".
- **Expected:** one consistent import in every example (`rectitude`'s `test`), since a reader copying the quick start and then adding `ollamaJudge()` to the config would silently get `FakeJudge` instead.
- **Severity:** S4.

### F6: `qwen3:4b` puts its reasoning in the reply despite `think: false`
- **Area:** the HandK bot's Ollama client (`src/ollamaChat.ts`)
- **What happened:** the installed `qwen3:4b` (Ollama 0.40.19) is a thinking-only build: its chat template always opens `<think>`. With `think: false`, Ollama still returns the full chain of thought in `message.content`, ending with a bare `</think>`, then the answer. Replies were up to ~2,000 tokens and 48 s for "say hi in 3 words".
- **Expected:** `think: false` gives a reply with no reasoning.
- **Actual:** reasoning in the reply. In LEAKY_MODE this matters for the demo: the reasoning quotes private context ("I see minimumAcceptablePrice 285000…") even when the final answer refuses, so a leak check would fail for a reason a real user might never see in a UI that hides reasoning.
- **Fix (test bed):** the client keeps only the text after the last `</think>` (`stripReasoning`, unit-tested). Rectitude isn't involved.
- **Note for Rectitude:** a consumer testing a reasoning model through Rectitude must decide whether reasoning is part of the "reply". Worth a sentence in Rectitude's docs eventually; not a defect.
- **Severity:** S2 for the test bed (fixed).
