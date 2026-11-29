'use strict';
// Pemahaman taktik per pemain: data Effectiveness FM27 (dibaca Teknik Oda ke ofis.taktik.etkinlik)
// + kecepatan belajar dari atribut mental + saran sesi latihan FM yang perlu ditambah.
const AREA = {
  BuildUpStrategy: ['Strategi Membangun Serangan', 'Build-Up'],
  ChanceCreation: ['Menciptakan Peluang', 'Chance Creation'],
  InPossessionShape: ['Bentuk Saat Menguasai Bola', 'In Possession Shape'],
  LineOfEngagement: ['Garis Mulai Menekan', 'Line of Engagement'],
  OutOfPossessionShape: ['Bentuk Tanpa Bola', 'Out Of Possession Shape'],
  PassingStyle: ['Gaya Operan', 'Passing Style'],
  PressingIntensity: ['Intensitas Pressing', 'Pressing Intensity'],
  PressingTrap: ['Jebakan Pressing', 'Pressing Trap'],
};
const BY_EN = Object.fromEntries(Object.entries(AREA).map(([k, [id, en]]) => [en.toLowerCase(), k]));
const areaOf = txt => { const m = /our (.+?) in training/i.exec(txt || ''); if (!m) return null; const s = m[1].toLowerCase(); return BY_EN[s] || Object.keys(AREA).find(k => AREA[k][1].toLowerCase() === s || k.toLowerCase() === s.replace(/\s+/g, '')) || null; };
const lv = v => (v >= 75 ? 'tinggi' : v >= 55 ? 'cukup' : v >= 40 ? 'rendah' : 'sangat rendah');

// p: pemain (attrs, professionalism); taktik: ofis.taktik
function analyze(p, taktik) {
  const a = p.attrs || {};
  // Kecepatan belajar taktik: keputusan, kerja sama, antisipasi, konsentrasi + profesionalisme
  const L = [['Keputusan', a.Decisions], ['Kerja Sama', a.Teamwork], ['Antisipasi', a.Anticipation], ['Konsentrasi', a.Concentration], ['Profesionalisme', p.professionalism]].filter(x => x[1]);
  const avg = L.length ? L.reduce((t, x) => t + x[1], 0) / L.length : 10;
  const belajar = { skor: Math.round(avg * 10) / 10, label: avg >= 14 ? 'cepat' : avg >= 11 ? 'sedang' : 'lambat', lemah: L.filter(x => x[1] <= 9).map(x => `${x[0]} ${x[1]}`), kuat: L.filter(x => x[1] >= 15).map(x => `${x[0]} ${x[1]}`) };
  if (!taktik || !taktik.etkinlik) return { ada: false, belajar };
  const E = taktik.etkinlik, an = E.anlayis || {};
  const slot = (taktik.slotlar || []).find(s => s.id === p.id);
  const me = (E.oyuncular || []).find(x => x.id === p.id) || null;
  const areas = (an.alanlar || []).map(x => ({ k: x.ad, nama: (AREA[x.ad] || [x.ad])[0], sesi: (AREA[x.ad] || [, x.ad])[1], deger: x.deger, mac: x.mac, latihan: x.antrenman })).sort((x, y) => x.deger - y.deger);
  const saranArea = me && areaOf(me.oneri);
  const saran = [];
  if (saranArea) saran.push(`FM menyarankan menambah latihan ${AREA[saranArea][0]} (sesi FM: ${AREA[saranArea][1]}).`);
  const weak = areas.filter(x => x.deger < 50).slice(0, 2);
  for (const w of weak) if (w.k !== saranArea) saran.push(`Tim masih lemah di ${w.nama} (${w.deger}%, laga ${w.mac} · latihan ${w.latihan}): tambah sesi ${w.sesi} di jadwal.`);
  if (!slot) saran.push('Belum masuk taktik utama: pemahamannya hanya naik lewat latihan. Beri menit di taktik ini atau latih peran yang akan dipakai.');
  if (me && me.rolUyumu < 85) saran.push(`Kecocokan peran ${me.rolUyumu}%: peran sekarang kurang pas untuk atributnya, pertimbangkan peran lain yang skornya lebih tinggi.`);
  if (me && me.benimseme < 50) saran.push(`Buy-in ${me.benimseme}%: pemain belum yakin dengan gaya main. Team talk positif, hasil bagus, dan menit bermain membantu.`);
  if (belajar.label === 'lambat') saran.push('Pemain lambat belajar taktik: hindari ganti formasi/instruksi, pilih peran sederhana, dan pakai program latihan Tactical Understanding.');
  return {
    ada: true, dalamTaktik: !!slot, taktikNama: taktik.ad, gaya: taktik.stil,
    saya: me && { genel: me.genel, anlayis: me.anlayis, benimseme: me.benimseme, yetenek: me.yetenek, rolUyumu: me.rolUyumu, area: saranArea && AREA[saranArea][0] },
    tim: { genel: E.genel, anlayis: an.deger, benimseme: (E.benimseme || {}).deger, kavrama: an.kavrama, kompleks: (an.karmasiklik || {}).genel, kompleksLbl: lv(100 - ((an.karmasiklik || {}).genel || 50)) },
    areas, belajar, saran,
  };
}

module.exports = { analyze };
