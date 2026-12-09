'use strict';
// Pasang kelompok mentor ke FM lewat plugin Teknik Oda (mentorluk-oku / mentorluk-yaz), jalur yang sama dengan kartu Mentorluk Oda:
//   yeni  {islem:'yeni', oyuncular:[dbi], kirp:true}           → FM membuat kelompok baru berisi pemain tsb
//   kur   {islem:'kur', grup, oyuncular, beklenen}              → bila daftar belum masuk: Oda mengisi lewat jendela Edit FM
//   sil   {islem:'sil', grup, beklenen}                         → batalkan (hanya bila isi kelompok masih sama dengan beklenen)
// Jawaban yazma: {tamam, hata, mac?, sonuc:{islem, grup, hedef, once, sonra, yeniGrup, gonderildi, uygulandi, neden}}
const fs = require('fs');
const { oda } = require('./pushlatih');

const EN_FAZLA = 12;
const NEDEN = {
  'mac-basladi': 'Sedang laga — coba setelah laga selesai.',
  'gruplar-okunamadi': 'Daftar kelompok FM tidak terbaca; tidak ada yang ditulis.',
  'grup-bulunamadi': 'Kelompok itu sudah tidak ada di FM.',
  'fm-degismis': 'Kelompok di FM berubah sejak dibaca; tidak ada yang ditulis.',
  'arayuz-dustu': 'FM tidak menerima isian otomatis. Buka FM: Latihan → Mentoring, lalu centang pemainnya manual.',
  'yeni-grup-bulunamadi': 'FM mengabaikan permintaan membuat kelompok (tidak ada yang berubah). Coba lagi setelah save selesai terbaca; bila tetap gagal, cek Staf → Tanggung Jawab → Latihan → "Mentoring" dipegang Anda.',
  'oyuncu-yok': 'Tidak ada pemain.',
  'fm-izin-vermiyor': 'FM tidak mengizinkan. Di FM: Staf → Tanggung Jawab → Latihan → set "Mentoring" ke Anda (Manajer), lalu coba lagi.',
  'fazla-oyuncu': 'Terlalu banyak pemain untuk satu kelompok.',
};
const why = k => NEDEN[k] || k || 'ditolak FM';
const PENCERE = 'Ada jendela/pop-up yang terbuka di FM, jadi Teknik Oda tidak bisa mencentang pemain. Di FM tutup semua jendela (kembali ke layar biasa, misalnya Beranda), lalu coba lagi.';

function readUndo(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return []; } }

async function status(dbis = []) {
  const r = await oda('mentorluk-oku', { oyuncular: dbis.slice(0, 40) }, 45000);
  if (!r.tamam) throw new Error(why(r.hata) || 'Gagal membaca mentoring dari FM');
  return r;
}

// list: [{ name, dbi }] — pemain kelompok (mentor dulu). undoFile: berkas catatan batal per karier.
async function pasang(list, undoFile) {
  const bad = list.filter(x => !(x.dbi > 0 && x.dbi < 4294967295));
  if (bad.length) return { ok: false, error: 'Nomor internal FM belum diketahui untuk: ' + bad.map(x => x.name).join(', ') };
  if (list.length < 2) return { ok: false, error: 'Kelompok butuh minimal 2 pemain.' };
  if (list.length > EN_FAZLA) return { ok: false, error: 'Maksimal ' + EN_FAZLA + ' pemain per kelompok.' };
  const dbis = list.map(x => x.dbi), nm = new Map(list.map(x => [x.dbi, x.name]));
  const st = await status(dbis);
  if (st.egitim === false) return { ok: false, error: 'FM belum membuka layar mentoring untuk klub ini.' };
  // uygunlar kadang [] / null walau FM sebenarnya mengizinkan → hanya dipakai bila berisi
  const ok = new Set(st.uygunlar || []);
  const inGroup = new Map(); (st.gruplar || []).forEach((g, i) => (g.oyuncular || []).forEach(d => inGroup.set(d, i + 1)));
  if (Array.isArray(st.uygunlar) && st.uygunlar.length) {
    const no = dbis.filter(d => !ok.has(d));
    const busy = no.filter(d => inGroup.has(d)), other = no.filter(d => !inGroup.has(d));
    if (no.length) return { ok: false, error: [busy.length ? 'Sudah ada di kelompok mentor FM: ' + busy.map(d => nm.get(d) + ' (kelompok ' + inGroup.get(d) + ')').join(', ') + '. Keluarkan dulu di FM (Latihan → Mentoring) lalu coba lagi.' : '', other.length ? 'FM tidak mengizinkan masuk kelompok (bukan tim utama / dipinjamkan?): ' + other.map(d => nm.get(d)).join(', ') + '.' : ''].filter(Boolean).join(' ') };
  }
  // Pemain yang sudah ada di kelompok lain: FM memindahkannya — beri tahu
  const elsewhere = (st.gruplar || []).flatMap(g => (g.oyuncular || []).filter(d => nm.has(d)).map(d => nm.get(d) + ' (kelompok ' + ((g.sira ?? 0) + 1) + ')'));

  let y = await oda('mentorluk-yaz', { islem: 'yeni', oyuncular: dbis, kirp: true }, 75000);
  if (!y.tamam) return { ok: false, error: why(y.hata) };
  let s = y.sonuc || {}, grup = s.yeniGrup ?? s.grup, via = 'yeni';
  if (!s.uygulandi && grup != null && s.gonderildi) { // kelompok terbuat tapi daftar belum masuk → isi lewat jendela Edit FM
    const k = await oda('mentorluk-yaz', { islem: 'kur', grup: Number(grup), oyuncular: dbis, beklenen: s.sonra || [] }, 75000);
    if (k.tamam && k.sonuc) { s = { ...k.sonuc, yeniGrup: grup }; via = 'kur'; }
  }
  const undo = readUndo(undoFile);
  if (grup != null && s.gonderildi !== false) {
    const after = s.uygulandi ? (s.hedef || dbis) : (s.sonra || []);
    undo.unshift({ at: new Date().toISOString(), grup: Number(grup), beklenen: after, names: list.map(x => x.name) });
    try { fs.writeFileSync(undoFile, JSON.stringify(undo.slice(0, 20), null, 1)); } catch { }
  }
  const sinir = Number.isFinite(s.sinir) ? s.sinir : null;
  return {
    ok: !!s.uygulandi && !s.neden, grup, via, sinir, elsewhere,
    applied: (s.hedef || dbis).map(d => nm.get(d) || d),
    window: !!(s.arayuz && ['pencere-acik', 'mac'].includes(s.arayuz.sebep)),
    error: s.uygulandi && !s.neden ? null : (s.arayuz && s.arayuz.sebep === 'mac' ? 'Sedang laga di FM — pasang setelah laga selesai.' : s.arayuz && s.arayuz.sebep === 'pencere-acik' ? PENCERE : why(s.neden || y.hata) + (grup != null ? ' Kelompok kosong yang terlanjur dibuat bisa dibatalkan.' : '')),
  };
}

async function batal(undoFile) {
  const undo = readUndo(undoFile); const u = undo[0];
  if (!u) return { ok: false, error: 'Tidak ada kelompok yang bisa dibatalkan.' };
  // Isi terbaru dari FM (pengguna mungkin sudah mengubahnya; Oda tidak menghapus bila berbeda)
  const st = await status([]);
  const g = (st.gruplar || []).find(x => x.sira === u.grup);
  const y = await oda('mentorluk-yaz', { islem: 'sil', grup: u.grup, beklenen: (g && g.oyuncular) || u.beklenen }, 60000);
  const s = y.sonuc || {};
  if (y.tamam && s.uygulandi && !s.neden) { undo.shift(); try { fs.writeFileSync(undoFile, JSON.stringify(undo, null, 1)); } catch { } return { ok: true, names: u.names }; }
  if (s.neden === 'grup-bulunamadi') { undo.shift(); try { fs.writeFileSync(undoFile, JSON.stringify(undo, null, 1)); } catch { } }
  return { ok: false, error: why(s.neden || y.hata) };
}

// Hapus semua kelompok yang sekarang ada di FM (dari nomor terbesar supaya urutan tidak bergeser).
async function hapusSemua() {
  const st = await status([]);
  const gs = (st.gruplar || []).map(g => ({ sira: g.sira, oyuncular: g.oyuncular || [] })).sort((a, b) => b.sira - a.sira);
  let n = 0;
  for (const g of gs) {
    const y = await oda('mentorluk-yaz', { islem: 'sil', grup: g.sira, beklenen: g.oyuncular }, 60000);
    const r = y.sonuc || {};
    if (!(y.tamam && r.uygulandi && !r.neden) && r.neden !== 'grup-bulunamadi') return { ok: false, n, error: 'Kelompok lama ' + (g.sira + 1) + ' tidak bisa dihapus: ' + why(r.neden || y.hata) };
    n++;
  }
  return { ok: true, n };
}

// Ganti SEMUA kelompok di FM dengan kelompok saran. Kelompok lama dicadangkan dulu ke backupFile → bisa dipulihkan.
// groups: [[{ name, dbi }]]
async function gantiSemua(groups, undoFile, backupFile) {
  const st = await status([]);
  const old = (st.gruplar || []).map(g => (g.oyuncular || []).filter(d => d > 0)).filter(g => g.length >= 2);
  // Jangan timpa cadangan yang ada dengan daftar kosong (mis. setelah percobaan gagal yang menyisakan kelompok kosong)
  if (old.length || !fs.existsSync(backupFile)) fs.writeFileSync(backupFile, JSON.stringify({ at: new Date().toISOString(), old }, null, 1));
  const del = await hapusSemua();
  if (!del.ok) return { ok: false, error: del.error + (del.n ? ' (' + del.n + ' kelompok lama sudah terhapus — pakai "Pulihkan kelompok lama")' : ''), removed: del.n, res: [] };
  const res = [];
  for (const [i, list] of groups.entries()) {
    let r; try { r = await pasang(list, undoFile); } catch (e) { r = { ok: false, error: e.message }; }
    res.push({ n: i + 1, ok: !!r.ok, txt: r.ok ? r.applied.join(', ') : (r.error || 'ditolak FM') });
    if (!r.ok && r.grup != null) { // kelompok kosong terlanjur dibuat → hapus lagi
      try { await oda('mentorluk-yaz', { islem: 'sil', grup: Number(r.grup), beklenen: [] }, 60000); } catch { }
    }
    if (!r.ok && (r.window || /laga|tidak menerima isian/i.test(r.error || ''))) { res.stopped = true; break; } // sebab sama untuk semua kelompok
  }
  return { ok: true, removed: del.n, res, stopped: !!res.stopped };
}

// Kembalikan kelompok sebelum "ganti semua": hapus kelompok sekarang, buat lagi kelompok lama.
async function pulihkanSemua(undoFile, backupFile) {
  let b; try { b = JSON.parse(fs.readFileSync(backupFile, 'utf8')); } catch { return { ok: false, error: 'Tidak ada cadangan kelompok lama.' }; }
  const del = await hapusSemua(); if (!del.ok) return { ok: false, error: del.error };
  let made = 0; const fail = []; const tmpUndo = backupFile + '.undo';
  for (const dbis of b.old || []) {
    const r = await pasang(dbis.map(d => ({ dbi: d, name: '#' + d })), tmpUndo);
    if (r.ok) { made++; continue; }
    fail.push(r.error);
    if (r.grup != null) { try { await oda('mentorluk-yaz', { islem: 'sil', grup: Number(r.grup), beklenen: [] }, 60000); } catch { } }
    if (r.window || /laga|tidak menerima isian/i.test(r.error || '')) break;
  }
  try { fs.unlinkSync(tmpUndo); } catch { }
  if (!fail.length) { try { fs.unlinkSync(backupFile); fs.writeFileSync(undoFile, '[]'); } catch { } }
  return { ok: !fail.length, made, total: (b.old || []).length, error: fail[0] || null };
}

module.exports = { pasang, batal, status, gantiSemua, pulihkanSemua, EN_FAZLA };
