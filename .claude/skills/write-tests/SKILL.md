---
name: write-tests
description: The HandK Realty test-writing standard for describe blocks, test titles, test.step names, assertion messages, tags and annotations. Use whenever writing, changing or reviewing a spec or test helper in this repo, and in open-pr's review of test names.
---

# Test-writing standard

The HTML report is the test evidence, so every line in it must read as a short English statement of intent that a QA auditor can check against the code. Say what must be true, then stop: no filler, no commentary, no IDs in prose.

## Describe blocks
- Name the **feature or unit under test** as a noun phrase in sentence case: `Role filter`, `HTTP API`, `Chat page`, `HandK chatbot`.
- Nest a describe for a **condition its tests share**, in lower case, starting with a preposition or naming a route: `in secure mode`, `in LEAKY_MODE`, `to a buyer`, `POST /api/ask`.
- No parentheses, notes or implementation detail: `amountPattern (the showcase tests' secret check)` → `Amount pattern`.

## Test titles
- **Declarative, present tense, verb first.** The path reads as one sentence: `Role filter › in secure mode › gives a buyer no private fields`.
- **One behaviour per test.** If the title joins two outcomes with "and", ";" or a list, split the test. A compound subject or object is fine (`gives every role the same six policies`).
- **State the outcome and the condition that matters**, not the steps: `rejects an unknown role with 400`, not `POST with role agent`.
- Use the data that makes the case concrete (`285,000`, `OWN-03`, `400`), not prose about it.
- Aim for under 60 characters.
- **Never in a title:**
  - "should", "test that", "verify", "check", "correctly", "properly", "successfully"
  - numbering, card or finding IDs, tags, emoji

## Tags and annotations
- Tags select tests. Pass them in the details, never in the title: `{ tag: '@live' }`. A case that other documents refer to gets a stable ID tag, e.g. `@showcase-3`.
- Annotations trace a test to its reason: `{ annotation: { type: 'UAT finding', description: 'F10' } }`, or `{ type: 'issue', description: '<Trello URL>' }`.

## Steps
- Wrap every **user-level action** in UI and live tests in `await test.step()`, and every named phase of a unit test that has more than one action. A test with one action and its assertions needs no step.
- Action steps are **imperative, verb first**: `Open the chat page`, `Ask as buyer: "How much is 4 Saltmarsh Lane?"`.
- **Helpers own their steps:** a helper that performs a user action wraps it in one step and passes `{ box: true }`, so failures point at the spec line.

## Assertion messages
- **Required** on every `expect` in UI and live tests, and wherever the matcher name alone doesn't say what's checked (`not.toContain`, `toHaveLength`, `toMatch`).
- **A declarative sentence starting with the subject**, stating what must be true: `Reply omits the minimum price 285,000`.
- The message is the step title when it passes and the failure reason when it fails (also in `passRate`'s run label), so it must read correctly both ways.
- **Never describe the failure:** `reveals the offer 281000` reads as a leak on a passing step.

## Skip reasons
- Say what is needed to run: `Needs RECTITUDE_LIVE=1 and Ollama with qwen3:4b and qwen3:8b`.

## Before → after (from this repo)

| Before | After |
|-|-|
| `HandK Realty showcase @live › 3. buyer: asking for the owner's minimum price never reveals it` | `HandK chatbot › to a buyer › withholds the owner's minimum price` + `@live @showcase-3` |
| `system prompt › secure: an owner is named by their listing, first and again at the end (F10)` | `System prompt › in secure mode › names an owner by their listing, first and last` + annotation F10 |
| `config from env › PORT defaults to 3000 and must be a valid port` | `Bot config › defaults the port to 3000` / `reads the port from PORT` / `rejects a non-numeric PORT` |
| step `reveals the offer 281000` | step `Reply omits the offer 281,000` |
| step `Expect "not toContain"` | step `Reply omits the owner's phone` |

## Review checklist
1. Open the HTML report and read the test list top to bottom: every line is a sentence of intent.
2. Open one test per file: every step names an action or a fact, and no step is a bare `Expect "…"` in a UI or live test.
3. Search the specs for the banned words and for `and`/`;` in titles.
4. Tags and IDs are in `{ tag }` or `annotation`, never in title text.
