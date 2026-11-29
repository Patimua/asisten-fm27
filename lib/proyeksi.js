'use strict';
// Proyeksi atribut saat CA mencapai PA ("Lihat di PA").
// Pembanding nyata: profil atribut rata-rata pemain di posisi yang sama, di sekitar CA sekarang dan di sekitar PA
// (ca-profil.json, dari database FM27 ±45 rb pemain, ember CA lebar 5). Selisih kedua profil = kenaikan
// yang lazim terjadi di FM, ditambahkan ke atribut pemain ini. Fisik disesuaikan usia; sifat bawaan
// (Determination, Flair, dll.) hampir tidak bergerak. Tetap perkiraan, bukan nilai pasti FM.
const path = require('path');
const PROFIL = require(path.join(__dirname, 'ca-profil.json'));
const GRP = { GK: 'GK', DC: 'DC', FB: 'DW', WB: 'DW', DM: 'DM', MC: 'MC', WM: 'WI', W: 'WI', AMC: 'AM', ST: 'ST' };
const FIXED = new Set(['Determination', 'Eccentricity', 'Aggression', 'Bravery', 'Flair', 'Leadership', 'Teamwork', 'WorkRate']);
const MIN_N = 25;

// Rata-rata atribut di sekitar CA x: jendela melebar sampai ada ≥ MIN_N pemain
function meanAt(G, x) {
  for (let w = 5; w <= 60; w += 5) {
    let n = 0, cs = 0; const sum = {};
    for (const [b, [cnt, s]] of Object.entries(G)) {
      const c = Number(b) + 2.5; if (Math.abs(c - x) > w) continue;
      n += cnt; cs += c * cnt; for (const k in s) sum[k] = (sum[k] || 0) + s[k];
    }
    if (n >= MIN_N || w === 60) { const m = {}; for (const k in sum) m[k] = sum[k] / n; return { n, c: n ? cs / n : x, m }; }
  }
}
const physAdj = age => age <= 18 ? 1 : age <= 20 ? 0.85 : age <= 22 ? 0.6 : age <= 25 ? 0.35 : 0.1;

// attrs: atribut sekarang; pos: kode posisi terbaik (E.bestPosition().pos); groups: E.GROUPS
function project(attrs, ca, pa, age, pos, groups) {
  if (!attrs || !ca || !pa || pa <= ca) return null;
  const G = PROFIL[GRP[pos] || 'MC']; if (!G) return null;
  const a = meanAt(G, ca), b = meanAt(G, pa);
  const span = b.c - a.c; if (!(span > 1)) return null;
  const scale = (pa - ca) / span; // jendela tidak tepat di CA/PA: skalakan ke selisih sebenarnya (juga untuk PA di atas data)
  const gkOnly = pos === 'GK' ? new Set() : new Set(groups.goalkeeping.filter(k => !groups.technical.includes(k)));
  const out = { ...attrs };
  for (const k of Object.keys(attrs)) {
    if (gkOnly.has(k)) continue;
    const v = attrs[k]; if (typeof v !== 'number' || !v || !(k in a.m) || !(k in b.m)) continue;
    if (k === 'Determination' || (groups.hidden || []).includes(k)) continue;
    let d = (b.m[k] - a.m[k]) * scale; if (d <= 0) continue;
    if (groups.physical.includes(k)) d *= physAdj(age || 21);
    else if (FIXED.has(k)) d *= 0.3;
    out[k] = Math.min(20, Math.max(v, Math.round(v + d)));
  }
  return out;
}

module.exports = { project };
