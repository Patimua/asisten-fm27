'use strict';
// Perkiraan perkembangan TANPA cheat: CA puncak realistis, usia tercapai, dan faktor penghambat/pendorong.
// Model sederhana dan transparan (bukan rumus asli FM): kenaikan CA per tahun menurut usia, dikali faktor
// kepribadian (Profesionalisme, Tekad, Ambisi), Kebugaran Alami, rawan cedera, menit bermain (peringkat di skuad),
// dan kualitas klub (reputasi sebagai pengganti fasilitas & pelatih). Dibatasi PA.

// Kenaikan CA per tahun di usia tersebut dalam kondisi "normal" (kepribadian rata-rata, main rutin)
const GROW = { 14: 15, 15: 15, 16: 15, 17: 15, 18: 14, 19: 13, 20: 12, 21: 10, 22: 9, 23: 7, 24: 6, 25: 4, 26: 3, 27: 2, 28: 1 };
const grow = age => (age < 14 ? 15 : GROW[age] || 0);
// Ruang tumbuh: makin jauh CA dari PA, makin cepat naik (mengecil saat mendekati PA)
const room = (c, pa) => Math.max(0.6, Math.min(1.4, 0.6 + (pa - c) / 100));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ctx: { rank, squadN, youth, clubRep }
function analyze(p, ctx = {}) {
  const a = p.attrs || {}, age = p.age || 20, ca = p.ca || 0, pa = Math.max(p.pa || 0, ca);
  const prof = p.professionalism || 10, det = a.Determination || 10, amb = p.ambition || 10;
  const nf = a.NaturalFitness || 10, inj = a.InjuryProneness || 8;
  const F = {}, why = [], plus = [], saran = [];

  const persV = (prof * 1.5 + det + amb * 0.5) / 60; // 0..1
  F.kepribadian = 0.45 + 0.85 * persV;
  if (prof <= 9) why.push(`Profesionalisme ${prof}: latihan setengah hati, perkembangan lambat`);
  else if (prof >= 15) plus.push(`Profesionalisme ${prof}: rajin berlatih`);
  if (det <= 9) why.push(`Tekad ${det}: mudah puas, jarang memaksimalkan diri`);
  else if (det >= 15) plus.push(`Tekad ${det}: haus berkembang`);
  if (amb <= 7) why.push(`Ambisi ${amb}: kurang dorongan untuk naik level`);
  if (prof <= 11 || det <= 11) saran.push('Masukkan ke grup mentoring bersama senior berkepribadian Profesional/Model Citizen');

  F.kebugaran = nf <= 6 ? 0.85 : nf <= 9 ? 0.93 : nf >= 15 ? 1.05 : 1;
  if (nf <= 9) why.push(`Kebugaran Alami ${nf}: cepat lelah dan lambat pulih, sulit main rutin`);
  F.cedera = inj >= 15 ? 0.85 : inj >= 12 ? 0.93 : 1;
  if (inj >= 12) why.push(`Rawan cedera (${inj}): cedera panjang memakan masa berkembang`);

  // Menit bermain: perkiraan dari peringkat CA di skuad klubnya
  let menit = 'tidak diketahui';
  if (ctx.youth) { F.menit = age <= 18 ? 0.8 : 0.6; menit = 'tim muda'; if (age >= 19) { why.push('Usia 19+ masih di tim muda: butuh menit senior'); saran.push('Pinjamkan ke klub yang memberinya status starter'); } }
  else if (ctx.rank) {
    F.menit = ctx.rank <= 11 ? 1 : ctx.rank <= 18 ? 0.85 : 0.65;
    menit = ctx.rank <= 11 ? 'pemain inti' : ctx.rank <= 18 ? 'rotasi' : 'jarang main';
    if (ctx.rank > 18) { why.push(`Peringkat CA ke-${ctx.rank} di skuad: hampir tidak dapat menit bermain`); saran.push('Pinjamkan ke liga satu-dua tingkat di bawah sebagai starter'); }
    else if (ctx.rank <= 11) plus.push('Pemain inti di klubnya: menit bermain terjamin');
  } else F.menit = 0.8;
  const rep = ctx.clubRep || 0;
  F.klub = rep ? 0.9 + 0.2 * clamp((rep - 3000) / 6000, 0, 1) : 1;
  if (rep && rep < 3000) why.push('Klub kecil: fasilitas dan pelatih terbatas');
  else if (rep >= 8000) plus.push('Klub besar: fasilitas & pelatih kelas atas');

  const sim = f => { let c = ca, reach = null; const path = [];
    for (let y = age; y <= 30; y++) {
      const g = grow(y) * f * room(c, pa); if (g <= 0.05) break;
      c = Math.min(pa, c + g); path.push([y + 1, Math.round(c)]);
      if (reach === null && c >= pa - 2) { reach = y + 1; break; }
    }
    return { c, reach, path }; };
  const f = F.kepribadian * F.kebugaran * F.cedera * F.menit * F.klub;
  const { c, reach, path } = sim(f);
  // Skenario: main rutin sebagai starter (mis. dipinjamkan) dengan kepribadian membaik lewat mentoring
  const fIdeal = Math.max(F.kepribadian, 0.95) * F.kebugaran * F.cedera * 1 * F.klub;
  const ideal = Math.round(sim(fIdeal).c);
  const peak = Math.round(c), lo = Math.round(ca + (peak - ca) * 0.8), hi = Math.min(pa, Math.round(ca + (peak - ca) * 1.2));
  const gap = pa - ca;
  if (age >= 23 && gap > 10) why.unshift(`Usia ${age}: masa berkembang tinggal ±${Math.max(0, 26 - age)} tahun dan makin lambat`);
  else if (age <= 19) plus.unshift(`Usia ${age}: masih di masa berkembang tercepat`);

  let label, tone;
  if (gap <= 3) { label = 'Sudah di puncak potensi'; tone = 'mid'; }
  else if (peak >= pa - 3) { label = `Bisa tembus PA di usia ±${reach || age + 1}`; tone = 'good'; }
  else if (peak >= pa - 15) { label = `Hampir tembus PA, mentok ±CA ${peak}`; tone = 'good'; }
  else { label = `Mentok ±CA ${peak} (PA ${pa} sulit tercapai)`; tone = peak - ca >= 20 ? 'mid' : 'bad'; }
  let tag = null;
  const young = age <= 24;
  if (age <= 21 && pa >= 150) tag = peak >= pa - 10 ? 'Wonderkid sejati' : peak < pa - 30 ? 'Bakat semu' : 'Wonderkid';
  else if (age >= 22 && young && gap >= 40 && peak < pa - 30) tag = 'PA menipu';
  return { peak, lo, hi, reach, ideal: ideal > peak + 1 ? ideal : null, label, tone, tag, menit, f: Math.round(f * 100) / 100, F, why, plus, saran: [...new Set(saran)], path };
}

module.exports = { analyze };
