'use strict';
// Buat Taktik Baru ala FM27: gaya taktik → formasi saat menguasai bola → formasi saat kehilangan bola → susunan & panduan pasang.
// Nama gaya, formasi & instruksi mengikuti layar "Pilih Gaya Taktik" FM27 bahasa Indonesia. Instruksi gaya Penguasaan Bola
// disalin dari layar FM; gaya lain disusun dari deskripsi gaya FM (preset FM bisa sedikit berbeda — cek setelah memilih di FM).

// Formasi saat tidak menguasai bola (nama FM) yang cocok untuk tiap formasi Asisten
const OOP_OF = {
  '4-3-3': ['4-3-3 DM Lebar', '4-2-2-2 DM Lebar', '4-1-4-1 DM'],
  '4-2-3-1': ['4-2-3-1 DM Lebar', '4-4-1-1 DM', '4-1-4-1 DM'],
  '4-4-2': ['4-4-2', '4-4-1-1', '4-1-4-1 DM'],
  '3-5-2': ['5-3-2 DM WB', '5-2-2-1 DM AM', '5-4-1'],
  '3-4-3': ['5-4-1', '5-2-3 DM Lebar', '3-4-3 DM Lebar'],
  '4-1-4-1': ['4-1-4-1 DM', '4-5-1', '4-4-1-1 DM'],
};
const FM_NAME = { '4-3-3': '4-3-3 DM Lebar', '4-2-3-1': '4-2-3-1 DM Lebar', '4-4-2': '4-4-2', '3-5-2': '3-5-2', '3-4-3': '3-4-3 DM Lebar', '4-1-4-1': '4-1-4-1 DM' };

// w = bobot atribut untuk menilai kecocokan skuad; ip/oop = instruksi tim; forms = formasi disarankan (urutan FM);
// oopPick = indeks formasi tanpa bola yang disarankan; roles = peran pengganti per peran dasar (posisi sama); press = peran tanpa bola menekan
const STYLES = [
  { id: 'possession', name: 'Penguasaan Bola', pts: ['Ambil kendali pertandingan.', 'Sabar dalam menyerang.'], tags: ['Intensitas Tinggi', 'Kompleksitas Rata-rata'],
    desc: 'Gaya yang berfokus pada mempertahankan penguasaan bola dan merebut kembali bola dengan cepat. Berusaha membangun serangan dari lini belakang dan menciptakan peluang melalui build-up sabar dengan umpan-umpan pendek.',
    plus: ['Mempertahankan penguasaan bola.', 'Bermain proaktif.'], minus: ['Membangun serangan dari lini belakang bisa berisiko.', 'Tempo serangan lebih lambat.'],
    ip: ['Operan Pendek', 'Bermain Menerobos Pressing', 'Distribusi Kiper ke CB', 'Tendangan Gawang Dekat', 'Tempo Lebih Lambat'],
    oop: ['Garis Pertahanan Lebih Tinggi', 'Pressing Tinggi', 'Pemicu Pressing Lebih Sering', 'Cegah Distribusi Bola Pendek', 'Balas Tekan Saat Transisi'],
    forms: ['4-3-3', '4-2-3-1', '3-4-3'], oopPick: 1, press: true,
    roles: { gk: 'sk', cd: 'bpd', dm: 'dlp', b2b: 'cm', w: 'iw', af: 'cf' },
    w: { Passing: 3, FirstTouch: 2, Technique: 2, Composure: 2, Decisions: 2, Vision: 1, Teamwork: 1 } },
  { id: 'gegenpress', name: 'Gegenpress', pts: ['Pressing sangat agresif.', 'Menyerang dengan kecepatan dan intensitas.'], tags: ['Intensitas Sangat Tinggi', 'Kompleksitas Rata-rata'],
    desc: 'Merebut bola secepat mungkin setelah kehilangan, lalu langsung menyerang lawan yang belum tertata. Menuntut stamina, kerja keras, dan keberanian tinggi.',
    plus: ['Merebut bola di area berbahaya.', 'Serangan cepat saat lawan belum siap.'], minus: ['Sangat menguras kebugaran.', 'Ruang di belakang garis pertahanan bisa dimanfaatkan.'],
    ip: ['Operan Lebih Langsung', 'Tempo Lebih Cepat', 'Transisi Menyerang: Langsung Menyerang', 'Bermain Menerobos Pressing'],
    oop: ['Garis Tekanan Tinggi', 'Garis Pertahanan Lebih Tinggi', 'Pemicu Pressing Jauh Lebih Sering', 'Balas Tekan Saat Transisi', 'Tekel: Lebih Keras'],
    forms: ['4-3-3', '4-2-3-1', '4-4-2'], oopPick: 0, press: true,
    roles: { dm: 'bwm', af: 'pf', cm: 'b2b' },
    w: { WorkRate: 3, Stamina: 3, Aggression: 2, Teamwork: 2, Acceleration: 1, Anticipation: 1, Bravery: 1 } },
  { id: 'tiki', name: 'Tiki-Taka', pts: ['Mendominasi penguasaan bola.', 'Kombinasi operan yang rumit.'], tags: ['Intensitas Tinggi', 'Kompleksitas Tinggi'],
    desc: 'Operan sangat pendek dan pergerakan terus-menerus untuk menguasai bola dan membongkar pertahanan lawan perlahan.',
    plus: ['Lawan lelah mengejar bola.', 'Jarang kehilangan bola.'], minus: ['Butuh pemain sangat teknis.', 'Sulit membongkar blok rendah.'],
    ip: ['Operan Jauh Lebih Pendek', 'Tempo Lebih Lambat', 'Kesabaran: Bangun Serangan', 'Bermain Menerobos Pressing', 'Distribusi Kiper ke CB', 'Tendangan Gawang Dekat'],
    oop: ['Garis Tekanan Tinggi', 'Pressing Tinggi', 'Balas Tekan Saat Transisi', 'Garis Pertahanan Lebih Tinggi'],
    forms: ['4-3-3', '4-1-4-1', '4-2-3-1'], oopPick: 0, press: true,
    roles: { gk: 'sk', cd: 'bpd', dm: 'dlp', b2b: 'cm', w: 'iw', af: 'f9', fb: 'ifb' },
    w: { Passing: 3, FirstTouch: 3, Technique: 2, Composure: 2, Vision: 2, Decisions: 1, OffTheBall: 1 } },
  { id: 'tikivert', name: 'Tiki-Taka Vertikal', pts: ['Kontrol penguasaan.', 'Bentuk serangan sempit.'], tags: ['Intensitas Tinggi', 'Kompleksitas Tinggi'],
    desc: 'Tetap menguasai bola dengan operan pendek, tetapi lebih cepat mengalirkan bola ke depan melalui tengah dengan bentuk yang sempit.',
    plus: ['Kombinasi cepat di tengah.', 'Banyak pemain di area kotak penalti.'], minus: ['Sayap cenderung kosong.', 'Rentan serangan balik lewat sayap.'],
    ip: ['Operan Pendek', 'Lebar Serangan: Sempit', 'Progres Melalui: Tengah', 'Tempo Lebih Cepat'],
    oop: ['Pressing Tinggi', 'Balas Tekan Saat Transisi', 'Garis Pertahanan Lebih Tinggi'],
    forms: ['4-2-3-1', '4-3-3', '3-5-2'], oopPick: 0, press: true,
    roles: { dm: 'dlp', w: 'if', af: 'af', b2b: 'mez' },
    w: { Passing: 2, FirstTouch: 2, Technique: 2, OffTheBall: 2, Vision: 2, Acceleration: 1, Dribbling: 1 } },
  { id: 'sayap', name: 'Permainan Sayap', pts: ['Memadati area sayap.', 'Mengumpan silang ke kotak penalti.'], tags: ['Intensitas Rata-rata', 'Kompleksitas Rendah'],
    desc: 'Melebarkan permainan dan mengirim banyak umpan silang ke kotak penalti untuk penyerang yang kuat di udara.',
    plus: ['Memanfaatkan pemain sayap cepat.', 'Banyak peluang dari umpan silang.'], minus: ['Butuh penyerang kuat di udara.', 'Mudah ditebak bila lawan rapat.'],
    ip: ['Lebar Serangan: Lebar', 'Progres Melalui: Sayap', 'Umpan Silang Lebih Sering', 'Dribel Lebih Sering'],
    oop: ['Blok Sedang', 'Cegah Umpan Silang', 'Garis Pertahanan Standar'],
    forms: ['4-4-2', '4-3-3', '4-2-3-1'], oopPick: 0, press: false,
    roles: { wm: 'wm', w: 'w', af: 'tm', fb: 'wb' },
    w: { Crossing: 3, Dribbling: 2, Pace: 2, Acceleration: 2, Heading: 2, JumpingReach: 1, Stamina: 1 } },
  { id: 'langsung', name: 'Permainan Langsung', pts: ['Membawa bola ke depan dengan cepat.', 'Melewati tekanan lawan.'], tags: ['Intensitas Rata-rata', 'Kompleksitas Rendah'],
    desc: 'Bola dikirim cepat ke depan, melewati lini tengah, untuk penyerang yang kuat dan cepat.',
    plus: ['Melewati pressing lawan.', 'Sederhana untuk dipahami pemain.'], minus: ['Penguasaan bola rendah.', 'Banyak bola hilang.'],
    ip: ['Operan Lebih Langsung', 'Tempo Lebih Cepat', 'Bermain Melewati Pressing', 'Tendangan Gawang Jauh', 'Distribusi Kiper: Jauh'],
    oop: ['Blok Sedang', 'Garis Pertahanan Standar', 'Balas Tekan Saat Transisi'],
    forms: ['4-4-2', '3-5-2', '4-2-3-1'], oopPick: 0, press: false,
    roles: { af: 'tm', cm: 'b2b' },
    w: { Pace: 2, Acceleration: 2, Strength: 2, Heading: 2, JumpingReach: 1, OffTheBall: 2, Finishing: 1 } },
  { id: 'balikmengalir', name: 'Serangan Balasan Mengalir', pts: ['Menyerap tekanan.', 'Serangan balasan yang mengalir dan ekspresif.'], tags: ['Intensitas Rata-rata', 'Kompleksitas Rata-rata'],
    desc: 'Bertahan rapat lalu menyerang balik dengan kombinasi cepat dan kebebasan kreatif saat lawan terbuka.',
    plus: ['Efektif melawan tim yang menguasai bola.', 'Memanfaatkan pemain cepat dan kreatif.'], minus: ['Penguasaan bola rendah.', 'Bergantung pada transisi.'],
    ip: ['Transisi Menyerang: Serangan Balik', 'Operan Lebih Langsung', 'Dribel Lebih Sering', 'Kebebasan Kreatif: Lebih Ekspresif'],
    oop: ['Blok Rendah', 'Garis Pertahanan Lebih Rendah', 'Transisi Bertahan: Kembali ke Formasi'],
    forms: ['4-2-3-1', '4-4-2', '4-1-4-1'], oopPick: 1, press: false,
    roles: { af: 'af', w: 'if', am: 'am' },
    w: { Pace: 3, Acceleration: 3, Dribbling: 2, OffTheBall: 2, Flair: 1, Positioning: 1, Finishing: 1 } },
  { id: 'baliklangsung', name: 'Serangan Balasan Langsung', pts: ['Menyerap tekanan.', 'Serangan balasan langsung dan terstruktur.'], tags: ['Intensitas Rendah', 'Kompleksitas Rendah'],
    desc: 'Bertahan dalam dan terstruktur, lalu bola langsung dikirim ke depan begitu direbut.',
    plus: ['Pertahanan rapat.', 'Serangan balik cepat dan sederhana.'], minus: ['Penguasaan bola sangat rendah.', 'Tekanan lawan terus-menerus.'],
    ip: ['Transisi Menyerang: Serangan Balik', 'Operan Lebih Langsung', 'Tempo Lebih Cepat', 'Bermain Melewati Pressing'],
    oop: ['Blok Rendah', 'Garis Pertahanan Lebih Rendah', 'Transisi Bertahan: Kembali ke Formasi'],
    forms: ['4-4-2', '3-5-2', '4-1-4-1'], oopPick: 0, press: false,
    roles: { af: 'tm', cm: 'b2b', dm: 'dm' },
    w: { Pace: 2, Acceleration: 2, Strength: 2, Positioning: 2, Marking: 1, OffTheBall: 1, Finishing: 1 } },
  { id: 'catenaccio', name: 'Catenaccio', pts: ['Menetralisir serangan lawan.', 'Bertahan dengan 3 bek tengah.'], tags: ['Intensitas Rendah', 'Kompleksitas Rata-rata'],
    desc: 'Pertahanan berlapis dengan tiga bek tengah, menutup ruang di depan gawang lalu menyerang balik.',
    plus: ['Sangat sulit ditembus.', 'Cocok untuk melindungi keunggulan.'], minus: ['Sedikit peluang tercipta.', 'Butuh bek tengah yang kuat.'],
    ip: ['Transisi Menyerang: Serangan Balik', 'Operan Lebih Langsung', 'Tempo Standar'],
    oop: ['Blok Rendah', 'Garis Pertahanan Lebih Rendah', 'Transisi Bertahan: Kembali ke Formasi', 'Tekel: Tetap Berdiri'],
    forms: ['3-5-2', '3-4-3', '4-1-4-1'], oopPick: 0, press: false,
    roles: { cd: 'cd', wb: 'wb', dlp: 'dlp' },
    w: { Marking: 3, Positioning: 3, Tackling: 2, Concentration: 2, Heading: 1, Strength: 1, Composure: 1 } },
  { id: 'parkirbus', name: 'Parkir Bus', pts: ['Menetralisir serangan lawan.', 'Bentuk pertahanan yang dalam dan terstruktur.'], tags: ['Intensitas Rendah', 'Kompleksitas Rendah'],
    desc: 'Semua pemain bertahan dalam di depan gawang sendiri. Untuk mengamankan hasil melawan tim yang jauh lebih kuat.',
    plus: ['Kebobolan sangat sedikit.', 'Melindungi keunggulan tipis.'], minus: ['Hampir tidak ada serangan.', 'Lawan menguasai bola terus.'],
    ip: ['Operan Lebih Langsung', 'Mengulur Waktu Lebih Sering', 'Bermain Melewati Pressing'],
    oop: ['Blok Rendah', 'Garis Pertahanan Jauh Lebih Rendah', 'Transisi Bertahan: Kembali ke Formasi', 'Cegah Umpan Silang'],
    forms: ['4-1-4-1', '3-5-2', '4-4-2'], oopPick: 0, press: false,
    roles: { dm: 'dm', b2b: 'cm', af: 'tm' },
    w: { Positioning: 3, Marking: 2, Concentration: 2, Strength: 2, Tackling: 2, Teamwork: 1, Bravery: 1 } },
  { id: 'nol', name: 'Mulai dari Nol', pts: ['Buat gaya taktikmu sendiri.'], tags: ['Bebas'],
    desc: 'Tanpa preset gaya: semua instruksi tim diatur sendiri. Asisten tetap menyarankan formasi dan peran dari skuad Anda.',
    plus: ['Kendali penuh atas setiap instruksi.'], minus: ['Semua instruksi harus diatur manual.'],
    ip: [], oop: [], forms: ['4-3-3', '4-2-3-1', '4-4-2', '3-5-2', '3-4-3', '4-1-4-1'], oopPick: 0, press: false, roles: {}, w: {} },
];

// Peran tanpa bola (FM27) per posisi, gaya menekan vs menahan
const OOP_ROLE = { GK: ['SK (Kiper Penyapu)', 'GK (Kiper)'], DC: ['CB menekan', 'CB menahan'], FB: ['FB menekan', 'FB menahan'], WB: ['WB menekan', 'WB menahan'],
  DM: ['DM menekan', 'DM penjaga/penyaring'], MC: ['CM menekan', 'CM penyaring'], WM: ['WM melacak', 'WM melacak'], AMC: ['AM melacak', 'AM melacak'], W: ['W/WMF menekan', 'W melacak'], ST: ['CF menekan', 'CF penghubung'] };

// Kecocokan gaya dengan skuad: rata-rata atribut berbobot 16 pemain senior terbaik, dinormalkan 0–100
function fit(players) {
  const top = players.filter(p => !p.teamType && p.attrs).sort((a, b) => b.ca - a.ca).slice(0, 16);
  return STYLES.map(s => {
    const ks = Object.entries(s.w); if (!ks.length || !top.length) return { id: s.id, score: null };
    const tot = ks.reduce((t, [, w]) => t + w, 0);
    const v = top.reduce((t, p) => t + ks.reduce((u, [k, w]) => u + (p.attrs[k] || 10) * w, 0) / tot, 0) / top.length;
    return { id: s.id, score: Math.round((v - 5) / 15 * 100) };
  });
}

function slotsFor(E, style, formation) {
  const base = E.FORMATIONS[formation] || E.FORMATIONS['4-3-3'];
  return base.map(s => { const alt = style.roles[s[1]]; const r = alt && E.ROLES.find(x => x.id === alt); return r && E.ROLES.find(x => x.id === s[1]).pos === r.pos ? [s[0], alt, s[2], s[3]] : s; });
}

module.exports = { STYLES, OOP_OF, FM_NAME, OOP_ROLE, fit, slotsFor };
