'use strict';
// Latihan ala Teknik Oda: pasang jadwal sesi harian Asisten ke FM lewat plugin Oda (seans-oku / seans-yaz).
// Oda menolak perubahan bila sesi di FM sudah berbeda dari yang dibaca (simdikiTur), dan melaporkan hasil tiap slot.
const { oda } = require('./pushlatih');

// Nama sesi (FM bahasa Indonesia / nama di Asisten) → kode sesi FM27 (dikumpulkan dari jadwal FM lewat Oda)
const CODE = {
  'Gaya Operan': 0, 'Membangun Serangan': 1, 'Menciptakan Peluang': 2, 'Bentuk Saat Menguasai Bola': 3, 'Garis Tekanan': 4,
  'Intensitas Pressing': 5, 'Jebakan Pressing': 6, 'Bentuk Saat Tidak Menguasai Bola': 7,
  'Menghindari Pressing': 100, 'Aliran Bola': 101, 'Sepertiga Akhir': 102, 'Blok Bertahan': 103, 'Posisi Bertahan': 104,
  'Intensitas Bertahan': 105, 'Sepak Pojok': 106, 'Tendangan Bebas': 107, 'Penalti': 108,
  'Pengembangan Individu': 200, 'Istirahat': 300, 'Pemulihan': 301, 'Pengondisian Fisik Ringan': 302,
  // tanpa padanan persis di FM27
  'Pengondisian Fisik': 302, 'Olah Bola Menyerang': 102,
};
const SKIP_NAMES = new Set(['Pertandingan', 'Perjalanan']);
const NAME_OF = {}; for (const [n, c] of Object.entries(CODE)) if (!(c in NAME_OF)) NAME_OF[c] = n;

const pad = n => String(n).padStart(2, '0');
const iso = d => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
const fmDate = s => { const d = new Date(s + 'T00:00:00Z'); const doy = Math.round((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1; return (d.getUTCFullYear() << 17) | (doy << 8); };
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Baca jadwal FM untuk daftar Senin (yyyy-mm-dd), per 5 minggu
async function readWeeks(mondays) {
  const out = {};
  for (let i = 0; i < mondays.length; i += 5) {
    const part = mondays.slice(i, i + 5);
    const r = await oda('seans-oku', { haftalar: part.map(fmDate) }, 30000);
    if (!r.tamam) throw new Error(r.hata || 'Jadwal latihan FM tidak terbaca');
    for (const h of r.haftalar || []) { const y = h.tarih >>> 17, doy = (h.tarih >>> 8) & 511; out[iso(new Date(Date.UTC(y, 0, doy)))] = h; }
  }
  return out;
}

// weeks: [{ start, days: [{ date, sessions:[{name}], match }] }] dari lib/latihan.build
function diffPlan(weeks, fm) {
  const changes = [], rows = []; let prevMatch = false;
  for (const w of weeks) {
    const h = fm[w.start];
    if (!h) { rows.push({ week: w.start, status: 'tidak terbaca' }); continue; }
    if (!h.duzenlenebilir) { rows.push({ week: w.start, status: 'dikunci FM', program: h.program }); continue; }
    let n = 0;
    w.days.forEach((d, i) => {
      const after = i ? !!w.days[i - 1].match : prevMatch; // FM mengunci sesi sehari setelah laga (pemulihan) → "mac-ertesi"
      const g = (h.gunler || []).find(x => x.gun === DAYS[i]); if (!g || g.gecti || d.match || after) return;
      const fmS = g.seanslar || [];
      if (fmS.some(s => s.kategori >= 4)) return; // laga / perjalanan / acara lain: biarkan
      (d.sessions || []).forEach((s, slot) => {
        if (SKIP_NAMES.has(s.name)) return; const want = CODE[s.name]; if (want == null) return;
        const cur = fmS.find(x => x.sira === slot); if (!cur || cur.tur === want) return;
        changes.push({ gun: d.date, sira: slot, simdikiTur: cur.tur, yeniTur: want }); n++;
        rows.push({ week: w.start, date: d.date, slot, from: cur.ad, to: NAME_OF[want] });
      });
    });
    prevMatch = !!(w.days[w.days.length - 1] || {}).match;
    rows.push({ week: w.start, status: n ? n + ' sesi diubah' : 'sudah sesuai', program: h.program, summary: true });
  }
  return { changes, rows };
}

// Kode penolakan Teknik Oda/FM → penjelasan. "yardimci-yonetiyor" = di FM, tanggung jawab latihan tim dipegang Asisten Manajer
// (GeneralTrainingHumanControlled = false): FM menolak SEMUA perubahan jadwal, Teknik Oda sengaja tidak mengambil alih.
const WHY = {
  'yardimci-yonetiyor': 'Di FM, jadwal latihan tim dipegang Asisten Manajer, jadi FM menolak semua perubahan. Di FM buka Staf → Tanggung Jawab → Latihan, set "Latihan Umum" (General Training) ke Anda (Manajer), lalu coba lagi.',
  'kontrol-sorusu': 'FM bertanya apakah Anda mau mengambil alih kendali latihan. Teknik Oda tidak menjawab pertanyaan itu demi keamanan. Ambil alih latihan di FM (Staf → Tanggung Jawab → Latihan), lalu coba lagi.',
  'mac-ertesi': 'Sehari setelah laga FM mengunci sesi untuk pemulihan.',
  'mac-basladi': 'Sedang di dalam laga. Coba lagi setelah laga selesai.',
  'en-fazla': 'Terlalu banyak perubahan dalam satu permintaan.',
  'fm-izin-vermiyor': 'FM tidak mengizinkan perubahan ini (cek Staf → Tanggung Jawab → Latihan).',
  'izin-okunamadi': 'Hak mengatur latihan di FM tidak terbaca. Muat ulang save atau buka layar Latihan di FM sekali, lalu coba lagi.',
};
const why = h => WHY[h] || h || 'gagal';

// Uji kering (tidak menulis apa pun): apakah FM menerima perubahan jadwal sama sekali? null = boleh, selain itu alasan penolakan.
async function check(change) {
  let r; try { r = await oda('seans-yaz', { degisiklikler: [change], kuru: true }, 60000); } catch (e) { return e.message; }
  return r.tamam ? null : why(r.hata);
}

async function apply(changes, dry) {
  // Teknik Oda: paling banyak 4 perubahan sesi per permintaan (AntrenmanSeansKural.EnFazlaSeansDegisiklik) — lebih = "en-fazla"
  const res = [], N = 4; let stop = null;
  for (let i = 0; i < changes.length; i += N) {
    let r; try { r = await oda('seans-yaz', { degisiklikler: changes.slice(i, i + N), kuru: !!dry }, 60000); } catch (e) { r = { tamam: false, hata: e.message }; }
    if (!r.tamam) { if (!res.length) throw new Error(why(r.hata)); stop = why(r.hata) + ' (berhenti setelah ' + i + ' dari ' + changes.length + ' perubahan)'; break; }
    res.push(...(r.sonuclar || []));
  }
  return { stop, sent: changes.length, applied: res.filter(x => x.uygulandi).length, failed: res.filter(x => !x.uygulandi).map(x => ({ gun: x.gun, sira: x.sira, neden: x.neden || x.fmNedeni })).slice(0, 20), undo: res.filter(x => x.uygulandi && x.geri).map(x => x.geri) };
}

module.exports = { readWeeks, diffPlan, apply, check, CODE, WHY };
