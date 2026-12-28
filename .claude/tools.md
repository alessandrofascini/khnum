# Tools

| Tool                       | Method                               | Version                   | Reason                    | Status                                                                            |
| -------------------------- | ------------------------------------ | ------------------------- | ------------------------- | --------------------------------------------------------------------------------- |
| node, npm                  | already installed (`/usr/local/bin`) | node v24.15.0, npm 12.0.2 | run the project scripts   | ok                                                                                |
| tsc                        | already installed (`~/.local/bin`)   | 7.0.2                     | type-check                | ok                                                                                |
| vitest                     | project devDependency                | 5.0.1                     | unit tests                | ok                                                                                |
| typescript-language-server | already installed (`~/.local/bin`)   | 6.0.3                     | symbol lookup             | installed, not yet used                                                           |
| tree-sitter                | already installed (`~/.local/bin`)   | not checked               | structure queries         | installed, grammar not checked                                                    |
| rg                         | already installed                    | not checked               | text search for anchors   | ok                                                                                |
| gh                         | not installed                        | none                      | GitHub PR and issue reads | missing; the REST API via `curl` was used instead. Not installed, pending your OK |
