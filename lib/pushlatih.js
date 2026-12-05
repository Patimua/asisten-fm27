'use strict';
// Push Latihan: pasang latihan individu tercepat ke PA (peran latihan, fokus tambahan, intensitas) lewat plugin Teknik Oda
// (bireysel-oku / bireysel-yaz). Oda menulis per "tur" dan melaporkan sebelum→sesudah; tidak ada perubahan bila nilai FM berbeda.
const fs = require('fs'), path = require('path');

// Peran Asisten (lib/engine ROLES id) → bit peran IP FM27 (dibaca dari pilihan "pozisyon" Oda)
const ROLE_BIT = {
  cd: '2', stp: '2', bpd: '16777216', fb: '4', ifb: '4503599627370496', wb: '8', iwb: '17592186044416',
  dm: '16', bwm: '16', dlp: '32768', cm: '32', b2b: '65536', mez: '72057594037927936', wm: '64', wp: '8796093022208',
  am: '512', ss: '2199023255552', w: '128', if: '134217728', iw: '562949953421312',
  af: '2048', cf: '2048', pf: '2048', tm: '262144', p: '524288', f9: '1099511627776',
};
// Bit posisi FM27 per posisi (kode posisi natural pemain)
const POS_BIT = { DR: '4', DL: '8', DC: '16', WBR: '32', WBL: '64', DM: '128', MR: '256', ML: '512', MC: '1024', AMR: '2048', AML: '4096', AMC: '8192', ST: '16384' };
// Posisi pilihan per kelompok peran (urut preferensi)
const POS_OF_ROLE = { DC: ['DC'], FB: ['DR', 'DL'], WB: ['WBR', 'WBL', 'DR', 'DL'], DM: ['DM'], MC: ['MC'], WM: ['MR', 'ML'], AMC: ['AMC'], W: ['AMR', 'AML', 'MR', 'ML'], ST: ['ST'] };
const INT = { Ganda: 'v:2', Normal: 'v:1', Setengah: 'v:0' };

let KISI = null;
function setKisi(dbi) { KISI = dbi > 0 && dbi < 4294967295 ? Number(dbi) : null; }
function odaDir() { return path.join(process.env.LOCALAPPDATA || '', 'TeknikOda', 'eklenti'); }
// Kirim permintaan ke plugin Oda (flag) dan tunggu jawaban dengan nomor yang sama
async function oda(name, payload, ms = 20000) {
  const D = odaDir(), no = Date.now() + Math.floor(Math.random() * 1000), flag = path.join(D, name + '.flag'), ans = path.join(D, name + '-yanit.json');
  if (!fs.existsSync(path.join(D, 'kalp.txt'))) throw new Error('Plugin Teknik Oda di FM belum aktif');
  // kisi = ID database manajer (manusia) di save yang dimuat. ID yang salah membuat FM menganggap kita bukan manajer klub
  // (CanHumanControlIndividualTraining=false → semua tulisan ditolak / diabaikan).
  if (!KISI) throw new Error('ID manajer di save belum terbaca. Tunggu Teknik Oda selesai membaca save, lalu coba lagi.');
  fs.writeFileSync(flag, JSON.stringify({ kisi: KISI, ...payload, no }));
  const t0 = Date.now(), sleep = t => new Promise(r => setTimeout(r, t));
  while (Date.now() - t0 < ms) {
    await sleep(250);
    try { const j = JSON.parse(fs.readFileSync(ans, 'utf8')); if (String(j.no) === String(no)) return j; } catch { }
  }
  try { if (fs.existsSync(flag)) fs.unlinkSync(flag); } catch { }
  throw new Error('Teknik Oda tidak menjawab (FM sibuk, sedang laga, atau jendela FM diminimalkan)');
}

async function push(list) {
  // list: [{ p, rec }]  (p.dbi wajib)
  const ok = list.filter(x => x.p.dbi > 0 && x.p.dbi < 4294967295 && x.rec);
  const skipped = list.filter(x => !ok.includes(x)).map(x => ({ name: x.p.name, why: !(x.p.dbi > 0 && x.p.dbi < 4294967295) ? 'regen (nomor internal belum diketahui)' : 'tidak ada rekomendasi' }));
  if (!ok.length) return { ok: false, error: 'Tidak ada pemain yang bisa diterapkan.', skipped };
  const out = [];
  for (let i = 0; i < ok.length; i += 4) {
    const part = ok.slice(i, i + 4);
    const rd = await oda('bireysel-oku', { oyuncular: part.map(x => x.p.dbi), turler: ['yogunluk', 'odak', 'pozisyon'] });
    if (!rd.tamam) throw new Error(rd.hata || 'Gagal membaca latihan dari FM');
    const changes = [], meta = [];
    for (const x of part) {
      const o = (rd.oyuncular || []).find(y => y.oyuncu === x.p.dbi); if (!o) { skipped.push({ name: x.p.name, why: 'tidak terbaca di FM' }); continue; }
      const T = k => o.turler.find(t => t.tur === k) || {};
      // FM sendiri mengunci latihan individu (mis. Tanggung Jawab Staf → latihan individu diserahkan ke staf): jangan coba tulis
      if ((o.turler || []).length && o.turler.every(t => (t.alanlar || {}).CanHumanControlIndividualTraining === false || (t.izin && t.izin.yazilir === false))) {
        const human = (o.turler || []).some(t => (t.alanlar || {}).CanHumanControlIndividualTraining === false);
        skipped.push({ name: x.p.name, why: human ? 'latihan individu dipegang staf' : 'FM tidak mengizinkan diubah', staf: human }); continue;
      }
      const has = (t, k) => (t.secenekler || []).some(s => s.anahtar === k) && t.yazilabilir !== false && !(t.izin && t.izin.yazilir === false);
      const plans = [];
      // 1) Peran latihan: posisi natural + peran rekomendasi
      const r = x.rec.role, rb = r && ROLE_BIT[r.id], rp = r && (require('./engine').ROLES.find(z => z.id === r.id) || {}).pos;
      if (rb && rp && rp !== 'GK') {
        const pos = (POS_OF_ROLE[rp] || []).find(c => (x.p.posArr || []).includes(c)) || (POS_OF_ROLE[rp] || [])[0];
        const key = pos && POS_BIT[pos] && `p:${POS_BIT[pos]}/${rb}`, t = T('pozisyon');
        if (key && has(t, key) && (t.secili || {}).anahtar !== key) plans.push({ tur: 'pozisyon', anahtar: key, label: 'Peran latihan: ' + ((t.secenekler.find(s => s.anahtar === key) || {}).ad || r.name) + ' (' + pos + ')' });
      }
      // 2) Fokus tambahan: menutup kekurangan atribut kunci terhadap target PA
      if (x.rec.fmFocus) { const key = 'v:' + x.rec.fmFocus.id, t = T('odak'); if (has(t, key) && (t.secili || {}).anahtar !== key) plans.push({ tur: 'odak', anahtar: key, label: 'Fokus tambahan: ' + x.rec.fmFocus.name }); }
      // 3) Intensitas (Istirahat tidak diubah otomatis)
      const ik = INT[x.rec.intensity]; if (ik) { const t = T('yogunluk'); if (has(t, ik) && (t.secili || {}).anahtar !== ik) plans.push({ tur: 'yogunluk', anahtar: ik, label: 'Intensitas ' + x.rec.intensity + (x.rec.intWhy ? ' (' + x.rec.intWhy + ')' : '') }); }
      plans.forEach(pl => { changes.push({ oyuncu: x.p.dbi, tur: pl.tur, anahtar: pl.anahtar }); meta.push({ name: x.p.name, id: x.p.id, ...pl }); });
      if (!plans.length) out.push({ name: x.p.name, id: x.p.id, sudah: true });
    }
    for (let j = 0; j < changes.length; j += 12) {
      const wr = await oda('bireysel-yaz', { degisiklikler: changes.slice(j, j + 12) }, 30000);
      if (!wr.tamam) throw new Error(wr.hata || 'Gagal menulis latihan ke FM');
      (wr.sonuclar || []).forEach((s, k) => { const m = meta[j + k] || {}; out.push({ name: m.name, id: m.id, label: m.label, uygulandi: !!s.uygulandi, once: s.onceAd, sonra: s.sonraAd, neden: s.neden || s.fmNedeni || null }); });
    }
  }
  const NEDEN = { 'fm-izin-vermiyor': 'FM tidak mengizinkan (cek Tanggung Jawab Staf → Latihan)' };
  out.forEach(x => { if (x.neden && NEDEN[x.neden]) x.neden = NEDEN[x.neden]; });
  const applied = out.filter(x => x.uygulandi).length, failed = out.filter(x => x.label && !x.uygulandi);
  if (!out.length && skipped.length && skipped.every(s => s.staf))
    return { ok: false, error: 'FM tidak mengizinkan Anda mengatur latihan individu. Di FM buka Staf → Tanggung Jawab → Latihan, lalu set "Latihan individu" ke Anda (Manajer), kemudian coba lagi.', skipped };
  return { ok: applied > 0 || (out.length > 0 && out.every(x => x.sudah)), applied, failed: failed.length, rows: out, skipped };
}

module.exports = { push, oda, setKisi, ROLE_BIT, POS_BIT };
