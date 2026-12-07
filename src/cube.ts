// The 3x3x3 cube of this entry, as the kit's cube.mjs represents it (corner and edge permutations and orientations).
// The facelet string is Kociemba's: 54 letters, faces U R F D L B read row by row, each facelet numbered 1 to 9 here
// as Kociemba's cube definition counts them (U1 U2 U3 / U4 U5 U6 / U7 U8 U9, and so on).
import { Cube } from './cubejs.mjs';

const CORNER_FACELET = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const EDGE_FACELET = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
  [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
export const FACES = 'URFDLB';
const N = { U: 0, R: 1, F: 2, D: 3, L: 4, B: 5 };

// The cube a facelet string names, or null when it names none a cube can be in (bad letters, centres, a piece twice,
// parity: Cube.fromFacelets re-renders it and compares).
export function parseFacelets(s) {
  if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  const usedC = new Set(), usedE = new Set();
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  for (let i = 0; i < 8; i++) {
    const a = CORNER_FACELET[i];
    let o = 0;
    while (o < 3 && s[a[o]] !== 'U' && s[a[o]] !== 'D') o++;
    if (o === 3) return null;
    const x = N[s[a[o]]], y = N[s[a[(o + 1) % 3]]], z = N[s[a[(o + 2) % 3]]];
    let j = -1;
    for (let q = 0; q < 8; q++) {
      const c = CORNER_COLOR[q];
      if (N[c[0]] === x && N[c[1]] === y && N[c[2]] === z) { j = q; break; }
    }
    if (j < 0 || usedC.has(j)) return null;
    usedC.add(j);
    cp[i] = j; co[i] = o;
  }
  for (let i = 0; i < 12; i++) {
    const a = EDGE_FACELET[i];
    const x = N[s[a[0]]], y = N[s[a[1]]];
    let j = -1, o = 0;
    for (let q = 0; q < 12; q++) {
      const e = EDGE_COLOR[q];
      if (N[e[0]] === x && N[e[1]] === y) { j = q; o = 0; break; }
      if (N[e[0]] === y && N[e[1]] === x) { j = q; o = 1; break; }
    }
    if (j < 0 || usedE.has(j)) return null;
    usedE.add(j);
    ep[i] = j; eo[i] = o;
  }
  const c = new Cube({ cp, co, ep, eo });
  return c.toFacelets() === s ? c : null;
}

// Moves in their numbers (face x 3 + power, as the kit's cube.mjs and min2phase number them) and back.
export const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

export function moveNames(moves) {
  return moves.map(moveName).join(' ');
}

export function parseMoves(text) {
  const out = [];
  for (const tok of String(text).split(/\s+/)) {
    if (tok === '') continue;
    const m = /^([URFDLB])([2']?)$/.exec(tok);
    if (m === null) return null;
    out.push(FACES.indexOf(m[1]) * 3 + (m[2] === '' ? 0 : m[2] === '2' ? 1 : 2));
  }
  return out;
}
