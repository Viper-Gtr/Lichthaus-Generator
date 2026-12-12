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
const DEF = {
  W: 46, D: 46, H: 78, wand: 1.6, etagen: 3,
  dach: 'sattel', neig: 64, first: 'y', neig2: 30, knick: 14, stuetze: true,
  fForm: 'rect', fB: 22, fH: 14, sV: 2, sH: 0, steg: 2.4, fLage: 50,
  win: { front: [0, 1, 1], back: [1, 1, 1], left: [1, 1, 1], right: [1, 1, 1] },
  gab: { front: 1, back: 1, left: 0, right: 0 },
  gForm: 'rund', gB: 10, gH: 10, gLage: 35, gKreuz: false,
  tuer: 'front', tForm: 'rect', tB: 14, tH: 26, tVers: 0,
  dfN: 0, dfB: 10, dfH: 12, dfKreuz: true, dfLage: 45,
  kamin: 'kein', kSeite: 0, kU: 70, kV: 65, kGr: 8, kH: 12, kHohl: true, kWand: 1.2,
  loch: false, lD: 2.5, lA: 5, lH: 5,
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
    dfN: 3, dfB: 8, dfH: 12, dfKreuz: false, dfLage: 40 }
};

const FORMEN = ['rect', 'bogen', 'spitz', 'rund', 'herz', 'stern'];
function num(v, d, lo, hi) { v = +v; if (!isFinite(v)) v = d; return Math.min(hi, Math.max(lo, v)); }
const LIM = {
  W: [20, 250], D: [20, 250], H: [10, 240], neig: [10, 80], neig2: [5, 60], knick: [1, 200],
  fB: [2, 200], fH: [2, 200], sV: [0, 8], sH: [0, 8], steg: [0.8, 10], fLage: [10, 90],
  gB: [2, 200], gH: [2, 200], gLage: [5, 95], tB: [4, 200], tH: [4, 230], tVers: [-200, 200],
  dfN: [0, 8], dfB: [2, 100], dfH: [2, 100], dfLage: [5, 95],
  kU: [0, 100], kV: [0, 100], kGr: [3, 60], kH: [1, 100], kWand: [0.8, 5],
  lD: [1, 10], lA: [2, 30], lH: [1, 50], rand: [0.8, 10], abst: [0.8, 10]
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
  // frei belegte Waende: Liste von Oeffnungen {t: 'f' Fenster | 'g' Giebelmotiv, u, v, f?, b?, h?}, sonst null = Tabelle
  const frei = {};
  for (const w of WALLS) {
    const a = P.frei && P.frei[w];
    frei[w] = Array.isArray(a) ? a.filter(o => o && isFinite(+o.u) && isFinite(+o.v)).slice(0, 60).map(o => {
      const r = { t: o.t === 'g' ? 'g' : 'f', u: num(o.u, 0, -50, 300), v: num(o.v, 0, -50, 600) };
      if (FORMEN.includes(o.f)) r.f = o.f;
      if (o.b != null && isFinite(+o.b)) r.b = num(o.b, 10, 2, 200);
      if (o.h != null && isFinite(+o.h)) r.h = num(o.h, 10, 2, 200);
      return r;
    }) : null;
  }
  P.frei = frei;
  P.stuetze = !!P.stuetze; P.gKreuz = !!P.gKreuz; P.dfKreuz = !!P.dfKreuz; P.kHohl = !!P.kHohl; P.loch = !!P.loch;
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
  let ps = conv ? panes(L, nv, nh, b) : [L];
  // Herz mit Mittelsteg: der Steg traegt die Spitze zwischen den Boegen, sonst beginnt sie frei in der Luft
  if (kind === 'herz' && nv > 0) ps = [clean(clipHalf(L, p => p[0] + b / 2)), clean(clipHalf(L, p => b / 2 - p[0]))].filter(Q => Q.length >= 3 && area2(Q) > 0.6);
  const mv = p => [p[0] + uc, p[1] + vc];
  return { kind: 'win', form: kind, steg: kind === 'herz' && nv > 0, outline: L.map(mv), panes: ps.map(Q => Q.map(mv)) };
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
  const g = it.t === 'g', k = g && P.gKreuz ? 1 : 0;
  return { f: it.f || (g ? P.gForm : P.fForm), b: it.b || (g ? P.gB : P.fB), h: it.h || (g ? P.gH : P.fH), sv: g ? k : P.sV, sh: g ? k : P.sH };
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
    if (Math.hypot(nw[0], nw[1], nw[2]) > 1e-6) out.push({ tag: pl.tag, n: pl.n, role: pl.role, side: pl.side, pts: U });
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
function body(x0, x1, y0, y1, Z, planes) {
  let F = boxFaces(x0, x1, y0, y1, 0, Z);
  for (const pl of planes) F = clip(F, pl);
  return canon(F);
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
Mesh.prototype.v = function (p) {
  const k = p[0] + '|' + p[1] + '|' + p[2];
  let i = this.map.get(k);
  if (i === undefined) { i = this.pos.length / 3; this.pos.push(p[0], p[1], p[2]); this.map.set(k, i); }
  return i;
};
Mesh.prototype.t = function (a, b, c, cls) {
  const i = this.v(a), j = this.v(b), k = this.v(c);
  if (i === j || j === k || i === k) return;
  this.idx.push(i, j, k); this.cls.push(cls);
};
Mesh.prototype.q = function (a, b, c, d, want, cls) {
  const n = add(cross(sub(b, a), sub(c, a)), cross(sub(c, a), sub(d, a)));
  if (dot(n, want) < 0) { this.t(a, c, b, cls); this.t(a, d, c, cls); } else { this.t(a, b, c, cls); this.t(a, c, d, cls); }
};
function addFace(M, outline, holes, want, cls) {
  const T = triangulate(outline, holes);
  let a2 = 0, s = [0, 0, 0];
  for (const t of T) {
    a2 += (t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[2].x - t[0].x) * (t[1].y - t[0].y);
    const c = cross(sub(t[1].p, t[0].p), sub(t[2].p, t[0].p)); s = add(s, c);
  }
  const want2 = Math.abs(area2(outline.map(o => [o.x, o.y]))) - holes.reduce((S, h) => S + Math.abs(area2(h.map(o => [o.x, o.y]))), 0);
  if (Math.abs(Math.abs(a2 / 2) - want2) > 1e-6 * Math.max(1, want2)) M.fail++;
  const f = dot(s, want) < 0;
  for (const t of T) if (f) M.t(t[0].p, t[2].p, t[1].p, cls); else M.t(t[0].p, t[1].p, t[2].p, cls);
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
  const P = normalize(Pin), W = P.W, D = P.D, H = P.H, t = P.wand;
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
  const outer = body(0, W, 0, D, Z, roofO), inner = body(t, W - t, t, D - t, Z, roofI.concat(sup));
  if (outer.some(f => f.tag === 'top') || inner.some(f => f.tag === 'top')) throw new Error('Dach schließt nicht');

  /* Flaechen mit Rahmen */
  const OF = {}, IF = {};
  for (const f of outer) {
    if (f.tag === 'bottom') continue;
    const F = WALLS.includes(f.tag) ? wallFrame(f.tag, W, D) : planeFrame(f.n, f.pts);
    OF[f.tag] = { f, F, objs: f.pts.map(p => { const q = to2(F, p); return { x: q[0], y: q[1], p }; }) };
    OF[f.tag].uv = OF[f.tag].objs.map(o => [o.x, o.y]);
  }
  for (const f of inner) {
    if (f.tag === 'bottom') continue;
    const F = OF[f.tag] ? OF[f.tag].F : planeFrame(f.n, f.pts);
    IF[f.tag] = { f, F, objs: f.pts.map(p => { const q = to2(F, p); return { x: q[0], y: q[1], p }; }) };
    IF[f.tag].uv = IF[f.tag].objs.map(o => [o.x, o.y]);
  }

  /* Oeffnungen planen */
  const groups = {};
  const G = tag => groups[tag] || (groups[tag] = []);
  const m = P.rand;
  const fits = (tag, g) => {
    const o = OF[tag], i = IF[tag];
    if (!o || (!i && g.kind !== 'chim')) return false;
    if (g.kind === 'door') {
      const xl = g.outline[0][0], xr = g.outline[1][0];
      if (xl < t + m || xr > o.F.S - t - m) return false;
      if (!inside(g.outline.filter(p => p[1] > 1e-9), i.uv, m)) return false;
    } else if (g.kind === 'chim') {
      if (!inside(g.outline, o.uv, 1)) return false;
      if (g.tube && !(i && inside(g.tube, i.uv, 1))) g.tube = null;
    } else {
      if (!inside(g.outline, i.uv, m) || !inside(g.outline, o.uv, m)) return false;
    }
    for (const h of G(tag)) if (gap(g.outline, h.outline) < P.abst) return false;
    return true;
  };
  const put = (tag, g, what) => { if (fits(tag, g)) { G(tag).push(g); return true; } note(what); return false; };

  // Tuer
  let door = null;
  if (WALLS.includes(P.tuer)) {
    const S = OF[P.tuer].F.S;
    const g = { kind: 'door', outline: doorLoop(P.tForm, P.tB, P.tH, S / 2 + P.tVers) };
    const ok = put(P.tuer, g, WNAME[P.tuer] + ': Tür passt nicht');
    door = { tag: P.tuer, u: S / 2 + P.tVers, ok, outline: g.outline };
  }
  // Kamin
  let chim = null;
  if (P.kamin === 'eckig' || P.kamin === 'rund') {
    const want = P.dach === 'mansard' ? 'upper' : P.dach === 'flach' ? 'top' : 'main';
    const roofs = Object.values(OF).filter(o => !o.F.wall);
    const o = roofs.find(o => o.f.role === want && o.f.side === P.kSeite) || roofs.find(o => o.f.role === want) || roofs[0];
    const tag = o.f.tag, F = o.F;
    let uS = 0, vS = 0; for (const [u, v] of o.uv) { uS = Math.max(uS, u); vS = Math.max(vS, v); }
    const C = to3(F, uS * P.kU / 100, vS * P.kV / 100, 0);
    const a = P.kGr / 2;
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
    if (put(tag, g, 'Kamin passt nicht auf die Dachfläche')) {
      if (P.kHohl && !g.tube) warn.push('Kamin ist voll statt hohl (Rohr träfe den Innenraum nicht)');
      chim = { tag, F, C, Q, Quv, zTop, fp, fp2: g.tube ? fp2 : null, B: g.tube ? B : null, Buv: g.tube };
    }
  }
  // Dachfenster
  if (P.dfN > 0 && P.dach !== 'flach') {
    for (const o of Object.values(OF)) {
      if (o.F.wall || o.f.role !== 'main') continue;
      let vS = 0; for (const p of o.uv) vS = Math.max(vS, p[1]);
      const vc = vS * P.dfLage / 100, sp = spanAt(o.uv, vc);
      if (!sp) continue;
      for (const uc of spread(P.dfN, [[sp[0] + m, sp[1] - m]], P.dfB)) {
        const g = makeWin('rect', P.dfB, P.dfH, P.dfKreuz ? 1 : 0, P.dfKreuz ? 1 : 0, P.steg, uc, vc);
        put(o.f.tag, g, 'Dachfenster passt nicht');
      }
    }
  }
  // Wandfenster je Etage
  const fh = H / P.etagen, lay = {};
  for (const w of WALLS) {
    const o = OF[w], S = o.F.S, Lw = lay[w] = [];
    if (P.frei[w]) {
      P.frei[w].forEach((it, k) => {
        const r = itemForm(P, it);
        const g = makeWin(r.f, r.b, r.f === 'rund' ? r.b : r.h, r.sv, r.sh, P.steg, it.u, it.v);
        const ok = put(w, g, WNAME[w] + ': ' + (it.t === 'g' ? 'Motiv' : 'Fenster') + ' passt nicht');
        Lw.push({ k, t: it.t, u: it.u, v: it.v, f: r.f, b: r.b, h: r.h, ok, outline: g.outline });
      });
      continue;
    }
    const doors = G(w).filter(g => g.kind === 'door');
    for (let e = 0; e < P.etagen; e++) {
      const n = P.win[w][e]; if (!n) continue;
      const vc = e * fh + fh * P.fLage / 100;
      const wh = P.fForm === 'rund' ? P.fB : P.fH;
      let ivs = [[t + m, S - t - m]];
      for (const d of doors) {
        let top = 0; for (const p of d.outline) top = Math.max(top, p[1]);
        if (top + P.abst > vc - wh / 2) ivs = minus(ivs, d.outline[0][0] - P.abst, d.outline[1][0] + P.abst);
      }
      for (const uc of spread(n, ivs, P.fB)) {
        const g = makeWin(P.fForm, P.fB, P.fH, P.sV, P.sH, P.steg, uc, vc);
        if (put(w, g, WNAME[w] + ' ' + (e ? e + '. OG' : 'EG') + ': Fenster passt nicht'))
          Lw.push({ k: Lw.length, t: 'f', u: uc, v: vc, f: P.fForm, b: P.fB, h: P.fH, ok: true, outline: g.outline });
      }
    }
    // Giebel
    const g = P.gab[w];
    if (g) {
      let vmax = 0; for (const p of o.uv) vmax = Math.max(vmax, p[1]);
      if (vmax - H < 4) { note(WNAME[w] + ': kein Giebel für Giebelfenster'); continue; }
      const vg = H + (vmax - H) * P.gLage / 100, sp = spanAt(o.uv, vg);
      if (!sp) continue;
      const nv = P.gKreuz ? 1 : 0;
      for (const uc of spread(g, [[sp[0] + t + m, sp[1] - t - m]], P.gB)) {
        const q = makeWin(P.gForm, P.gB, P.gForm === 'rund' ? P.gB : P.gH, nv, nv, P.steg, uc, vg);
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
      let ivs = [[t + m + r, S - t - m - r]];
      for (const d of G(w).filter(g => g.kind === 'door')) ivs = minus(ivs, d.outline[0][0] - P.abst - r, d.outline[1][0] + P.abst + r);
      for (const [a, b] of ivs) {
        const k = Math.floor((b - a) / P.lA + 1e-9);
        const s0 = a + ((b - a) - k * P.lA) / 2;
        for (let i = 0; i <= k; i++) {
          const L = circle(s0 + i * P.lA, P.lH, r, 12);
          put(w, { kind: 'win', outline: L, panes: [L] }, 'Lochreihe: Loch passt nicht');
        }
      }
    }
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
        g.po = g.panes.map(L => L.map(([u, v]) => obj(o.F, u, v, 0)));
        g.pi = g.panes.map(L => L.map(([u, v]) => obj(o.F, u, v, t)));
        holes.push(...g.po);
        for (const L of g.panes) vSoll -= Math.abs(area2(L)) * t;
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
    addFace(M, outline, holes, o.F.n, 0);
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
  for (const w of WALLS) {
    const ob = OF[w].objs.filter(q => Math.abs(q.y) < 1e-9).sort((a, b) => a.x - b.x);
    const ib = IF[w].objs.filter(q => Math.abs(q.y) < 1e-9).sort((a, b) => a.x - b.x);
    let cur = [ob[0], ib[0]];
    for (const g of G(w).filter(g => g.kind === 'door').sort((a, b) => a.outline[0][0] - b.outline[0][0])) {
      M.q(cur[0].p, g.lo[0].p, g.li[0].p, cur[1].p, dn, 2);
      cur = [g.lo[1], g.li[1]];
    }
    M.q(cur[0].p, ob[ob.length - 1].p, ib[ib.length - 1].p, cur[1].p, dn, 2);
  }
  // Kamin
  if (chim) {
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
    if (chim.B) {
      const T2 = chim.fp2.map(([x, y]) => [x, y, zTop]), B = chim.B;
      addFace(M, To, [T2.map(p => ({ x: p[0], y: p[1], p }))], [0, 0, 1], 0);
      for (let k = 0; k < B.length; k++) {
        const j = (k + 1) % B.length, mid = mul(add(B[k], B[j]), 0.5);
        M.q(T2[k], T2[j], B[j], B[k], [C[0] - mid[0], C[1] - mid[1], 0], 1);
      }
      const c2 = Pc(chim.fp2); vSoll -= c2[2] * (zTop - zI(c2[0], c2[1]));
    } else addFace(M, To, [], [0, 0, 1], 0);
  }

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
  if (Math.min(...innen) < 40) warn.push('Innen nur ' + innen.map(v => v.toFixed(1)).join(' × ') + ' mm: LED-Teelicht (Ø 38 mm) passt knapp oder nicht');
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
  if (Object.values(groups).some(a => a.some(g => g.form === 'herz' && !g.steg)))
    hint.push('Herz: Die Spitze oben zwischen den Bögen beginnt frei in der Luft, Bambu Studio meldet das als schwebend. Mit Sprossenkreuz bekommt das Herz einen Mittelsteg und druckt sauber');
  if (br) hint.push(br + (br > 1 ? ' Oberkanten' : ' Oberkante') + ' über 12 mm frei überbrückt: druckt meist sauber, Rundbogen oder Spitz vermeiden es');
  return {
    P, pos: new Float64Array(pos), idx: new Uint32Array(idx), cls: new Uint8Array(M.cls), warn, hint, door,
    walls: Object.fromEntries(WALLS.map(w => { const F = OF[w].F; return [w, { O: F.O, eu: F.eu, ev: F.ev, n: F.n, S: F.S, uv: OF[w].uv, free: !!P.frei[w], items: lay[w] }]; })),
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

const API = { DEF, PRESETS, WALLS, WNAME, FORMEN, normalize, generate, stl, triangulate, pip, dpoly };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Lichthaus = API;
})(typeof self !== 'undefined' ? self : this);
