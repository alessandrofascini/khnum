# Status

## Current

| Task                                                                  | Stage                                | Mode                  | Models                                                                       | Ultracode              | Updated    |
| --------------------------------------------------------------------- | ------------------------------------ | --------------------- | ---------------------------------------------------------------------------- | ---------------------- | ---------- |
| Docs: Shape, Ennead and events guides (issue #15 done, see Decisions) | Build (docs written, checks pending) | AFK (from 2026-12-28) | Tiered: cheap `claude-haiku-5-5` low; top `claude-haiku-5-5` high (user-set) | off (phrase not typed) | 2026-12-27 |

## Worktrees

```mermaid
gitGraph
  commit id: "da97fdf"
  branch "fix/issue-15-event-types"
  commit id: "pending"
```

| Worktree path                                | Branch | Task | Stage            | Last commit                                                         | Next step                                | Tier |
| -------------------------------------------- | ------ | ---- | ---------------- | ------------------------------------------------------------------- | ---------------------------------------- | ---- |
| /home/fascio/projects/github/net-worth/khnum | main   | #15  | Stale (git wins) | 8240d49 Merge pull request #19 from alessandrofascini/release/1.1.0 | none for #15; waiting for your next task | top  |

## Tasks

| #   | Task                                                                                                         | File or symbol                                                   | Check                                                                    | Tier                         | State                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------- | ------------------------------------------------------------------------- |
| 1   | Keep the typed overloads for `addEventListener` and `removeEventListener` (already in the working tree)      | `src/clay.ts`: `addEventListener`, `removeEventListener`         | Issue repro compiles on `typecheck`; `npm test` passes                   | cheap (apply) / top (review) | done on main in 16ab5c5 (verified 2026-12-28: tree clean, no diff)        |
| 2   | Add a type-level regression test for the issue #15 repro                                                     | new file under `tests/`                                          | Fault: remove the overloads, show the `TS2339` error; restore, show pass | cheap                        | done on main: `tests/types/clay-events.test.ts` (16ab5c5)                 |
| 3   | Keep the `src/mold.ts` edits out of this change (they are not part of #15)                                   | `src/mold.ts`                                                    | none                                                                     | none                         | excluded, needs your call                                                 |
| 4   | Commit to the task branch; no push, no PR                                                                    | git                                                              | `npm run typecheck`, `npm test`, `npm run format:check`, `npm run build` | top                          | done: typecheck, 153 tests, format:check pass; build not run              |
| 5   | khnum-todo.md item 2: addEventListener over on* handlers, in USAGE.md and docs/mold-and-clay.md, with a test | `USAGE.md`, `docs/mold-and-clay.md`, `tests/docs-guides.test.ts` | fault: listener never attached before the move; restored and passing     | cheap (text) / top (review)  | done: verified by adversarial review; committed on docs/project-structure |

## Decisions

| Date       | Decision                                                     | Reason                                                                             | By                    |
| ---------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------- | --------------------- |
| 2026-12-27 | Task is issue #15                                            | You chose it; it is the only open issue with a local patch in the tree             | user                  |
| 2026-12-27 | ATTENDED mode                                                | Your answer                                                                        | user                  |
| 2026-12-28 | AFK mode from the user's "AFK" message                       | Switched mid-task; take the recommended option at each gate                        | user                  |
| 2026-12-28 | Guides in `docs/` as task guides, README keeps the reference | README already documents the API; guides avoid repeating it                        | AFK                   |
| 2026-12-28 | Guides stay on branch `docs/project-structure`               | Same docs series; no new branch                                                    | AFK                   |
| 2026-12-28 | `tests/docs-guides.test.ts` checks the guides' claims        | The guides state behavior; a test keeps them honest                                | AFK                   |
| 2026-12-28 | Added `docs/mold-and-clay.md` as the next AFK item           | `mold` and `Clay` are used in every example and had no guide                       | AFK                   |
| 2026-12-28 | Added `docs/troubleshooting.md` as the next AFK item         | Pitfalls from the guides had no single place; each entry has a test                | AFK                   |
| 2026-12-28 | Tested the ESLint boundary rule in a scratch project         | You asked for the test; installed outside the repo, logged in tools.md             | user                  |
| 2026-12-28 | Centered the README logo with `<p align="center">`           | GitHub's markdown API drops the `style` centering and keeps only `max-width`       | user                  |
| 2026-12-28 | Kept `assets/logo-mark.svg`                                  | Your answer                                                                        | user                  |
| 2026-12-27 | Tiered models, top tier `claude-haiku-5-5` at high           | Your answer. The brief default is `claude-opus-5-5`; you named haiku, so I used it | user                  |
| 2026-12-27 | Ultracode stays off                                          | You answered Yes, but the phrase was not in your reply                             | user                  |
| 2026-12-27 | No attribution lines in commits                              | Your answer                                                                        | user                  |
| 2026-12-27 | No push, no PR, no merge                                     | Hard limits, and no instruction to push                                            | brief §14             |
| 2026-12-27 | `src/mold.ts` edits are out of scope for #15                 | Not related to the issue; the brief says to finish one task first                  | pending your approval |
| 2026-12-27 | No maps created                                              | One small change; no areas to map yet                                              | pending your approval |

## Gate outline

1. Keep the existing typed overloads in `src/clay.ts` (the issue #15 proposal, already in the working tree).
2. Add a type regression test for the `events.ts` repro, and prove it fails without the overloads.
3. Run the full gate, commit to `fix/issue-15-event-types`, and do not push.

Options:

- A. Go with the plan above (recommended).
- B. Also include the `src/mold.ts` edits in this commit.
- C. Skip the regression test and rely on the typecheck only.
