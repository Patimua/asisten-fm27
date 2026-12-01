'use strict';
// RCA (CA rekomendasi) per posisi: berapa CA yang "pantas" untuk atribut pemain ini bila dimainkan di posisi tertentu.
// Dari profil rata-rata pemain nyata per posisi per ember CA (ca-profil.json): skor posisi (bobot E.POSITIONS) setiap ember
// dipetakan ke CA, lalu skor pemain diinterpolasi. Plus: "High CA weight" = naik/turunkan atribut kunci posisi itu.
const path = require('path');
const PROFIL = require(path.join(__dirname, 'ca-profil.json'));
const GRP = { GK: 'GK', DC: 'DC', FB: 'DW', WB: 'DW', DM: 'DM', MC: 'MC', WM: 'WI', W: 'WI', AMC: 'AM', ST: 'ST' };
const CACHE = {};

function table(E, pos) {
  if (CACHE[pos]) return CACHE[pos];
  const G = PROFIL[GRP[pos]]; const W = E.POSITIONS[pos].w; const pts = [];
  for (const [b, [n, sum]] of Object.entries(G)) {
    if (n < 12) continue; const m = {}; for (const k in sum) m[k] = sum[k] / n;
    pts.push([Number(b) + 2.5, E.weighted({ attrs: m }, W)]);
  }
  pts.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < pts.length; i++) pts[i][1] = Math.max(pts[i][1], pts[i - 1][1] + 0.01); // monoton naik
  return (CACHE[pos] = pts);
}

function rca(E, attrs, pos) {
  const t = table(E, pos); if (!t.length) return null;
  const s = E.weighted({ attrs }, E.POSITIONS[pos].w);
  if (s <= t[0][1]) return Math.max(1, Math.round(t[0][0] - (t[0][1] - s) * 1.2));
  for (let i = 1; i < t.length; i++) if (s <= t[i][1]) { const [c0, s0] = t[i - 1], [c1, s1] = t[i]; return Math.round(c0 + (c1 - c0) * (s - s0) / (s1 - s0)); }
  const [cl, sl] = t[t.length - 1], [cp, sp] = t[t.length - 2] || [cl - 5, sl - 1];
  return Math.min(200, Math.round(cl + (s - sl) * (cl - cp) / Math.max(0.1, sl - sp)));
}

// Naik/turunkan atribut posisi: bobot posisi menentukan seberapa banyak (kunci +step, penting +step/2 dibulatkan, lainnya tetap)
function shift(E, attrs, pos, step) {
  const W = E.POSITIONS[pos].w, max = Math.max(...Object.values(W)); const out = { ...attrs };
  for (const [k, w] of Object.entries(W)) {
    if (!(k in out)) continue;
    const d = w >= max * 0.75 ? step : w >= max * 0.45 ? Math.sign(step) * Math.ceil(Math.abs(step) / 2) : 0;
    out[k] = Math.max(1, Math.min(20, out[k] + d));
  }
  return out;
}

module.exports = { rca, shift, GRP };
