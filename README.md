# rubiks-cube-solver-pasta-lavista

An entry for make.fun's [rubiks-cube-solver-01](https://make.fun/c/rubiks-cube-solver-01-run-20261206/kit) bounty.
`main.ts` reads `/input/<id>/cube.txt` (a Kociemba facelet string) for each of `i001`..`i010` and writes the moves that
solve it to `/output/<id>/solution.txt`, or an empty line when the file names no solvable cube.

## How it solves

The search itself is [min2phase](https://github.com/cs0x7f/min2phase.js) (Chen Shuang's two-phase solver, MIT), bundled
unchanged as `src/min2phase.js` and driven along a ladder of depths: each rung is a length the search may not exceed and
a probe budget it may not spend, run from the short lengths up so that a cube within 16 or 17 moves answers before the
deep searches start, and taking the shortest answer any rung finds.

Everything about the ladder is a count, never a clock: the same cube and the same rung do the same work, so two
executions of the entry write the same bytes. The probe budgets were fitted to the practice set so that a whole set
finishes well inside the competition's 60 s wall.

Every answer is replayed on `src/cubejs.mjs` (the kit's own cube model, MIT, from cubejs 1.3.2) before it is written;
`src/cube.ts` validates the facelet string against the standard corner and edge tables first, and a cube that fails
validation, or that no rung solves, gets min2phase's ordinary answer or an empty line rather than someone else's.

## Running it locally

```sh
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22 runs `main.ts` directly (types stripped), with nothing to install.

## Licences

`LICENSE` covers `main.ts` and `src/cube.ts` (MIT). The two bundled libraries keep their own MIT licences in `licences/`.
