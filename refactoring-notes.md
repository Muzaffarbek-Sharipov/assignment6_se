# Refactoring notes – Assignment 6

Branch: `refactor`, merged into `main` through PR #1. Starter commit: `d1872b9`.
All line numbers in the "Smell" sections refer to the starter code.

## 1. Baseline

Saved before touching any code, in `evidence/before/`:

| File | Result |
| --- | --- |
| `lint.txt` | 9 warnings, 0 errors |
| `test.txt` | 4 / 4 tests pass |
| `cli-output.txt` | sample report from `npm start` |

ESLint warnings used as first evidence:

| Location | Rule | Message |
| --- | --- | --- |
| `src/format.js:9:68` | no-magic-numbers | 3600000 |
| `src/report.js:28:8` | max-lines-per-function | `buildMaintenanceReport` has 81 lines (max 40) |
| `src/report.js:28:8` | max-statements | 44 statements (max 18) |
| `src/report.js:28:8` | complexity | 17 (max 6) |
| `src/report.js:68:23` | no-magic-numbers | 72 |
| `src/report.js:70:51` | no-magic-numbers | 24 |
| `src/report.js:79:36` | no-magic-numbers | 3 |
| `src/week.js:13:40` | no-magic-numbers | 3600000 |
| `src/week.js:13:51` | no-magic-numbers | 24 |

ESLint did not flag everything. The duplicated date code, the `statusRank` table, the label strings and the one-letter names were found by reading the code. The magic-number warnings pointed to the two files with the duplicate.

## 2. Smells, refactors and benefits

### RF-01 – Duplicated logic (date math)

**Smell.** The same steps appear twice:

- `src/format.js:2-9` (`hoursSince`) – `new Date(createdAt)`, `new Date(nowText)`, NaN check, `/ 3600000`
- `src/week.js:6-13` (`isOverdueFor`) – `new Date(createdAt)`, `new Date(nowText)`, NaN check, `/ 3600000`

**Refactor.** Added `src/time.js` with one helper, `elapsedHours(fromText, toText)`. It returns the exact (unrounded) hours or `NaN`. `hoursSince` now just floors and clamps that value. `isOverdue` compares it to the threshold. `NaN >= 24` is `false`, so the old "invalid date is not overdue" behaviour still holds without a separate branch. The milliseconds-per-hour value now has a name, `MS_PER_HOUR`.

**Benefit.** Date parsing and validation live in one place, so a fix (e.g. timezone handling) only has to be made once. Both `3600000` warnings are gone.

### RF-02 – Long function

**Smell.** `src/report.js:28-118`, `buildMaintenanceReport`: 81 lines, 44 statements, complexity 17. It validated input, counted statuses, counted overdue items, computed priority, built rows, sorted and formatted the text, all in one loop plus two more blocks.

**Refactor.** Split it into one function per step:

| Step | Function |
| --- | --- |
| counting | `countRequests` |
| priority | `priorityFor` (plus `toReportRow`, which builds a row) |
| sorting | `sortRows` / `compareRows` |
| formatting | `formatReport` / `formatRow` |

`buildMaintenanceReport` is now 9 lines. It checks the input, builds rows, counts and formats. The summary is assembled as an array of lines joined with `\n` and then `trimEnd()`-ed, which gives the same string as the old `+= ...\n` approach.

**Benefit.** Each step can be read and changed alone, e.g. changing the sort order no longer means scrolling through the counting code. Every function is now within the lint limits (complexity ≤ 6, ≤ 40 lines, ≤ 18 statements).

### RF-03 – Hard-coded policy values

**Smell.** Business rules were literals spread across files:

- `src/report.js:68` – `72` (age that makes a request HIGH)
- `src/report.js:70` – `24` (age that makes a request MEDIUM)
- `src/report.js:79` – `3 / 2 / 1` priority ranks in a nested ternary
- `src/report.js:4-10` – `statusRank` table
- `src/report.js:12-26` – status labels hard-coded in an if-chain, and repeated again in the summary at `src/report.js:98-102`
- `src/week.js:2` – `"done"` as the closed status
- `src/week.js:13` – `24` (overdue threshold, same number as the MEDIUM threshold but a different rule)

**Refactor.** Created `src/policy.js` with `HIGH_PRIORITY_AGE_HOURS`, `MEDIUM_PRIORITY_AGE_HOURS`, `OVERDUE_AFTER_HOURS`, `CLOSED_STATUS`, `PRIORITY`, `PRIORITY_RANK`, `STATUS_RANK`, `STATUS_LABELS` and `DEFAULT_STATUS_LABEL`. `statusLabel` became a table lookup that falls back to `"Open"` like before. The summary lines are now generated from `STATUS_LABELS`, so the labels exist once.

**Benefit.** Changing a threshold or adding a status is a one-line change in one file. The two different `24`s now have different names, so they can change independently. All remaining magic-number warnings are gone.

### RF-04 – Unclear names and branching

**Smell.**

- `src/report.js:33` – `d` (list of report rows)
- `src/report.js:34` – `n` (total count)
- `src/report.js:65` – `x` (priority)
- `src/report.js:12` – `st` (status)
- `src/week.js:6-7` – `a`, `b` (creation time and now)
- `src/report.js:65-74` – four-branch if/else that assigns `x`, with two branches giving the same result
- `src/week.js` / `isOverdueFor` – the file has nothing to do with weeks

**Refactor.** Renamed `d → rows`, `n → total` (now simply `requests.length`), `x → priority`, `st → status`, `item → request` and `age → ageHours`. `a`/`b` disappeared with RF-01. The priority chain became two named predicates:

```js
function isHighPriority(request, ageHours) {
  return request.impact === "high" || ageHours >= HIGH_PRIORITY_AGE_HOURS;
}

function isMediumPriority(request, ageHours) {
  return request.impact === "medium" || ageHours >= MEDIUM_PRIORITY_AGE_HOURS;
}
```

`priorityFor` now reads as "high if…, medium if…, otherwise low". `week.js` was renamed to `overdue.js` and `isOverdueFor(createdAt, now, status)` to `isOverdue(request, now)`.

**Benefit.** The rule behind each priority is readable without tracing branches, and the names say what the values are.

## 3. Verification

- `npm test` was run after every commit. The 4 starter tests were not changed and pass at every step.
- Added `test/helpers.test.js` (4 tests) to cover the exact edges the refactor could break: invalid dates, negative ages, the 24h overdue boundary, `done` never being overdue, and the 24h/72h priority boundaries. I also ran the same edge cases against the original starter and got identical output.
- `npm start` output was compared with the baseline after every commit, and the final comparison is in `evidence/cli-comparison.txt` (no differences).

Final evidence in `evidence/after/`:

| File | Result |
| --- | --- |
| `lint.txt` | 0 warnings, 0 errors (was 9) |
| `test.txt` | 8 / 8 pass (4 starter + 4 new) |
| `cli-output.txt` | identical to `evidence/before/cli-output.txt` |

GitHub screenshots (repository, commit history, merged pull request, CI run, a refactor commit) are in `evidence/screenshots/`.

## 4. Commits

| Commit | Change |
| --- | --- |
| Save baseline lint, test and CLI output | evidence/before |
| RF-01 | shared `elapsedHours` helper |
| RF-02 | split `buildMaintenanceReport` |
| RF-03 | `src/policy.js` |
| RF-04 | names, predicates, `week.js → overdue.js` |
| Add boundary tests | `test/helpers.test.js` |
| Add refactoring notes and final evidence | this file, evidence/after |
