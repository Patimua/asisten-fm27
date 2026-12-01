'use strict';
// Trait pemain (Player Preferred Moves) FM27: bitmask 64-bit di person+0xC0.
// Susunan bit dari Cheat Table FM26 (tdg6661), sama dengan yang dipakai fitur Legenda.
// [bit, nama FM, nama Indonesia]
const LIST = [
  [0, 'Runs With Ball Down Left', 'Menggiring bola di sisi kiri'],
  [1, 'Runs With Ball Down Right', 'Menggiring bola di sisi kanan'],
  [2, 'Runs With Ball Through Centre', 'Menggiring bola lewat tengah'],
  [3, 'Gets Into Opposition Area', 'Masuk ke kotak penalti lawan'],
  [4, 'Moves Into Channels', 'Bergerak ke celah antarbek'],
  [5, 'Gets Forward Whenever Possible', 'Selalu maju bila ada kesempatan'],
  [6, 'Plays Short Simple Passes', 'Umpan pendek sederhana'],
  [7, 'Tries Killer Balls Often', 'Sering mencoba umpan terobosan'],
  [8, 'Shoots From Distance', 'Menembak dari jarak jauh'],
  [9, 'Shoots With Power', 'Menembak keras'],
  [10, 'Places Shots', 'Menempatkan tembakan'],
  [11, 'Curls Ball', 'Memberi efek melengkung'],
  [12, 'Likes To Round Keeper', 'Suka melewati kiper'],
  [13, 'Likes To Try To Beat Offside Trap', 'Mencoba lolos dari jebakan offside'],
  [14, 'Uses Outside Of Foot', 'Memakai kaki bagian luar'],
  [15, 'Marks Opponent Tightly', 'Menjaga lawan dengan ketat'],
  [16, 'Winds Up Opponents', 'Memancing emosi lawan'],
  [17, 'Argues With Officials', 'Suka protes ke wasit'],
  [18, 'Plays With Back To Goal', 'Bermain membelakangi gawang'],
  [19, 'Comes Deep To Get Ball', 'Turun menjemput bola'],
  [20, 'Plays One-Twos', 'Main satu-dua'],
  [21, 'Likes To Lob Keeper', 'Suka mencungkil kiper'],
  [22, 'Dictates Tempo', 'Mengatur tempo'],
  [23, 'Attempts Overhead Kicks', 'Mencoba tendangan salto'],
  [24, 'Looks For Pass Rather Than Attempting To Score', 'Memilih mengumpan daripada menembak'],
  [25, 'Plays No Through Balls', 'Tidak memberi umpan terobosan'],
  [26, 'Stops Play', 'Memperlambat permainan'],
  [27, 'Knocks Ball Past Opponent', 'Menyodok bola melewati lawan'],
  [28, 'Moves Ball To Right Foot Before Dribble Attempt', 'Memindah bola ke kaki kanan sebelum menggiring'],
  [29, 'Moves Ball To Left Foot Before Dribble Attempt', 'Memindah bola ke kaki kiri sebelum menggiring'],
  [30, 'Dwells On Ball', 'Terlalu lama memegang bola'],
  [31, 'Arrives Late In Opponents\' Area', 'Datang terlambat ke kotak lawan'],
  [32, 'Tries To Play Way Out Of Trouble', 'Mencoba lolos dari tekanan dengan bermain'],
  [33, 'Stays Back At All Times', 'Selalu bertahan di belakang'],
  [34, 'Avoids Using Weaker Foot', 'Menghindari kaki lemah'],
  [35, 'Tries Tricks', 'Mencoba trik'],
  [36, 'Tries Long Range Free Kicks', 'Mencoba tendangan bebas jarak jauh'],
  [37, 'Dives Into Tackles', 'Menjatuhkan diri saat merebut bola'],
  [38, 'Does Not Dive Into Tackles', 'Tidak menjatuhkan diri saat merebut bola'],
  [39, 'Cuts Inside From Both Wings', 'Memotong ke dalam dari kedua sayap'],
  [40, 'Hugs Line', 'Menempel garis samping'],
  [41, 'Gets Crowd Going', 'Membakar semangat penonton'],
  [42, 'Tries First Time Shots', 'Menembak langsung tanpa kontrol'],
  [43, 'Tries Long Range Passes', 'Mencoba umpan jarak jauh'],
  [44, 'Likes Ball Played Into Feet', 'Suka diberi bola ke kaki'],
  [45, 'Hits Free Kicks With Power', 'Tendangan bebas keras'],
  [46, 'Likes To Beat Man Repeatedly', 'Suka melewati lawan berulang kali'],
  [47, 'Likes To Switch Ball To Other Flank', 'Suka memindah bola ke sisi lain'],
  [50, 'Possesses Long Flat Throw', 'Punya lemparan jauh dan datar'],
  [51, 'Runs With Ball Often', 'Sering menggiring bola'],
  [52, 'Runs With Ball Rarely', 'Jarang menggiring bola'],
  [54, 'Does Not Move Into Channels', 'Tidak bergerak ke celah'],
  [55, 'Uses Long Throw To Start Counter Attacks', 'Lemparan jauh untuk serangan balik'],
  [56, 'Refrains From Taking Long Shots', 'Menahan diri dari tembakan jauh'],
  [57, 'Cuts Inside From Left Wing', 'Memotong ke dalam dari sayap kiri'],
  [58, 'Cuts Inside From Right Wing', 'Memotong ke dalam dari sayap kanan'],
  [59, 'Crosses Early', 'Mengirim umpan silang lebih awal'],
  [60, 'Brings Ball Out Of Defence', 'Membawa bola keluar dari pertahanan'],
  [63, 'Plays Ball With Feet', 'Mengalirkan bola dengan kaki (kiper)'],
];
const BY_BIT = new Map(LIST.map(x => [x[0], x]));
// Trait buruk: dibuang saat Push Trait (diganti trait yang berguna)
const BAD = new Set([16, 17, 30, 34, 37]); // memancing emosi, protes wasit, kelamaan pegang bola, hindari kaki lemah, menjatuhkan diri

// Paket trait yang cocok per posisi terbaik (kode E.bestPosition) — berguna di match engine, tidak saling bertentangan
function pack(pos, foot) {
  const kiri = /kiri|left|links/i.test(foot || ''), kanan = /kanan|right|rechts/i.test(foot || '');
  switch (pos) {
    case 'GK': return [63, 55, 38];
    case 'DC': return [15, 38, 60, 47];
    case 'FB': return [5, 59, 38, 15];
    case 'WB': return [5, 59, 51, 40];
    case 'DM': return [22, 47, 38, 15];
    case 'MC': return [22, 7, 43, 20];
    case 'WM': return [40, 59, 51, 46];
    case 'AMC': return [7, 20, 3, 11];
    case 'W': return [kiri ? 58 : kanan ? 57 : 39, 46, 51, 7, 11]; // kaki kiri di sayap kanan → potong ke dalam dari kanan
    case 'ST': return [3, 13, 10, 4, 21];
    default: return [3, 7];
  }
}
// Batas jumlah trait agar tidak berlebihan (FM biasanya ≤ 5–6)
const MAX = 6;

function decode(v) { const b = BigInt(v); const out = []; for (const [bit] of LIST) if ((b >> BigInt(bit)) & 1n) out.push(bit); return out; }
function names(bits, lang = 'id') { return bits.map(b => (BY_BIT.get(b) || [b, 'bit ' + b, 'bit ' + b])[lang === 'id' ? 2 : 1]); }

// Hitung bitmask baru: buang trait buruk & yang bertentangan, tambah paket posisi, batasi jumlah
function pushMask(cur, pos, foot) {
  let bits = decode(cur).filter(b => !BAD.has(b));
  const add = pack(pos, foot);
  const conflict = { 51: 52, 52: 51, 37: 38, 38: 37, 4: 54, 54: 4, 7: 25, 25: 7, 8: 56, 56: 8, 57: 58, 58: 57, 39: 57 };
  for (const a of add) { if (bits.includes(a)) continue; bits = bits.filter(b => conflict[a] !== b && conflict[b] !== a); bits.push(a); }
  const keepFirst = add.filter(b => bits.includes(b));
  const rest = bits.filter(b => !keepFirst.includes(b));
  bits = [...keepFirst, ...rest].slice(0, MAX);
  let m = 0n; for (const b of bits) m |= 1n << BigInt(b);
  return { mask: m, bits, added: add.filter(b => !decode(cur).includes(b) && bits.includes(b)), removed: decode(cur).filter(b => !bits.includes(b)) };
}

module.exports = { LIST, decode, names, pack, pushMask, BAD };
