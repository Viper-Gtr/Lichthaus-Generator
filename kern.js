/* Lichthaus-Generator, Geometrie-Kern. MIT-Lizenz (siehe LICENSE), die Triangulierung unten steht unter der ISC-Lizenz von earcut.
   Alle Masse in mm.
   x = Breite, y = Tiefe (vorn bei y = 0), z = Hoehe. Das Haus ist eine Schale ohne Boden.
   Aussen- und Innenkoerper sind konvexe Koerper aus Halbraeumen, Fenster sind Tunnel durch die Wand.
   Das Netz wird direkt gebaut (kein CSG), jede Kante gehoert genau zwei Dreiecken. */
(function (root) {
'use strict';
const RAD = Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
function newell(P) {
  const n = [0, 0, 0];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return n;
}

/* ---------- Voreinstellungen ---------- */
const WALLS = ['front', 'back', 'left', 'right'];
const WNAME = { front: 'Vorn', back: 'Hinten', left: 'Links', right: 'Rechts' };
const FACES = WALLS.concat(['R0', 'R1', 'R2', 'R3']);
const DEF = {
  W: 46, D: 46, H: 78, wand: 1.6, etagen: 3,
  dach: 'sattel', neig: 64, first: 'y', neig2: 30, knick: 14, stuetze: true,
  fForm: 'rect', fB: 22, fH: 14, sV: 2, sH: 0, steg: 2.4, fLage: 50,
  f2Form: 'bogen', f2B: 12, f2H: 18, s2V: 1, s2H: 1, fTyp: ['a'],
  win: { front: [0, 1, 1], back: [1, 1, 1], left: [1, 1, 1], right: [1, 1, 1] },
  gab: { front: 1, back: 1, left: 0, right: 0 },
  gForm: 'rund', gB: 10, gH: 10, gLage: 35, gKreuz: false, gsV: 0, gsH: 0,
  tuer: 'front', tForm: 'rect', tB: 14, tH: 26, tVers: 0,
  dfN: 0, dfB: 10, dfH: 12, dfKreuz: true, dfLage: 45,
  kamin: 'kein', kSeite: 0, kU: 70, kV: 65, kGr: 8, kH: 12, kHohl: true, kWand: 1.2, kHut: 'flach', kSpH: 8,
  loch: false, lD: 2.5, lA: 5, lH: 5,
  boden: false, bodenS: 1.6, tlD: 39, tlX: 0, tlY: 0, tlZeig: true,
  fw: 'aus', fwE: [false, true, true], fwG: true, fwB: 2, fwA: 12, fwS: true,
  zg: 'aus', zgE: [true, false, false], zgL: 6, zgH: 2.4, zgF: 0.8, zgHell: 0,
  dz: 'aus', dzArt: 'ziegel', dzB: 5, dzH: 4, dzF: 0.8,
  br: 'aus', brT: ['h', 'h', 'h'], brG: 'vs', brB: 4, brL: 16, brF: 0.4, sturz: 'aus', kasten: 'aus', treppe: false, rinne: false, rohr: true, rohrU: 3, rT: 1,
  eR0: 0.5, eR1: 0.5, eR2: 0.5, eR3: 0.5, dR: 0.5,
  rand: 2, abst: 1.6
};
const PRESETS = {
  'Stadthaus': {},
  'Häuschen': { W: 62, D: 52, H: 38, etagen: 1, neig: 48, fB: 14, fH: 16, sV: 1,
    win: { front: [0], back: [1], left: [1], right: [1] }, gab: { front: 1, back: 1, left: 0, right: 0 },
    gForm: 'rund', gB: 12, gH: 12, gLage: 25, tB: 16, tH: 24,
    kamin: 'rund', kSeite: 0, kU: 25, kV: 70, kGr: 7, kH: 12, kHohl: false },
  'Dachfenster': { W: 50, D: 50, H: 52, etagen: 2, neig: 56, fB: 7, fH: 16, sV: 0,
    win: { front: [0, 3], back: [2, 2], left: [1, 1], right: [1, 1] }, gab: { front: 1, back: 1, left: 0, right: 0 },
    gForm: 'rund', gB: 7, gH: 7, gLage: 45, tB: 13, tH: 22,
    dfN: 2, dfB: 11, dfH: 13, dfKreuz: true, dfLage: 40,
    kamin: 'eckig', kSeite: 1, kU: 50, kV: 80, kGr: 8, kH: 10, kHohl: true },
  'Herzhaus': { W: 80, D: 55, H: 62, etagen: 1, neig: 50, fB: 10, fH: 18, sV: 1,
    win: { front: [0], back: [0], left: [1], right: [1] }, gab: { front: 1, back: 0, left: 0, right: 0 },
    gForm: 'herz', gB: 22, gH: 20, gLage: 30, tuer: 'keine', loch: true },
  'Walmhaus': { W: 64, D: 50, H: 44, etagen: 2, dach: 'walm', neig: 45, first: 'x',
    fForm: 'bogen', fB: 9, fH: 14, sV: 0, win: { front: [2, 3], back: [3, 3], left: [1, 1], right: [1, 1] },
    gab: { front: 0, back: 0, left: 0, right: 0 }, tForm: 'bogen', tB: 14, tH: 20,
    kamin: 'eckig', kSeite: 1, kU: 60, kV: 50, kGr: 8, kH: 10, kHohl: false },
  'Mansarde': { W: 58, D: 48, H: 36, etagen: 2, dach: 'mansard', neig: 72, neig2: 40, knick: 22, first: 'x',
    fForm: 'rect', fB: 8, fH: 12, sV: 0, win: { front: [2, 3], back: [3, 3], left: [1, 1], right: [1, 1] },
    gab: { front: 0, back: 0, left: 0, right: 0 }, tB: 13, tH: 18,
    dfN: 3, dfB: 8, dfH: 12, dfKreuz: false, dfLage: 40 },
  'Fachwerkhaus': { W: 72, D: 50, H: 50, etagen: 2, neig: 50, first: 'x', fForm: 'rect', fB: 8, fH: 11, sV: 1, sH: 1,
    win: { front: [3, 3], back: [2, 2], left: [2, 2], right: [1, 2] }, gab: { front: 0, back: 0, left: 1, right: 1 },
    gForm: 'rect', gB: 7, gH: 9, gLage: 40, tB: 12, tH: 21,
    kamin: 'eckig', kSeite: 0, kU: 20, kV: 75, kGr: 7, kH: 10, kHohl: true,
    fw: 'aussen', fwE: [true, true], fwG: true, fwB: 1.6, fwA: 10, rT: 0.8 },
  'Holzhaus': { W: 70, D: 52, H: 40, etagen: 1, neig: 42, first: 'x', fForm: 'rect', fB: 9, fH: 11, sV: 1, sH: 1,
    win: { front: [2], back: [2], left: [1], right: [1] }, gab: { front: 0, back: 0, left: 1, right: 1 },
    gForm: 'rect', gB: 6, gH: 8, gLage: 40, tB: 13, tH: 22,
    kamin: 'eckig', kSeite: 1, kU: 75, kV: 70, kGr: 7, kH: 9, kHohl: false,
    br: 'aussen', brT: ['h'], brG: 'vs', brB: 3.5, brL: 22, brF: 0.4, dz: 'aussen', dzArt: 'schindel', dzB: 5, dzH: 4,
    rinne: true, rohr: true, rohrU: 0, rT: 0.8 }
};

const FORMEN = ['rect', 'bogen', 'spitz', 'rund', 'herz', 'stern'];
function num(v, d, lo, hi) { v = +v; if (!isFinite(v)) v = d; return Math.min(hi, Math.max(lo, v)); }
const LIM = {
  W: [20, 250], D: [20, 250], H: [10, 240], neig: [10, 80], neig2: [5, 60], knick: [1, 200],
  fB: [2, 200], fH: [2, 200], sV: [0, 8], sH: [0, 8], f2B: [2, 200], f2H: [2, 200], s2V: [0, 8], s2H: [0, 8], steg: [0.8, 10], fLage: [10, 90],
  gB: [2, 200], gH: [2, 200], gLage: [5, 95], tB: [4, 200], tH: [4, 230], tVers: [-200, 200],
  dfN: [0, 8], dfB: [2, 100], dfH: [2, 100], dfLage: [5, 95],
  kU: [0, 100], kV: [0, 100], kGr: [3, 60], kH: [1, 100], kWand: [0.8, 5],
  lD: [1, 10], lA: [2, 30], lH: [1, 50], rand: [0.8, 10], abst: [0.8, 10],
  eR0: [0, 60], eR1: [0, 60], eR2: [0, 60], eR3: [0, 60], dR: [0, 30],
  kSpH: [1, 60], bodenS: [0.8, 4], tlD: [10, 80], tlX: [-150, 150], tlY: [-150, 150], fwB: [0.8, 6], rT: [0.4, 3], gsV: [0, 6], gsH: [0, 6],
  fwA: [5, 40], zgL: [2.5, 20], zgH: [1, 8], zgF: [0.4, 2], zgHell: [0, 60], dzB: [1.5, 20], dzH: [1, 15], dzF: [0.4, 3], rohrU: [0, 100],
  brB: [1.5, 15], brL: [4, 80], brF: [0.2, 2]
};
function normalize(Pin) {
  const P = JSON.parse(JSON.stringify(Object.assign({}, DEF, Pin || {})));
  for (const k in LIM) P[k] = num(P[k], DEF[k], LIM[k][0], LIM[k][1]);
  P.wand = [0.8, 1.2, 1.6, 2.0].includes(+P.wand) ? +P.wand : 1.6;
  P.etagen = Math.round(num(P.etagen, 1, 1, 6));
  for (const k of ['sV', 'sH', 'dfN']) P[k] = Math.round(P[k]);
  if (!['sattel', 'walm', 'kruppel', 'mansard', 'pult', 'flach'].includes(P.dach)) P.dach = 'sattel';
  if (P.first !== 'x') P.first = 'y';
  const win = {}, gab = {};
  for (const w of WALLS) {
    const a = Array.isArray(P.win && P.win[w]) ? P.win[w] : [];
    win[w] = [];
    for (let i = 0; i < P.etagen; i++) win[w].push(Math.round(num(i < a.length ? a[i] : (a.length ? a[a.length - 1] : 0), 0, 0, 12)));
    gab[w] = Math.round(num(P.gab && P.gab[w], 0, 0, 6));
  }
  P.win = win; P.gab = gab;
  if (!FORMEN.includes(P.f2Form)) P.f2Form = 'bogen';
  const ft = Array.isArray(P.fTyp) ? P.fTyp : [];
  P.fTyp = Array.from({ length: P.etagen }, (_, i) => (i < ft.length ? ft[i] : ft[ft.length - 1]) === 'b' ? 'b' : 'a');
  // frei belegte Waende: Liste von Oeffnungen {t: 'f' Fenster | 'g' Giebelmotiv, u, v, f?, b?, h?}, sonst null = Tabelle
  const frei = {};
  for (const w of FACES) {
    const a = P.frei && P.frei[w];
    frei[w] = Array.isArray(a) ? a.filter(o => o && isFinite(+o.u) && isFinite(+o.v)).slice(0, 60).map(o => {
      const r = { t: w[0] === 'R' ? 'd' : o.t === 'g' ? 'g' : 'f', u: num(o.u, 0, -50, 300), v: num(o.v, 0, -50, 600) };
      if (r.t === 'f' && o.ty === 'b') r.ty = 'b';
      if (FORMEN.includes(o.f)) r.f = o.f;
      if (o.b != null && isFinite(+o.b)) r.b = num(o.b, 10, 2, 200);
      if (o.h != null && isFinite(+o.h)) r.h = num(o.h, 10, 2, 200);
      return r;
    }) : null;
  }
  P.frei = frei;
  // frueher gab es nur ein Sprossenkreuz im Giebelmotiv
  if (P.gKreuz && !P.gsV && !P.gsH) { P.gsV = 1; P.gsH = P.gForm === 'herz' ? 0 : 1; }
  P.gKreuz = false;
  P.stuetze = !!P.stuetze; P.dfKreuz = !!P.dfKreuz; P.kHohl = !!P.kHohl; P.loch = !!P.loch;
  P.boden = !!P.boden; P.tlZeig = !!P.tlZeig; P.fwG = !!P.fwG; P.fwS = !!P.fwS; P.treppe = !!P.treppe; P.rinne = !!P.rinne; P.rohr = !!P.rohr;
  if (P.kHut !== 'spitz') P.kHut = 'flach';
  if (!['ziegel', 'schindel', 'rilleH', 'rilleV'].includes(P.dzArt)) P.dzArt = 'ziegel';
  const BRT = ['aus', 'h', 'v', 'vs'];
  if (!BRT.includes(P.brG)) P.brG = 'aus';
  { const a = Array.isArray(P.brT) ? P.brT : []; P.brT = Array.from({ length: P.etagen }, (_, i) => { const x = i < a.length ? a[i] : a[a.length - 1]; return BRT.includes(x) ? x : 'aus'; }); }
  for (const k of ['fw', 'zg', 'dz', 'br', 'sturz', 'kasten']) if (!['aus', 'aussen', 'innen'].includes(P[k])) P[k] = 'aus';
  for (const k of ['fwE', 'zgE']) {
    const fe = Array.isArray(P[k]) ? P[k] : [];
    P[k] = Array.from({ length: P.etagen }, (_, i) => !!(i < fe.length ? fe[i] : fe.length && fe[fe.length - 1]));
  }
  return P;
}

/* ---------- 2D-Hilfen ---------- */
const area2 = L => { let s = 0; for (let i = 0, j = L.length - 1; i < L.length; j = i++) s += L[j][0] * L[i][1] - L[i][0] * L[j][1]; return s / 2; };
const ccw = L => area2(L) < 0 ? L.slice().reverse() : L;
function pip(p, L) {
  let c = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
    const a = L[i], b = L[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function dseg(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  let t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function dpoly(p, L) { let m = Infinity; for (let i = 0, j = L.length - 1; i < L.length; j = i++) m = Math.min(m, dseg(p, L[j], L[i])); return m; }
function segx(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const o1 = o(a, b, c), o2 = o(a, b, d), o3 = o(c, d, a), o4 = o(c, d, b);
  return o1 * o2 < 0 && o3 * o4 < 0;
}
function gap(A, B) {
  for (let i = 0, j = A.length - 1; i < A.length; j = i++)
    for (let k = 0, l = B.length - 1; k < B.length; l = k++) if (segx(A[j], A[i], B[l], B[k])) return 0;
  if (pip(A[0], B) || pip(B[0], A)) return 0;
  let m = Infinity;
  for (const p of A) m = Math.min(m, dpoly(p, B));
  for (const p of B) m = Math.min(m, dpoly(p, A));
  return m;
}
function inside(L, poly, m) { for (const p of L) if (!pip(p, poly) || dpoly(p, poly) < m) return false; return true; }
function spanAt(L, v) {
  let a = Infinity, b = -Infinity;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
    const p = L[j], q = L[i];
    if ((p[1] - v) * (q[1] - v) <= 0 && p[1] !== q[1]) { const u = p[0] + (v - p[1]) * (q[0] - p[0]) / (q[1] - p[1]); a = Math.min(a, u); b = Math.max(b, u); }
  }
  return a < b ? [a, b] : null;
}
function circle(cx, cy, r, n) { const L = []; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; L.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return L; }
function fit(L, w, h) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of L) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  return L.map(p => [(p[0] - (x0 + x1) / 2) * w / (x1 - x0), (p[1] - (y0 + y1) / 2) * h / (y1 - y0)]);
}
const segs = r => Math.max(12, Math.min(48, Math.round(r * 3)));
/* Fensterform, gegen den Uhrzeigersinn, um (0,0) zentriert */
function shape(kind, w, h) {
  const r = w / 2;
  switch (kind) {
    case 'rund': return circle(0, 0, r, segs(r));
    case 'bogen': {
      h = Math.max(h, r + 0.5); const yc = h / 2 - r, n = Math.max(8, Math.round(segs(r) / 2));
      const L = [[-r, -h / 2], [r, -h / 2]];
      for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; L.push([r * Math.cos(a), yc + r * Math.sin(a)]); }
      return L;
    }
    case 'spitz': h = Math.max(h, r + 0.5); return [[-r, -h / 2], [r, -h / 2], [r, h / 2 - r], [0, h / 2], [-r, h / 2 - r]];
    case 'herz': {
      const L = [];
      for (let i = 0; i < 72; i++) { const t = 2 * Math.PI * i / 72; L.push([16 * Math.pow(Math.sin(t), 3), 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]); }
      return fit(ccw(L), w, h);
    }
    case 'stern': {
      const L = [];
      for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + Math.PI * i / 5, q = i % 2 ? 0.42 : 1; L.push([q * Math.cos(a), q * Math.sin(a)]); }
      return fit(ccw(L), w, h);
    }
    default: return [[-r, -h / 2], [r, -h / 2], [r, h / 2], [-r, h / 2]];
  }
}
function clipHalf(L, f) {
  const R = [];
  for (let i = 0; i < L.length; i++) {
    const a = L[i], b = L[(i + 1) % L.length], fa = f(a), fb = f(b);
    if (fa <= 0) R.push(a);
    if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) { const t = fa / (fa - fb); R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return R;
}
function clean(L) {
  const R = [];
  for (const p of L) { const q = R[R.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02) R.push(p); }
  while (R.length > 2 && Math.hypot(R[0][0] - R[R.length - 1][0], R[0][1] - R[R.length - 1][1]) <= 0.02) R.pop();
  return R;
}
/* Schnitt einer beliebigen einfachen Form mit einer Halbebene an einer Achse; nicht konvexe Formen koennen
   dabei in mehrere Stuecke zerfallen (Herz, Stern), jedes Stueck wird eine eigene Scheibe */
/* Ausdehnung eines Umrisses in einem Streifen: ax = 1 waagrechter Streifen y0..y1 (liefert u-Bereich),
   ax = 0 senkrechter Streifen (liefert v-Bereich). So folgen Ziegel und Bretter runden Fenstern stufenweise. */
function bandOf(L, y0, y1, ax) {
  let a = Infinity, b = -Infinity; const n = L.length, o = 1 - ax;
  for (let i = 0; i < n; i++) {
    const p = L[i], q = L[(i + 1) % n];
    if (p[ax] >= y0 && p[ax] <= y1) { a = Math.min(a, p[o]); b = Math.max(b, p[o]); }
    for (const y of [y0, y1]) if ((p[ax] - y) * (q[ax] - y) < 0) { const x = p[o] + (q[o] - p[o]) * (y - p[ax]) / (q[ax] - p[ax]); a = Math.min(a, x); b = Math.max(b, x); }
  }
  return a <= b ? [a, b] : null;
}
function clipAx(L, ax, val, keepLess) {
  const f = p => (keepLess ? p[ax] - val : val - p[ax]), n = L.length, A = [], X = [];
  let any = false, all = true;
  for (const p of L) { if (f(p) <= 0) any = true; else all = false; }
  if (all) return [L]; if (!any) return [];
  for (let i = 0; i < n; i++) {
    const a = L[i], b = L[(i + 1) % n], fa = f(a), fb = f(b);
    if (fa <= 0) A.push({ p: a });
    if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb), q = { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], x: fa <= 0 ? 'out' : 'in' }; A.push(q); X.push(q); }
  }
  X.sort((p, q) => p.p[1 - ax] - q.p[1 - ax]); X.forEach((q, k) => { q.k = k; });
  const out = [], seen = new Set();
  for (let s0 = 0; s0 < A.length; s0++) {
    if (A[s0].x !== 'in' || seen.has(A[s0])) continue;
    const loop = []; let i = s0, guard = 0;
    while (guard++ < 4 * A.length) {
      const q = A[i]; if (seen.has(q)) break; seen.add(q); loop.push(q.p);
      if (q.x === 'out') { const pr = X[q.k ^ 1]; i = A.indexOf(pr); } else i = (i + 1) % A.length;
    }
    if (loop.length >= 3) out.push(loop);
  }
  return out;
}
function panesNC(L, nv, nh, b) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of L) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const out = [];
  for (let i = 0; i <= nv; i++) for (let j = 0; j <= nh; j++) {
    const a0 = i ? x0 + (x1 - x0) * i / (nv + 1) + b / 2 : x0 - 1, a1 = i < nv ? x0 + (x1 - x0) * (i + 1) / (nv + 1) - b / 2 : x1 + 1;
    const c0 = j ? y0 + (y1 - y0) * j / (nh + 1) + b / 2 : y0 - 1, c1 = j < nh ? y0 + (y1 - y0) * (j + 1) / (nh + 1) - b / 2 : y1 + 1;
    if (a1 - a0 < 0.8 || c1 - c0 < 0.8) continue;
    let parts = [L];
    for (const [ax, v, lt] of [[0, a0, false], [0, a1, true], [1, c0, false], [1, c1, true]]) parts = parts.flatMap(Q => clipAx(Q, ax, v, lt));
    for (let Q of parts) { Q = clean(Q); if (Q.length >= 3 && area2(Q) > 0.6) out.push(Q); }
  }
  return out;
}
/* Sprossen: konvexe Form in Scheiben teilen */
function panes(L, nv, nh, b) {
  if (!(nv > 0 || nh > 0)) return [L];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of L) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const out = [];
  for (let i = 0; i <= nv; i++) for (let j = 0; j <= nh; j++) {
    const a0 = i ? x0 + (x1 - x0) * i / (nv + 1) + b / 2 : x0 - 1, a1 = i < nv ? x0 + (x1 - x0) * (i + 1) / (nv + 1) - b / 2 : x1 + 1;
    const c0 = j ? y0 + (y1 - y0) * j / (nh + 1) + b / 2 : y0 - 1, c1 = j < nh ? y0 + (y1 - y0) * (j + 1) / (nh + 1) - b / 2 : y1 + 1;
    if (a1 - a0 < 0.8 || c1 - c0 < 0.8) continue;
    let Q = clipHalf(L, p => a0 - p[0]); Q = clipHalf(Q, p => p[0] - a1); Q = clipHalf(Q, p => c0 - p[1]); Q = clipHalf(Q, p => p[1] - c1);
    Q = clean(Q);
    if (Q.length >= 3 && area2(Q) > 0.6) out.push(Q);
  }
  return out;
}
function makeWin(kind, w, h, nv, nh, b, uc, vc) {
  const L = shape(kind, w, h), conv = kind !== 'herz' && kind !== 'stern';
  // Herz mit Mittelsteg (ungerade Zahl senkrechter Sprossen): der Steg traegt die Spitze zwischen den Boegen
  const ps = conv ? panes(L, nv, nh, b) : panesNC(L, nv, nh, b);
  const mv = p => [p[0] + uc, p[1] + vc];
  return { kind: 'win', form: kind, steg: kind === 'herz' && nv % 2 === 1, outline: L.map(mv), panes: ps.map(Q => Q.map(mv)) };
}
function doorLoop(kind, w, h, uc) {
  const l = uc - w / 2, r = uc + w / 2, R = w / 2;
  if (kind === 'bogen') {
    h = Math.max(h, R + 1); const yc = h - R, n = Math.max(8, Math.round(segs(R) / 2)), L = [[l, 0], [r, 0]];
    for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; L.push([uc + R * Math.cos(a), yc + R * Math.sin(a)]); }
    return L;
  }
  if (kind === 'spitz') { h = Math.max(h, R + 1); return [[l, 0], [r, 0], [r, h - R], [uc, h], [l, h - R]]; }
  return [[l, 0], [r, 0], [r, h], [l, h]];
}
/* Form einer frei gesetzten Oeffnung: eigene Werte, sonst die allgemeinen fuer Fenster oder Giebelmotiv */
function itemForm(P, it) {
  if (it.t === 'd') { const k = P.dfKreuz ? 1 : 0; return { f: it.f || 'rect', b: it.b || P.dfB, h: it.h || P.dfH, sv: k, sh: k }; }
  if (it.t === 'g') return { f: it.f || P.gForm, b: it.b || P.gB, h: it.h || P.gH, sv: P.gsV, sh: P.gsH };
  const B = typBase(P, it.ty);
  return { f: it.f || B.f, b: it.b || B.b, h: it.h || B.h, sv: B.sv, sh: B.sh };
}
function typBase(P, ty) {
  return ty === 'b' ? { f: P.f2Form, b: P.f2B, h: P.f2H, sv: P.s2V, sh: P.s2H } : { f: P.fForm, b: P.fB, h: P.fH, sv: P.sV, sh: P.sH };
}
/* n Oeffnungen der Breite w auf Abschnitte verteilen, gleiche Luecken dazwischen und an den Enden */
function spread(n, ivs, w) {
  ivs = ivs.filter(([a, b]) => b - a > 0.5);
  const tot = ivs.reduce((s, [a, b]) => s + b - a, 0);
  if (tot <= 0 || n <= 0) return [];
  const raw = ivs.map(([a, b]) => n * (b - a) / tot), k = raw.map(Math.floor);
  const rest = n - k.reduce((s, x) => s + x, 0);
  raw.map((r, i) => [r - k[i], i]).sort((p, q) => q[0] - p[0]).slice(0, rest).forEach(([, i]) => k[i]++);
  const c = [];
  ivs.forEach(([a, b], i) => {
    const g = (b - a - k[i] * w) / (k[i] + 1);
    for (let j = 0; j < k[i]; j++) c.push(a + g + w / 2 + j * (w + g));
  });
  return c;
}
function minus(ivs, c0, c1) {
  const out = [];
  for (const [a, b] of ivs) {
    if (c1 <= a || c0 >= b) { out.push([a, b]); continue; }
    if (c0 > a) out.push([a, c0]);
    if (c1 < b) out.push([c1, b]);
  }
  return out;
}

/* ---------- Triangulieren (Ohrenschneiden mit Loechern) ----------
   Angepasst nach earcut von Mapbox, https://github.com/mapbox/earcut (ohne z-Ordnung, kollineare Punkte bleiben erhalten,
   weil Nachbarflaechen sie teilen). Fuer diesen Teil gilt die ISC-Lizenz von earcut:

   ISC License

   Copyright (c) 2026, Mapbox

   Permission to use, copy, modify, and/or distribute this software for any purpose
   with or without fee is hereby granted, provided that the above copyright notice
   and this permission notice appear in all copies.

   THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
   REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
   FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
   INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
   OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
   TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
   THIS SOFTWARE. */
function Nd(o) { this.o = o; this.x = o.x; this.y = o.y; this.prev = null; this.next = null; }
function insN(o, last) { const p = new Nd(o); if (!last) { p.prev = p; p.next = p; } else { p.next = last.next; p.prev = last; last.next.prev = p; last.next = p; } return p; }
function remN(p) { p.next.prev = p.prev; p.prev.next = p.next; }
const ar = (p, q, r) => (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
const eq = (a, b) => a.x === b.x && a.y === b.y;
function sarea(L) { let s = 0; for (let i = 0, j = L.length - 1; i < L.length; j = i++) s += (L[j].x - L[i].x) * (L[i].y + L[j].y); return s; }
function ring(L, outer) {
  let last = null;
  if (outer === (sarea(L) > 0)) for (let i = 0; i < L.length; i++) last = insN(L[i], last);
  else for (let i = L.length - 1; i >= 0; i--) last = insN(L[i], last);
  return dedup(last);
}
function dedup(s) {
  if (!s) return s;
  let p = s, again;
  do {
    again = false;
    if (p.next !== p && eq(p, p.next)) { const q = p.next; remN(q); if (q === s) s = p; again = true; if (p === p.next) break; }
    else p = p.next;
  } while (again || p !== s);
  return s;
}
function pit(ax, ay, bx, by, cx, cy, px, py) {
  return (cx - px) * (ay - py) >= (ax - px) * (cy - py) && (ax - px) * (by - py) >= (bx - px) * (ay - py) && (bx - px) * (cy - py) >= (cx - px) * (by - py);
}
function locIn(a, b) { return ar(a.prev, a, a.next) < 0 ? ar(a, b, a.next) >= 0 && ar(a, a.prev, b) >= 0 : ar(a, b, a.prev) < 0 || ar(a, a.next, b) < 0; }
function secIn(m, p) { return ar(m.prev, m, p.prev) < 0 && ar(p.next, m, m.next) < 0; }
function split(a, b) {
  const a2 = new Nd(a.o), b2 = new Nd(b.o), an = a.next, bp = b.prev;
  a.next = b; b.prev = a; a2.next = an; an.prev = a2; b2.next = a2; a2.prev = b2; bp.next = b2; b2.prev = bp;
  return b2;
}
function bridge(hole, outer) {
  let p = outer, qx = -Infinity, m = null;
  const hx = hole.x, hy = hole.y;
  do {
    if (hy <= p.y && hy >= p.next.y && p.next.y !== p.y) {
      const x = p.x + (hy - p.y) * (p.next.x - p.x) / (p.next.y - p.y);
      if (x <= hx && x > qx) { qx = x; m = p.x < p.next.x ? p : p.next; if (x === hx) return m; }
    }
    p = p.next;
  } while (p !== outer);
  if (!m) return null;
  const stop = m, mx = m.x, my = m.y;
  let tmin = Infinity;
  p = m;
  do {
    if (hx >= p.x && p.x >= mx && hx !== p.x && pit(hy < my ? hx : qx, hy, mx, my, hy < my ? qx : hx, hy, p.x, p.y)) {
      const tn = Math.abs(hy - p.y) / (hx - p.x);
      if (locIn(p, hole) && (tn < tmin || (tn === tmin && (p.x > m.x || (p.x === m.x && secIn(m, p)))))) { m = p; tmin = tn; }
    }
    p = p.next;
  } while (p !== stop);
  return m;
}
function isEar(e) {
  const a = e.prev, b = e, c = e.next;
  if (ar(a, b, c) >= 0) return false;
  const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), y0 = Math.min(a.y, b.y, c.y), y1 = Math.max(a.y, b.y, c.y);
  let p = c.next;
  while (p !== a) {
    if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && !(p.x === a.x && p.y === a.y) &&
        pit(a.x, a.y, b.x, b.y, c.x, c.y, p.x, p.y) && ar(p.prev, p, p.next) >= 0) return false;
    p = p.next;
  }
  return true;
}
function onSeg(p, q, r) { return q.x <= Math.max(p.x, r.x) && q.x >= Math.min(p.x, r.x) && q.y <= Math.max(p.y, r.y) && q.y >= Math.min(p.y, r.y); }
function sgn(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
function inters(p1, q1, p2, q2) {
  const o1 = sgn(ar(p1, q1, p2)), o2 = sgn(ar(p1, q1, q2)), o3 = sgn(ar(p2, q2, p1)), o4 = sgn(ar(p2, q2, q1));
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSeg(p1, p2, q1)) return true;
  if (o2 === 0 && onSeg(p1, q2, q1)) return true;
  if (o3 === 0 && onSeg(p2, p1, q2)) return true;
  if (o4 === 0 && onSeg(p2, q1, q2)) return true;
  return false;
}
function intersPoly(a, b) {
  let p = a;
  do {
    if (p.o !== a.o && p.next.o !== a.o && p.o !== b.o && p.next.o !== b.o && inters(p, p.next, a, b)) return true;
    p = p.next;
  } while (p !== a);
  return false;
}
function midIn(a, b) {
  let p = a, ins = false;
  const px = (a.x + b.x) / 2, py = (a.y + b.y) / 2;
  do {
    if (((p.y > py) !== (p.next.y > py)) && p.next.y !== p.y && (px < (p.next.x - p.x) * (py - p.y) / (p.next.y - p.y) + p.x)) ins = !ins;
    p = p.next;
  } while (p !== a);
  return ins;
}
function validDiag(a, b) {
  return a.next.o !== b.o && a.prev.o !== b.o && !intersPoly(a, b) &&
    (locIn(a, b) && locIn(b, a) && midIn(a, b) && (ar(a.prev, a, b.prev) || ar(a, b.prev, b)) ||
     eq(a, b) && ar(a.prev, a, a.next) > 0 && ar(b.prev, b, b.next) > 0);
}
function cure(start, T) {
  let p = start;
  do {
    const a = p.prev, b = p.next.next;
    if (!eq(a, b) && inters(a, p, p.next, b) && locIn(a, b) && locIn(b, a)) {
      T.push([a.o, p.o, b.o]); remN(p); remN(p.next); p = start = b;
    }
    p = p.next;
  } while (p !== start);
  return dedup(p);
}
function splitEar(start, T) {
  let a = start;
  do {
    let b = a.next.next;
    while (b !== a.prev) {
      if (a.o !== b.o && validDiag(a, b)) {
        let c = split(a, b);
        earLinked(dedup(a), T, 0); earLinked(dedup(c), T, 0);
        return;
      }
      b = b.next;
    }
    a = a.next;
  } while (a !== start);
}
function earLinked(ear, T, pass) {
  if (!ear) return;
  let stop = ear;
  while (ear.prev !== ear.next) {
    const prev = ear.prev, next = ear.next;
    if (isEar(ear)) { T.push([prev.o, ear.o, next.o]); remN(ear); ear = next.next; stop = next.next; continue; }
    ear = next;
    if (ear === stop) {
      if (!pass) earLinked(dedup(ear), T, 1);
      else if (pass === 1) earLinked(cure(dedup(ear), T), T, 2);
      else if (pass === 2) splitEar(ear, T);
      break;
    }
  }
}
/* outer: Liste {x,y,p}; holes: Listen davon. Ergebnis: Dreiecke als [o,o,o], gegen den Uhrzeigersinn in (x,y).
   Liegen Lochkanten genau auf einer Linie (Sprossen in schraegen Fenstern), koennen sich Bruecken ueberlappen. Dann passt die
   Flaeche nicht, und es wird in gedrehten Koordinaten neu trianguliert. */
function triangulate(outer, holes) {
  holes = holes || [];
  const A = L => Math.abs(area2(L.map(o => [o.x, o.y])));
  const want = A(outer) - holes.reduce((s, h) => s + A(h), 0);
  const got = T => T.reduce((s, t) => s + Math.abs((t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[2].x - t[0].x) * (t[1].y - t[0].y)) / 2, 0);
  let best = null, bd = Infinity;
  for (const a of [0, 90, 180, 270, 33, 147]) {
    let T;
    if (!a) T = tri0(outer, holes);
    else {
      const c = Math.cos(a * RAD), s = Math.sin(a * RAD), rot = o => ({ x: o.x * c - o.y * s, y: o.x * s + o.y * c, src: o });
      T = tri0(outer.map(rot), holes.map(h => h.map(rot))).map(t => t.map(q => q.src));
    }
    const d = Math.abs(got(T) - want);
    if (d <= 1e-7 * Math.max(1, want)) return T;
    if (d < bd) { bd = d; best = T; }
  }
  return best;
}
function tri0(outer, holes) {
  let o = ring(outer, true);
  if (!o || o.next === o.prev) return [];
  if (holes && holes.length) {
    const q = [];
    for (const h of holes) {
      const l = ring(h, false); if (!l) continue;
      let p = l, lm = l;
      do { if (p.x < lm.x || (p.x === lm.x && p.y < lm.y)) lm = p; p = p.next; } while (p !== l);
      q.push(lm);
    }
    q.sort((a, b) => a.x - b.x);
    for (const h of q) { const b = bridge(h, o); if (b) split(b, h); }
  }
  const T = [];
  earLinked(o, T, 0);
  return T;
}

/* ---------- Konvexe Koerper ---------- */
function plane(nx, ny, nz, d, tag, role, side) { const l = Math.hypot(nx, ny, nz); return { n: [nx / l, ny / l, nz / l], d: d / l, tag, role, side }; }
/* z <= H0 + k * ((dx,dy).(x,y) - s0) */
function rise(dx, dy, s0, H0, k, tag, role, side) { return plane(-k * dx, -k * dy, 1, H0 - k * s0, tag, role, side); }
function roofPlanes(P, warn) {
  const { W, D, H } = P, k = Math.tan(P.neig * RAD), ry = P.first === 'y';
  const ep = ry ? [1, 0] : [0, 1], er = ry ? [0, 1] : [1, 0], Sp = ry ? W : D, Sr = ry ? D : W;
  const L = [];
  const main = () => { L.push(rise(ep[0], ep[1], 0, H, k, 'R0', 'main', 0)); L.push(rise(-ep[0], -ep[1], -Sp, H, k, 'R1', 'main', 1)); };
  switch (P.dach) {
    case 'pult': L.push(rise(ep[0], ep[1], 0, H, k, 'R0', 'main', 0)); break;
    case 'walm': main(); L.push(rise(er[0], er[1], 0, H, k, 'R2', 'end', 0)); L.push(rise(-er[0], -er[1], -Sr, H, k, 'R3', 'end', 1)); break;
    case 'kruppel': {
      main(); const h0 = H + 0.6 * k * Sp / 2;
      L.push(rise(er[0], er[1], 0, h0, k, 'R2', 'end', 0)); L.push(rise(-er[0], -er[1], -Sr, h0, k, 'R3', 'end', 1)); break;
    }
    case 'mansard': {
      main();
      const k2 = Math.tan(Math.min(P.neig2, P.neig - 5) * RAD), kmax = 0.85 * k * Sp / 2;
      let hb = P.knick; if (hb > kmax) { hb = kmax; warn.push('Mansard-Knick auf ' + hb.toFixed(1) + ' mm begrenzt'); }
      const pb = hb / k;
      L.push(rise(ep[0], ep[1], pb, H + hb, k2, 'R2', 'upper', 0)); L.push(rise(-ep[0], -ep[1], -(Sp - pb), H + hb, k2, 'R3', 'upper', 1));
      break;
    }
    case 'flach': L.push(plane(0, 0, 1, H, 'R0', 'top', 0)); break;
    default: main();
  }
  return L;
}
function boxFaces(x0, x1, y0, y1, z0, z1) {
  const c = (x, y, z) => [x, y, z];
  return [
    { tag: 'front', n: [0, -1, 0], pts: [c(x0, y0, z0), c(x1, y0, z0), c(x1, y0, z1), c(x0, y0, z1)] },
    { tag: 'back', n: [0, 1, 0], pts: [c(x1, y1, z0), c(x0, y1, z0), c(x0, y1, z1), c(x1, y1, z1)] },
    { tag: 'left', n: [-1, 0, 0], pts: [c(x0, y1, z0), c(x0, y0, z0), c(x0, y0, z1), c(x0, y1, z1)] },
    { tag: 'right', n: [1, 0, 0], pts: [c(x1, y0, z0), c(x1, y1, z0), c(x1, y1, z1), c(x1, y0, z1)] },
    { tag: 'bottom', n: [0, 0, -1], pts: [c(x0, y0, z0), c(x0, y1, z0), c(x1, y1, z0), c(x1, y0, z0)] },
    { tag: 'top', n: [0, 0, 1], pts: [c(x0, y0, z1), c(x1, y0, z1), c(x1, y1, z1), c(x0, y1, z1)] }
  ];
}
function clip(faces, pl) {
  const E = 1e-9, out = [], cap = [];
  for (const f of faces) {
    const P = f.pts, res = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], sa = dot(pl.n, a) - pl.d, sb = dot(pl.n, b) - pl.d;
      if (sa <= E) { res.push(a); if (sa >= -E) cap.push(a); }
      if ((sa < -E && sb > E) || (sa > E && sb < -E)) {
        const t = sa / (sa - sb), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        res.push(q); cap.push(q);
      }
    }
    if (res.length >= 3) out.push(Object.assign({}, f, { pts: res }));
  }
  const U = [];
  for (const p of cap) if (!U.some(q => Math.abs(q[0] - p[0]) < 1e-7 && Math.abs(q[1] - p[1]) < 1e-7 && Math.abs(q[2] - p[2]) < 1e-7)) U.push(p);
  if (U.length >= 3) {
    const c = mul(U.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / U.length);
    const e1 = norm(sub(U[0], c)), e2 = cross(pl.n, e1);
    const ang = p => { const d = sub(p, c); return Math.atan2(dot(d, e2), dot(d, e1)); };
    U.sort((p, q) => ang(p) - ang(q));
    const nw = newell(U);
    if (Math.hypot(nw[0], nw[1], nw[2]) > 1e-6) out.push({ tag: pl.tag, n: pl.n, role: pl.role, side: pl.side, corner: !!pl.corner, pts: U });
  }
  return out;
}
function canon(faces) {
  const pts = [];
  const id = p => { for (const q of pts) if (Math.abs(q[0] - p[0]) < 1e-6 && Math.abs(q[1] - p[1]) < 1e-6 && Math.abs(q[2] - p[2]) < 1e-6) return q; pts.push(p); return p; };
  const out = [];
  for (const f of faces) {
    let L = f.pts.map(id);
    L = L.filter((p, i) => p !== L[(i + 1) % L.length]);
    if (L.length < 3) continue;
    const nw = newell(L);
    if (Math.hypot(nw[0], nw[1], nw[2]) < 1e-6) continue;
    if (dot(nw, f.n) < 0) L.reverse();
    out.push(Object.assign({}, f, { pts: L }));
  }
  return out;
}
/* Grundriss gegen den Uhrzeigersinn (von oben): Ecke 0 vorn links, 1 vorn rechts, 2 hinten rechts, 3 hinten links.
   Ecke k mit Radius r[k] wird ein Bogen aus n[k] Stuecken; die Kante von Ecke k zu k+1 ist die Wand WALLS2[k]. */
const WALLS2 = ['front', 'right', 'back', 'left'];
function footprint(x0, x1, y0, y1, r, n) {
  const C = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], dir = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const pts = [], tags = [], arcs = [];
  for (let k = 0; k < 4; k++) {
    const c = C[k], di = dir[(k + 3) % 4], dout = dir[k], rk = r[k];
    if (!(rk > 0)) { arcs.push([c]); pts.push(c); tags.push(WALLS2[k]); continue; }
    // Anfang und Ende des Bogens exakt auf den Waenden, damit die Ecken genau zusammenpassen
    const S = [c[0] - di[0] * rk, c[1] - di[1] * rk], E = [c[0] + dout[0] * rk, c[1] + dout[1] * rk];
    const m = [S[0] + dout[0] * rk, S[1] + dout[1] * rk], a0 = Math.atan2(S[1] - m[1], S[0] - m[0]), A = [S];
    for (let j = 1; j < n[k]; j++) { const a = a0 + Math.PI / 2 * j / n[k]; A.push([m[0] + rk * Math.cos(a), m[1] + rk * Math.sin(a)]); }
    A.push(E); arcs.push(A);
    A.forEach((q, j) => { pts.push(q); tags.push(j < A.length - 1 ? 'E' + k + '_' + j : WALLS2[k]); });
  }
  return { pts, tags, arcs };
}
function prismFaces(fp, z0, z1) {
  const F = [], L = fp.pts, n = L.length;
  for (let i = 0; i < n; i++) {
    const a = L[i], b = L[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    F.push({ tag: fp.tags[i], corner: fp.tags[i][0] === 'E', n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0], pts: [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]] });
  }
  F.push({ tag: 'bottom', n: [0, 0, -1], pts: L.map(p => [p[0], p[1], z0]).reverse() });
  F.push({ tag: 'top', n: [0, 0, 1], pts: L.map(p => [p[0], p[1], z1]) });
  return F;
}
function body(fp, Z, planes, z0) {
  let F = prismFaces(fp, z0 || 0, Z);
  for (const pl of planes) F = clip(F, pl);
  return canon(F);
}
/* Runde Dachkanten: Traufe, Ortgang, First und Grate bekommen einen Zylinder aus schmalen Ebenen. Der Koerper bleibt
   konvex. Innen gleiche Achse mit Radius r - t, so bleibt die Wand ueberall gleich dick. */
function solve3(A, b) {
  const det = M3 => M3[0][0] * (M3[1][1] * M3[2][2] - M3[1][2] * M3[2][1]) - M3[0][1] * (M3[1][0] * M3[2][2] - M3[1][2] * M3[2][0]) + M3[0][2] * (M3[1][0] * M3[2][1] - M3[1][1] * M3[2][0]);
  const D = det(A); if (Math.abs(D) < 1e-12) return null;
  return [0, 1, 2].map(c => det(A.map((r, i) => r.map((x, k) => k === c ? b[i] : x))) / D);
}
function edgeAxes(F, r) {
  const ax = [], isR = f => /^R\d$/.test(f.tag), isW = f => WALLS.includes(f.tag);
  if (!(r > 0.05)) return ax;
  for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
    const A = F[i], B = F[j];
    if (!((isR(A) && (isR(B) || isW(B))) || (isR(B) && isW(A)))) continue;
    let sh = 0; for (const p of A.pts) if (B.pts.some(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6)) sh++;
    if (sh < 2) continue;
    const phi = Math.acos(Math.max(-1, Math.min(1, dot(A.n, B.n))));
    if (phi < 0.09) continue;
    const c = solve3([A.n, B.n, cross(A.n, B.n)], [dot(A.n, A.pts[0]) - r, dot(B.n, B.pts[0]) - r, 0]);
    if (c) ax.push({ nA: A.n, nB: B.n, phi, c, K: Math.max(2, Math.min(12, Math.ceil(phi * r / 0.6))) });
  }
  return ax;
}
function edgePlanes(ax, r) {
  const out = [];
  if (!(r > 0.05)) return out;
  for (const a of ax) for (let k = 1; k < a.K; k++) {
    const s = k / a.K, sp = Math.sin(a.phi), n = norm(add(mul(a.nA, Math.sin((1 - s) * a.phi) / sp), mul(a.nB, Math.sin(s * a.phi) / sp)));
    out.push({ n, d: dot(n, a.c) + r, tag: 'K' + out.length, corner: true });
  }
  return out;
}
function polyVol(F) {
  let V = 0;
  for (const f of F) for (let i = 1; i + 1 < f.pts.length; i++) V += dot(f.pts[0], cross(f.pts[i], f.pts[i + 1])) / 6;
  return V;
}

/* ---------- Rahmen je Flaeche ---------- */
function wallFrame(tag, W, D) {
  switch (tag) {
    case 'front': return { O: [0, 0, 0], eu: [1, 0, 0], ev: [0, 0, 1], n: [0, -1, 0], S: W, wall: true };
    case 'back': return { O: [W, D, 0], eu: [-1, 0, 0], ev: [0, 0, 1], n: [0, 1, 0], S: W, wall: true };
    case 'left': return { O: [0, D, 0], eu: [0, -1, 0], ev: [0, 0, 1], n: [-1, 0, 0], S: D, wall: true };
    case 'right': return { O: [W, 0, 0], eu: [0, 1, 0], ev: [0, 0, 1], n: [1, 0, 0], S: D, wall: true };
  }
}
function planeFrame(n, pts) {
  const ev = Math.abs(n[2]) > 0.9999 ? [0, 1, 0] : norm(sub([0, 0, 1], mul(n, n[2])));
  const eu = cross(ev, n);
  let mu = Infinity, mv = Infinity;
  for (const p of pts) { mu = Math.min(mu, dot(p, eu)); mv = Math.min(mv, dot(p, ev)); }
  return { O: add(add(mul(eu, mu), mul(ev, mv)), mul(n, dot(pts[0], n))), eu, ev, n, wall: false };
}
const to3 = (F, u, v, o) => [F.O[0] + u * F.eu[0] + v * F.ev[0] - o * F.n[0], F.O[1] + u * F.eu[1] + v * F.ev[1] - o * F.n[1], F.O[2] + u * F.eu[2] + v * F.ev[2] - o * F.n[2]];
const to2 = (F, p) => { const d = sub(p, F.O); return [dot(d, F.eu), dot(d, F.ev)]; };

/* ---------- Netz ---------- */
function Mesh() { this.map = new Map(); this.pos = []; this.idx = []; this.cls = []; this.fail = 0; }
Mesh.prototype.v = function (p, ns) {
  const k = (ns || '') + p[0] + '|' + p[1] + '|' + p[2];
  let i = this.map.get(k);
  if (i === undefined) { i = this.pos.length / 3; this.pos.push(p[0], p[1], p[2]); this.map.set(k, i); }
  return i;
};
Mesh.prototype.t = function (a, b, c, cls, ns) {
  const i = this.v(a, ns), j = this.v(b, ns), k = this.v(c, ns);
  if (i === j || j === k || i === k) return;
  this.idx.push(i, j, k); this.cls.push(cls);
};
Mesh.prototype.q = function (a, b, c, d, want, cls, ns) {
  const n = add(cross(sub(b, a), sub(c, a)), cross(sub(c, a), sub(d, a)));
  if (dot(n, want) < 0) { this.t(a, c, b, cls, ns); this.t(a, d, c, cls, ns); } else { this.t(a, b, c, cls, ns); this.t(a, c, d, cls, ns); }
};
Mesh.prototype.tw = function (a, b, c, want, cls) { if (dot(cross(sub(b, a), sub(c, a)), want) < 0) this.t(a, c, b, cls); else this.t(a, b, c, cls); };
function addFace(M, outline, holes, want, cls, ns) {
  const T = triangulate(outline, holes);
  let a2 = 0, s = [0, 0, 0];
  for (const t of T) {
    a2 += (t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[2].x - t[0].x) * (t[1].y - t[0].y);
    const c = cross(sub(t[1].p, t[0].p), sub(t[2].p, t[0].p)); s = add(s, c);
  }
  const want2 = Math.abs(area2(outline.map(o => [o.x, o.y]))) - holes.reduce((S, h) => S + Math.abs(area2(h.map(o => [o.x, o.y]))), 0);
  if (Math.abs(Math.abs(a2 / 2) - want2) > 1e-6 * Math.max(1, want2)) M.fail++;
  const f = dot(s, want) < 0;
  for (const t of T) if (f) M.t(t[0].p, t[2].p, t[1].p, cls, ns); else M.t(t[0].p, t[1].p, t[2].p, cls, ns);
}
function tunnel(M, Lo, Li, skip0) {
  const n = Lo.length;
  for (let i = 0; i < n; i++) {
    if (skip0 && i === 0) continue;
    const j = (i + 1) % n;
    M.t(Lo[i].p, Lo[j].p, Li[j].p, 1); M.t(Lo[i].p, Li[j].p, Li[i].p, 1);
  }
}
function check(M) {
  const E = new Map(), I = M.idx;
  let bad = 0, open = 0;
  for (let k = 0; k < I.length; k += 3) for (let e = 0; e < 3; e++) {
    const key = I[k + e] + ',' + I[k + (e + 1) % 3];
    if (E.has(key)) bad++; else E.set(key, 1);
  }
  for (const key of E.keys()) { const [a, b] = key.split(','); if (!E.has(b + ',' + a)) open++; }
  return { open, bad };
}

/* ---------- Haus erzeugen ---------- */
function generate(Pin) {
  const P = normalize(Pin), W = P.W, D = P.D, H = P.H, t = P.wand, bt = P.boden ? P.bodenS : 0;
  const warn = [], miss = new Map();
  const note = (k) => miss.set(k, (miss.get(k) || 0) + 1);
  if (W < 2 * t + 12 || D < 2 * t + 12) throw new Error('Haus zu schmal für diese Wandstärke');
  const roofO = roofPlanes(P, warn);
  const roofI = roofO.map(pl => Object.assign({}, pl, { d: pl.d - t }));
  const Z = H + 5 * (W + D) + 500;

  /* Innenstuetze: flache Dachunterseiten durch 45-Grad-Flaechen ersetzen */
  let sup = [];
  const flat = roofO.some(pl => pl.n[2] > Math.cos(44 * RAD));
  if (flat && !P.stuetze) warn.push('Dachunterseite flacher als 45°: im Slicer Stützen einschalten oder Innenstütze wählen');
  if (flat && P.stuetze) {
    const ry = P.first === 'y';
    const az = P.dach === 'walm' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] :
      P.dach === 'flach' ? (W <= D ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]) : (ry ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]);
    const x0 = t, x1 = W - t, y0 = t, y1 = D - t;
    const smin = a => Math.min(a[0] * x0 + a[1] * y0, a[0] * x1 + a[1] * y0, a[0] * x0 + a[1] * y1, a[0] * x1 + a[1] * y1);
    // nur dort messen, wo eine flache Dachflaeche die Decke bildet; steile Flaechen druckt man ohne Stuetze
    const shallow = roofI.map(pl => pl.n[2] > Math.cos(44 * RAD));
    let c = Infinity; const G = 80;
    for (let i = 0; i <= G; i++) for (let j = 0; j <= G; j++) {
      const x = x0 + (x1 - x0) * i / G, y = y0 + (y1 - y0) * j / G;
      let z = Infinity, b = -1;
      roofI.forEach((pl, k) => { const v = (pl.d - pl.n[0] * x - pl.n[1] * y) / pl.n[2]; if (v < z) { z = v; b = k; } });
      if (!shallow[b]) continue;
      const d = Math.min(...az.map(a => a[0] * x + a[1] * y - smin(a)));
      c = Math.min(c, z - d);
    }
    c -= 0.3;
    if (c < 4) warn.push('Haus zu niedrig für die Innenstütze: im Slicer Stützen einschalten');
    else sup = az.map((a, k) => plane(-a[0], -a[1], 1, c - smin(a), 'S' + k, 'sup', k));
  }
  // runde Ecken: aussen Radius r, innen r - t um denselben Mittelpunkt, so bleibt die Wand gleich dick
  const rMax = (Math.min(W, D) - 2) / 2, rad = [0, 1, 2, 3].map(k => Math.max(0, Math.min(rMax, P['eR' + k])));
  const nSeg = rad.map(r => r > 0 ? Math.max(3, Math.min(24, Math.ceil(Math.PI * r / 2 / 0.6))) : 0);
  const fpO = footprint(0, W, 0, D, rad, nSeg), fpI = footprint(t, W - t, t, D - t, rad.map(r => r - t > 0.05 ? r - t : 0), nSeg);
  let outer = body(fpO, Z, roofO, 0), inner = body(fpI, Z, roofI.concat(sup), bt);
  if (P.dR > 0.05 && P.dach !== 'flach') {
    const ax = edgeAxes(outer, P.dR);
    outer = body(fpO, Z, roofO.concat(edgePlanes(ax, P.dR)), 0);
    if (P.dR - t > 0.05) inner = body(fpI, Z, roofI.concat(sup, edgePlanes(ax, P.dR - t)), bt);
  }
  if (outer.some(f => f.tag === 'top') || inner.some(f => f.tag === 'top')) throw new Error('Dach schließt nicht');

  /* Flaechen mit Rahmen */
  const OF = {}, IF = {};
  for (const f of outer) {
    if (f.tag === 'bottom' && !bt) continue;
    const F = WALLS.includes(f.tag) ? wallFrame(f.tag, W, D) : planeFrame(f.n, f.pts);
    OF[f.tag] = { f, F, objs: f.pts.map(p => { const q = to2(F, p); return { x: q[0], y: q[1], p }; }) };
    OF[f.tag].uv = OF[f.tag].objs.map(o => [o.x, o.y]);
  }
  for (const f of inner) {
    if (f.tag === 'bottom' && !bt) continue;
    const F = OF[f.tag] ? OF[f.tag].F : planeFrame(f.n, f.pts);
    IF[f.tag] = { f, F, objs: f.pts.map(p => { const q = to2(F, p); return { x: q[0], y: q[1], p }; }) };
    IF[f.tag].uv = IF[f.tag].objs.map(o => [o.x, o.y]);
  }

  // nutzbare Breite je Wand: zwischen den Rundungen, aussen wie innen
  const ext = {};
  for (const w of WALLS) {
    const a = OF[w].uv.map(p => p[0]), b = IF[w] ? IF[w].uv.map(p => p[0]) : a;
    ext[w] = [Math.max(Math.min(...a), Math.min(...b)), Math.min(Math.max(...a), Math.max(...b))];
  }
  /* Oeffnungen planen */
  const groups = {}, lay = {};
  const G = tag => groups[tag] || (groups[tag] = []);
  const m = P.rand;
  const fits = (tag, g) => {
    const o = OF[tag], i = IF[tag];
    if (!o || (!i && g.kind !== 'chim')) return false;
    if (g.kind === 'door') {
      const xl = g.outline[0][0], xr = g.outline[1][0];
      if (xl < ext[tag][0] + m || xr > ext[tag][1] - m) return false;
      if (!inside(g.outline.filter(p => p[1] > 1e-9), i.uv, m)) return false;
    } else if (g.kind === 'chim') {
      if (!inside(g.outline, o.uv, 1)) return false;
      if (g.tube && !(i && inside(g.tube, i.uv, 1))) g.tube = null;
    } else {
      const mm = g.t === 'tl' ? 0.6 : m;
      if (!inside(g.outline, i.uv, mm) || !inside(g.outline, o.uv, mm)) return false;
    }
    for (const h of G(tag)) if (gap(g.outline, h.outline) < P.abst) return false;
    return true;
  };
  const put = (tag, g, what) => { if (fits(tag, g)) { G(tag).push(g); return true; } note(what); return false; };

  // Tuer
  let door = null, doorG = null;
  if (WALLS.includes(P.tuer)) {
    const S = OF[P.tuer].F.S, uc = S / 2 + P.tVers;
    // mit Boden oder Treppe beginnt die Tuer ueber einer Schwelle, sonst reicht sie bis auf den Tisch
    const ts = bt ? bt + m + 0.01 : P.treppe ? Math.max(m, 2.4) + 0.01 : 0;
    if (ts) { const L0 = doorLoop(P.tForm, P.tB, Math.max(P.tH - ts, 2), uc).map(([u, v]) => [u, v + ts]); doorG = { kind: 'win', isDoor: true, outline: L0, panes: [L0] }; }
    else doorG = { kind: 'door', outline: doorLoop(P.tForm, P.tB, P.tH, uc) };
    const ok = put(P.tuer, doorG, WNAME[P.tuer] + ': Tür passt nicht');
    door = { tag: P.tuer, u: uc, ok, outline: doorG.outline, ts };
  }
  // Kamin
  let chim = null, chimInfo = null; const obst = {};
  if (P.kamin === 'eckig' || P.kamin === 'rund') {
    const want = P.dach === 'mansard' ? 'upper' : P.dach === 'flach' ? 'top' : 'main';
    const roofs = Object.values(OF).filter(o => !o.F.wall && o.f.tag !== 'bottom' && !o.f.corner);
    const o = roofs.find(o => o.f.role === want && o.f.side === P.kSeite) || roofs.find(o => o.f.role === want) || roofs[0];
    const tag = o.f.tag, F = o.F;
    let uS = 0, vS = 0; for (const [u, v] of o.uv) { uS = Math.max(uS, u); vS = Math.max(vS, v); }
    const C = to3(F, uS * P.kU / 100, vS * P.kV / 100, 0);
    const a = P.kGr / 2;
    // Grenzen auf der Dachflaeche, in denen der Kamin noch ganz ueber dem Innenraum steht: dort rastet er beim Ziehen ein
    const lim = [[], []];
    { const k = Math.abs(F.eu[0]) > 0.5 ? 0 : 1, k2 = 1 - k, ext = [W, D];
      const rg = (o, dd, kk) => [(t + a + 0.3 - o) / dd, (ext[kk] - t - a - 0.3 - o) / dd].sort((p, q) => p - q);
      lim[0] = rg(F.O[k], F.eu[k], k); if (Math.abs(F.ev[k2]) > 1e-6) lim[1] = rg(F.O[k2], F.ev[k2], k2); }
    if (!(C[0] - a >= t && C[0] + a <= W - t && C[1] - a >= t && C[1] + a <= D - t)) {
      /* Steht der Kamin ueber der Aussenwand, laeuft er aussen an der naechsten Wand vom Boden bis ueber das Dach.
         Eigener Koerper, 0,3 mm in die Wand eingelassen, zur Wand hin gerade. Hohl bekommt er einen Durchbruch in der
         Hauswand, damit das Licht hineinfaellt. */
      const w = [['front', C[1]], ['back', D - C[1]], ['left', C[0]], ['right', W - C[0]]].sort((p, q) => p[1] - q[1])[0][0];
      const fb = w === 'front' || w === 'back', len = fb ? W : D, rr = { front: [P.eR0, P.eR1], back: [P.eR3, P.eR2], left: [P.eR0, P.eR3], right: [P.eR1, P.eR2] }[w];
      const s0 = rr[0] + a + 0.5, s1 = len - rr[1] - a - 0.5, e = 0.3, kw = P.kWand;
      const xy = (sv, o) => w === 'front' ? [sv, -o] : w === 'back' ? [sv, D + o] : w === 'left' ? [-o, sv] : [W + o, sv];
      if (s1 < s0) warn.push('Kamin passt nicht an die Wand');
      else {
        const sc = Math.max(s0, Math.min(s1, fb ? C[0] : C[1])), rund = P.kamin === 'rund', oc = rund ? a * 0.5 : a - e;
        // Umriss von (wo, -e) aussen herum bis (-wo, -e); die Schliesskante liegt an der Hauswand
        const loop = r => {
          if (!rund) return [[r, -e], [r, oc + r], [-r, oc + r], [-r, -e]];
          const bt0 = (-e - oc) / r; if (bt0 <= -1) return null;
          const t0 = Math.asin(bt0), t1 = Math.PI - t0, L = [];
          for (let i = 0; i <= 24; i++) { const th = t0 + (t1 - t0) * i / 24; L.push([r * Math.cos(th), oc + r * Math.sin(th)]); }
          const w0 = r * Math.cos(t0); L[0] = [w0, -e]; L[24] = [-w0, -e];
          return L;
        };
        const Lo = loop(a); let Li = P.kHohl && a - kw >= 1 ? loop(a - kw) : null;
        if (Li && Li[0][0] < 0.9) Li = null;
        const hMax = (() => { const hO = (x, y) => Math.min(...roofO.filter(pl => pl.n[2] > 1e-6).map(pl => (pl.d - pl.n[0] * x - pl.n[1] * y) / pl.n[2])); let m = 0; for (let i = 0; i <= 8; i++) { const [x, y] = xy(sc - a + a * i / 4, 0); m = Math.max(m, Math.min(hO(x, y), Z)); } return m; })();
        const zTop = hMax + P.kH, Fw = OF[w].F, cc = xy(sc, oc), fl = Math.max(1.2, bt);
        const uOf = sv => { const [x, y] = xy(sv, 0); return to2(Fw, [x, y, 0])[0]; };
        const uu = [uOf(sc - a), uOf(sc + a)], u0 = Math.min(...uu), u1 = Math.max(...uu);
        const topAt = (L, u) => { let m = -Infinity; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; if ((p[0] - u) * (q[0] - u) <= 0 && p[0] !== q[0]) m = Math.max(m, p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0])); } return m; };
        /* Hohl ist der Kamin zur Hauswand hin offen. Wo die Wand endet (zC), schliesst eine eigene vierte Wand den Schacht:
           der Querschnitt Li wird darueber bei o = ob abgeschnitten (Li2, Schnittpunkte X1 und X2). */
        let zC = 0, cut = null;
        if (Li) {
          const wi = Li[0][0];
          zC = Math.max(fl + 1, Math.min(zTop - 1, Math.min(topAt(OF[w].uv, uOf(sc - wi)), topAt(OF[w].uv, uOf(sc + wi))) - 0.5));
          let ob = kw - e; while (Li.some(p => Math.abs(p[1] - ob) < 1e-6)) ob += 0.01;
          let i1 = -1, i2 = -1;
          for (let i = 0; i + 1 < Li.length; i++) { if (Li[i][1] < ob && Li[i + 1][1] > ob) i1 = i; if (Li[i][1] > ob && Li[i + 1][1] < ob) i2 = i; }
          const at = i => { const A = Li[i], B = Li[i + 1], s = (ob - A[1]) / (B[1] - A[1]); return [A[0] + s * (B[0] - A[0]), ob]; };
          if (i1 >= 0 && i2 > i1) { const X1 = at(i1), X2 = at(i2); cut = { i1, i2, X1, X2, Li2: [X1].concat(Li.slice(i1 + 1, i2 + 1), [X2]), strip: Li.slice(0, i1 + 1).concat([X1, X2], Li.slice(i2 + 1)) }; }
          else Li = null;
        }
        // Durchbruch in der Hauswand bis knapp unter die vierte Wand
        let hole = false;
        if (Li) {
          const wi = Li[0][0] - 0.4, hu = [uOf(sc - wi), uOf(sc + wi)], h0 = Math.min(...hu), h1 = Math.max(...hu);
          const vb = Math.max(fl, bt + m) + 0.3, vt = Math.min(topAt(IF[w].uv, h0), topAt(IF[w].uv, h1), topAt(OF[w].uv, h0), topAt(OF[w].uv, h1)) - m - 0.3;
          const vq = Math.min(vt, zC - 0.6);
          if (vq - vb >= 2 && h1 - h0 >= 1) { const O = [[h0, vb], [h1, vb], [h1, vq], [h0, vq]]; hole = { kind: 'win', outline: O, panes: [O] }; }
        }
        obst[w] = (obst[w] || []).concat([[[u0, 0], [u1, 0], [u1, zTop + 1], [u0, zTop + 1]]]);
        chim = { ext: true, w, xy, sc, Lo, Li, fl, zTop, oc, hole, u0, u1, zC, cut };
        chimInfo = { tag, role: want, C, hitC: [cc[0], cc[1], 0], zTop, a, ok: true, top: zTop + (P.kHut === 'spitz' ? P.kSpH : 0), outline: [], rTag: w, rOff: 2 * a - e + 0.15, rOutline: [[u0, 0], [u1, 0], [u1, zTop], [u0, zTop]], snapU: lim[0], snapV: lim[1] };
      }
    } else {
    let fp = P.kamin === 'rund' ? circle(C[0], C[1], a, 24) : [[C[0] - a, C[1] - a], [C[0] + a, C[1] - a], [C[0] + a, C[1] + a], [C[0] - a, C[1] + a]];
    const plO = roofO.find(pl => pl.tag === tag), plI = roofI.find(pl => pl.tag === tag);
    const zOn = (pl, x, y) => (pl.d - pl.n[0] * x - pl.n[1] * y) / pl.n[2];
    let Q = fp.map(([x, y]) => [x, y, zOn(plO, x, y)]), Quv = Q.map(q => to2(F, q));
    if (area2(Quv) < 0) { fp = fp.reverse(); Q = Q.reverse(); Quv = Quv.reverse(); }
    const zTop = Math.max(...Q.map(q => q[2])) + P.kH;
    let fp2 = null, B = null, Buv = null;
    const ai = a - P.kWand;
    if (P.kHohl && ai >= 1) {
      fp2 = P.kamin === 'rund' ? circle(C[0], C[1], ai, 24) : [[C[0] - ai, C[1] - ai], [C[0] + ai, C[1] - ai], [C[0] + ai, C[1] + ai], [C[0] - ai, C[1] + ai]];
      if (area2(fp2) * area2(fp) < 0) fp2 = fp2.reverse();
      B = fp2.map(([x, y]) => [x, y, zOn(plI, x, y)]); Buv = B.map(q => to2(F, q));
    }
    const g = { kind: 'chim', outline: Quv, tube: Buv };
    const ok = put(tag, g, 'Kamin passt nicht auf die Dachfläche');
    chimInfo = { tag, role: want, C, zTop, a, ok, top: zTop + (P.kHut === 'spitz' ? P.kSpH : 0), outline: Quv, snapU: lim[0], snapV: lim[1] };
    if (ok) {
      if (P.kHohl && !g.tube) warn.push('Kamin ist voll statt hohl (Rohr träfe den Innenraum nicht)');
      chim = { tag, F, C, Q, Quv, zTop, fp, fp2: g.tube ? fp2 : null, B: g.tube ? B : null, Buv: g.tube };
    }
    }
  }
  // Dachfenster: frei gesetzt oder je Hauptdachseite verteilt
  if (P.dach !== 'flach') for (const o of Object.values(OF)) {
    if (o.F.wall || o.f.tag === 'bottom' || o.f.corner) continue;
    const tag = o.f.tag, Lr = lay[tag] = [];
    if (P.frei[tag]) {
      P.frei[tag].forEach((it, k) => {
        const r = itemForm(P, it), g = makeWin(r.f, r.b, r.f === 'rund' ? r.b : r.h, r.sv, r.sh, P.steg, it.u, it.v);
        g.t = 'd';
        const ok = put(tag, g, 'Dachfenster passt nicht');
        Lr.push({ k, t: 'd', u: it.u, v: it.v, f: r.f, b: r.b, h: r.h, ok, outline: g.outline });
      });
      continue;
    }
    if (!(P.dfN > 0 && o.f.role === 'main')) continue;
    let vS = 0; for (const p of o.uv) vS = Math.max(vS, p[1]);
    const vc = vS * P.dfLage / 100, sp = spanAt(o.uv, vc);
    if (!sp) continue;
    for (const uc of spread(P.dfN, [[sp[0] + m, sp[1] - m]], P.dfB)) {
      const g = makeWin('rect', P.dfB, P.dfH, P.dfKreuz ? 1 : 0, P.dfKreuz ? 1 : 0, P.steg, uc, vc);
      g.t = 'd';
      if (put(tag, g, 'Dachfenster passt nicht')) Lr.push({ k: Lr.length, t: 'd', u: uc, v: vc, f: 'rect', b: P.dfB, h: P.dfH, ok: true, outline: g.outline });
    }
  }
  // Wandfenster je Etage
  const fh = H / P.etagen;
  for (const w of WALLS) {
    const o = OF[w], S = o.F.S, Lw = lay[w] = [];
    if (P.frei[w]) {
      P.frei[w].forEach((it, k) => {
        const r = itemForm(P, it);
        const g = makeWin(r.f, r.b, r.f === 'rund' ? r.b : r.h, r.sv, r.sh, P.steg, it.u, it.v);
        g.t = it.t;
        const ok = put(w, g, WNAME[w] + ': ' + (it.t === 'g' ? 'Motiv' : 'Fenster') + ' passt nicht');
        Lw.push({ k, t: it.t, ty: it.ty, u: it.u, v: it.v, f: r.f, b: r.b, h: r.h, ok, outline: g.outline });
      });
      continue;
    }
    const doors = G(w).filter(g => g.kind === 'door' || g.isDoor);
    for (let e = 0; e < P.etagen; e++) {
      const n = P.win[w][e]; if (!n) continue;
      const vc = e * fh + fh * P.fLage / 100, ty = P.fTyp[e], T = typBase(P, ty);
      const wh = T.f === 'rund' ? T.b : T.h;
      let ivs = [[ext[w][0] + m, ext[w][1] - m]];
      for (const d of doors) {
        let top = 0; for (const p of d.outline) top = Math.max(top, p[1]);
        if (top + P.abst > vc - wh / 2) ivs = minus(ivs, d.outline[0][0] - P.abst, d.outline[1][0] + P.abst);
      }
      for (const uc of spread(n, ivs, T.b)) {
        const g = makeWin(T.f, T.b, wh, T.sv, T.sh, P.steg, uc, vc);
        g.t = 'f';
        if (put(w, g, WNAME[w] + ' ' + (e ? e + '. OG' : 'EG') + ': Fenster passt nicht'))
          Lw.push({ k: Lw.length, t: 'f', ty: ty === 'b' ? 'b' : undefined, u: uc, v: vc, f: T.f, b: T.b, h: T.h, ok: true, outline: g.outline });
      }
    }
    // Giebel
    const g = P.gab[w];
    if (g) {
      let vmax = 0; for (const p of o.uv) vmax = Math.max(vmax, p[1]);
      if (vmax - H < 4) { note(WNAME[w] + ': kein Giebel für Giebelfenster'); continue; }
      const vg = H + (vmax - H) * P.gLage / 100, sp = spanAt(o.uv, vg);
      if (!sp) continue;
      for (const uc of spread(g, [[sp[0] + t + m, sp[1] - t - m]], P.gB)) {
        const q = makeWin(P.gForm, P.gB, P.gForm === 'rund' ? P.gB : P.gH, P.gsV, P.gsH, P.steg, uc, vg);
        q.t = 'g';
        if (put(w, q, WNAME[w] + ': Giebelmotiv passt nicht'))
          Lw.push({ k: Lw.length, t: 'g', u: uc, v: vg, f: P.gForm, b: P.gB, h: P.gH, ok: true, outline: q.outline });
      }
    }
  }
  // Lochreihe unten
  if (P.loch) {
    const r = P.lD / 2;
    for (const w of WALLS) {
      const S = OF[w].F.S;
      let ivs = [[ext[w][0] + m + r, ext[w][1] - m - r]];
      for (const d of G(w).filter(g => g.kind === 'door' || g.isDoor)) ivs = minus(ivs, d.outline[0][0] - P.abst - r, d.outline[1][0] + P.abst + r);
      for (const [a, b] of ivs) {
        const k = Math.floor((b - a) / P.lA + 1e-9);
        const s0 = a + ((b - a) - k * P.lA) / 2;
        for (let i = 0; i <= k; i++) {
          const L = circle(s0 + i * P.lA, P.lH, r, 12);
          put(w, { kind: 'win', t: 'loch', outline: L, panes: [L] }, 'Lochreihe: Loch passt nicht');
        }
      }
    }
  }
  // Teelicht-Loch im Boden
  if (bt) {
    const F = OF.bottom.F, c2 = to2(F, [W / 2 + P.tlX, D / 2 + P.tlY, 0]), L0 = ccw(circle(c2[0], c2[1], P.tlD / 2, 48));
    put('bottom', { kind: 'win', t: 'tl', outline: L0, panes: [L0] }, 'Teelicht-Ausschnitt passt nicht in den Boden: zu nah an der Wand oder das Haus ist innen zu klein');
  }
  /* Details: aussen als Relief, innen als verdickte Wand, die sich bei Licht als Schatten zeigt.
     Jedes Teil ist ein eigener geschlossener Koerper, der etwas in die Wand greift; der Slicer vereinigt sie.
     Die Front ist um die Tiefe nach oben versetzt, so hat jede Unterseite 45 Grad und druckt ohne Stuetzen. */
  const decoSeen = new Set(), rohre = [], deco = [], EMB = { fw: 0.3, post: 0.36, giebel: 0.33, strebe: 0.38, zg: 0.28, dz: 0.29, br: 0.27, brv: 0.26, sturz: 0.31, kasten: 0.34, treppe: 0.32, rinne: 0.35, rohr: 0.37 };
  const rect = (a, b, c, e) => [[a, c], [b, c], [b, e], [a, e]];
  const bbox = L => { let a = Infinity, b = -Infinity, c = Infinity, e = -Infinity; for (const p of L) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); e = Math.max(e, p[1]); } return [a, b, c, e]; };
  const opsOf = (w, side) => G(w).map(g => g.outline).concat(side === 'out' ? obst[w] || [] : []);
  const decoFits = (w, side, poly, noDoor) => {
    const face = side === 'in' ? IF[w] : OF[w]; if (!face) return null;
    if (side === 'out') for (const o of obst[w] || []) if (gap(poly, o) < 0.3) return null;
    for (const p of poly) if (!pip(p, face.uv) && dpoly(p, face.uv) > 1e-6) return null;
    for (const g of G(w)) { if (noDoor && g === doorG) continue; if (gap(poly, g.outline) < 0.5) return null; }
    return face;
  };
  const addDeco = (w, kind, side, poly, d, shear, noDoor) => {
    poly = clean(poly); if (poly.length < 3) return; poly = ccw(poly); if (area2(poly) < 0.3) return;
    const face = decoFits(w, side, poly, noDoor); if (!face) return;
    // dasselbe Stueck zweimal (z. B. ueberlappende Bretter an der Giebelspitze) nur einmal bauen
    const pk = w + side + poly.map(p => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(';');
    if (decoSeen.has(pk)) return; decoSeen.add(pk);
    // je Teil minimal andere Tiefe: so teilen sich zwei Teile nie eine Ecke, und der Slicer sieht saubere Schalen
    const j = deco.length, e = EMB[kind] + ((j * 0.7548776662) % 1) * 0.06;
    let dd = d + ((j * 0.6180339887) % 1) * 0.05, front = poly, fz = null;
    if (shear && side === 'in' && !face.F.wall) {
      // unter dem Dach als Keil: unten beginnt er an der Dachflaeche, nach oben wird er dicker. So waechst er
      // Lage fuer Lage aus dem Dach heraus und haengt nirgends frei
      let v0 = Infinity, v1 = -Infinity; for (const p of poly) { v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); }
      fz = poly.map(p => 0.05 + (dd - 0.05) * (p[1] - v0) / Math.max(1e-6, v1 - v0));
    } else if (shear) ({ front, d: dd } = bevel(poly, e, dd, ((j * 0.6180339887) % 1) * 0.05));
    deco.push({ tag: w, kind, side, poly, front, fz, d: dd, e });
  };
  const sideOf = mode => mode === 'innen' ? 'in' : 'out';
  /* Fase oben und unten 45 Grad: jede Kante rueckt mit der Tiefe nach innen, waagrechte voll, senkrechte gar nicht.
     Ist das Teil dafuer zu schmal, wird es flacher; bleibt es unter 0,25 mm, darf es so weit gerade ueberstehen. */
  function bevel(L, e, d, jit) {
    const n = L.length, o = [], wt = [];
    for (let i = 0; i < n; i++) {
      const a = L[i], b = L[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ou = (b[1] - a[1]) / l, ov = -(b[0] - a[0]) / l;
      o.push([ou, ov]); wt.push(Math.sqrt(Math.max(0, ov * ov - ou * ou)));
    }
    if (!wt.some(x => x > 1e-9)) return { front: L, d };
    const at = sg => L.map((_, i) => {
      const h = (i + n - 1) % n, [a1, b1] = o[h], [a2, b2] = o[i];
      const c1 = L[h][0] * a1 + L[h][1] * b1 - sg * wt[h], c2 = L[i][0] * a2 + L[i][1] * b2 - sg * wt[i], det = a1 * b2 - a2 * b1;
      if (Math.abs(det) < 1e-9) return [L[i][0] - a2 * sg * wt[i], L[i][1] - b2 * sg * wt[i]];
      return [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
    });
    const ok = F => { for (let i = 0; i < n; i++) { const k = (i + 1) % n, ex = L[k][0] - L[i][0], ey = L[k][1] - L[i][1]; if (ex * (F[k][0] - F[i][0]) + ey * (F[k][1] - F[i][1]) < 0.05 * Math.hypot(ex, ey)) return false; } return true; };
    let sg = e + d;
    if (!ok(at(sg))) { let lo = 0, hi = sg; for (let it = 0; it < 14; it++) { const m = (lo + hi) / 2; if (ok(at(m))) lo = m; else hi = m; } sg = lo; }
    const dd = sg >= e + d - 1e-12 ? d : sg - e >= 0.25 ? Math.min(d, sg - e - jit) : Math.min(d, 0.25 + jit);
    return { front: at(sg), d: dd };
  }
  const cross2 = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const clipIn = (L, C) => { for (let i = 0; i < C.length && L.length > 2; i++) { const a = C[i], b = C[(i + 1) % C.length]; L = clipHalf(L, p => -cross2(a, b, p)); } return L; };
  /* Fachwerk nach Eifeler Art. Staender stehen an den Ecken und links und rechts jeder Oeffnung, Riegel laufen auf
     Bruestungs- und Sturzhoehe der Fenster um das ganze Haus, freie Felder bekommen Streben. Alles richtet sich nach den
     Fenstern und wandert beim Verschieben mit. */
  const bw = P.fwB, mg = 0.6, fwRects = {};
  const isBig = g => g.t === 'f' || g === doorG || g.t === 'g';
  const hMain = [];
  if (P.fw !== 'aus') for (let e = 0; e < P.etagen; e++) {
    const all = [];
    for (const w of WALLS) for (const g of G(w)) if (g.t === 'f') { const b = bbox(g.outline), vc = (b[2] + b[3]) / 2; if (vc >= e * fh && vc < (e + 1) * fh) all.push(b); }
    // haeufigste Bruestungs- und Sturzhoehe; aus der Gruppe die tiefste Bruestung und den hoechsten Sturz
    const pickH = (i, low) => {
      if (!all.length) return null;
      const c = new Map(); for (const b of all) { const k = Math.round(b[i] * 2) / 2; c.set(k, (c.get(k) || 0) + 1); }
      const k0 = [...c].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0][0], grp = all.filter(b => Math.abs(Math.round(b[i] * 2) / 2 - k0) < 1e-9).map(b => b[i]);
      return low ? Math.min(...grp) : Math.max(...grp);
    };
    hMain.push([pickH(2, true), pickH(3, false)]);
  }
  function fwWall(w, side) {
    const face = side === 'in' ? IF[w] : OF[w]; if (!face) return;
    const fu = face.uv.map(p => p[0]), u0 = Math.min(...fu), u1 = Math.max(...fu), lv0 = side === 'in' ? bt : 0;
    const eave = Math.min(...face.uv.filter(p => p[1] > lv0 + 1e-6).map(p => p[1]));
    let vmax = -Infinity; for (const p of face.uv) vmax = Math.max(vmax, p[1]);
    const gs = G(w).map(g => ({ b: bbox(g.outline), big: isBig(g), f: g.t === 'f', door: g === doorG })).concat(side === 'out' ? (obst[w] || []).map(o => ({ b: bbox(o), big: true, f: false, door: false })) : []);
    const R = fwRects[w + side] = [];
    const add = (kind, poly) => { addDeco(w, kind, side, poly, P.rT, true); };
    const lineAt = k => k === 0 ? lv0 : k === P.etagen ? eave - bw : k * fh - bw / 2;
    const freeX = (x0, x1, y0, y1) => gs.every(({ b, big }) => !big || b[1] + mg <= x0 || b[0] - mg >= x1 || b[3] <= y0 || b[2] >= y1);
    // waagrechter Riegel, an Oeffnungen unterbrochen, wahlweise auf eine konvexe Form zugeschnitten
    const hRail = (y0, y1, x0, x1, kind, C) => {
      let ivs = [[x0, x1]];
      for (const { b } of gs) if (b[3] > y0 - mg && b[2] < y1 + mg) ivs = minus(ivs, b[0] - mg, b[1] + mg);
      for (const [a, c] of ivs) if (c - a >= bw) { const L = rect(a, c, y0, y1); add(kind, C ? clipIn(L, C) : L); if (!C) R.push([a, c, y0, y1]); }
    };
    // senkrechter Staender, an kleinen Oeffnungen (Lochreihe, Motiv) unterbrochen
    const post = (x, y0, y1, kind, C) => {
      let ivs = [[y0, y1]];
      for (const { b } of gs) if (b[1] > x - bw / 2 - mg && b[0] < x + bw / 2 + mg) ivs = minus(ivs, b[2] - mg, b[3] + mg);
      for (const [a, c] of ivs) if (c - a >= 1.5 * bw) { const L = rect(x - bw / 2, x + bw / 2, a, c); add(kind, C ? clipIn(L, C) : L); if (!C) R.push([x - bw / 2, x + bw / 2, a, c]); }
    };
    // Strebe von Feldecke zu Feldecke, das obere Ende zeigt zur naeheren Hausecke
    const strebe = (a, c, y0, y1, C) => {
      if (!P.fwS || c - a < 1.5 * bw + 1 || c - a > 1.3 * (y1 - y0) || y1 - y0 < 2.5 * bw) return;
      const left = (a + c) / 2 < (u0 + u1) / 2, ov = bw * 0.45;
      const p = left ? [c, y0] : [a, y0], q = left ? [a, y1] : [c, y1];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, dd = z => (z[0] - p[0]) * nx + (z[1] - p[1]) * ny;
      let L = clipHalf(clipHalf(rect(a - ov, c + ov, y0 - ov, y1 + ov), z => dd(z) - bw / 2), z => -dd(z) - bw / 2);
      if (C) L = clipIn(L, C);
      add('strebe', L);
    };
    // Staenderreihe fuer ein Band: Grundstellen, dazu links und rechts jeder grossen Oeffnung, freie Felder aufgeteilt
    const posts = (y0, y1, base, lo, hi) => {
      const inb = gs.filter(o => o.big && o.b[3] > y0 && o.b[2] < y1);
      const cand = base.map(x => ({ x, fix: true }));
      for (const o of inb) cand.push({ x: o.b[0] - mg - bw / 2 }, { x: o.b[1] + mg + bw / 2 });
      cand.sort((p, q) => p.x - q.x);
      const out = [];
      for (const c of cand) {
        if (c.x < lo - 1e-9 || c.x > hi + 1e-9) continue;
        const q = out[out.length - 1];
        // zu schmale Felder vermeiden: nahe Staender zusammenlegen, Eckstaender bleiben stehen
        if (q && c.x - q.x < bw * 2.6) {
          const m2 = (q.x + c.x) / 2, fq = freeX(q.x - bw / 2, q.x + bw / 2, y0, y1), fc = freeX(c.x - bw / 2, c.x + bw / 2, y0, y1);
          if (q.fix && fq) continue;
          if (c.fix && fc) { out[out.length - 1] = c; continue; }
          if (freeX(m2 - bw / 2, m2 + bw / 2, y0, y1)) { q.x = m2; continue; }
          if (!fq && fc) out[out.length - 1] = c;
          continue;
        }
        if (freeX(c.x - bw / 2, c.x + bw / 2, y0, y1)) out.push(c);
      }
      const xs = [];
      for (let i = 0; i < out.length; i++) {
        xs.push(out[i].x);
        if (i + 1 === out.length) break;
        const a = out[i].x + bw / 2, c = out[i + 1].x - bw / 2;
        if (inb.some(o => o.b[0] < c && o.b[1] > a)) continue;
        const n = Math.round((out[i + 1].x - out[i].x) / P.fwA) - 1;
        for (let j = 1; j <= n; j++) { const x = out[i].x + (out[i + 1].x - out[i].x) * j / (n + 1); if (freeX(x - bw / 2, x + bw / 2, y0, y1)) xs.push(x); }
      }
      return xs;
    };
    // Felder zwischen Staendern ohne grosse Oeffnung
    const fields = (xs, y0, y1) => {
      const F = [];
      for (let i = 0; i + 1 < xs.length; i++) {
        const a = xs[i] + bw / 2, c = xs[i + 1] - bw / 2;
        if (c - a > 0.5 && !gs.some(o => o.big && o.b[0] < c && o.b[1] > a && o.b[3] > y0 && o.b[2] < y1)) F.push([a, c]);
      }
      return F;
    };
    let topXs = null;
    const lines = new Set();
    P.fwE.forEach((on, e) => { if (on) { lines.add(e); lines.add(e + 1); } });
    if (P.fwG && vmax - eave > 4) lines.add(P.etagen);
    for (const k of lines) { const va = lineAt(k); hRail(va, va + bw, u0, u1, 'fw'); }
    P.fwE.forEach((on, e) => {
      if (!on) return;
      const y0 = lineAt(e) + bw, y1 = lineAt(e + 1);
      if (y1 - y0 < 3 * bw) return;
      const xs = posts(y0, y1, [u0 + bw / 2, u1 - bw / 2], u0 + bw / 2, u1 - bw / 2);
      if (e === P.etagen - 1) topXs = xs;
      for (const x of xs) post(x, y0 - 0.4 * bw, y1 + 0.4 * bw, 'post');
      // Riegel auf Bruestungs- und Sturzhoehe
      const [hs, hl] = hMain[e] || [];
      const sR = hs != null ? hs - mg - bw : y0 + (y1 - y0) * 0.3, lR = hl != null ? hl + mg : y0 + (y1 - y0) * 0.72 - bw;
      const okR = y => y >= y0 + 2 * bw && y + bw <= y1 - 2 * bw;
      if (okR(sR)) hRail(sR, sR + bw, u0, u1, 'fw');
      if (okR(lR) && lR > sR + 2 * bw) hRail(lR, lR + bw, u0, u1, 'fw');
      // eigene Riegel fuer Fenster und Tuer mit anderer Hoehe, von Staender zu Staender
      for (const o of gs) {
        if (!(o.f || o.door) || o.b[3] <= y0 || o.b[2] >= y1) continue;
        const xl = Math.max(...xs.filter(x => x < o.b[0]), u0), xr = Math.min(...xs.filter(x => x > o.b[1]), u1);
        const s2 = o.b[2] - mg - bw, l2 = o.b[3] + mg;
        if (o.f && (hs == null || Math.abs(o.b[2] - hs) > 0.3) && s2 >= y0 + 2 * bw) hRail(s2, s2 + bw, xl, xr, 'fw');
        if ((hl == null || Math.abs(o.b[3] - hl) > 0.3) && l2 + bw <= y1 - 2 * bw) hRail(l2, l2 + bw, xl, xr, 'fw');
      }
      for (const [a, c] of fields(xs, y0, y1)) strebe(a, c, y0, y1);
    });
    // Giebel: Ortgangbalken, Kehlbalken, Staender ueber denen der obersten Etage, Streben im unteren Giebelfeld
    if (P.fwG && vmax - eave > 4) {
      const Gp = ccw(clean(clipHalf(face.uv, p => eave - p[1])));
      let Gi = ccw(clean(clipHalf(face.uv, p => eave - bw - p[1])));
      for (let i = 0; i < Gp.length; i++) {
        const a = Gp[i], b = Gp[(i + 1) % Gp.length];
        if (Math.abs(b[1] - a[1]) < 1e-6 || Math.abs(b[0] - a[0]) < 1e-6) continue;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, dd = p => (p[0] - a[0]) * nx + (p[1] - a[1]) * ny;
        add('giebel', clipHalf(Gp, p => dd(p) - bw));
        Gi = clipHalf(Gi, p => 0.4 * bw - dd(p));
      }
      Gi = clean(Gi);
      const gh = vmax - eave, vk = gh > 14 ? eave + gh * 0.45 : null;
      if (Gi.length > 2) {
        let base = topXs;
        if (!base) { base = []; const S2 = (u0 + u1) / 2; for (let k = -20; k <= 20; k++) base.push(S2 + k * P.fwA); }
        const xs = posts(eave, vmax, base, u0 + bw / 2, u1 - bw / 2).filter(x => { const sp = spanAt(Gi, eave + 1.5 * bw); return sp && x - bw / 2 > sp[0] && x + bw / 2 < sp[1]; });
        if (!xs.some(x => Math.abs(x - (u0 + u1) / 2) < bw * 2) && freeX((u0 + u1) / 2 - bw / 2, (u0 + u1) / 2 + bw / 2, eave, vmax)) { xs.push((u0 + u1) / 2); xs.sort((p, q) => p - q); }
        for (const x of xs) post(x, eave - 0.4 * bw, vmax, 'giebel', Gi);
        if (vk != null) {
          hRail(vk, vk + bw, u0, u1, 'giebel', Gp);
          const ins = p => pip(p, Gi);
          for (const [a, c] of fields(xs, eave, vk)) if (ins([a - 0.1, vk + 0.1]) && ins([c + 0.1, vk + 0.1])) strebe(a, c, eave, vk, Gi);
        }
      }
    }
  }
  /* Dachmuster: Dachziegel (Pfannen in Spalten), Schindeln (versetzt, unten rund), Rillen waagrecht oder senkrecht.
     u laeuft an der Traufe entlang, v die Dachflaeche hinauf. */
  let dzFlach = false;
  function dzFace(tag, side) {
    const face = side === 'in' ? IF[tag] : OF[tag]; if (!face) return;
    if (side === 'in' && face.F.ev[2] < 0.7) { dzFlach = true; return; }
    const C = ccw(clean(face.uv)); if (C.length < 3) return;
    const fu = C.map(p => p[0]), fv = C.map(p => p[1]), u0 = Math.min(...fu), u1 = Math.max(...fu), v0 = Math.min(...fv), v1 = Math.max(...fv);
    const B = P.dzB, h = P.dzH, j = P.dzF, d = Math.max(0.4, P.rT * 0.6), m2 = Math.max(j, 0.6), uc = (u0 + u1) / 2, art = P.dzArt;
    const bs = G(tag).map(g => g.outline);
    const put2 = (L, a, c) => { L = clipHalf(clipHalf(L, p => a - p[0]), p => p[0] - c); L = clipIn(L, C); if (L.length > 2) addDeco(tag, 'dz', side, L, d, true); };
    const rowIvs = (yb, yt) => { let ivs = [[u0, u1]]; for (const o of bs) { const q = bandOf(o, yb - m2, yt + m2, 1); if (q) ivs = minus(ivs, q[0] - m2, q[1] + m2); } return ivs; };
    if (art === 'rilleV') {
      for (let k = Math.floor((u0 - uc) / (B + j)) - 1; uc + k * (B + j) - B / 2 < u1; k++) {
        const x0 = uc + k * (B + j) - B / 2, x1 = x0 + B; if (x1 <= u0) continue;
        let ivs = [[v0, v1]];
        for (const o of bs) { const q = bandOf(o, x0 - m2, x1 + m2, 0); if (q) ivs = minus(ivs, q[0] - m2, q[1] + m2); }
        for (const [a, c] of ivs) if (c - a > 1) put2(rect(x0, x1, a, c), u0, u1);
      }
      return;
    }
    for (let r = 0, yb = v0 + j / 2; yb < v1; r++, yb += h + j) {
      const yt = yb + h, ivs = rowIvs(yb, yt);
      for (const [a, c] of ivs) {
        if (c - a < 1) continue;
        if (art === 'rilleH') { put2(rect(a, c, yb, yt), a, c); continue; }
        const off = art === 'schindel' && r % 2 ? (B + j) / 2 : 0;
        for (let k = Math.floor((a - uc + off) / (B + j)) - 1; ; k++) {
          const x0 = uc - B / 2 - off + k * (B + j), x1 = x0 + B;
          if (x0 >= c) break; if (x1 <= a) continue;
          let L;
          if (art === 'schindel') {
            // Biberschwanz: unten als flacher Bogen
            const ry = Math.min(B / 2, h * 0.45); L = [];
            for (let i = 0; i <= 8; i++) { const t2 = Math.PI * (1 + i / 8); L.push([(x0 + x1) / 2 + Math.cos(t2) * B / 2, yb + ry + Math.sin(t2) * ry]); }
            L.push([x1, yt], [x0, yt]);
          } else L = rect(x0, x1, yb, yt);
          put2(L, a, c);
        }
      }
    }
  }
  /* Bretter je Etage und im Giebel: waagrecht als Stuelpschalung (unten dick, oben duenn, zufaellige Stoesse),
     senkrecht mit Fugen oder gestaffelt (Boden-Deckel: vorn, hinten, vorn, ...). */
  const rnd0 = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hsh = str => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h || 1; };
  function brWall(w, side) {
    const face = side === 'in' ? IF[w] : OF[w]; if (!face) return;
    const C = ccw(clean(face.uv)), fu = C.map(p => p[0]), u0 = Math.min(...fu), u1 = Math.max(...fu), lv0 = side === 'in' ? bt : 0;
    const eave = Math.min(...face.uv.filter(p => p[1] > lv0 + 1e-6).map(p => p[1]));
    let vmax = -Infinity; for (const p of C) vmax = Math.max(vmax, p[1]);
    const B = P.brB, j = P.brF, d = Math.max(0.4, P.rT * 0.8), m2 = 0.6;
    const bs = opsOf(w, side), fr = P.fw !== 'aus' && sideOf(P.fw) === side ? (fwRects[w + side] || []) : [];
    const bands = [];
    for (let e = 0; e < P.etagen; e++) if (P.brT[e] !== 'aus') bands.push([e === 0 ? lv0 : e * fh, e === P.etagen - 1 ? eave : (e + 1) * fh, P.brT[e]]);
    if (vmax - eave > 1 && P.brG !== 'aus') bands.push([eave, vmax, P.brG]);
    const spanL = v => { const sp = spanAt(C, Math.min(vmax - 1e-6, Math.max(lv0 + 1e-6, v))); return sp; };
    bands.forEach(([y0, y1, typ], bi) => {
      if (y1 - y0 < 1) return;
      if (typ === 'h') {
        for (let r = 0, yb = y0; yb < y1 - 0.8; r++, yb += B) {
          const yt = Math.min(y1, yb + B), top = yt >= y1 - 1e-6, sa = spanL(yb), sb = spanL(yt);
          if (!sa || !sb) continue;
          const lo = Math.max(sa[0], sb[0]), hi = Math.min(sa[1], sb[1]);
          if (hi - lo < 1) continue;
          let ivs = [[lo, hi]];
          for (const g of G(w)) { const q = bandOf(g.outline, yb - m2, yt + m2, 1); if (q) ivs = minus(ivs, q[0] - m2, q[1] + m2); }
          for (const b of fr) if (b[3] > yb - j && b[2] < yt + j) ivs = minus(ivs, b[0] - j, b[1] + j);
          const R = rnd0(hsh(w + side + bi + ':' + r));
          for (const [a, c] of ivs) {
            let x = a;
            while (c - x > 0.8) {
              let x1 = Math.min(c, x + P.brL * (0.55 + 0.9 * R()));
              if (c - x1 < P.brL * 0.3) x1 = c;
              // am Giebel folgen die Enden der Dachkante, sonst sind sie senkrecht
              const sl = (u, side2) => Math.abs(u - (side2 ? lo : hi)) < 1e-9 && Math.abs(sa[side2 ? 0 : 1] - sb[side2 ? 0 : 1]) > 1e-6;
              const eL = sl(x, true) ? [sa[0], (sb[0] - sa[0]) / (yt - yb)] : [x, 0], eR = sl(x1, false) ? [sa[1], (sb[1] - sa[1]) / (yt - yb)] : [x1, 0];
              addBoard(w, side, yb, yt, top, eL, eR, d);
              x = x1 + j;
            }
          }
        }
        return;
      }
      // senkrecht: Fuge zwischen den Brettern oder gestaffelt mit Ueberlappung
      const st = typ === 'vs', pitch = st ? B * 0.8 : B + j, uc = (u0 + u1) / 2;
      for (let k = Math.floor((u0 - uc) / pitch) - 1; uc + k * pitch - B / 2 < u1; k++) {
        const x0 = uc + k * pitch - B / 2, x1 = x0 + B, front = !st || (k & 1) !== 0;
        if (x1 <= u0) continue;
        // kleine Fuge zwischen Etagen und Giebel, sonst teilen sich Bretter uebereinander eine Kante
        let ivs = [[y0 > lv0 + 1e-6 ? y0 + 0.1 : y0, y1 - 0.1]];
        for (const o of bs) { const q = bandOf(o, x0 - m2, x1 + m2, 0); if (q) ivs = minus(ivs, q[0] - m2, q[1] + m2); }
        for (const b of fr) if (b[1] > x0 - j && b[0] < x1 + j) ivs = minus(ivs, b[2] - j, b[3] + j);
        for (const [a, c] of ivs) if (c - a > 1) {
          let Q = clipHalf(clipHalf(rect(x0, x1, a, c), p => u0 - p[0]), p => p[0] - u1);
          if (c > eave - 1e-6) Q = clipIn(Q, C);
          addDeco(w, front ? 'br' : 'brv', side, Q, front ? d : d * 0.5, true);
        }
      }
    });
  }
  // Brett der Stuelpschalung als Profil, das an der Wand entlang gezogen wird. Querschnitt (v, Abstand von der Wand):
  // hinten in der Wand, oben fast flach, unten so dick wie die Relieftiefe und 45 Grad angefast
  function addBoard(w, side, yb, yt, top, eL, eR, d) {
    const h = yt - yb, dd = Math.min(d, h * 0.5), y2 = top ? yt : yt + 0.1;
    const L = (v, e) => e[0] + e[1] * (v - yb);
    const poly = [[L(yb, eL), yb], [L(yb, eR), yb], [L(yt, eR), yt], [L(yt, eL), yt]];
    if (L(yb, eR) - L(yb, eL) < 0.8 || L(yt, eR) - L(yt, eL) < 0.8 || h < 0.8) return;
    if (!decoFits(w, side, poly)) return;
    const j = deco.length, e = EMB.br + ((j * 0.7548776662) % 1) * 0.06; const ddj = dd + ((j * 0.6180339887) % 1) * 0.05;
    const prof = [[yb, -e], [y2, -e], [y2, 0.05], [yb + ddj, ddj], [yb, -0.03]]; // Fuss knapp in der Wand: keine gemeinsame Kante mit der Wandunterkante
    deco.push({ tag: w, kind: 'br', side, poly, front: poly, fz: [ddj, ddj, 0.05, 0.05], d: ddj, e, pr: { prof, yb, eL, eR } });
  }
  /* Ziegel im Laeuferverband, je Etage waehlbar; im Fachwerk fuellen sie die Felder */
  function zgWall(w, side) {
    const face = side === 'in' ? IF[w] : OF[w]; if (!face) return;
    const fu = face.uv.map(p => p[0]), u0 = Math.min(...fu), u1 = Math.max(...fu), lv0 = side === 'in' ? bt : 0;
    const eave = Math.min(...face.uv.filter(p => p[1] > lv0 + 1e-6).map(p => p[1]));
    let vmax = -Infinity; for (const p of face.uv) vmax = Math.max(vmax, p[1]);
    const L = P.zgL, h = P.zgH, j = P.zgF, d = Math.max(0.4, P.rT * 0.6), m2 = Math.max(j, 0.6);
    const fr = P.fw !== 'aus' && sideOf(P.fw) === side ? (fwRects[w + side] || []) : [];
    for (let r = 0, yb = lv0 + j / 2; yb + h <= vmax; r++, yb += h + j) {
      const yt = yb + h, e = Math.min(P.etagen - 1, Math.floor((yb + h / 2) / fh));
      if (!P.zgE[e] || (yb + h / 2 > eave && !P.zgE[P.etagen - 1])) continue;
      let ivs = [[u0, u1]];
      for (const o of opsOf(w, side)) { const q = bandOf(o, yb - m2, yt + m2, 1); if (q) ivs = minus(ivs, q[0] - m2, q[1] + m2); }
      for (const b of fr) if (b[3] > yb - j && b[2] < yt + j) ivs = minus(ivs, b[0] - j, b[1] + j);
      const off = r % 2 ? (L + j) / 2 : 0, R = rnd0(hsh(w + side + 'z' + r));
      for (const [a, c] of ivs) {
        const k0 = Math.floor((a - u0 + off) / (L + j));
        for (let k = k0; ; k++) {
          const x0 = u0 - off + k * (L + j), x1 = x0 + L;
          if (x0 >= c) break;
          const p0 = Math.max(x0, a), p1 = Math.min(x1, c);
          if (p1 - p0 < Math.min(1, L * 0.3)) continue;
          let Q = rect(p0, p1, yb, yt);
          if (yt > eave - 1e-6) Q = clipIn(Q, ccw(clean(face.uv)));
          // helle Ziegel: zufaellig flacher, bei Licht scheinen sie heller durch
          addDeco(w, 'zg', side, Q, R() * 100 < P.zgHell ? Math.max(0.3, d * 0.4) : d, true);
        }
      }
    }
  }
  // Aussenkamin erst jetzt durch die Wand brechen: Fenster und Tuer haben Vorrang
  if (chim && chim.ext) {
    const { w, u0, u1, zTop } = chim;
    if (G(w).some(g => { const us = g.outline.map(q => q[0]), vs = g.outline.map(q => q[1]); return Math.max(...us) > u0 && Math.min(...us) < u1 && Math.min(...vs) < zTop; })) warn.push('Kamin verdeckt außen ein Fenster oder die Tür');
    if (chim.hole && !put(w, chim.hole, 'Kamin außen: Durchbruch zur Wand passt nicht (Fenster im Weg?)')) chim.hole = false;
  }
  for (const w of WALLS) {
    const S = OF[w].F.S, ops = G(w).map(g => bbox(g.outline));
    if (P.fw !== 'aus') fwWall(w, sideOf(P.fw));
    if (P.zg !== 'aus') zgWall(w, sideOf(P.zg));
    if (P.br !== 'aus') brWall(w, sideOf(P.br));
    for (const g of G(w)) {
      if (!(g.t === 'f' || g === doorG)) continue;
      const [a, b, c, e] = bbox(g.outline);
      if (P.sturz !== 'aus') addDeco(w, 'sturz', sideOf(P.sturz), rect(a - 1.2, b + 1.2, e + 0.8, e + 3), P.rT, true);
      if (P.kasten !== 'aus' && g.t === 'f' && c > 8) addDeco(w, 'kasten', sideOf(P.kasten), rect(a - 0.8, b + 0.8, c - 4.4, c - 0.8), P.rT + 1, true);
    }
    if (P.rinne) {
      let vmax = -Infinity; for (const p of OF[w].uv) vmax = Math.max(vmax, p[1]);
      const fu = OF[w].uv.map(p => p[0]), a = Math.min(...fu), b = Math.max(...fu);
      if (vmax - H < 0.5) {
        let ri = [[a, b]]; for (const o of obst[w] || []) { const bb = bbox(o); ri = minus(ri, bb[0] - 0.4, bb[1] + 0.4); }
        for (const [p0, p1] of ri) if (p1 - p0 > 2) addDeco(w, 'rinne', 'out', rect(p0, p1, vmax - 2.2, vmax), 1.6, true);
        if (P.rohr) {
          const u = a + 1 + Math.max(0, b - a - 4) * P.rohrU / 100, n0 = deco.length;
          addDeco(w, 'rohr', 'out', rect(u, u + 2, 0, vmax - 2.2), 1.2, true);
          rohre.push({ tag: w, u0: u, u1: u + 2, v0: 0, v1: vmax - 2.2, a: a + 1, b: b - 3, ok: deco.length > n0 });
        }
      }
    }
  }
  if (P.dz !== 'aus') for (const tag in OF) if (!OF[tag].F.wall && tag !== 'bottom' && !OF[tag].f.corner) dzFace(tag, sideOf(P.dz));
  if (P.treppe && door && door.ts) {
    const [a, b] = bbox(doorG.outline), h = door.ts;
    addDeco(door.tag, 'treppe', 'out', rect(a - 2, b + 2, 0, h / 2), 6, false, true);
    addDeco(door.tag, 'treppe', 'out', rect(a - 2, b + 2, h / 2, h), 3, false, true);
  }
  for (const [k, n] of miss) warn.push(k + (n > 1 ? ' (' + n + '×)' : ''));

  /* Netz bauen */
  const M = new Mesh();
  const obj = (F, u, v, off) => ({ x: u, y: v, p: to3(F, u, v, off) });
  let vSoll = polyVol(outer) - polyVol(inner);
  for (const tag in OF) {
    const o = OF[tag], i = IF[tag];
    let outline = o.objs.slice();
    const holes = [], notches = [];
    for (const g of G(tag)) {
      if (g.kind === 'door') {
        g.lo = g.outline.map(([u, v]) => obj(o.F, u, v, 0)); g.li = g.outline.map(([u, v]) => obj(o.F, u, v, t));
        notches.push(g);
        vSoll -= Math.abs(area2(g.outline)) * t;
      } else if (g.kind === 'chim') {
        chim.Qo = chim.Q.map((p, k) => ({ x: chim.Quv[k][0], y: chim.Quv[k][1], p }));
        holes.push(chim.Qo);
      } else {
        const dep = tag === 'bottom' ? bt : t;
        g.po = g.panes.map(L => L.map(([u, v]) => obj(o.F, u, v, 0)));
        g.pi = g.panes.map(L => L.map(([u, v]) => obj(o.F, u, v, dep)));
        holes.push(...g.po);
        for (const L of g.panes) vSoll -= Math.abs(area2(L)) * dep;
      }
    }
    if (notches.length) {
      notches.sort((a, b) => a.outline[0][0] - b.outline[0][0]);
      const ins = [];
      for (const g of notches) ins.push(g.lo[0], ...g.lo.slice(2).reverse(), g.lo[1]);
      for (let k = 0; k < outline.length; k++) {
        const a = outline[k], b = outline[(k + 1) % outline.length];
        if (Math.abs(a.y) < 1e-9 && Math.abs(b.y) < 1e-9 && b.x > a.x) { outline.splice(k + 1, 0, ...ins); break; }
      }
    }
    addFace(M, outline, holes, o.F.n, tag === 'bottom' ? 2 : 0);
  }
  for (const tag in IF) {
    const i = IF[tag];
    let outline = i.objs.slice();
    const holes = [], notches = [];
    for (const g of (OF[tag] ? G(tag) : [])) {
      if (g.kind === 'door') notches.push(g);
      else if (g.kind === 'chim') {
        if (chim.B) { chim.Bo = chim.B.map((p, k) => ({ x: chim.Buv[k][0], y: chim.Buv[k][1], p })); holes.push(chim.Bo); }
      } else holes.push(...g.pi);
    }
    if (notches.length) {
      const ins = [];
      for (const g of notches) ins.push(g.li[0], ...g.li.slice(2).reverse(), g.li[1]);
      for (let k = 0; k < outline.length; k++) {
        const a = outline[k], b = outline[(k + 1) % outline.length];
        if (Math.abs(a.y) < 1e-9 && Math.abs(b.y) < 1e-9 && b.x > a.x) { outline.splice(k + 1, 0, ...ins); break; }
      }
    }
    addFace(M, outline, holes, mul(i.F.n, -1), 1);
  }
  // Tunnel
  for (const tag in groups) for (const g of groups[tag]) {
    if (g.kind === 'door') tunnel(M, g.lo, g.li, true);
    else if (g.kind === 'win') g.po.forEach((Lo, k) => tunnel(M, Lo, g.pi[k], false));
  }
  // Ring unten
  const dn = [0, 0, -1];
  if (!bt) for (const w of WALLS) {
    const ob = OF[w].objs.filter(q => Math.abs(q.y) < 1e-9).sort((a, b) => a.x - b.x);
    const ib = IF[w].objs.filter(q => Math.abs(q.y) < 1e-9).sort((a, b) => a.x - b.x);
    let cur = [ob[0], ib[0]];
    for (const g of G(w).filter(g => g.kind === 'door').sort((a, b) => a.outline[0][0] - b.outline[0][0])) {
      M.q(cur[0].p, g.lo[0].p, g.li[0].p, cur[1].p, dn, 2);
      cur = [g.lo[1], g.li[1]];
    }
    M.q(cur[0].p, ob[ob.length - 1].p, ib[ib.length - 1].p, cur[1].p, dn, 2);
  }
  // Ring an den runden Ecken: Bogen aussen gegen Bogen innen, bei spitzer Innenecke ein Faecher
  if (!bt) for (let k = 0; k < 4; k++) {
    const Ao = fpO.arcs[k].map(q => [q[0], q[1], 0]), Ai = fpI.arcs[k].map(q => [q[0], q[1], 0]);
    for (let j = 0; j + 1 < Ao.length; j++) {
      if (Ai.length === Ao.length) M.q(Ao[j], Ao[j + 1], Ai[j + 1], Ai[j], dn, 2);
      else M.tw(Ao[j], Ao[j + 1], Ai[0], dn, 2);
    }
  }
  // Kamin aussen an der Wand
  if (chim && chim.ext) {
    const { xy, sc, Lo, Li, fl, zTop, oc } = chim, ns = 'k|', spike = P.kHut === 'spitz';
    const P3 = (sv, o, z) => { const [x, y] = xy(sc + sv, o); return [x, y, z]; }, ob = (L, z) => L.map(([sv, o]) => ({ x: sv, y: o, p: P3(sv, o, z) }));
    const cen = P3(0, oc, 0), home = sub(P3(0, -1, 0), P3(0, 0, 0)), outw = (A, B) => { const m = mul(add(A, B), 0.5); return [m[0] - cen[0], m[1] - cen[1], 0]; };
    const tri = (a, b, c, want) => dot(cross(sub(b, a), sub(c, a)), want) < 0 ? M.t(a, c, b, 0, ns) : M.t(a, b, c, 0, ns);
    const area = L => Math.abs(area2(L));
    addFace(M, ob(Lo, 0), [], [0, 0, -1], 0, ns);
    for (let i = 0; i + 1 < Lo.length; i++) { const A = P3(...Lo[i], 0), B = P3(...Lo[i + 1], 0); M.q(A, B, P3(...Lo[i + 1], zTop), P3(...Lo[i], zTop), outw(A, B), 0, ns); }
    const wo = Lo[0][0], e = -Lo[0][1];
    vSoll += area(Lo) * zTop + (spike ? area(Lo) * P.kSpH / 3 : 0);
    const apex = P3(0, oc, zTop + P.kSpH), inPt = P3(0, oc, zTop + P.kSpH * 0.25);
    const pyr = base => { for (let i = 0; i < base.length; i++) { const A = base[i], B = base[(i + 1) % base.length]; tri(A, B, apex, sub(mul(add(add(A, B), apex), 1 / 3), inPt)); } };
    if (!Li) {
      M.q(P3(-wo, -e, 0), P3(wo, -e, 0), P3(wo, -e, zTop), P3(-wo, -e, zTop), home, 0, ns);
      if (spike) pyr(Lo.map(([sv, o]) => P3(sv, o, zTop))); else addFace(M, ob(Lo, zTop), [], [0, 0, 1], 0, ns);
    } else {
      // unten offen zur Hauswand, ab zC mit eigener vierter Wand
      const wi = Li[0][0], { zC } = chim, { i1, i2, X1, X2, Li2, strip } = chim.cut;
      vSoll -= area(Li) * (zC - fl) + area(Li2) * (zTop - zC);
      const pl = L => L.map(([sv, z]) => ({ x: sv, y: z, p: P3(sv, -e, z) }));
      addFace(M, pl([[-wo, 0], [wo, 0], [wo, zTop], [-wo, zTop]]), [pl([[-wi, fl], [wi, fl], [wi, zC], [-wi, zC]])], home, 0, ns);
      addFace(M, ob(Li, fl), [], [0, 0, 1], 0, ns);
      const inw = (A, B) => { const o = outw(A, B); return [-o[0], -o[1], 0]; };
      const triI = (a, b, c, want) => dot(cross(sub(b, a), sub(c, a)), want) < 0 ? M.t(a, c, b, 1, ns) : M.t(a, b, c, 1, ns);
      for (let i = 0; i + 1 < Li.length; i++) {
        const A = P3(...Li[i], fl), B = P3(...Li[i + 1], fl), C = P3(...Li[i + 1], zC), D = P3(...Li[i], zC), n = inw(A, B);
        const X = i === i1 ? X1 : i === i2 ? X2 : null;
        if (!X) M.q(A, B, C, D, n, 1, ns);
        else { const Xp = P3(...X, zC); triI(A, B, C, n); triI(A, C, Xp, n); triI(A, Xp, D, n); }
      }
      addFace(M, ob(strip, zC), [], [0, 0, -1], 1, ns);
      for (let i = 0; i + 1 < Li2.length; i++) { const A = P3(...Li2[i], zC), B = P3(...Li2[i + 1], zC); M.q(A, B, P3(...Li2[i + 1], zTop), P3(...Li2[i], zTop), inw(A, B), 1, ns); }
      M.q(P3(...X2, zC), P3(...X1, zC), P3(...X1, zTop), P3(...X2, zTop), mul(home, -1), 1, ns);
      if (spike) {
        addFace(M, ob(Li2, zTop), [], [0, 0, -1], 1, ns);
        pyr(Lo.map(([sv, o]) => P3(sv, o, zTop)));
      } else addFace(M, ob(Lo, zTop), [ob(Li2, zTop)], [0, 0, 1], 0, ns);
    }
  }
  // Kamin
  if (chim && !chim.ext) {
    const { Q, C, zTop } = chim, n = Q.length;
    const T = Q.map(q => [q[0], q[1], zTop]);
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n, mid = mul(add(Q[k], Q[j]), 0.5);
      M.q(Q[k], Q[j], T[j], T[k], [mid[0] - C[0], mid[1] - C[1], 0], 0);
    }
    const Pc = (L) => { let A = 0, cx = 0, cy = 0; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const f = L[j][0] * L[i][1] - L[i][0] * L[j][1]; A += f; cx += (L[j][0] + L[i][0]) * f; cy += (L[j][1] + L[i][1]) * f; } return [cx / (3 * A), cy / (3 * A), Math.abs(A / 2)]; };
    const zO = (x, y) => { const pl = roofO.find(p => p.tag === chim.tag); return (pl.d - pl.n[0] * x - pl.n[1] * y) / pl.n[2]; };
    const zI = (x, y) => { const pl = roofI.find(p => p.tag === chim.tag); return (pl.d - pl.n[0] * x - pl.n[1] * y) / pl.n[2]; };
    const c1 = Pc(chim.fp); vSoll += c1[2] * (zTop - zO(c1[0], c1[1]));
    const To = T.map(p => ({ x: p[0], y: p[1], p }));
    const spike = P.kHut === 'spitz';
    if (spike) {
      const A = [C[0], C[1], zTop + P.kSpH];
      for (let k = 0; k < n; k++) { const j = (k + 1) % n, mid = mul(add(T[k], T[j]), 0.5); M.tw(T[k], T[j], A, [mid[0] - C[0], mid[1] - C[1], 0], 0); }
      vSoll += c1[2] * P.kSpH / 3;
    }
    if (chim.B) {
      const T2 = chim.fp2.map(([x, y]) => [x, y, zTop]), B = chim.B;
      // mit Spitze ist das Rohr oben zu, die Spitze ruht auf dem Rohrrand
      if (spike) addFace(M, T2.map(p => ({ x: p[0], y: p[1], p })), [], [0, 0, -1], 1);
      else addFace(M, To, [T2.map(p => ({ x: p[0], y: p[1], p }))], [0, 0, 1], 0);
      for (let k = 0; k < B.length; k++) {
        const j = (k + 1) % B.length, mid = mul(add(B[k], B[j]), 0.5);
        M.q(T2[k], T2[j], B[j], B[k], [C[0] - mid[0], C[1] - mid[1], 0], 1);
      }
      const c2 = Pc(chim.fp2); vSoll -= c2[2] * (zTop - zI(c2[0], c2[1]));
    } else if (!spike) addFace(M, To, [], [0, 0, 1], 0);
  }
  // Details als eigene Schalen (eigener Namensraum, damit sie keine Ecken mit der Wand teilen)
  deco.forEach((dc, si) => {
    if (dc.pr) {
      const F = OF[dc.tag].F, ns = 'd' + si + '|', { prof, yb, eL, eR } = dc.pr, m = prof.length;
      const off = z => dc.side === 'out' ? -z : t + z, nO = dc.side === 'out' ? F.n : mul(F.n, -1), uA = (v, e) => e[0] + e[1] * (v - yb);
      const Lp = prof.map(([v, z]) => ({ x: v, y: z, p: to3(F, uA(v, eL), v, off(z)) })), Rp = prof.map(([v, z]) => ({ x: v, y: z, p: to3(F, uA(v, eR), v, off(z)) }));
      addFace(M, Lp, [], add(mul(F.eu, -1), mul(F.ev, eL[1])), 12 - (dc.side === 'out'), ns);
      addFace(M, Rp, [], add(F.eu, mul(F.ev, -eR[1])), 12 - (dc.side === 'out'), ns);
      for (let i = 0; i < m; i++) {
        const k = (i + 1) % m, dv = prof[k][0] - prof[i][0], dz = prof[k][1] - prof[i][1];
        M.q(Lp[i].p, Lp[k].p, Rp[k].p, Rp[i].p, add(mul(F.ev, dz), mul(nO, -dv)), 12 - (dc.side === 'out'), ns);
      }
      // Profilflaeche mal Breite im Schwerpunkt (die Breite aendert sich linear mit v)
      let A = 0, cv = 0;
      for (let i = 0, k = m - 1; i < m; k = i++) { const c = prof[k][0] * prof[i][1] - prof[i][0] * prof[k][1]; A += c; cv += (prof[k][0] + prof[i][0]) * c; }
      cv /= 3 * A; vSoll += Math.abs(A / 2) * (uA(cv, eR) - uA(cv, eL));
      return;
    }
    const F = OF[dc.tag].F, ns = 'd' + si + '|', n = dc.poly.length;
    const oa = dc.side === 'out' ? dc.e : t - dc.e, ob = dc.side === 'out' ? -dc.d : t + dc.d;
    const back = dc.poly.map(([u, v]) => ({ x: u, y: v, p: to3(F, u, v, oa) }));
    const front = dc.front.map(([u, v], i) => ({ x: u, y: v, p: to3(F, u, v, dc.fz ? t + dc.fz[i] : ob) }));
    const outN = dc.side === 'out' ? F.n : mul(F.n, -1), cls = dc.side === 'out' ? 11 : 12;
    addFace(M, front, [], outN, cls, ns); addFace(M, back, [], mul(outN, -1), cls, ns);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = dc.poly[i], b = dc.poly[j];
      M.q(back[i].p, back[j].p, front[j].p, front[i].p, add(mul(F.eu, b[1] - a[1]), mul(F.ev, a[0] - b[0])), cls, ns);
    }
    // Prismatoid: Rueckseite, Mitte und Front (Simpson ist hier exakt)
    const mid = dc.poly.map((p, i) => [(p[0] + dc.front[i][0]) / 2, (p[1] + dc.front[i][1]) / 2]);
    if (dc.fz) {
      // Keil: Tiefe linear in v, also Flaeche mal Tiefe im Schwerpunkt
      let A = 0, cv = 0; const L = dc.poly;
      for (let i = 0, k = L.length - 1; i < L.length; k = i++) { const c = L[k][0] * L[i][1] - L[i][0] * L[k][1]; A += c; cv += (L[k][1] + L[i][1]) * c; }
      cv /= 3 * A; let v0 = Infinity, v1 = -Infinity; for (const p of L) { v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); }
      vSoll += Math.abs(A / 2) * (dc.e + 0.05 + (dc.d - 0.05) * (cv - v0) / Math.max(1e-6, v1 - v0));
    } else vSoll += (dc.e + dc.d) / 6 * (Math.abs(area2(dc.poly)) + 4 * Math.abs(area2(mid)) + Math.abs(area2(dc.front)));
  });

  /* Pruefen und Kennzahlen */
  const pos = M.pos, idx = M.idx;
  let V = 0, zmax = 0;
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
    V += dot([pos[a], pos[a + 1], pos[a + 2]], cross([pos[b], pos[b + 1], pos[b + 2]], [pos[c], pos[c + 1], pos[c + 2]])) / 6;
  }
  for (let k = 2; k < pos.length; k += 3) zmax = Math.max(zmax, pos[k]);
  const ck = check(M);
  const innen = [W - 2 * t, D - 2 * t];
  const inMin = Math.min(...innen), inTxt = innen.map(v => v.toFixed(1).replace('.', ',')).join(' × ');
  if (inMin < 38.5) warn.push('Kein LED-Teelicht passt hinein: innen nur ' + inTxt + ' mm, ein LED-Teelicht braucht Ø 38 mm');
  // Bruecken ueber Fenstern in Waenden
  let br = 0;
  for (const w of WALLS) for (const g of G(w)) {
    const Ls = g.kind === 'door' ? [g.outline] : g.kind === 'win' ? g.panes : [];
    for (const L of Ls) {
      let vt = -Infinity; for (const p of L) vt = Math.max(vt, p[1]);
      for (let i = 0, j = L.length - 1; i < L.length; j = i++)
        if (Math.abs(L[i][1] - vt) < 1e-6 && Math.abs(L[j][1] - vt) < 1e-6 && Math.abs(L[i][0] - L[j][0]) > 12) br++;
    }
  }
  const hint = [];
  if (dzFlach) hint.push('Dachmuster innen gibt es nur auf steilen Dachflächen (ab 45°), sonst hingen sie frei unter dem Dach');
  if ([0, 1, 2, 3].some(k => P['eR' + k] > rMax + 1e-9)) hint.push('Eckradius auf ' + rMax.toFixed(1).replace('.', ',') + ' mm begrenzt, mehr erlaubt die Hausbreite nicht');
  if (inMin >= 38.5 && inMin < 41) hint.push('LED-Teelicht passt knapp: innen ' + inTxt + ' mm bei Ø 38 mm');
  if (Object.values(groups).some(a => a.some(g => g.form === 'herz' && !g.steg)))
    hint.push('Herz: Die Spitze oben zwischen den Bögen beginnt frei in der Luft, Bambu Studio meldet das als schwebend. Mit einer senkrechten Sprosse in der Mitte (ungerade Zahl) bekommt das Herz einen Mittelsteg und druckt sauber');
  if (br) hint.push(br + (br > 1 ? ' Oberkanten' : ' Oberkante') + ' über 12 mm frei überbrückt: druckt meist sauber, Rundbogen oder Spitz vermeiden es');
  return {
    P, pos: new Float64Array(pos), idx: new Uint32Array(idx), cls: new Uint8Array(M.cls), warn, hint, door,
    faces: Object.fromEntries(Object.keys(OF).filter(k => k !== 'bottom' && !OF[k].f.corner).map(k => {
      const F = OF[k].F; let uS = 0, vS = 0; for (const [u, v] of OF[k].uv) { uS = Math.max(uS, u); vS = Math.max(vS, v); }
      return [k, { O: F.O, eu: F.eu, ev: F.ev, n: F.n, S: F.S, uS, vS, uv: OF[k].uv, wall: !!F.wall, role: OF[k].f.role, side: OF[k].f.side, free: !!P.frei[k], items: lay[k] || [] }];
    })),
    chim: chimInfo, bt, deco: deco.map(d => ({ tag: d.tag, side: d.side, poly: d.poly, d: d.d, fz: d.fz })), rohre,
    info: { hoehe: zmax, innen, vol: V, vSoll, tris: idx.length / 3, offen: ck.open, doppelt: ck.bad, fehl: M.fail,
      dicht: ck.open === 0 && ck.bad === 0 && M.fail === 0, oeffnungen: Object.values(groups).reduce((s, a) => s + a.length, 0) }
  };
}

function stl(r) {
  const n = r.idx.length / 3, buf = new ArrayBuffer(84 + 50 * n), dv = new DataView(buf);
  const head = 'Lichthaus-Generator ' + [r.P.W, r.P.D, r.info.hoehe.toFixed(1)].join(' x ') + ' mm';
  for (let i = 0; i < Math.min(80, head.length); i++) dv.setUint8(i, head.charCodeAt(i) & 127);
  dv.setUint32(80, n, true);
  const P = r.pos, I = r.idx;
  let o = 84;
  for (let k = 0; k < n; k++) {
    const a = I[3 * k] * 3, b = I[3 * k + 1] * 3, c = I[3 * k + 2] * 3;
    const A = [P[a], P[a + 1], P[a + 2]], B = [P[b], P[b + 1], P[b + 2]], C = [P[c], P[c + 1], P[c + 2]];
    let nn = cross(sub(B, A), sub(C, A)); const l = Math.hypot(nn[0], nn[1], nn[2]) || 1; nn = mul(nn, 1 / l);
    for (const v of [nn, A, B, C]) for (let i = 0; i < 3; i++) { dv.setFloat32(o, v[i], true); o += 4; }
    dv.setUint16(o, 0, true); o += 2;
  }
  return buf;
}

const API = { DEF, PRESETS, WALLS, WNAME, FACES, FORMEN, normalize, generate, stl, triangulate, pip, dpoly };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Lichthaus = API;
})(typeof self !== 'undefined' ? self : this);
