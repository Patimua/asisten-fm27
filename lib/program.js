'use strict';
// Program latihan mingguan FM27 (cara "satu program per minggu", seperti Toby di Teknik Oda 1.1 — implementasi Asisten sendiri).
// FM27 memilih SATU program per minggu: kategori (Pramusim, Pemahaman Taktis, Persiapan Pertandingan, Campuran, Pengembangan)
// + fokus (seimbang / saat menguasai bola / tanpa bola). Nomor program di FM = fokus × 3 + jumlah laga minggu itu (0–2),
// dicek terhadap jadwal FM yang dibaca plugin Teknik Oda (antrenman-oku-yanit.json).
// Sumber data: kalender & katalog program dari plugin Teknik Oda, jadwal laga + Taktik Etkinliği (TE) dari ofis.json.
const fs = require('fs');
const path = require('path');

const KAT = { pramusim: 0, taktik: 1, laga: 2, campuran: 3, kembang: 4 };
const KAT_NAMA = { 0: 'Pramusim', 1: 'Pemahaman Taktis', 2: 'Persiapan Pertandingan', 3: 'Campuran Taktis & Pertandingan', 4: 'Pengembangan Sepak Bola' };
// Nomor program yang sudah terbukti dari jadwal FM: Pramusim & Pemahaman Taktis (fokus×3+laga), Campuran 2 laga = 1. Pengembangan diasumsikan sama dengan Pemahaman Taktis.
const FOKUS_NAMA = { 0: { 0: 'Lebih awal', 1: 'Tengah', 2: 'Terlambat' }, 1: { 0: 'Seimbang', 1: 'Saat Menguasai Bola', 2: 'Tanpa Penguasaan Bola' }, 2: { 0: '' }, 4: { 0: 'Seimbang', 1: 'Saat Menguasai Bola', 2: 'Saat Tidak Menguasai Bola' } };
const IP = ['BuildUpStrategy', 'ChanceCreation', 'InPossessionShape', 'PassingStyle'];
const OOP = ['LineOfEngagement', 'OutOfPossessionShape', 'PressingIntensity', 'PressingTrap'];
const AREA_ID = { BuildUpStrategy: 'Strategi membangun serangan', ChanceCreation: 'Menciptakan peluang', InPossessionShape: 'Bentuk saat menguasai bola', PassingStyle: 'Gaya operan', LineOfEngagement: 'Garis tekanan', OutOfPossessionShape: 'Bentuk tanpa bola', PressingIntensity: 'Intensitas pressing', PressingTrap: 'Jebakan pressing' };
const LEMAH = 50; // di bawah ini pemahaman taktik "mahal": hasil laga & keputusan pemain terganggu
const EVENT = 1632595570; // EventFmxConfirmTrainingSchedule

// GameDate FM: tahun<<17 | hariKe(1 Jan = 1)<<8 · minggu latihan FM mulai Senin
const fromFM = d => { const y = d >>> 17, doy = (d >>> 8) & 511; const x = new Date(Date.UTC(y, 0, 1)); x.setUTCDate(doy); return x.toISOString().slice(0, 10); }; // hariKe mulai dari 1 (1 Jan = 1), terbukti dari GameDate buatan FM
const D = s => new Date(s + 'T00:00:00Z');
const add = (s, n) => { const x = D(s); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const tgl = s => { const x = D(s); return x.getUTCDate() + ' ' + BLN[x.getUTCMonth()]; };
const avg = xs => xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : null;

function readOku(local) {
  const f = path.join(local, 'TeknikOda', 'eklenti', 'antrenman-oku-yanit.json');
  try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return j && j.tamam && Array.isArray(j.haftalar) ? { ...j, mtime: fs.statSync(f).mtimeMs } : null; } catch { return null; }
}

function teState(ofis) {
  const h = (ofis.teGecmis || []).filter(x => x && x.alanlar).sort((a, b) => (a.tarih < b.tarih ? -1 : 1));
  const last = h[h.length - 1]; if (!last) return null;
  const v = k => (last.alanlar[k] ? last.alanlar[k].deger : null);
  const ip = avg(IP.map(v).filter(x => x != null)), oop = avg(OOP.map(v).filter(x => x != null));
  const areas = [...IP, ...OOP].map(k => ({ k, name: AREA_ID[k], v: v(k), ip: IP.includes(k) })).filter(a => a.v != null).sort((a, b) => a.v - b.v);
  return { tarih: last.tarih, genel: last.genel, ip: Math.round(ip), oop: Math.round(oop), areas, weak: areas.filter(a => a.v < LEMAH) };
}

function weekList(oku, ofis, today) {
  if (oku && oku.haftalar.length) {
    return oku.haftalar.map(h => {
      const start = fromFM(h.tarih); const cat = h.katalog || [];
      // jumlah laga menurut FM sendiri: akhiran "- N pertandingan" di katalog minggu itu
      let n = null; for (const c of cat) for (const p of c.programlar || []) { const m = / (\d) pertandingan$/.exec(p.ad || '') || / (\d) match(es)?$/i.exec(p.ad || ''); if (m) { n = Number(m[1]); break; } }
      return { start, end: add(start, 6), editable: !!h.duzenlenebilir, katalog: cat, nFM: n, current: h.kategori ? { cat: h.kategori.PropertyValue, idx: h.sira, name: h.program, catName: h.kategori.DisplayValue } : null };
    }).filter(w => w.end >= today);
  }
  // tanpa data plugin: minggu mulai hari ini (hanya rencana, tidak bisa diterapkan)
  return Array.from({ length: 6 }, (_, i) => { const start = add(today, 7 * i); return { start, end: add(start, 6), editable: false, katalog: [], nFM: null, current: null }; });
}

function progInfo(w, cat, focus) {
  const c = (w.katalog || []).find(k => k.kategori && k.kategori.PropertyValue === cat);
  const p = c && (c.programlar || []).find(x => x.sira === focus);
  const fx = {}; if (p) for (const e of p.etkiler || []) fx[e.Name] = e.PropertyValue;
  return { name: p ? p.ad.replace(/ - \d pertandingan$/, '') : (KAT_NAMA[cat] + (FOKUS_NAMA[cat] && FOKUS_NAMA[cat][focus] ? ' - ' + FOKUS_NAMA[cat][focus] : '')), fx, inCatalog: !!p };
}

function build({ local, ofis, gameDate }) {
  const today = ofis.oyunTarihi || gameDate || new Date().toISOString().slice(0, 10);
  let oku = readOku(local);
  // berkas plugin harus untuk save & tanggal yang sama (minggu terakhirnya belum lewat dan tidak jauh di depan)
  if (oku) { const s = fromFM(oku.haftalar[0].tarih), e = add(fromFM(oku.haftalar[oku.haftalar.length - 1].tarih), 6); if (e < today || s > add(today, 14)) oku = null; }
  const fx = (ofis.fikstur || []).filter(f => f.tarih >= add(today, -1));
  const comp = f => f.turnuvaKisa !== 'FR';
  const firstComp = (fx.find(f => comp(f) && f.tarih >= today) || {}).tarih || null;
  const recentComp = (ofis.fikstur || []).some(f => comp(f) && f.oynandi && f.tarih >= add(today, -35));
  const te = teState(ofis); const inj = (ofis.sakatlar || []).length;
  const sim = te ? { ip: te.ip, oop: te.oop } : null; // TE diproyeksikan maju per minggu
  const weeks = weekList(oku, ofis, today).slice(0, 6).map(w => {
    const games = fx.filter(f => f.tarih >= w.start && f.tarih <= w.end);
    const n = w.nFM != null ? w.nFM : games.length; const m = Math.min(2, n);
    let cat, focus = 0; const why = [];
    const pre = firstComp && w.end < firstComp && !recentComp && games.every(g => !comp(g));
    if (pre) {
      const left = Math.ceil((D(firstComp) - D(w.start)) / 864e5 / 7);
      cat = KAT.pramusim; focus = left >= 3 ? 0 : left === 2 ? 1 : 2;
      why.push(`Pramusim: laga resmi pertama ${tgl(firstComp)} (${left} minggu lagi), jadi fase "${FOKUS_NAMA[0][focus]}".`);
    } else if (n >= 3 || (n >= 2 && inj >= 4)) {
      cat = KAT.campuran; why.push(n >= 3 ? `${n} laga dalam seminggu: program campuran taktik & laga supaya pemain tetap segar.` : `${n} laga dan ${inj} pemain cedera: beban dikurangi, risiko cedera program ini paling rendah.`);
    } else if (sim && Math.min(sim.ip, sim.oop) < LEMAH) {
      cat = KAT.taktik;
      const gap = Math.abs(sim.ip - sim.oop);
      focus = sim.ip < LEMAH && sim.oop < LEMAH && gap < 5 ? 0 : sim.ip < sim.oop ? 1 : 2;
      why.push(`Pemahaman taktik ${focus === 1 ? 'saat menguasai bola' : focus === 2 ? 'tanpa bola' : 'di kedua fase'} masih di bawah ${LEMAH} (${focus === 1 ? sim.ip : focus === 2 ? sim.oop : Math.min(sim.ip, sim.oop)}), yang paling mahal di laga.`);
    } else if (n >= 2) {
      cat = KAT.campuran; why.push(`${n} laga minggu ini dan pemahaman taktik sudah cukup (≥ ${LEMAH}): jaga kebugaran dan ketajaman, bukan latihan berat.`);
    } else {
      cat = KAT.kembang;
      if (sim && Math.abs(sim.ip - sim.oop) >= 6) focus = sim.ip < sim.oop ? 1 : 2;
      why.push(`${n === 0 ? 'Tidak ada laga' : 'Hanya 1 laga'} dan pemahaman taktik sudah cukup: waktunya mengembangkan atribut pemain${focus ? ` (fase ${focus === 1 ? 'menguasai bola' : 'tanpa bola'} yang lebih lemah)` : ''}.`);
    }
    // Campuran punya urutan sendiri: 2 laga → Varian 1 = nomor 1 (pilihan bawaan FM, terbaca dari jadwal FM)
    const idx = cat === KAT.campuran ? 1 : focus * 3 + m, info = progInfo(w, cat, focus);
    // proyeksi kasar TE: program taktik menaikkan pemahaman, minggu lain sedikit turun karena pemain lupa
    if (sim) {
      const g = info.fx['Pemahaman Taktik'] != null ? info.fx['Pemahaman Taktik'] : cat === KAT.taktik ? 6 : 0;
      if (cat === KAT.taktik || cat === KAT.pramusim) { if (focus === 1) sim.ip += g; else if (focus === 2) sim.oop += g; else { sim.ip += g * 0.6; sim.oop += g * 0.6; } }
      else { sim.ip -= 0.5; sim.oop -= 0.5; }
    }
    if (te && te.weak.length && cat !== KAT.taktik) why.push(`Area lemah: ${te.weak.slice(0, 2).map(a => `${a.name} ${a.v}`).join(', ')}. Pantau di Teknik Oda.`);
    const same = !!(w.current && w.current.cat === cat && w.current.idx === idx);
    return {
      start: w.start, end: w.end, label: `${tgl(w.start)} – ${tgl(w.end)}`, editable: w.editable, n,
      games: games.map(g => ({ tgl: tgl(g.tarih), rakip: g.rakip, kisa: g.turnuvaKisa, evde: g.evde })),
      current: w.current, pick: { cat, focus, idx, code: cat * 100000 + idx, catName: KAT_NAMA[cat], name: info.name, fx: info.fx, inCatalog: info.inCatalog }, why, same,
    };
  });
  const teamId = oku && oku.kimlik && oku.kimlik.dogrulandi && oku.takimTur === 0 ? oku.kimlik.donen : null; // tim utama (takimTur 0) yang dibaca plugin Oda
  const out = { ok: true, source: oku ? 'oda' : 'jadwal', today, firstComp, te, inj, weeks, teamId, teamName: oku ? oku.takimAd : null, odaAt: oku ? new Date(oku.mtime).toISOString() : null };
  Object.defineProperty(out, '_oku', { value: oku, enumerable: false }); // untuk odaApply (katalog & nama program per minggu), tidak dikirim ke UI
  return out;
}

// Baris perintah Jembatan: putar ulang event "pilih program" FM dengan tanggal minggu & program baru
const applyLines = weeks => weeks.map(w => `replay ${EVENT} set=1131498817:d:${w.start};1702257780/1953713495:n:${w.pick.cat};1702257780/1953723504:n:${w.pick.idx};1702257780/1970170212:n:${w.pick.code}`);

// ---- Pasang lewat Teknik Oda (antrenman-oku / antrenman-yaz), jalur yang sama dengan "FM'e uygula" di Toby ----
// Pengganti replay event Jembatan (2× membuat FM crash, 27 & 30 Nov). Oda menulis lewat kartu jadwal FM sendiri,
// menolak bila nama program minggu itu di FM sudah berbeda dari yang dibaca ("okunan" → fm-degismis), dan melapor per minggu.
const toFM = s => { const d = D(s); const doy = Math.round((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1; return (d.getUTCFullYear() << 17) | (doy << 8); };
const PROG_WHY = {
  'yardimci-yonetiyor': 'Di FM, jadwal latihan tim dipegang Asisten Manajer, jadi FM menolak perubahan program. Di FM buka Staf → Tanggung Jawab → Latihan, set "Latihan Umum" (General Training) ke Anda (Manajer), lalu coba lagi.',
  'fm-degismis': 'Program minggu itu di FM berubah sejak dibaca; tidak ada yang ditulis. Coba lagi.',
  'mac-basladi': 'Sedang di dalam laga. Coba lagi setelah laga selesai.',
  'kontrol-sorusu': 'FM bertanya apakah Anda mau mengambil alih kendali latihan. Ambil alih latihan di FM (Staf → Tanggung Jawab → Latihan), lalu coba lagi.',
  'geri-alinamaz': 'Sesi minggu ini sudah diubah manual ("Dimodifikasi"), jadi FM tidak bisa mengembalikannya nanti. Minggu ini dilewati demi keamanan.',
  'hic-gonderilmedi': 'Tidak dikirim karena minggu lain bermasalah.',
  'zaman-asimi': 'FM tidak selesai menulis tepat waktu (FM sibuk). Cek di FM: Latihan → Jadwal.',
};
const progWhy = h => PROG_WHY[h] || h || 'gagal';
// plan = build(...) dengan source 'oda' (dibaca segar). starts = minggu yang dipilih (kosong = semua yang bisa diubah).
function odaChanges(plan, starts) {
  const want = new Set((starts || []).map(String)), out = [], skip = [];
  const oku = plan._oku || null;
  for (const w of plan.weeks) {
    if (want.size && !want.has(w.start)) continue;
    if (!w.editable || w.same) continue;
    const h = oku && oku.haftalar.find(x => fromFM(x.tarih) === w.start);
    const c = h && (h.katalog || []).find(k => k.kategori && k.kategori.PropertyValue === w.pick.cat);
    const p = c && (c.programlar || []).find(x => x.sira === w.pick.focus) || (c && c.programlar && c.programlar.length === 1 ? c.programlar[0] : null);
    // Program sekarang tidak ada di katalog FM (mis. "… (Dimodifikasi)" setelah sesi diubah) → Teknik Oda tidak bisa membatalkannya: lewati
    const known = h && h.program && (h.katalog || []).some(k => (k.programlar || []).some(x => x.ad === h.program || x.kisa === h.program));
    if (h && h.program && !known) { skip.push({ week: w.start, why: 'sesi minggu ini sudah diubah ("' + h.program + '"), FM tidak bisa mengembalikannya: dilewati' }); continue; }
    if (!h || !p) { skip.push({ week: w.start, why: 'program "' + w.pick.name + '" tidak ada di katalog FM minggu itu' }); continue; }
    out.push({ week: w.start, name: p.ad, ch: { tarih: h.tarih, kategori: w.pick.cat, kisa: p.kisa || p.ad, ...(h.program ? { okunan: h.program } : {}) }, before: h.program });
  }
  return { out, skip };
}
async function odaApply(oda, plan, starts, gameDate) {
  const { out, skip } = odaChanges(plan, starts);
  if (!out.length) return { ok: true, applied: 0, skip, msg: skip.length ? skip[0].why : 'Program FM sudah sesuai rencana.' };
  let r = await oda('antrenman-yaz', { degisiklikler: out.map(x => x.ch), ...(gameDate ? { oyunTarihi: gameDate } : {}) }, 120000);
  // Teknik Oda menulis semua-atau-tidak-sama-sekali: buang minggu yang tidak bisa dibatalkan, kirim ulang sisanya sekali
  const bad = !r.tamam && (r.sonuclar || []).filter(z => z.neden === 'geri-alinamaz').map(z => z.tarih);
  if (bad && bad.length) {
    out.filter(x => bad.includes(x.ch.tarih)).forEach(x => skip.push({ week: x.week, why: progWhy('geri-alinamaz') }));
    const rest = out.filter(x => !bad.includes(x.ch.tarih)); out.length = 0; out.push(...rest);
    if (!out.length) return { ok: true, applied: 0, skip, msg: skip[0].why };
    r = await oda('antrenman-yaz', { degisiklikler: out.map(x => x.ch), ...(gameDate ? { oyunTarihi: gameDate } : {}) }, 120000);
  }
  const res = r.sonuclar || [];
  const done = out.filter(x => res.some(s => s.tarih === x.ch.tarih && s.uygulandi));
  const failed = out.filter(x => !done.includes(x)).map(x => { const s = res.find(z => z.tarih === x.ch.tarih); return { week: x.week, why: progWhy((s && (s.neden || s.fmNeden)) || r.hata) }; });
  const undo = done.map(x => { const s = res.find(z => z.tarih === x.ch.tarih); return { tarih: x.ch.tarih, kisa: (s && s.once) || x.before, geri: true, week: x.week }; }).filter(u => u.kisa);
  if (!r.tamam && !done.length) return { ok: false, error: progWhy(r.hata), failed, skip };
  return { ok: true, applied: done.length, weeks: done.map(x => ({ week: x.week, name: x.name })), failed, skip, undo };
}
async function odaUndo(oda, list, gameDate) {
  if (!list.length) return { ok: false, error: 'Tidak ada program yang bisa dikembalikan.' };
  const r = await oda('antrenman-yaz', { degisiklikler: list.map(u => ({ tarih: u.tarih, kisa: u.kisa, geri: true })), ...(gameDate ? { oyunTarihi: gameDate } : {}) }, 120000);
  const n = (r.sonuclar || []).filter(s => s.uygulandi).length;
  return n ? { ok: true, applied: n } : { ok: false, error: progWhy(r.hata) };
}

module.exports = { build, applyLines, EVENT, odaApply, odaUndo, toFM, fromFM };
