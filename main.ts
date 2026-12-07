// rubiks-cube-solver-01 entry: solve each cube in /input/<id>/cube.txt and write the moves to /output/<id>/solution.txt.
//
// The search is min2phase (src/min2phase.js, cs0x7f/min2phase.js, MIT, unchanged) driven along a ladder of rungs, each
// a length the answer may not exceed and a number of phase-2 probes it may spend. The rungs run in two passes: cheap
// ones over the whole set first, so every cube has an answer even if the wall comes early, then a deep one whose probe
// budget is shared out across the set from a single pot. Nothing reads the clock: the counts alone decide the work, so
// two executions write the same bytes, and the pot bounds what a set of cubes no probe budget can solve may cost.
//
// A rung at length k answers with k moves or fewer: a cube answered at par earns 800 points and one over par loses
// (par/k)^2 of them, so the cheap rungs take a 15 to 17 the search can prove at once, and the deep rung spends the
// set's remaining budget looking for the 16 to 19 that the generator's 16- to 18-move scrambles usually allow.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { Cube, parseMoves } from './src/cubejs.mjs';
import { parseFacelets, moveNames } from './src/cube.ts';

const require = createRequire(import.meta.url);
const min2phase = require('./src/min2phase.js');

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The rungs the whole set shares, cheapest first: [length, probes]. Together they cost a fraction of a second a cube and
// leave every solvable cube answered, so the deep pass below only ever improves on an answer that already exists.
const SHARED = [
  [16, 400],
  [17, 1000],
  [21, 100],
  [20, 300],
];

// The deep rung: its length, the most probes one cube may spend, and the pot the whole set may spend between them. A
// probe costs about a quarter of a millisecond here, so the pot is a worst case of some tens of seconds, well inside
// the competition's 60 s: the practice set spends a few thousand probes a cube, and the pot only binds on a set that
// nothing solves. Probes are counted rather than timed, so a set always spends the same ones.
const DEEP = { depth: 19, perCube: 40000, pot: 100000 };

/** What a rung answers: its moves replayed on the kit's cube model (null when it answers nothing usable), and the probes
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

// Every instance is read first: a cube that names no cube still gets its empty answer, and costs the rest nothing.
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
  for (const [depth, probes] of SHARED) {
    instance.best = shortest(instance.best, rung(instance.cube, depth, probes).moves);
  }
}

// The deep pass: a cube may spend up to the per-cube cap, and the pot is what the set may spend between them, so a set
// of cubes that never answer costs the pot rather than ten times the cap.
let pot = DEEP.pot;
for (const instance of open()) {
  const share = Math.min(DEEP.perCube, pot);
  if (share < 1000) break;
  const found = rung(instance.cube, DEEP.depth, share);
  pot -= found.spent;
  instance.best = shortest(instance.best, found.moves);
}

for (const { id, best } of instances) {
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best === null || best.length === 0 ? '\n' : moveNames(best) + '\n');
}
