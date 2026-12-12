// Selbsttest des Kerns: Vorlagen und Zufallsfaelle muessen dichte Netze mit stimmigem Volumen liefern.
// Aufruf: node test/test.js [stl-ordner]
const fs = require('fs'), path = require('path');
const L = require('../kern.js');
const out = process.argv[2];
let bad = 0;
function run(name, P, save) {
  let r;
  try { r = L.generate(P); } catch (e) { console.log('FEHLER', name, e.message); bad++; return; }
  const i = r.info, dv = Math.abs(i.vol - i.vSoll);
  const ok = i.dicht && dv < 1e-3 * Math.max(1, i.vSoll);
  if (!ok) bad++;
  if (save || !ok) console.log((ok ? 'ok   ' : 'FALSCH'), name.padEnd(14), 'H', i.hoehe.toFixed(1), 'Vol', (i.vol / 1000).toFixed(2), 'Soll', (i.vSoll / 1000).toFixed(2),
    'Dreiecke', i.tris, 'offen', i.offen, 'doppelt', i.doppelt, 'tri-fehl', i.fehl, 'Oeffn', i.oeffnungen, r.warn.length ? '| ' + r.warn.join(' | ') : '');
  if (save && out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name + '.stl'), Buffer.from(L.stl(r))); }
  return r;
}
for (const k in L.PRESETS) {
  const r = run(k, L.PRESETS[k], true);
  // Tabelle in freie Belegung umwandeln: das Haus muss gleich bleiben
  const P = L.normalize(L.PRESETS[k]);
  for (const w of Object.keys(r.faces)) P.frei[w] = r.faces[w].items.map(o => ({ t: o.t, ty: o.ty, u: o.u, v: o.v }));
  const r2 = run(k + '-frei', P, false);
  if (!r2 || r2.info.tris !== r.info.tris || Math.abs(r2.info.vol - r.info.vol) > 1e-6) { console.log('FALSCH', k, 'freie Belegung weicht ab'); bad++; }
}
// Zufall
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const t0 = Date.now(); let n = 0;
for (let k = 0; k < 400; k++) {
  const et = 1 + Math.floor(rnd() * 4);
  const cnt = () => Array.from({ length: et }, () => Math.floor(rnd() * 4));
  const P = {
    W: 30 + rnd() * 90, D: 30 + rnd() * 90, H: 25 + rnd() * 90, wand: pick([0.8, 1.2, 1.6, 2.0]), etagen: et,
    dach: pick(['sattel', 'walm', 'kruppel', 'mansard', 'pult', 'flach']), neig: 20 + rnd() * 50, first: pick(['x', 'y']),
    neig2: 15 + rnd() * 30, knick: 5 + rnd() * 30, stuetze: rnd() < 0.7,
    fForm: pick(['rect', 'bogen', 'rund', 'spitz', 'herz', 'stern']), fB: 4 + rnd() * 20, fH: 4 + rnd() * 20,
    sV: Math.floor(rnd() * 4), sH: Math.floor(rnd() * 4), steg: 0.8 + rnd() * 3, fLage: 30 + rnd() * 40,
    win: { front: cnt(), back: cnt(), left: cnt(), right: cnt() },
    gab: { front: Math.floor(rnd() * 3), back: Math.floor(rnd() * 3), left: Math.floor(rnd() * 3), right: Math.floor(rnd() * 3) },
    gForm: pick(['rect', 'bogen', 'rund', 'spitz', 'herz', 'stern']), gB: 4 + rnd() * 20, gH: 4 + rnd() * 20, gsV: Math.floor(rnd() * 4), gsH: Math.floor(rnd() * 3),
    tuer: pick(['front', 'back', 'left', 'right', 'keine']), tForm: pick(['rect', 'bogen', 'spitz']), tB: 8 + rnd() * 20, tH: 10 + rnd() * 30, tVers: (rnd() - 0.5) * 30,
    dfN: Math.floor(rnd() * 4), dfB: 5 + rnd() * 12, dfH: 5 + rnd() * 12, dfKreuz: rnd() < 0.5, dfLage: 20 + rnd() * 60,
    kamin: pick(['kein', 'eckig', 'rund']), kSeite: pick([0, 1]), kU: rnd() * 100, kV: rnd() * 100, kGr: 4 + rnd() * 10, kH: 3 + rnd() * 15, kHohl: rnd() < 0.6,
    loch: rnd() < 0.3, lD: 1.5 + rnd() * 3, lA: 3 + rnd() * 6, lH: 3 + rnd() * 6,
    f2Form: pick(L.FORMEN), f2B: 4 + rnd() * 20, f2H: 4 + rnd() * 24, s2V: Math.floor(rnd() * 3), s2H: Math.floor(rnd() * 3), fTyp: cnt().map(x => x > 1 ? 'b' : 'a'),
    eR0: rnd() < 0.3 ? 0 : rnd() * 15, eR1: rnd() < 0.3 ? 0 : rnd() * 3, eR2: rnd() < 0.3 ? 0 : rnd() * 25, eR3: pick([0, 1, 1.6, 2, 5]),
    kHut: pick(['flach', 'spitz']), kSpH: 2 + rnd() * 12, boden: rnd() < 0.4, bodenS: 0.8 + rnd() * 2, tlD: 20 + rnd() * 30, tlX: (rnd() - 0.5) * 20, tlY: (rnd() - 0.5) * 20,
    fw: pick(['aus', 'aussen', 'innen']), fwE: cnt().map(x => x > 1), fwG: rnd() < 0.6, fwB: 1 + rnd() * 3, fwA: 6 + rnd() * 20, fwS: rnd() < 0.8,
    zg: pick(['aus', 'aussen', 'innen']), zgE: cnt().map(x => x < 2), zgL: 3 + rnd() * 8, zgH: 1.5 + rnd() * 3, zgF: 0.5 + rnd(),
    dR: pick([0, 0.5, 2, 4, 8]), zgHell: pick([0, 0, 25, 60]), rohr: rnd() < 0.7, rohrU: rnd() * 100, br: pick(['aus', 'aussen', 'innen']), brT: cnt().map(() => pick(['aus', 'h', 'v', 'vs'])), brG: pick(['aus', 'h', 'v', 'vs']), brB: 2 + rnd() * 6, brL: 6 + rnd() * 30, brF: 0.2 + rnd(),
    dz: pick(['aus', 'aussen', 'innen']), dzArt: pick(['ziegel', 'schindel', 'rilleH', 'rilleV']), dzB: 2 + rnd() * 8, dzH: 2 + rnd() * 6, dzF: 0.5 + rnd(), sturz: pick(['aus', 'aussen', 'innen']),
    kasten: pick(['aus', 'aussen', 'innen']), treppe: rnd() < 0.4, rinne: rnd() < 0.4, rT: 0.5 + rnd() * 2
  };
  if (rnd() < 0.5) {
    P.frei = {};
    for (const w of L.FACES) if (rnd() < 0.4) P.frei[w] = Array.from({ length: Math.floor(rnd() * 6) }, () => {
      const o = { t: pick(['f', 'g']), ty: rnd() < 0.3 ? 'b' : 'a', u: rnd() * 120, v: rnd() * 150 };
      if (rnd() < 0.5) o.f = pick(L.FORMEN);
      if (rnd() < 0.5) { o.b = 3 + rnd() * 20; o.h = 3 + rnd() * 20; }
      return o;
    });
  }
  run('zufall' + k, P, false); n++;
}
console.log(n, 'Zufallsfaelle in', ((Date.now() - t0) / n).toFixed(1), 'ms je Haus;', bad, 'Fehler');
process.exit(bad ? 1 : 0);
