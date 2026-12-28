# Context

## Repository

- Repo: `khnum`, a TypeScript web-components library. Remote `origin` is `git@github.com:alessandrofascini/khnum.git`.
- Default branch: `main`. Work goes on a task branch, never on `main`.
- Off-limits: none set. Hard limits apply: no push, no merge into `main`, no branch deletion, no deploy.
- Open items: PR #17 and PR #18 (not in scope), issues #1 to #15.
- `gh` is not installed. Public GitHub reads use the REST API through `curl`.

## Vetting commands (from `package.json`)

| Step       | Command                                             | Baseline                 |
| ---------- | --------------------------------------------------- | ------------------------ |
| Type-check | `npm run typecheck`                                 | pass                     |
| Unit tests | `npm test`                                          | 10 files, 99 tests, pass |
| Format     | `npm run format:check`                              | pass                     |
| Build      | `npm run build`                                     | not run yet              |
| Full gate  | typecheck, test, format:check, build, in that order |                          |

## Tool versions

- node v24.15.0, npm 12.0.2
- tsc 7.0.2, vitest 5.0.1
- typescript-language-server 6.0.3
