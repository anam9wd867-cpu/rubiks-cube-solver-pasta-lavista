// rubiks-cube-solver-01 entry: solve each cube in /input/<id>/cube.txt and write the moves to /output/<id>/solution.txt.
//
// The search is min2phase (src/min2phase.js, cs0x7f/min2phase.js, MIT, unchanged), driven along a ladder of rungs:
// each rung is a length the answer may not exceed and a number of phase-2 probes it may spend. The cheap rungs run over
// the whole set first and answer a cube within 15 to 18 moves at once; two deep rungs then spend a counted budget, shared
// from one pot between all the cubes, looking for the 16 to 19 moves the practice set's scrambles mostly allow. A probe
// costs about a quarter of a millisecond, so the pot is a ceiling of some tens of seconds rather than a clock reading:
// counts alone decide the work, so two executions write the same bytes, and a set of cubes that no search can answer
// still costs the pot and no more.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { Cube, parseMoves } from './src/cubejs.mjs';
import { parseFacelets, moveNames } from './src/cube.ts';

const require = createRequire(import.meta.url);
const min2phase = require('./src/min2phase.js');

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The cheap rungs, [length, probes], run over every cube before anything expensive starts, so no cube is left unanswered
// by a wall that comes early.
const CHEAP = [
  [16, 400],
  [17, 1000],
  [18, 3000],
  [21, 100],
  [20, 300],
];

// The deep rungs, best first: a length, the most probes one cube may spend, and the pot the whole set may spend between
// them. The practice set spends a few thousand probes, mostly inside the depth-19 rung; depth 18 is about a hundred
// probes a millisecond, so its budget stays small enough that a set nothing answers stays well inside 60 s.
const DEEP = [
  { depth: 19, perCube: 30000, pot: 60000 },
  { depth: 18, perCube: 4000, pot: 12000 },
];

/** What a rung answers, replayed on the kit's cube model: its moves (null when it answers nothing usable) and the probes
 * it spent. */
function rung(cube, depth, probes) {
  const search = new min2phase.Search();
  const answer = search.solution(cube.toFacelets(), depth, probes, 0, 0);
  const spent = typeof search.probe === 'number' ? search.probe : probes;
  if (typeof answer !== 'string' || answer.startsWith('Error')) return { moves: null, spent };
  const moves = parseMoves(answer);
  if (moves === null) return { moves: null, spent };
  const solves = Cube.fromFacelets(cube.toFacelets()).apply(moves).isSolved();
  return { moves: solves ? moves : null, spent };
}

const shortest = (one, two) => (two !== null && (one === null || two.length < one.length) ? two : one);

/** The cube a cube.txt names, or null when it names no solvable cube. */
function readCube(text) {
  const mine = parseFacelets(text);
  if (mine !== null) return mine;
  try {
    return Cube.fromFacelets(text);
  } catch {
    return null;
  }
}

// Every instance is read first: a name that is no solvable cube still gets its empty answer, and costs the rest nothing.
const instances = readdirSync(I).sort().map((id) => {
  let cube = null;
  try {
    cube = readCube(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  } catch {
    cube = null;
  }
  return { id, cube, best: cube !== null && cube.isSolved() ? [] : null };
});
const open = () => instances.filter(({ cube }) => cube !== null && !cube.isSolved());

for (const instance of open()) {
  for (const [depth, probes] of CHEAP) {
    instance.best = shortest(instance.best, rung(instance.cube, depth, probes).moves);
  }
}

// The deep rungs: a cube may spend up to the per-cube cap and the set up to the pot, which is spent in order.
for (const { depth, perCube, pot: ceiling } of DEEP) {
  let pot = ceiling;
  for (const instance of open()) {
    const share = Math.min(perCube, pot);
    if (share < 1000) break;
    const found = rung(instance.cube, depth, share);
    pot -= found.spent;
    instance.best = shortest(instance.best, found.moves);
  }
}

for (const { id, best } of instances) {
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best === null || best.length === 0 ? '\n' : moveNames(best) + '\n');
}
