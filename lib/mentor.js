'use strict';
// Mentoring — saran kelompok mentor ala "Mentoring Optimizer", hanya baca (tidak menulis ke game).
// FM: kelompok mentor memindahkan sebagian kepribadian pemain berpengaruh ke pemain muda. Yang menentukan:
//   kualitas kepribadian mentor (Tekad, Profesionalisme, Ambisi, Tekanan, Temperamen, Sportivitas, Kontroversi)
//   dan "pengaruh" (say) mentor di skuad: usia, status di skuad, reputasi, Kepemimpinan, menit bermain.
// FM hanya memasukkan pemain TIM UTAMA ke kelompok mentor.

const DEF = { minMentorQ: 13, minMentorInf: 0.35, toxicQ: 11, toxicInf: 0.45, maxMenteeAge: 21, minMentorAge: 24, groupSize: 3 };
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const senior = p => !p.teamType;

// Kualitas kepribadian 1–20
function quality(p) {
  const a = p.attrs || {};
  const det = a.Determination || 10, pro = p.professionalism || 10, amb = p.ambition || 10;
  const prs = p.pressure || 10, tmp = p.temperament || 10, spt = p.sportsmanship || 10, con = p.controversy || 10;
  const q = 0.30 * det + 0.28 * pro + 0.12 * amb + 0.10 * prs + 0.10 * tmp + 0.10 * spt - Math.max(0, con - 10) * 0.35;
  return r1(clamp(q, 1, 20));
}

// Pengaruh (say) 0–1 di dalam skuad tim utama
function influence(p, ctx) {
  const a = p.attrs || {};
  const age = clamp(((p.age || 18) - 17) / 13, 0, 1);
  const rk = ctx.rank.get(p.id); const status = rk ? clamp(1 - (rk - 1) / Math.max(8, ctx.n * 0.8), 0, 1) : 0.05;
  const rep = ctx.maxRep > 0 ? clamp((p.worldRep || 0) / ctx.maxRep, 0, 1) : 0;
  const lead = (a.Leadership || 8) / 20;
  const min = ctx.maxMin > 0 && ctx.min.has(p.id) ? clamp(ctx.min.get(p.id) / ctx.maxMin, 0, 1) : null;
  let s = 0.22 * age + 0.30 * status + 0.18 * rep + 0.22 * lead + (min == null ? 0.08 * status : 0.08 * min);
  if (!senior(p)) s *= 0.4;
  return r2(clamp(s, 0, 1));
}

function effect(lift) { return lift >= 5 ? ['Dorongan besar', 'great'] : lift >= 3 ? ['Bagus', 'good'] : lift >= 1 ? ['Kecil', 'ok'] : ['Hampir tidak ada', 'bad']; }

function build({ players, season, market = [], opt = {} }) {
  const o = { ...DEF, ...opt };
  const S = (season && season.oyuncular) || {};
  const min = new Map(), apps = new Map();
  for (const p of players) { const s = S[p.id] || S[String(p.id)]; if (s && s.toplam) { min.set(p.id, s.toplam.Minutes || 0); apps.set(p.id, s.toplam.OverallAppearances || 0); } }
  const sen = players.filter(senior).sort((a, b) => (b.ca || 0) - (a.ca || 0));
  const ctx = { rank: new Map(sen.map((p, i) => [p.id, i + 1])), n: sen.length, maxRep: Math.max(0, ...sen.map(p => p.worldRep || 0)), min, maxMin: Math.max(0, ...min.values()) };
  const rows = players.map(p => {
    const a = p.attrs || {};
    return {
      id: p.id, name: p.name, age: p.age, pos: p.pos, ca: p.ca, pa: p.pa, senior: senior(p), pers: p._pers, persTone: p._persTone,
      q: quality(p), inf: influence(p, ctx), det: a.Determination, pro: p.professionalism, amb: p.ambition, con: p.controversy,
      lead: a.Leadership, prs: p.pressure, tmp: p.temperament, spt: p.sportsmanship, min: min.has(p.id) ? min.get(p.id) : null, apps: apps.has(p.id) ? apps.get(p.id) : null,
    };
  });
  const toxic = rows.filter(r => r.senior && r.q <= o.toxicQ && r.inf >= o.toxicInf).sort((a, b) => b.inf - a.inf);
  const toxicIds = new Set(toxic.map(r => r.id));
  const mentors = rows.filter(r => r.senior && !toxicIds.has(r.id) && r.age >= o.minMentorAge && r.q >= o.minMentorQ && r.inf >= o.minMentorInf)
    .sort((a, b) => b.q * b.inf - a.q * a.inf);
  // Calon anak didik: tim utama, muda; urut dari potensi terbesar (wonderkid dulu)
  const mentees = rows.filter(r => r.senior && r.age <= o.maxMenteeAge && !mentors.includes(r)).sort((a, b) => (b.pa || 0) - (a.pa || 0) || a.q - b.q);
  const slots = Math.max(1, o.groupSize - 1);
  const groups = mentors.map(m => ({ mentor: m, mentees: [] }));
  const fine = [];
  const liftOf = (m, y) => r1(Math.max(0, m.q - y.q) * (0.6 + m.inf) * (y.age <= 19 ? 1.15 : 1));
  for (const y of mentees) {
    let best = null, bl = 0;
    for (const g of groups) { if (g.mentees.length >= slots) continue; const l = liftOf(g.mentor, y); if (l > bl) { bl = l; best = g; } }
    if (best && bl >= 1) best.mentees.push({ ...y, lift: bl, eff: effect(bl) });
    else fine.push({ ...y, why: y.q >= 15 ? 'Kepribadian sudah baik — tidak perlu mentor' : mentors.length ? 'Mentor yang masih punya slot tidak cukup jauh lebih baik darinya' : 'Belum ada mentor yang layak di tim utama' });
  }
  const used = groups.filter(g => g.mentees.length).map(g => ({ ...g, lift: r1(g.mentees.reduce((t, x) => t + x.lift, 0) / g.mentees.length), eff: effect(g.mentees.reduce((t, x) => t + x.lift, 0) / g.mentees.length) }));
  const spare = groups.filter(g => !g.mentees.length).map(g => g.mentor);
  // Pemain muda di tim cadangan/akademi yang layak dinaikkan supaya bisa dimentori
  const promote = rows.filter(r => !r.senior && r.age <= o.maxMenteeAge && (r.pa || 0) >= 130 && r.q < 15)
    .sort((a, b) => (b.pa || 0) - (a.pa || 0)).slice(0, 8);
  // Arahkan ke mentor cadangan dulu (slot kosong), lalu ke kelompok yang masih punya slot
  const cap = new Map([...spare.map(m => [m.id, slots]), ...groups.filter(g => g.mentees.length).map(g => [g.mentor.id, slots - g.mentees.length])]);
  const pool = [...spare, ...groups.filter(g => g.mentees.length).map(g => g.mentor)];
  const promoted = promote.map(r => {
    let m = null, l = 0;
    for (const c of pool) { if (!(cap.get(c.id) > 0)) continue; const x = liftOf(c, r); if (x > l) { l = x; m = c; } }
    if (m) cap.set(m.id, cap.get(m.id) - 1);
    return { ...r, lift: l, eff: effect(l), mentor: m ? m.name : null };
  });
  // Pasar: mentor dari klub lain (tua, kepribadian sangat baik, kepemimpinan, reputasi)
  const mk = market.map(p => ({ p, q: quality(p) })).filter(x => x.q >= 15 && (x.p.attrs || {}).Leadership >= 12)
    .map(({ p, q }) => ({ id: p.id, name: p.name, age: p.age, pos: p.pos, club: p.club, ca: p.ca, value: p.value, wage: p.wage, q, lead: (p.attrs || {}).Leadership, rep: p.worldRep, pers: p._pers, persTone: p._persTone }))
    .sort((a, b) => b.q * 2 + b.lead * 0.5 + (b.rep || 0) / 2000 - (a.q * 2 + a.lead * 0.5 + (a.rep || 0) / 2000)).slice(0, 30);
  return {
    opt: o, rows, groups: used, spareMentors: spare, toxic, fine, promote: promoted, market: mk,
    stats: { mentors: mentors.length, mentees: mentees.length, toxic: toxic.length, hasMinutes: min.size > 0 },
  };
}

module.exports = { build, quality, DEF };
