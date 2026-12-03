# Monster Yahtzee execution record

## Scope

Implement the three-gene, ten-round Monster Yahtzee prototype and verify its
browser build.

## Workstreams

| Workstream | Owned surface | Acceptance evidence |
| --- | --- | --- |
| Rules | `src/genetics.ts`, `src/game.ts`, tests | Loci, rerolls, contracts, and rounds pass. |
| Save | `src/save.ts`, tests | Valid saves restore safely. |
| UI | `src/main.ts`, HTML, CSS | Pair choice, rolls, scores, and end state work. |
| Art | `src/monsters.svg`, build copy | SVG parses and eight phenotypes render. |
| Docs | `README.md`, `docs/CHANGELOG.md` | Local play and release commands are accurate. |

## Integration gates

- The build copies the external SVG asset used by the browser interface.
- `./check_codebase.sh` passes after all workstreams merge.
- `./build_github_pages.sh` produces a loadable `dist/` game.
- Browser tests cover parent selection, held rerolls, scoring, saved progress,
  and narrow-screen play.
