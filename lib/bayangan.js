'use strict';
// Skuad Bayangan: per posisi, pilihan utama klub + target terbaik di database, dengan filter
// profil (siap pakai / masa depan / seimbang), anggaran transfer & gaji klub, usia, peluang mau gabung, dan
// puncak realistis tanpa cheat (lib/perkembangan.js).
const SLOTS = [
  ['GK', 'Kiper', 'GK', ['GK']], ['DR', 'Bek Kanan', 'FB', ['DR', 'WBR']], ['DC', 'Bek Tengah', 'DC', ['DC']], ['DL', 'Bek Kiri', 'FB', ['DL', 'WBL']],
  ['DM', 'DM / Gelandang', 'MC', ['DM', 'MC']], ['WR', 'Pemain Sayap Kanan', 'W', ['AMR', 'MR']], ['AMC', 'Nomor 10', 'AMC', ['AMC']],
  ['WL', 'Pemain Sayap Kiri', 'W', ['AML', 'ML']], ['ST', 'Penyerang', 'ST', ['ST']],
];

// ctx: { E, players, myClub, budget: {transfer, wageRoom}, growth(p), joinEst(p), q }
function build(ctx) {
  const { E, players, myClub, q } = ctx;
  const mode = q.mode || 'seimbang';                       // siap | masa | seimbang
  const useBudget = q.budget !== '0', maxAge = q.maxAge ? Number(q.maxAge) : (mode === 'masa' ? 21 : 99);
  const minJoin = q.minJoin ? Number(q.minJoin) : 0, wonder = q.wonder === '1', n = Math.min(6, Number(q.n || 3));
  const tb = ctx.budget && ctx.budget.transfer > 0 ? ctx.budget.transfer : null;
  const wr = ctx.budget && ctx.budget.wageRoom != null ? ctx.budget.wageRoom : null;
  const price = p => (p.askingPrice > 0 ? p.askingPrice : p.value || 0);
  const nat = (p, codes) => (p.posArr || []).some(x => codes.includes(x));
  const out = [];
  for (const [key, label, pk, codes] of SLOTS) {
    const W = E.POSITIONS[pk].w, rate = p => E.weighted(p, W);
    const mine = players.filter(p => p.club === myClub && !p.teamType && nat(p, codes)).map(p => ({ p, r: rate(p) })).sort((a, b) => b.r - a.r);
    const best = mine[0] || null, base = best ? best.r : 40;
    const free = p => !p.club || (p._exp != null && p._exp <= 6);
    let cand = players.filter(p => p.club !== myClub && !p._noName && nat(p, codes) && (p.age || 0) <= maxAge && p.ca > 0 && (price(p) > 0 || free(p)));
    if (wonder) cand = cand.filter(p => p.age <= 21 && p.pa >= 150);
    if (useBudget && tb != null) cand = cand.filter(p => price(p) <= tb * 1.1 || free(p));
    if (useBudget && wr != null) cand = cand.filter(p => !p.wage || p.wage <= Math.max(wr, 0) + (best ? best.p.wage || 0 : 0));
    const scored = cand.map(p => {
      const r = rate(p), g = ctx.growth(p) || {}, peak = g.peak || p.ca;
      const now = r - base, fut = (peak - p.ca) / 4 + (p.age <= 21 ? 4 : 0) - Math.max(0, p.age - 30) * 3; // veteran: masa pakai pendek
      const score = mode === 'siap' ? now * 2 + fut * 0.3 : mode === 'masa' ? now * 0.5 + fut * 2 : now + fut;
      return { p, r, peak, score, g };
    }).filter(x => mode === 'masa' ? x.peak > (best ? best.p.ca : 0) : x.r > base - 2)
      .sort((a, b) => b.score - a.score).slice(0, 40);
    const rows = [];
    for (const x of scored) {
      const j = ctx.joinEst(x.p); if (j < minJoin) continue;
      rows.push({ free: free(x.p), id: x.p.id, name: x.p.name, age: x.p.age, club: x.p.club, ca: x.p.ca, pa: x.p.pa, peak: x.peak, peakTag: x.g.tag || null, rating: Math.round(x.r), gain: Math.round(x.r - base), price: price(x.p), wage: x.p.wage || 0, join: j });
      if (rows.length >= n) break;
    }
    out.push({ key, label, count: mine.length, best: best && { id: best.p.id, name: best.p.name, age: best.p.age, ca: best.p.ca, pa: best.p.pa, rating: Math.round(best.r), peak: (ctx.growth(best.p) || {}).peak }, targets: rows });
  }
  return { mode, budget: { transfer: tb, wageRoom: wr, used: useBudget }, maxAge, slots: out };
}

module.exports = { build, SLOTS };
