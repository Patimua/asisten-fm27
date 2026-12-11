'use strict';
// Asisten FM27 — server lokal tanpa dependensi (Node 18+).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');
const E = require('./lib/engine');
const GD = require('./lib/guide');
const LT = require('./lib/latihan');
const PR = require('./lib/program');
const MD = require('./lib/mode');
const PJ = require('./lib/proyeksi');
const PK = require('./lib/perkembangan');
const PT = require('./lib/pahamtaktik');
const PL = require('./lib/pushlatih');
const LO = require('./lib/latihanoda');
const TO = require('./lib/taktikoda');
const GY = require('./lib/gaya');
const SB = require('./lib/bayangan');
const RC = require('./lib/rca');
// Template pemain (data/template/*.json) + preset bawaan
const TPL_DIR = () => path.join(DATA_DIR, 'template');
const TPL_ALL20 = () => { const a = {}; for (const g of ['technical', 'mental', 'physical', 'goalkeeping', 'hidden']) for (const k of E.GROUPS[g]) a[k] = 20; a.InjuryProneness = 1; a.Dirtiness = 1; return a; };
const TPL_BUILTIN = { 'perfect-20': () => ({ name: 'Perfect 20', builtin: true, ca: 200, pa: 200, attrs: TPL_ALL20(), feet: [20, 20], pers: [20, 20, 20, 20, 20, 20, 20, 1], traits: null, pos: null, info: '49 atribut 20 · CA/PA 200 · kepribadian teladan · tersembunyi terbaik' }) };
const tplFile = id => path.join(TPL_DIR(), String(id).replace(/[^a-z0-9-]/gi, '') + '.json');
// Template bawaan per posisi: atribut kunci posisi (bobot E.POSITIONS) tinggi, sisanya wajar; kiper memakai atribut kiper
const TPL_POS = { 'pos-gk': ['GK', 'Kiper Elite'], 'pos-dc': ['DC', 'Bek Tengah Tembok'], 'pos-fb': ['FB', 'Bek Sayap Modern'], 'pos-dm': ['DM', 'Gelandang Jangkar'], 'pos-mc': ['MC', 'Gelandang Pengatur'], 'pos-amc': ['AMC', 'Playmaker Kreatif'], 'pos-w': ['W', 'Winger Lincah'], 'pos-st': ['ST', 'Penyerang Klinis'] };
for (const [id, [pos, name]] of Object.entries(TPL_POS)) TPL_BUILTIN[id] = () => {
  const w = E.POSITIONS[pos].w, a = {}; const gk = pos === 'GK';
  for (const g of ['technical', 'mental', 'physical', 'goalkeeping']) for (const k of E.GROUPS[g]) a[k] = g === 'goalkeeping' ? (gk ? 14 : 1) : (gk && g === 'technical' ? 8 : 12);
  for (const [k, v] of Object.entries(w)) a[k] = v >= 4 ? 20 : v >= 3 ? 19 : v >= 2 ? 17 : 16;
  Object.assign(a, { Consistency: 18, ImportantMatches: 18, Versatility: 14, InjuryProneness: 3, Dirtiness: 4, Determination: 18, NaturalFitness: 17 });
  const ca = Math.min(200, Math.max(120, RC.rca(E, a, pos) || 170)); return { name, builtin: true, ca, pa: Math.max(ca, 190), attrs: a, feet: null, pers: [18, 18, 15, 16, 18, 16, 16, 3], traits: null, pos: null, posLabel: E.POSITIONS[pos].label, info: E.POSITIONS[pos].label + ' · atribut kunci 17–20 · kepribadian profesional · matikan CA/PA agar diskalakan ke pemain' };
};
function tplGet(id) { if (TPL_BUILTIN[id]) return TPL_BUILTIN[id](); return readJSON(tplFile(id), null); }
function tplList() {
  let files = []; try { files = fs.readdirSync(TPL_DIR()).filter(f => f.endsWith('.json')); } catch { }
  const own = files.map(f => { const t = readJSON(path.join(TPL_DIR(), f), null); return t && { id: f.slice(0, -5), name: t.name, ca: t.ca, pa: t.pa, from: t.from || null, at: t.at || null, pos: t.posLabel || null, traits: t.traits && t.traits !== '0' ? 1 : 0 }; }).filter(Boolean);
  return [...Object.keys(TPL_BUILTIN).map(id => { const t = TPL_BUILTIN[id](); return { id, name: t.name, ca: t.ca, pa: t.pa, builtin: true, info: t.info, pos: t.posLabel || null }; }), ...own.sort((a, b) => String(b.at).localeCompare(String(a.at)))];
}
let PR_BUSY = false; const PR_SENT = new Map(); // pengaman: satu minggu per kirim, tidak kirim ulang minggu yang sama < 3 menit
const KT = require('./lib/kantor');
const ID = require('./lib/individu');
const MT = require('./lib/mentor');
const MP = require('./lib/mentorpasang');

const PORT = Number(process.argv[2] || process.env.ASISTEN_PORT || 2728);
const HOME = process.env.USERPROFILE || process.env.HOME || '';
const LOCAL = process.env.LOCALAPPDATA || path.join(HOME, 'AppData', 'Local');
const APPDATA = process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming');
// Data (riwayat cheat, daftar pantau, pengaturan, youth intake) disimpan di folder aplikasi sendiri
// supaya ikut terbawa saat Windows diinstal ulang / folder dipindah.
const DATA_DIR = path.join(__dirname, 'data');
const OLD_DATA = path.join(APPDATA, 'AsistenFM27');
if (!fs.existsSync(DATA_DIR) && fs.existsSync(OLD_DATA)) { try { fs.cpSync(OLD_DATA, DATA_DIR, { recursive: true }); console.log('[data] dipindah dari AppData ke folder aplikasi'); } catch (e) { console.error('[data] gagal menyalin data lama:', e.message); } }
fs.mkdirSync(DATA_DIR, { recursive: true });
// Catatan error ke berkas + server tidak ikut mati bila ada error tak terduga
const LOG_FILE = path.join(DATA_DIR, 'asisten.log');
function logLine(kind, msg) { try { if (fs.existsSync(LOG_FILE) && fs.statSync(LOG_FILE).size > 2e6) fs.renameSync(LOG_FILE, LOG_FILE + '.lama'); fs.appendFileSync(LOG_FILE, `[${new Date().toISOString()}] ${kind} ${msg}\n`); } catch { } }
process.on('uncaughtException', e => logLine('ERROR', e && e.stack || e));
process.on('unhandledRejection', e => logLine('REJECT', e && e.stack || e));
process.on('exit', c => logLine('EXIT', 'kode ' + c));
logLine('START', `pid ${process.pid} port ${process.argv[2] || 2728}`);
const CFG_FILE = path.join(DATA_DIR, 'pengaturan.json');
// Data per karier (target transfer, daftar pantau, centang latihan, youth intake) di data/karier/<karier>.
// Kunci karier = folder karier Teknik Oda yang sedang aktif (manajer-klub-game); berganti save = berganti folder.
const KARIER_DIR = path.join(DATA_DIR, 'karier');
function careerKey() {
  try { const src = LT.findSrc(LOCAL, myClub()); if (src) return path.basename(src.dir); } catch { }
  const m = DB.meta || {};
  return (String(m.manager || 'umum') + '-' + String(myClub() || '')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'umum';
}
function cfile(name) {
  const d = path.join(KARIER_DIR, careerKey()); fs.mkdirSync(d, { recursive: true });
  const f = path.join(d, name), old = path.join(DATA_DIR, name);
  if (!fs.existsSync(f) && fs.existsSync(old)) { try { fs.renameSync(old, f); logLine('INFO', 'data ' + name + ' dipindah ke karier ' + path.basename(d)); } catch { } }
  return f;
}
const SHORT_FILE = () => cfile('daftar-pantau.json');
const LT_FILE = () => cfile('latihan.json');
const LT_METODE = path.join(DATA_DIR, 'latihan-metode.json');
const ltMetode = () => { try { return JSON.parse(fs.readFileSync(LT_METODE, 'utf8')).metode === 'klasik' ? 'klasik' : 'optimal'; } catch { return 'optimal'; } };
const TF_FILE = () => cfile('target-transfer.json');

const DEFAULTS = {
  dumpPath: path.join(LOCAL, 'TeknikOda', 'okuma', 'dump.json'),
  readerExe: path.join(LOCAL, 'Programs', 'Teknik Oda', 'TeknikOda.exe'),
  genieDir: 'C:\\FM Genie Scout 26g',
  ctPath: '', // tidak dipakai fitur mana pun lagi (dulu: referensi struktur dari cheat table tdg6661)
  cePath: 'C:\\Program Files\\Cheat Engine\\cheatengine-x86_64.exe',
  club: '',
};
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
let cfg = { ...DEFAULTS, ...readJSON(CFG_FILE, {}) };
const saveCfg = () => fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2));

// ---------------- Data ----------------
let DB = { meta: null, players: [], staff: [], byId: new Map(), staffById: new Map(), mtime: 0, loadedAt: null, error: null, clubs: [] };
// Tanggal game langsung dari memori FM (dibaca Asisten sendiri). Di FM 27.2 tanggal dari Teknik Oda v1.1.1 bisa macet
// (offset belum disesuaikan) → bila tanggal Asisten lebih baru & masuk akal, itu yang dipakai semua fitur.
let LIVE_DATE = null; // { iso, pid, at }
function applyLiveDate() {
  const m = DB.meta; if (!m || !LIVE_DATE) return;
  const oda = String(m.odaGameDate || m.gameDate || '').slice(0, 10);
  if (!m.odaGameDate) m.odaGameDate = oda;
  if (LIVE_DATE.iso > oda && LIVE_DATE.iso.slice(0, 4) - oda.slice(0, 4) <= 1) { m.gameDate = LIVE_DATE.iso; m.gameDateSource = 'asisten-memori'; m.gameYear = Number(LIVE_DATE.iso.slice(0, 4)); }
}

function monthsUntil(dateStr, ref) {
  if (!dateStr) return null;
  const d = new Date(dateStr), r = new Date(ref);
  if (isNaN(d) || isNaN(r)) return null;
  return Math.round(((d - r) / (1000 * 60 * 60 * 24 * 30.44)) * 10) / 10;
}

// Pembaca dump.json bertahap: database FM yang sangat besar (ratusan ribu pemain) membuat file >512 MB, melebihi batas
// panjang teks Node ("Cannot create a string longer than 0x1fffffe8"). Setiap pemain/staf diurai satu per satu.
function readDumpStream(f) {
  const { StringDecoder } = require('string_decoder'); const dec = new StringDecoder('utf8');
  const fd = fs.openSync(f, 'r'), B = Buffer.alloc(8 << 20), out = { meta: {}, players: [], staff: [] };
  let s = '', i = 0, depth = 0, inStr = false, esc = false, strStart = -1, lastStr = '', section = null, elStart = -1, objStart = -1;
  try {
    for (;;) {
      const n = fs.readSync(fd, B, 0, B.length, null);
      s += n ? dec.write(B.subarray(0, n)) : dec.end();
      for (; i < s.length; i++) {
        const c = s.charCodeAt(i);
        if (inStr) { if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) { inStr = false; if (depth === 1) lastStr = s.slice(strStart + 1, i); } continue; }
        if (c === 34) { inStr = true; strStart = i; continue; }
        if (c === 123 || c === 91) {
          if (depth === 1) { section = lastStr; if (!Array.isArray(out[section]) || c === 123) objStart = i; }
          else if (depth === 2 && c === 123 && Array.isArray(out[section]) && objStart < 0) elStart = i;
          depth++; continue;
        }
        if (c === 125 || c === 93) {
          depth--;
          if (depth === 2 && elStart >= 0 && c === 125) { out[section].push(JSON.parse(s.slice(elStart, i + 1))); elStart = -1; }
          else if (depth === 1 && objStart >= 0) { out[section] = JSON.parse(s.slice(objStart, i + 1)); objStart = -1; }
        }
      }
      const keep = elStart >= 0 ? elStart : objStart >= 0 ? objStart : inStr ? strStart : i;
      if (keep > 0) { s = s.slice(keep); i -= keep; if (elStart >= 0) elStart -= keep; if (objStart >= 0) objStart -= keep; strStart -= keep; }
      if (!n) break;
    }
  } finally { fs.closeSync(fd); }
  return out;
}

function loadDump() {
  const f = cfg.dumpPath;
  try {
    const st = fs.statSync(f);
    if (st.mtimeMs === DB.mtime && DB.players.length) return;
    const t0 = Date.now();
    const raw = st.size > 200e6 ? readDumpStream(f) : JSON.parse(fs.readFileSync(f, 'utf8')); // file raksasa (database besar) dibaca bertahap
    const meta = raw.meta || {};
    const ref = meta.gameDate || new Date().toISOString().slice(0, 10);
    // Usia: saat manajer menganggur dump Teknik Oda menulis age 0 → hitung dari tahun & hari lahir vs tanggal game
    const refD = new Date(ref + 'T00:00:00Z'), refY = refD.getUTCFullYear() || meta.gameYear, refDoy = Math.floor((refD - Date.UTC(refY, 0, 1)) / 864e5) + 1;
    const players = (raw.players || []).map(p => {
      if (!(p.age > 0) && p.birthYear > 1900 && refY) p.age = Math.max(0, refY - p.birthYear - (p.birthDoy && refDoy < p.birthDoy ? 1 : 0));
      // Pemain buatan FM saat karier dimulai (dbi -1): namanya tidak terbaca Teknik Oda → beri label yang jelas
      if (!p.name || !/[A-Za-zÀ-ž]/.test(p.name)) { p._noName = true; p.name = 'Regen tanpa nama #' + String(p.id).slice(-4); }
      const bp = E.bestPosition(p);
      const pers = E.personality(p);
      return Object.assign(p, {
        _bp: bp.pos, _bpr: bp.rating, _pers: pers.label, _persTone: pers.tone,
        _exp: monthsUntil(p.expires, ref), _gap: (p.pa || 0) - (p.ca || 0),
        _search: (p.name + ' ' + (p.club || '') + ' ' + (p.nat || []).join(' ')).toLowerCase(),
      });
    });
    const staff = (raw.staff || []).filter(s => s.name && s.name.trim() && !s.name.startsWith('(')).map(s => {
      const b = E.staffBest(s);
      return Object.assign(s, { _jobLabel: E.JOB_LABEL[s.job] || s.job || 'Staf', _best: b, _search: (s.name + ' ' + (s.club || '')).toLowerCase() });
    });
    const clubCount = {};
    players.forEach(p => { if (p.club) clubCount[p.club] = (clubCount[p.club] || 0) + 1; });
    DB = {
      meta, players, staff, mtime: st.mtimeMs, loadedAt: new Date().toISOString(), error: null,
      byId: new Map(players.map(p => [p.id, p])), staffById: new Map(staff.map(s => [s.id, s])),
      clubs: Object.entries(clubCount).filter(([, n]) => n >= 11).map(([c]) => c).sort(),
    };
    applyLiveDate();
    PL.setKisi(meta && meta.managerDbi); // ID manajer save ini → semua perintah ke Teknik Oda
    console.log(`[data] ${players.length} pemain, ${staff.length} staf dimuat (${Date.now() - t0} ms)`);
  } catch (e) {
    DB.error = e.code === 'ENOENT' ? 'File dump belum ada. Jalankan pembaca data (Teknik Oda) saat save FM terbuka.' : String(e.message || e);
    console.log('[data] gagal:', DB.error);
  }
}
loadDump();
setInterval(loadDump, 15000);

const myClub = () => cfg.club || (DB.meta && DB.meta.myClub) || '';
const mgrRow = () => { const n = DB.meta && DB.meta.manager, l = (DB.staff || []).filter(s => s.name === n); return l.find(s => s.club === myClub() && s.job === 'Manager') || l[0] || null; };
const myIds = () => DB.players.filter(p => p.club === myClub()).map(p => p.id);
// Pencocokan nama hasil OCR (kolom.exe) → pemain: tanpa aksen/huruf kecil, toleran 1–2 salah huruf; klub saya diutamakan
let KOLOM = { key: null, map: new Map(), byLast: new Map() };
const kNorm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function kDist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); lo = Math.min(lo, cur[j]); } if (lo > max) return max + 1; prev = cur; }
  return prev[b.length];
}
// Tanpa judul kolom (kartu/laporan rekrutmen): hanya nama yang cocok PERSIS dan tidak bermakna ganda
function kolomStrict(raw) {
  kolomMatch('zzzz zzzz'); const n = kNorm(raw), me = myClub();
  const one = l => { if (!l || !l.length) return null; if (l.length === 1) return l[0]; const s = l.slice().sort((a, b) => b.ca - a.ca), m = l.find(p => p.club === me); return m || (s[0].ca - s[1].ca >= 25 ? s[0] : null); };
  if (n.split(' ').length >= 2 && !/^[a-z] /.test(n)) return one(KOLOM.map.get(n));
  const ab = String(raw).match(/^\s*([A-Za-zÀ-ÿ])\.\s*(.+)$/); if (!ab) return null;
  const ini = kNorm(ab[1]), rest = kNorm(ab[2]); if (rest.length < 3) return null;
  return one((KOLOM.byLast.get(rest.split(' ').pop()) || []).filter(p => { const k = kNorm(p.name); return k.startsWith(ini) && k.endsWith(' ' + rest); }));
}
function kolomMatch(raw) {
  if (KOLOM.key !== DB.mtime) {
    const map = new Map(), byLast = new Map();
    for (const p of DB.players) { if (!p.name || p.noName) continue; const k = kNorm(p.name); (map.get(k) || map.set(k, []).get(k)).push(p); const l = k.split(' ').pop(); (byLast.get(l) || byLast.set(l, []).get(l)).push(p); }
    KOLOM = { key: DB.mtime, map, byLast, cache: new Map() };
  }
  const n = kNorm(raw.replace(/^\W+/, '').replace(/^[A-Za-z]\s+(?=[A-Z])/, '')); if (n.length < 3) return null;
  if (KOLOM.cache.has(n)) return KOLOM.cache.get(n);
  const me = myClub(); const best = l => l && l.length ? (l.find(p => p.club === me) || l.slice().sort((a, b) => b.ca - a.ca)[0]) : null;
  let r = best(KOLOM.map.get(n));
  const ab = !r && raw.match(/^\s*\W*([A-Za-zÀ-ÿ])\.\s*(.+)$/); // nama singkat FM: "N. Noll", "K. Sildillia"
  if (ab) {
    const ini = kNorm(ab[1]), rest = kNorm(ab[2]), last = rest.split(' ').pop();
    const pool = [...(KOLOM.byLast.get(last) || []), ...DB.players.filter(p => p.club === me)];
    const hit = pool.filter(p => { const k = kNorm(p.name); return k.startsWith(ini) && (k.endsWith(' ' + rest) || kDist(k.slice(k.length - rest.length), rest, 1) <= 1 && k.endsWith(last.slice(-3))); });
    r = best(hit);
  }
  if (!r) { // salah baca OCR: cari nama dengan jarak edit kecil, mulai dari pemain bernama belakang sama, lalu klub saya
    const max = n.length > 12 ? 2 : 1; let cand = [];
    const pool = [...(KOLOM.byLast.get(n.split(' ').pop()) || []), ...DB.players.filter(p => p.club === me)];
    for (const p of pool) { const d = kDist(n, kNorm(p.name), max); if (d <= max) cand.push([d, p]); }
    if (!cand.length && n.split(' ').length > 1) { const first = n.split(' ')[0]; for (const [k, l] of KOLOM.map) if (k.startsWith(first + ' ')) { const d = kDist(n, k, max); if (d <= max) for (const p of l) cand.push([d, p]); } }
    cand.sort((a, b) => a[0] - b[0] || (b[1].club === me) - (a[1].club === me)); r = cand.length ? cand[0][1] : null;
  }
  const out = r ? { ca: r.ca, pa: r.pa } : null; KOLOM.cache.set(n, out); return out;
}

// ---------------- Status pembaca Teknik Oda + youth intake ----------------
const { youthInfo } = require('./lib/youthdates');
function odaStatus() { try { return JSON.parse(fs.readFileSync(path.join(path.dirname(cfg.dumpPath), 'status.json'), 'utf8')); } catch { return null; } }
const NAT_CACHE = new Map();
function nationOfDiv(div) { // negara liga = kewarganegaraan terbanyak pemain di liga itu
  if (!div) return null; if (NAT_CACHE.has(div + DB.loadedAt)) return NAT_CACHE.get(div + DB.loadedAt);
  const c = {}; for (const p of DB.players) if (p.div === div && p.nat && p.nat[0]) c[p.nat[0]] = (c[p.nat[0]] || 0) + 1;
  const n = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || null; NAT_CACHE.set(div + DB.loadedAt, n); return n;
}
// Klub → {div utama tim senior, negara liga} (sekali per muat dump)
let CN_CACHE = null, FAC_CACHE = { key: '', at: 0, data: null };
function clubNations() {
  if (CN_CACHE && CN_CACHE.at === DB.loadedAt) return CN_CACHE.m;
  const divNat = {}, cnt = {}, cd = {};
  for (const p of DB.players) {
    if (p.div && p.nat && p.nat[0]) { const c = cnt[p.div] || (cnt[p.div] = {}); c[p.nat[0]] = (c[p.nat[0]] || 0) + 1; }
    if (p.club && p.div && !p.teamType) { const c = cd[p.club] || (cd[p.club] = {}); c[p.div] = (c[p.div] || 0) + 1; }
  }
  for (const d in cnt) divNat[d] = Object.entries(cnt[d]).sort((a, b) => b[1] - a[1])[0][0];
  const m = new Map(); for (const club in cd) { const div = Object.entries(cd[club]).sort((a, b) => b[1] - a[1])[0][0]; m.set(club, { div, nat: divNat[div] || null }); }
  CN_CACHE = { at: DB.loadedAt, m }; return m;
}
function myYouth() {
  const club = myClub(); if (!club || !DB.meta) return null;
  const counts = {}; for (const p of DB.players) if (p.club === club && p.div) counts[p.div] = (counts[p.div] || 0) + 1;
  const div = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const nat = nationOfDiv(div); const y = youthInfo(nat, DB.meta.gameDate);
  return y ? { ...y, club, div, manager: DB.meta.manager } : (nat ? { nation: nat, club, div, unknown: true } : null);
}
// Notifikasi Windows (balon) — muncul di atas FM bila FM berjalan dalam mode jendela/borderless.
function winToast(title, text) {
  const x = s => String(s).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
  const ps = `[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]|Out-Null;[Windows.Data.Xml.Dom.XmlDocument,Windows.Data.Xml.Dom.XmlDocument,ContentType=WindowsRuntime]|Out-Null;$d=New-Object Windows.Data.Xml.Dom.XmlDocument;$d.LoadXml('<toast scenario="reminder"><visual><binding template="ToastGeneric"><text>${x(title)}</text><text>${x(text)}</text></binding></visual><actions><action content="Tutup" arguments="x" activationType="system"/></actions></toast>');[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe').Show([Windows.UI.Notifications.ToastNotification]::new($d))`;
  require('child_process').execFile('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', ps], { windowsHide: true }, e => e && logLine('WARN', 'toast: ' + e.message));
}
// Balon di dalam jendela FM (pojok kanan bawah); cadangan: toast Windows.
function notify(title, text) {
  const exe = path.join(__dirname, 'native', 'balon.exe');
  if (fs.existsSync(exe)) { try { require('child_process').spawn(exe, [title, text, '15', 'http://localhost:' + PORT], { detached: true, stdio: 'ignore', windowsHide: false }).unref(); return; } catch (e) { logLine('WARN', 'balon: ' + e.message); } }
  winToast(title, text);
}
const NOTIF_FILE = path.join(DATA_DIR, 'notif.json');
let NOTIF_LAST = null;
function youthNotifyTick() {
  const y = myYouth(); if (!y || y.unknown) return;
  const marks = [30, 14, 7, 1, 0]; const d = y.daysToStart;
  const m = y.phase === 'berlangsung' ? 0 : marks.find(k => k > 0 && d <= k && d > (marks[marks.indexOf(k) + 1] ?? -1));
  if (m === undefined) return;
  const seen = readJSON(NOTIF_FILE, {}); const key = [y.manager, y.club, y.start, m].join('|'); if (seen[key]) return;
  const ys = CH.youthCfg ? CH.youthCfg() : {}; const set = ys && ys.active ? `Booster aktif: PA ${ys.min}–${ys.max}.` : 'Booster youth intake BELUM diatur — buka Asisten → Pusat Cheat → Youth Intake.';
  const title = m === 0 ? `⚽ Youth intake ${y.nation} sedang berlangsung` : `⚽ Youth intake ${y.nation} ${m === 1 ? 'besok' : 'dalam ' + d + ' hari'}`;
  const text = `${y.club}: ${y.start.split('-').reverse().join('/')} – ${y.end.split('-').reverse().join('/')}. ${set}`;
  seen[key] = new Date().toISOString(); fs.writeFileSync(NOTIF_FILE, JSON.stringify(seen, null, 1));
  NOTIF_LAST = { at: Date.now(), title, text, key }; notify(title, text); logLine('INFO', 'notif: ' + title);
}
// Badge CA/PA di atas profil pemain FM (native/capa.exe; satu instance, keluar sendiri bila server mati).
// Badge CA/PA (capa.exe, satu salinan): salinan lama dihentikan dulu supaya yang berjalan selalu baru (salinan lama bisa
// macet setelah FM ditutup-buka berkali-kali). Salinan baru juga dijalankan ulang otomatis bila keluar.
function startCapa(only) {
  for (const nm of (only ? [only] : ['capa', 'kolom'])) { // capa = badge di profil; kolom = angka CA/PA di tabel pemain FM
    const exe = path.join(__dirname, 'native', nm + '.exe'); if (!fs.existsSync(exe)) continue;
    try { require('child_process').execFileSync('taskkill', ['/F', '/IM', nm + '.exe'], { stdio: 'ignore', windowsHide: true }); } catch { }
    setTimeout(() => { try { require('child_process').spawn(exe, ['http://127.0.0.1:' + PORT].concat(fs.existsSync(path.join(DATA_DIR, 'capa-debug')) ? ['debug'] : []), { detached: true, stdio: 'ignore' }).unref(); } catch (e) { logLine('WARN', nm + ': ' + e.message); } }, 800);
  }
}
if (PORT === 2728) {
  setTimeout(() => startCapa(), 3000);
  // Penjaga: lapisan CA/PA yang mati (mis. server sempat sibuk) dinyalakan lagi selama FM berjalan
  setInterval(async () => { try { if (!(await processRunning('fm.exe'))) return; for (const nm of ['capa', 'kolom']) if (!(await processRunning(nm + '.exe'))) { startCapa(nm); logLine('INFO', nm + ' dinyalakan ulang'); } } catch { } }, 45000);
}
// Indeks pemain dipindai di awal (±15 dtk) supaya cheat pertama langsung jalan
let WARM_PID = 0;
if (PORT === 2728) setInterval(async () => { try { const st = await CH.status(); if (st.ok && st.pid !== WARM_PID && DB.players && DB.players.length) { WARM_PID = st.pid; await CH.index(); } } catch { WARM_PID = 0; } }, 20000);
// Bawa jendela FM ke depan (setelah "Buka di FM") supaya tidak perlu pindah manual
function focusFM(delay) { const exe = path.join(__dirname, 'native', 'fokus.exe'); if (!fs.existsSync(exe)) return; try { require('child_process').spawn(exe, [String(delay || 0)], { detached: true, stdio: 'ignore' }).unref(); } catch (e) { logLine('WARN', 'fokus: ' + e.message); } }
setInterval(() => { try { youthNotifyTick(); } catch (e) { logLine('WARN', 'notif: ' + e.message); } }, 60000);
setTimeout(() => { try { youthNotifyTick(); } catch { } }, 8000);

// ---------------- Helpers ----------------
function lite(p) {
  return {
    id: p.id, name: p.name, noName: !!p._noName, age: p.age, nat: (p.nat || [])[0] || '', club: p.club || 'Tanpa Klub', div: p.div || '',
    ca: p.ca, pa: p.pa, pos: p.pos, bp: p._bp, bpLabel: E.POSITIONS[p._bp].label, rating: p._bpr,
    value: p.value, wage: p.wage, expires: p.expires, exp: p._exp, pers: p._pers, persTone: p._persTone,
    listed: p.listed, loanListed: p.loanListed, foot: p.foot, height: p.height, teamType: p.teamType,
    clubId: DB.meta && DB.meta.clubIds ? DB.meta.clubIds[p.club] : null,
    inj: (p.attrs || {}).InjuryProneness, cons: (p.attrs || {}).Consistency,
    ...(() => { const g = growth(p); return g ? { peak: g.peak, peakTag: g.tag, peakTone: g.tone, peakLbl: g.label } : {}; })(),
    ...(p.club !== myClub() ? (() => { const j = joinEst(p, true); return { join: j.score, joinWhy: j.why.join(' · ') }; })() : {}),
  };
}

// ---- Perkiraan "mau bergabung ke klub saya" (0–100) ----
// FM tidak menyimpan keputusan ini sebagai angka; ini perkiraan dari faktor yang dipakai FM: reputasi klub asal vs
// klub saya, reputasi pemain, ambisi, loyalitas, sisa kontrak, status dijual/dilepas & usia.
let JOIN_REP = { key: '', rep: 0 }, CLUB_REP = { key: '', map: {} };
// Reputasi klub = clubRep tim utama (tim B / junior punya angka sendiri yang lebih kecil)
function clubReps() {
  if (CLUB_REP.key === DB.mtime) return CLUB_REP.map;
  const sen = {}, other = {};
  for (const p of DB.players) {
    if (!p.club || !(p.clubRep > 0)) continue;
    const t = p.teamType ? other : sen; t[p.club] = Math.max(t[p.club] || 0, p.clubRep);
  }
  CLUB_REP = { key: DB.mtime, map: { ...other, ...sen } };
  return CLUB_REP.map;
}
// Perkembangan tanpa cheat (lib/perkembangan.js): konteks peringkat skuad & reputasi klub, di-cache per muat data
let GROW_C = { key: null, rank: null };
function growRank() {
  if (GROW_C.key === DB.mtime) return GROW_C.rank;
  const by = {}; for (const p of DB.players) if (p.club && !p.teamType) (by[p.club] = by[p.club] || []).push(p);
  const rank = new Map(); for (const l of Object.values(by)) l.sort((a, b) => b.ca - a.ca).forEach((p, i) => rank.set(p.id, i + 1));
  GROW_C = { key: DB.mtime, rank }; return rank;
}
const GROW_MEMO = new Map(); let GROW_MEMO_KEY = null;
function growth(p) {
  if (GROW_MEMO_KEY !== DB.mtime) { GROW_MEMO.clear(); GROW_MEMO_KEY = DB.mtime; }
  let g = GROW_MEMO.get(p.id); if (g) return g;
  try { g = PK.analyze(p, { rank: growRank().get(p.id), youth: !!p.teamType, clubRep: (clubReps()[p.club] || 0) }); } catch { g = null; }
  GROW_MEMO.set(p.id, g); return g;
}
function myRep() {
  const club = myClub(), key = club + '|' + DB.mtime;
  if (JOIN_REP.key === key) return JOIN_REP.rep;
  let rep = !cfg.club && DB.meta && DB.meta.myClubRep ? DB.meta.myClubRep : 0;
  if (!rep) { const r = DB.players.filter(p => p.club === club && p.clubRep > 0).map(p => p.clubRep); rep = r.length ? r.reduce((t, x) => t + x, 0) / r.length : 5000; }
  JOIN_REP = { key, rep };
  return rep;
}
function joinEst(p, withWhy) {
  const mr = myRep() / 100, why = [];
  const free = !p.club || p.club === 'Tanpa Klub';
  const amb = p.ambition || 10, af = 0.55 + amb * 0.05; // ambisi 1 → 0.6×, 20 → 1.55×
  let s = 55;
  const cr = free ? 0 : (p.clubRep || 0) / 100;
  if (!free && cr > mr) { const d = (cr - mr) * 1.1 * af; s -= d; if (withWhy && d >= 5) why.push(`klubnya lebih besar (reputasi ${Math.round(cr)} vs ${Math.round(mr)})`); }
  if (!free && cr < mr) { const b = Math.min(15, (mr - cr) * 0.4); s += b; if (withWhy && b >= 5) why.push('naik kelas ke klub Anda'); }
  const pr = p.worldRep > 0 && p.worldRep <= 10000 ? p.worldRep / 100 : null;
  if (pr != null && pr > mr + 10) { const d = (pr - mr - 10) * 1.0 * af; s -= d; if (withWhy && d >= 5) why.push('reputasinya lebih tinggi dari klub Anda'); }
  if (amb >= 16 && withWhy && cr > mr) why.push(`ambisi tinggi (${amb})`);
  if (free) { s += 15; if (withWhy) why.push('tanpa klub'); }
  else if (p._exp != null && p._exp <= 6) { s += 10; if (withWhy) why.push('kontrak hampir habis'); }
  else if (p._exp != null && p._exp <= 12) s += 5;
  if (p.setForRelease) { s += 15; if (withWhy) why.push('akan dilepas klubnya'); }
  else if (p.listed) { s += 12; if (withWhy) why.push('masuk daftar jual'); }
  else if (p.loanListed) { s += 4; if (withWhy) why.push('bisa dipinjam'); }
  if (!free && !p.listed && (p.loyalty || 0) >= 16 && (p._exp == null || p._exp > 12)) { s -= 8; if (withWhy) why.push(`setia pada klubnya (loyalitas ${p.loyalty})`); }
  if (p.age >= 32) { s += 8; if (withWhy) why.push('usia senior, lebih terbuka'); } else if (p.age >= 30) s += 4;
  const score = Math.max(0, Math.min(100, Math.round(s)));
  return withWhy ? { score, why } : score;
}

function presetFilter(preset) {
  switch (preset) {
    case 'mau': return p => p.club !== myClub() && joinEst(p) >= 65;
    case 'wonderkid': return p => p.age <= 21 && p.pa >= 150;
    case 'permata': return p => p.age <= 23 && p._gap >= 30 && p.pa >= 125 && (p.value || 0) <= 3e6;
    case 'murah': return p => p.ca >= 120 && p.value > 0 && p.value <= 1.5e6;
    case 'gratis': return p => !p.club || (p._exp !== null && p._exp <= 6);
    case 'siap': return p => p.age >= 23 && p.age <= 30 && p.ca >= 145;
    case 'dijual': return p => p.listed || p.loanListed;
    case 'mental': return p => (p.attrs || {}).Determination >= 16 && p.professionalism >= 15 && p.ambition >= 14;
    case 'kaca': return p => (p.attrs || {}).InjuryProneness >= 15;
    case 'cepatpa': return p => p.pa - p.ca >= 15 && (growth(p) || {}).peak >= p.pa - 5; // realistis tembus PA tanpa cheat
    case 'semu': return p => p.age <= 24 && p.pa >= 140 && p.pa - ((growth(p) || {}).peak || p.pa) >= 30; // PA tinggi tapi mentok jauh di bawahnya
    default: return null;
  }
}

function search(q) {
  const f = [];
  if (q.q) { const s = q.q.toLowerCase(); f.push(p => p._search.includes(s)); }
  if (q.pos) { const g = q.pos; f.push(p => q.natural === '0' ? p._bp === g : E.familiarity(p, g) === 1); }
  const num = k => (q[k] !== undefined && q[k] !== '' ? Number(q[k]) : null);
  const minAge = num('minAge'), maxAge = num('maxAge'), minCa = num('minCa'), minPa = num('minPa'), maxValue = num('maxValue'), maxWage = num('maxWage'), minRating = num('minRating');
  if (minAge !== null) f.push(p => p.age >= minAge);
  if (maxAge !== null) f.push(p => p.age <= maxAge);
  if (minCa !== null) f.push(p => p.ca >= minCa);
  if (minPa !== null) f.push(p => p.pa >= minPa);
  if (maxValue !== null) f.push(p => (p.value || 0) <= maxValue);
  if (maxWage !== null) f.push(p => (p.wage || 0) <= maxWage);
  if (minRating !== null) f.push(p => p._bpr >= minRating);
  const minJoin = num('minJoin'); if (minJoin !== null) f.push(p => joinEst(p) >= minJoin);
  if (q.nat) { const n = q.nat.toLowerCase(); f.push(p => (p.nat || []).some(x => x.toLowerCase().includes(n))); }
  if (q.div) { const d = q.div.toLowerCase(); f.push(p => (p.div || '').toLowerCase().includes(d)); }
  if (q.club) f.push(p => p.club === q.club);
  if (q.excludeMine === '1') { const m = myClub(); f.push(p => p.club !== m); }
  if (q.foot) f.push(p => p.foot === q.foot);
  const pf = presetFilter(q.preset); if (pf) f.push(pf);
  if (q.attrMin) {
    const mins = q.attrMin.split(',').map(s => s.split(':')).filter(x => x.length === 2).map(([k, v]) => [k, Number(v)]);
    const PERS = ['ambition', 'professionalism', 'loyalty', 'pressure', 'sportsmanship', 'temperament', 'adaptability'];
    f.push(p => mins.every(([k, v]) => (PERS.includes(k) ? p[k] : (p.attrs || {})[k] || 0) >= v));
  }
  let rows = DB.players.filter(p => f.every(fn => fn(p)));
  const sort = q.sort || (q.preset === 'murah' ? 'valueRatio' : q.preset === 'permata' || q.preset === 'wonderkid' ? 'pa' : 'rating');
  if (sort === 'join') { const jc = new Map(); rows.forEach(p => jc.set(p, joinEst(p))); const d0 = q.dir === 'asc' ? 1 : -1; rows.sort((a, b) => (jc.get(a) - jc.get(b)) * d0 || b._bpr - a._bpr); }
  const dir = q.dir === 'asc' ? 1 : -1;
  const key = {
    rating: p => p._bpr, ca: p => p.ca, pa: p => p.pa, age: p => p.age, value: p => p.value || 0, wage: p => p.wage || 0,
    gap: p => p._gap, name: p => p.name, peak: p => (growth(p) || {}).peak || p.ca, peakGain: p => ((growth(p) || {}).peak || p.ca) - p.ca, exp: p => (p._exp === null ? 999 : p._exp), valueRatio: p => p.ca / Math.max(1, Math.log10((p.value || 1) + 10)),
  }[sort] || (sort && sort.startsWith('a.') ? (p => (p.attrs || {})[sort.slice(2)] || 0) : ['ambition', 'professionalism', 'loyalty', 'pressure', 'sportsmanship', 'temperament', 'adaptability', 'controversy', 'height', 'askingPrice', 'worldRep', 'clubRep'].includes(sort) ? (p => p[sort] || 0) : sort === 'club' ? (p => p.club || '') : sort === 'nat' ? (p => (p.nat || [])[0] || '') : (p => p._bpr));
  if (sort !== 'join') rows.sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * dir; });
  const total = rows.length, offset = Number(q.offset || 0), limit = Math.min(q.full === '1' ? 5000 : 500, Number(q.limit || 100));
  const PK = ['ambition', 'professionalism', 'loyalty', 'pressure', 'sportsmanship', 'temperament', 'adaptability', 'controversy'];
  const mapR = q.full === '1' ? (p => ({ ...lite(p), attrs: p.attrs || {}, persn: Object.fromEntries(PK.map(k => [k, p[k]])), askingPrice: p.askingPrice, worldRep: p.worldRep, nats: p.nat || [] })) : lite;
  return { total, rows: rows.slice(offset, offset + limit).map(mapR) };
}

function similar(p, n = 8) {
  const keys = Object.keys(p.attrs || {}).filter(k => !E.GROUPS.hidden.includes(k) && !(p._bp !== 'GK' && E.GROUPS.goalkeeping.includes(k)));
  const vec = x => keys.map(k => (x.attrs || {})[k] || 0);
  const a = vec(p), na = Math.hypot(...a);
  return DB.players.filter(x => x.id !== p.id && x._bp === p._bp).map(x => {
    const b = vec(x); let dot = 0; for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
    return { x, sim: dot / (na * Math.hypot(...b) || 1) };
  }).sort((u, w) => w.sim - u.sim).slice(0, n).map(({ x, sim }) => ({ ...lite(x), sim: Math.round(sim * 1000) / 10 }));
}

function playerDetail(id) {
  const p = DB.byId.get(Number(id));
  if (!p) return null;
  const pos = E.positionRatings(p);
  const groups = {};
  for (const [g, list] of Object.entries(E.GROUPS)) groups[g] = list.filter(k => p.attrs && k in p.attrs).map(k => ({ k, label: E.ATTR_LABEL[k] || k, v: p.attrs[k] }));
  const hiddenPers = [['ambition', 'Ambisi'], ['professionalism', 'Profesionalisme'], ['loyalty', 'Loyalitas'], ['pressure', 'Tahan Tekanan'], ['sportsmanship', 'Sportivitas'], ['temperament', 'Temperamen'], ['controversy', 'Kontroversi'], ['adaptability', 'Adaptasi']]
    .map(([k, label]) => ({ k, label, v: p[k] }));
  const advice = [];
  const a = p.attrs || {};
  if (p.age <= 21 && p._gap >= 25) advice.push('Potensi besar: beri menit bermain rutin (atau pinjamkan ke liga level sedang) dan pasangkan dengan mentor berpengaruh.');
  if (p.professionalism <= 8) advice.push('Profesionalisme rendah — perkembangan bisa lambat. Coba mentoring dengan senior berkepribadian kuat.');
  if (a.InjuryProneness >= 14) advice.push('Rawan cedera tinggi — kurangi intensitas latihan dan rotasi lebih sering.');
  if (a.Consistency <= 8) advice.push('Konsistensi rendah — performa naik-turun; kurang cocok jadi pemain inti di laga besar.');
  if (a.ImportantMatches >= 15) advice.push('Bersinar di laga penting — andalkan di final/derby.');
  if (p._exp !== null && p._exp <= 6 && p.club) advice.push(`Kontrak habis dalam ±${Math.max(0, p._exp)} bulan — peluang pre-contract / transfer murah.`);
  if (p.listed) advice.push('Pemain masuk daftar transfer — klub kemungkinan mau menerima tawaran di bawah nilai pasar.');
  if (a.Versatility >= 15) advice.push('Sangat fleksibel — cepat belajar posisi baru.');
  return {
    ...lite(p), dob: p.dob, posArr: p.posArr, attrs: groups, personality: hiddenPers, roles: E.allRoles(p).slice(0, 12),
    positions: Object.entries(pos).map(([k, r]) => ({ k, label: E.POSITIONS[k].label, r, fam: E.familiarity(p, k) })).sort((x, y) => y.r - x.r),
    raw: p.attrs || {}, growth: growth(p), taktik: p.club === myClub() ? (() => { try { const src = LT.findSrc(LOCAL, myClub()), of = src ? readJSON(src.ofis, null) : null; return PT.analyze(p, of && of.taktik); } catch { return null; } })() : null, paProj: (() => { try { return PJ.project(p.attrs, p.ca, p.pa, p.age, p._bp, E.GROUPS); } catch { return null; } })(), assess: GD.assess(p, p._bp, E.ATTR_LABEL),
    roleKeys: Object.fromEntries(E.ROLES.map(r => [r.id, { key: r.key, imp: r.imp, name: r.name, pos: r.pos }])),
    similar: null, advice, askingPrice: p.askingPrice, worldRep: p.worldRep, clubRep: p.clubRep, notForSale: p.notForSale,
  };
}

// ---- Board selalu setuju: patch 2 byte di kode keputusan board FM27 (js → nop). Disimpan di data/cheat/board.json,
// dipasang ulang otomatis bila FM dibuka ulang. Mati = byte asli (78 78) dikembalikan.
const BP = { exe: path.join(__dirname, 'native', 'fmmem.exe'), file: path.join(__dirname, 'data', 'cheat', 'board.json'), OFF: '01C17878C6466704', ON: '01C19090C6466704' };
const bpRun = args => new Promise(r => execFile(BP.exe, args, { windowsHide: true, timeout: 60000 }, (e, out) => r(e ? 'err ' + e.message : String(out).trim())));
// Dimatikan 2026-11-21: pola kode ini ada di game_plugin.dll (offset ~0x1D95C0D) tetapi tidak pernah dijalankan saat
// board menolak permintaan, jadi patch-nya tidak berefek. Dikunci sampai kode keputusan yang benar ditemukan.
// Hanya mematikan (mengembalikan 7878) yang masih diizinkan.
const BP_DISABLED = 'Fitur ini belum berfungsi: kode keputusan board di FM 27.1 belum ditemukan, jadi tombolnya dikunci sampai Asisten diperbarui.';
const bpWant = () => { try { return !!JSON.parse(fs.readFileSync(BP.file, 'utf8')).on; } catch { return false; } };
async function boardState() {
  const on = (await bpRun(['aob', BP.ON, '2'])).match(/0x[0-9a-f]+/g) || [];
  const off = on.length ? [] : ((await bpRun(['aob', BP.OFF, '2'])).match(/0x[0-9a-f]+/g) || []);
  return { want: false, active: on.length > 0, found: on.length + off.length === 1, on, off, disabled: BP_DISABLED };
}
async function boardSet(want) {
  fs.mkdirSync(path.dirname(BP.file), { recursive: true });
  if (!(want && BP_DISABLED)) fs.writeFileSync(BP.file, JSON.stringify({ on: !!want, at: Date.now() }));
  const st = await boardState();
  if (!st.found) return { ...st, error: st.on.length + st.off.length > 1 ? 'Pola kode board ditemukan lebih dari sekali; dibatalkan demi aman.' : 'Kode keputusan board tidak ditemukan (FM belum terbuka / versi lain).' };
  if (want && BP_DISABLED) return { ...st, error: BP_DISABLED };
  if (want && !st.active) { const ad = '0x' + (BigInt(st.off[0]) + 2n).toString(16); const r = await bpRun(['wcode', ad, '9090']); logLine('INFO', 'board patch ON ' + ad + ' ' + r); }
  if (!want && st.active) { const ad = '0x' + (BigInt(st.on[0]) + 2n).toString(16); const r = await bpRun(['wcode', ad, '7878']); logLine('INFO', 'board patch OFF ' + ad + ' ' + r); }
  return boardState();
}
// Plugin Jembatan (BepInEx): pasang / perbarui otomatis ke folder FM. Saat FM terbuka file-nya terkunci,
// jadi penyalinan dicoba ulang tiap 20 dtk dan berhasil begitu FM ditutup.
const FMDIR_FILE = path.join(DATA_DIR, 'fm-dir.json');
let FM_DIR = readJSON(FMDIR_FILE, {}).dir || null;
setInterval(() => {
  try {
    const exe = VS && VS.cache && VS.cache.fp && VS.cache.fp.exe;
    if (exe) { const d = path.dirname(exe); if (d !== FM_DIR) { FM_DIR = d; fs.writeFileSync(FMDIR_FILE, JSON.stringify({ dir: d })); } }
    if (!FM_DIR || !fs.existsSync(path.join(FM_DIR, 'BepInEx'))) return;
    if (PORT !== 2728) return; // server uji (port lain) tidak menyentuh plugin FM
    const src = path.join(__dirname, 'native', 'jembatan', 'Asisten.Jembatan.dll'); if (!fs.existsSync(src)) return;
    const dstDir = path.join(FM_DIR, 'BepInEx', 'plugins', 'AsistenFM27'), dst = path.join(dstDir, 'Asisten.Jembatan.dll');
    // Logika: dimuat ulang FM dari bytes (tidak terkunci) → salin kapan saja
    try { const ls = path.join(__dirname, 'native', 'jembatan', 'Asisten.Jembatan.Logika.dll'), ld = path.join(JB_DIR, 'Asisten.Jembatan.Logika.dll'); if (fs.existsSync(ls) && !(fs.existsSync(ld) && fs.readFileSync(ld).equals(fs.readFileSync(ls)))) { fs.mkdirSync(JB_DIR, { recursive: true }); fs.copyFileSync(ls, ld); logLine('INFO', 'logika Jembatan diperbarui'); } } catch { }
    if (fs.existsSync(dst) && fs.readFileSync(dst).equals(fs.readFileSync(src))) return;
    fs.mkdirSync(dstDir, { recursive: true }); fs.copyFileSync(src, dst); logLine('INFO', 'plugin Jembatan dipasang/diperbarui di ' + dstDir);
  } catch { /* terkunci (FM terbuka) — coba lagi nanti */ }
}, 5000);
const JB_DIR = path.join(LOCAL, 'AsistenFM27', 'jembatan');
// Mode Karier per save (lib/mode.js). Berkas data/karier/<karier>/mode-karier.json — sekali dipilih, tidak bisa diubah lewat Asisten.
const MODE_FILE = () => cfile('mode-karier.json');
// Save dikenali bila data sudah dimuat & ada klub — ATAU manajer sedang menganggur (tanpa klub) tapi namanya terbaca.
const careerKnown = () => !!(DB.meta && (myClub() || DB.meta.manager));
// Satu save = satu mode: bila karier ini belum punya catatan (mis. baru dapat klub setelah menganggur, atau baru dipecat),
// mode diwarisi dari catatan terakhir manajer yang SAMA PERSIS (nama + ID database manajer di save) — nama saja tidak cukup,
// karena save lain bisa memakai nama manajer yang sama.
function modeInherit() {
  const m = DB.meta || {}; if (!m.manager || !m.managerDbi) return null; let best = null;
  try {
    for (const d of fs.readdirSync(KARIER_DIR)) {
      const r = MD.read(path.join(KARIER_DIR, d, 'mode-karier.json')); if (!r) continue;
      // Sama persis (nama + ID) — ATAU catatan dibuat saat Teknik Oda membaca profil manajer "bayangan" save ini
      // (mis. "(NamaAkun)", umur 0, lahir 1900: terbaca saat menganggur). Profil itu tetap ada di save yang sama,
      // jadi bila nama + ID catatan cocok dengan staf di save yang sedang dimuat, catatan ini milik save ini.
      const same = r.manager === m.manager && r.managerDbi === m.managerDbi;
      const shadow = !same && r.managerDbi && r.manager && (/^\(.*\)$/.test(String(r.manager)) || /^\(.*\)$/.test(String(m.manager))) && DB.staff.some(s => s.dbi === r.managerDbi && s.name === r.manager);
      if (!same && !shadow) continue;
      if (r.gameDate && m.gameDate && m.gameDateSource !== 'derived' && String(r.gameDate).slice(0, 10) > String(m.gameDate).slice(0, 10)) continue;
      if (!best || String(r.at || '') > String(best.at || '')) best = r;
    }
  } catch { }
  return best;
}
function modeRec() {
  if (!careerKnown()) return null;
  const f = MODE_FILE(); let r = MD.read(f);
  if (r) { // catatan lama tanpa ID manajer: lengkapi saat karier ini aktif (agar bisa diwarisi bila nanti dipecat/pindah klub)
    const m = DB.meta; if (!r.managerDbi && m.managerDbi && r.manager === m.manager) { r = { ...r, managerDbi: m.managerDbi }; try { fs.writeFileSync(f, JSON.stringify(r, null, 1)); } catch { } }
    return r;
  }
  const p = modeInherit(); if (!p) return null;
  r = { ...p, club: myClub() || null, career: careerKey(), from: p.career || null, inheritedAt: new Date().toISOString() };
  try { fs.writeFileSync(f, JSON.stringify(r, null, 1)); logLine('INFO', 'mode karier ' + r.career + ' = ' + r.mode + ' (diwarisi dari ' + (p.career || '?') + ')'); } catch { }
  return r;
}
const modeNow = () => { try { const r = modeRec(); return r ? r.mode : null; } catch { return null; } };
let KUNCI_LAST = null;
function kunciEditorSync() { // plugin Jembatan membaca berkas ini tiap ±0,5 dtk dan memblokir editor pensil FM bila isinya 1
  if (PORT !== 2728) return; // server uji tidak menyentuh kunci editor FM
  let m = null; try { if (careerKnown()) m = modeNow(); } catch { }
  const v = MD.editorLocked(m) ? '1' : '0'; if (v === KUNCI_LAST) return;
  try { fs.mkdirSync(JB_DIR, { recursive: true }); fs.writeFileSync(path.join(JB_DIR, 'kunci-editor.txt'), v + String.fromCharCode(10) + (m || '-') + String.fromCharCode(10)); KUNCI_LAST = v; } catch { }
}
let BLOKIR_SIZE = -1;
function blokirTick() { // pemberitahuan saat plugin menolak editor FM
  if (PORT !== 2728) return;
  const f = path.join(JB_DIR, 'blokir.log'); let sz = 0; try { sz = fs.statSync(f).size; } catch { }
  if (BLOKIR_SIZE >= 0 && sz > BLOKIR_SIZE) { const m = MD.MODES[modeNow()] || { name: '' }; notify('🔒 Editor FM terkunci', 'Perubahan lewat pensil editor ditolak: save ini memakai Mode ' + m.name + '.'); logLine('INFO', 'editor FM diblokir (mode ' + modeNow() + ')'); }
  BLOKIR_SIZE = sz;
}
setInterval(() => { kunciEditorSync(); blokirTick(); }, 3000);
// Kirim perintah ke logika Jembatan di dalam FM lalu tunggu hasilnya (maks ±6 dtk)
// Status cetakan event pilih-program di Jembatan: ada? dari tim mana? cocok dengan tim utama?
async function programCetakan(teamId) {
  if (!teamId) { try { const src = LT.findSrc(LOCAL, myClub()); const ofis = src ? readJSON(src.ofis, null) : null; if (ofis) teamId = PR.build({ local: LOCAL, ofis, gameDate: DB.meta && DB.meta.gameDate }).teamId; } catch { } }
  const r = await jembatan(['punya ' + PR.EVENT, 'dump ' + PR.EVENT]);
  if (!r.ok) return { ok: false, error: r.error };
  const m = r.hasil.match(/punya [0-9]+ (ya|tidak|lain)/); if (!m) return { ok: false, error: 'Plugin Jembatan perlu diperbarui (logika 1.6). Tutup lalu buka lagi FM bila pesan ini tetap muncul.' };
  if (m[1] !== 'ya') return { ok: true, punya: false, match: false, teamId };
  const t = r.hasil.match(/ke=[^\s]*1415930221:(\d+)/); const team = t ? Number(t[1]) : null;
  return { ok: true, punya: true, team, teamId, match: !!(teamId && team === teamId) };
}
async function jembatan(lines) {
  const hf = path.join(JB_DIR, 'hasil.txt'); const before = fs.existsSync(hf) ? fs.statSync(hf).size : 0;
  fs.mkdirSync(JB_DIR, { recursive: true }); fs.writeFileSync(path.join(JB_DIR, 'perintah.txt'), lines.join('\n'));
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 200));
    if (!fs.existsSync(path.join(JB_DIR, 'perintah.txt')) && fs.existsSync(hf) && fs.statSync(hf).size > before) {
      await new Promise(r => setTimeout(r, 150));
      return { ok: true, hasil: fs.readFileSync(hf).subarray(before).toString('utf8').trim() }; // potong per BYTE (berkas berisi karakter non-ASCII)
    }
  }
  return { ok: false, error: 'FM tidak menjawab — pastikan FM terbuka dengan save dimuat dan plugin Jembatan v0.2 aktif (tutup-buka FM sekali).' };
}
function jembatanStatus() { try { return fs.readFileSync(path.join(JB_DIR, 'status.txt'), 'utf8'); } catch { return null; } }
// Sedang di dalam laga? (dari perekam Jembatan: kick-off/lanjut laga vs keluar laga/hasil instan/lanjutkan game)
function laga() {
  try {
    const f = path.join(JB_DIR, 'event.log'), st = fs.statSync(f); if (Date.now() - st.mtimeMs > 3 * 3600000) return false;
    const n = Math.min(st.size, 400000), fd = fs.openSync(f, 'r'), b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, st.size - n); fs.closeSync(fd);
    const t = b.toString('utf8').split('\n');
    for (let i = t.length - 1; i >= 0; i--) { const m = t[i].match(/\tEventFmx(MatchKickedOff|MatchStart|ExitMatch|RequestInstantResult|ContinueGame|LoadGame|RequestQuitGame)\t/); if (m) return m[1] === 'MatchKickedOff' || m[1] === 'MatchStart'; }
  } catch { }
  return false;
}
// Mode Comeback hanya untuk satu laga: otomatis dikembalikan begitu tanggal game berganti (laga selesai)
setInterval(async () => {
  try {
    const F = path.join(__dirname, 'data', 'cheat', 'comeback.json');
    const st = readJSON(F, { undo: [] }); if (!(st.undo || []).length || !st.gameDate) return;
    const now = DB.meta && DB.meta.gameDate; if (!now || now <= st.gameDate) return;
    let ok = 0; for (const id of [...st.undo].reverse()) { try { const u = await CH.undo(id); ok += u.ok || 0; } catch (e) { logLine('WARN', 'comeback auto-undo ' + e.message); } }
    fs.writeFileSync(F, JSON.stringify({ undo: [] }));
    logLine('INFO', `comeback dikembalikan otomatis (tanggal ${st.gameDate} → ${now}): ${ok} penulisan`);
    notify && notify('Mode Comeback selesai', 'Laga sudah lewat — kemampuan pemain & lawan dikembalikan ke semula.');
  } catch { }
}, 30000);
let bpBusy = false;
if (!BP_DISABLED) setInterval(async () => { if (bpBusy || !bpWant()) return; bpBusy = true; try { const st = await boardState(); if (st.found && !st.active) await boardSet(true); } catch { } bpBusy = false; }, 30000);

function dashboard() {
  const club = myClub();
  const squad = DB.players.filter(p => p.club === club);
  const first = squad.filter(p => !p.teamType || p.teamType === 0);
  const avg = (arr, f) => (arr.length ? Math.round(arr.reduce((t, x) => t + f(x), 0) / arr.length) : 0);
  const alerts = [];
  squad.filter(p => p._exp !== null && p._exp <= 6).forEach(p => alerts.push({ type: 'kontrak', tone: 'warn', id: p.id, text: `${p.name} — kontrak habis ${p.expires}` }));
  squad.filter(p => p.age <= 21 && p.pa >= 140).forEach(p => alerts.push({ type: 'bakat', tone: 'good', id: p.id, text: `${p.name} (${p.age}) — potensi ${p.pa}, pastikan dapat menit bermain` }));
  squad.filter(p => (p.attrs || {}).InjuryProneness >= 15).forEach(p => alerts.push({ type: 'cedera', tone: 'bad', id: p.id, text: `${p.name} — sangat rawan cedera (${p.attrs.InjuryProneness})` }));
  squad.filter(p => p.age >= 32 && p.ca < avg(first, x => x.ca) - 10).forEach(p => alerts.push({ type: 'tua', tone: 'warn', id: p.id, text: `${p.name} (${p.age}) — performa menurun, pertimbangkan dijual` }));
  // Kebutuhan posisi: posisi dengan rating terbaik terendah
  const need = Object.keys(E.POSITIONS).map(k => {
    const best = squad.filter(p => E.familiarity(p, k) === 1).sort((a, b) => b._bpr - a._bpr);
    const top = best.slice(0, k === 'GK' || k === 'ST' || k === 'AMC' || k === 'DM' ? 2 : 2);
    return { k, label: E.POSITIONS[k].label, depth: best.length, top: top.length ? Math.round(top.reduce((t, p) => t + E.positionRatings(p)[k], 0) / top.length) : 0 };
  }).sort((a, b) => a.top - b.top);
  const div = (first.find(p => p.div) || {}).div || '';
  const league = DB.players.filter(p => p.div === div && p.club);
  const clubAvg = {};
  league.forEach(p => { (clubAvg[p.club] = clubAvg[p.club] || []).push(p.ca); });
  const ranking = Object.entries(clubAvg).map(([c, arr]) => ({ club: c, ca: Math.round(arr.sort((a, b) => b - a).slice(0, 16).reduce((t, x) => t + x, 0) / Math.min(16, arr.length)) }))
    .sort((a, b) => b.ca - a.ca);
  const rank = ranking.findIndex(r => r.club === club) + 1;
  return {
    meta: DB.meta && { gameDate: DB.meta.gameDate, manager: DB.meta.manager, club, game: DB.meta.game, gameVersion: DB.meta.gameVersion, currency: DB.meta.currency, clubId: DB.meta.clubIds && DB.meta.clubIds[club] },
    div, squadSize: squad.length, avgCa: avg(first, p => p.ca), avgPa: avg(first, p => p.pa), avgAge: avg(first, p => p.age),
    wageBill: squad.reduce((t, p) => t + (p.wage || 0), 0), squadValue: squad.reduce((t, p) => t + Math.max(0, p.value || 0), 0),
    stars: [...squad].sort((a, b) => b.ca - a.ca).slice(0, 5).map(lite), prospects: squad.filter(p => p.age <= 21).sort((a, b) => b.pa - a.pa).slice(0, 5).map(lite),
    alerts: alerts.slice(0, 14), need: need.slice(0, 4), leagueRank: rank, leagueSize: ranking.length, ranking: ranking.slice(0, 24),
  };
}

// ---------------- Cheat table ----------------
let CT_CACHE = null;
function parseCT() {
  if (CT_CACHE && CT_CACHE.path === cfg.ctPath) return CT_CACHE;
  try {
    const s = fs.readFileSync(cfg.ctPath, 'utf8');
    const root = { name: 'root', children: [] }; const stack = [root]; let cur = null;
    const re = /<CheatEntry>|<\/CheatEntry>|<Description>"([^"]*)"<\/Description>/g; let m;
    const dec = t => t.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
    while ((m = re.exec(s))) {
      if (m[0] === '<CheatEntry>') { cur = { name: '', children: [] }; stack[stack.length - 1].children.push(cur); stack.push(cur); }
      else if (m[0] === '</CheatEntry>') { stack.pop(); }
      else if (stack.length > 1 && !stack[stack.length - 1].name) stack[stack.length - 1].name = dec(m[1]).replace(/\s*>$/, '').trim();
    }
    const clean = n => ({ name: n.name, children: n.children.filter(c => c.name && !/^[-=]+$/.test(c.name)).map(clean) });
    const run = clean(root).children.find(c => c.name === 'Run Table') || clean(root);
    const cats = [];
    for (const c of run.children) {
      if (['Table Settings', 'Freezer', 'Database List'].includes(c.name)) continue;
      const presets = c.children.find(x => x.name === 'Presets');
      const flat = [];
      const walk = (n, group) => n.children.forEach(ch => (ch.children.length ? walk(ch, ch.name) : flat.push({ group, name: ch.name })));
      if (presets) walk(presets, 'Umum');
      else if (!c.children.some(x => x.children.length)) c.children.forEach(ch => flat.push({ group: 'Umum', name: ch.name }));
      const sections = c.children.filter(x => x.name !== 'Presets' && x.children.length).map(x => ({ name: x.name, count: x.children.length }));
      cats.push({ name: c.name, presets: flat.filter(x => x.name !== '<Not Available>'), sections });
    }
    const total = (s.match(/<CheatEntry>/g) || []).length;
    CT_CACHE = { path: cfg.ctPath, ok: true, total, cats, built: 'FM26 (tdg6661)' };
  } catch (e) { CT_CACHE = { path: cfg.ctPath, ok: false, error: String(e.message || e), cats: [] }; }
  return CT_CACHE;
}

// ---------------- Cakupan cheat ----------------
const Cheats = require('./lib/cheats');
const CH = new Cheats(path.join(DATA_DIR));
async function readLiveDate() {
  try {
    const st = await CH.status(); if (!st.ok) { LIVE_DATE = null; return; }
    const v = await CH.gameDate(); const y = v >>> 16, doy = v & 0x1ff; if (!doy || doy > 367) return; // penghitung hari FM = tanggal layar + 1 (terlihat juga di log mod lain) → kurangi 1
    const iso = new Date(Date.UTC(y, 0, doy - 1)).toISOString().slice(0, 10);
    LIVE_DATE = { iso, pid: st.pid, at: Date.now() }; applyLiveDate();
  } catch { }
}
setTimeout(readLiveDate, 8000); setInterval(readLiveDate, 60000);
CH.getCareer = () => careerKey();
CH.cfgFile = cfile; // youth intake per karier
const { Versi, APP } = require('./lib/versi');
const VS = new Versi(DATA_DIR, CH);
logLine('INFO', `Asisten v${APP.version} untuk FM ${APP.fm}`);
// Pengawas youth intake: cek tiap 30 dtk; hanya memindai saat tanggal game berganti.
let YOUTH_LAST = null, youthBusy = false;
function youthGroups(sc) { // cakupan → kelompok UID per klub (null = semua klub)
  const t = sc.type || 'myclub';
  if (t === 'all') return null;
  const byClub = list => { const m = new Map(); for (const p of list) if (p.club) { if (!m.has(p.club)) m.set(p.club, []); m.get(p.club).push(p.id); } return [...m.values()]; };
  const ok = youthClubFilter(sc); return byClub(DB.players.filter(p => p.club && !p.teamType && p.expires && ok(p.club)));
}
// Kandidat/hasil youth intake tahun ini di cakupan: tim muda (U18/U19) kelahiran (tahun game − 16) ke atas, atau tanpa kontrak & usia ≤ 17.
// Klub dalam cakupan: myclub | club | div (liga tim senior) | nat (negara liga) | all
function youthClubFilter(sc) {
  const t = sc.type || 'myclub', CN = clubNations();
  if (t === 'all') return () => true;
  if (t === 'club') return c => c === sc.value;
  if (t === 'div') return c => (CN.get(c) || {}).div === sc.value;
  if (t === 'nat') return c => (CN.get(c) || {}).nat === sc.value;
  const me = myClub(); return c => c === me;
}
function youthCands(sc, withInfo) {
  if (!DB.players.length || !DB.meta) return withInfo ? {} : [];
  const gy = DB.meta.gameYear || Number(String(DB.meta.gameDate).slice(0, 4)), ok = youthClubFilter(sc);
  const l = DB.players.filter(p => p.club && p.age <= 17 && ok(p.club) && ((p.birthYear >= gy - 16 && [11, 12].includes(p.teamType)) || (!p.expires && !p.wage)));
  if (!withInfo) return l.map(p => p.id);
  const o = {}; for (const p of l) o[p.id] = { name: p.name, club: p.club }; return o;
}
// Jadwal intake untuk cakupan: per negara → jendela, jumlah klub, status
function youthSchedule(sc) {
  if (!DB.meta) return [];
  const ok = youthClubFilter(sc), CN = clubNations(), by = {};
  for (const [club, v] of CN) if (v.nat && ok(club)) (by[v.nat] = by[v.nat] || []).push(club);
  return Object.entries(by).map(([nat, clubs]) => { const y = youthInfo(nat, DB.meta.gameDate); return { nat, clubs: clubs.length, sample: clubs.slice(0, 3), ...(y || { unknown: true }) }; })
    .sort((a, b) => (a.unknown ? 1e9 : a.daysToStart) - (b.unknown ? 1e9 : b.daysToStart));
}
// Pemain yang sedang dibuka di layar FM (ditulis plugin Teknik Oda) → CA/PA untuk badge di atas profil FM.
const OPEN_FILE = path.join(LOCAL, 'TeknikOda', 'eklenti', 'acik-oyuncu.json');
let FMOPEN_C = null, LIVE_C = null;
function fmOpen() {
  let o; try { o = JSON.parse(fs.readFileSync(OPEN_FILE, 'utf8')); } catch { return null; }
  const ck = o.zaman + '|' + DB.loadedAt; if (FMOPEN_C && FMOPEN_C.k === ck) return FMOPEN_C.v;
  const v = fmOpenFind(o); FMOPEN_C = { k: ck, v }; return v;
}
function fmOpenFind(o) {
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const n = norm(o.ad); const [y, m, d] = String(o.dogum || '').split('-').map(Number);
  const doy = y ? Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5) + 1 : 0;
  const pool = [...DB.players, ...DB.staff.filter(s => s.ca)];
  let c = pool.filter(p => norm(p.name) === n); if (y && c.length > 1) { const c2 = c.filter(p => p.birthYear === y); if (c2.length) c = c2; }
  if (doy && c.length > 1) c.sort((a, b) => Math.abs((a.birthDoy || 0) - doy) - Math.abs((b.birthDoy || 0) - doy));
  const p = c[0];
  return { zaman: o.zaman, ad: o.ad, found: !!p, id: p && p.id, name: p && p.name, ca: p && p.ca, pa: p && p.pa, age: p && p.age, club: p && p.club, staff: !!(p && !DB.byId.get(p.id)) };
}
function youthLabel(sc) { const t = sc.type || 'myclub'; return t === 'all' ? 'Semua klub' : t === 'club' ? sc.value : t === 'div' ? 'Liga ' + sc.value : t === 'nat' ? 'Negara ' + sc.value : myClub(); }
setTimeout(() => CH.index().catch(() => {}), 1500); // panaskan indeks memori supaya profil pertama langsung cepat
setInterval(async () => {
  if (youthBusy || VS.locked()) return;
  try { if (careerKnown() && modeNow() !== 'sandbox') return; } catch { return; } // cheat latar (youth/legenda) hanya di Mode Sandbox
  youthBusy = true;
  try { const r = await CH.youthTick(youthGroups, careerKey()); if (r) YOUTH_LAST = { at: Date.now(), ...r }; }
  catch (e) { YOUTH_LAST = { at: Date.now(), error: e.message }; }
  try { const c = CH.youthCfg(); if (c.active) { const r = await CH.youthBoost(youthCands(c.scope || {}), false, youthCands(c.scope || {}, true)); if (r && r.mine) { YOUTH_LAST = { at: Date.now(), kandidat: true, ...r }; logLine('INFO', `youth kandidat: ${r.mine} pemain dinaikkan PA`); } } }
  catch (e) { YOUTH_LAST = { at: Date.now(), error: 'kandidat: ' + e.message }; }
  try { await CH.legendTick(); } catch (e) { logLine('WARN', 'legenda: ' + e.message); }
  finally { youthBusy = false; }
}, 30000);
// Push CA→PA bertahap: CA naik linear selama PUSH_DAYS hari game sampai target (maks 50% jarak). Tidak ada lompatan instan.
const PUSH_DAYS = 90, PUSH_DAYS_BY = { halus: 30, ringan: 60, sedang: 120, cepat: 180 }; let pushBusy = false;
function pushWant(x, gd) { const d = Math.max(0, (Date.parse(gd) - Date.parse(x.from)) / 864e5); return Math.min(x.target, x.start + Math.floor((x.target - x.start) * Math.min(1, d / x.days))); }
// Push Musiman: pemain terdaftar mendapat rencana +MUSIM_PER CA tersebar MUSIM_DAYS hari game (di atas perkembangan alami FM),
// lalu diperbarui otomatis saat selesai. Makin dekat ke PA, makin kecil (maks 40% sisa jarak) — melambat seperti pemain asli.
const MUSIM_PER = 10, MUSIM_DAYS = 300;
function musimRefresh(st, gd) {
  const m = readJSON(cfile('push-musiman.json'), { players: {} }); let add = 0;
  for (const [k, v] of Object.entries(m.players || {})) {
    const uid = Number(k); if (st.plans[uid]) continue; const pl = DB.byId && DB.byId.get(uid); if (!pl || !pl.ca || !pl.pa || pl.pa - pl.ca < 2) continue;
    const amt = Math.max(1, Math.min(v.per || MUSIM_PER, Math.round((pl.pa - pl.ca) * 0.4)));
    st.plans[uid] = { uid, start: pl.ca, target: pl.ca + amt, from: gd, days: MUSIM_DAYS, done: pl.ca, musiman: true }; add++;
  }
  return add;
}
setInterval(async () => {
  if (pushBusy || VS.locked()) return; let F; try { if (!DB.meta || !DB.meta.gameDate || modeNow() !== 'sandbox') return; F = cfile('push-ca.json'); } catch { return; }
  const st = readJSON(F, { plans: {} }), gd = DB.meta.gameDate; st.plans = st.plans || {};
  try { if (musimRefresh(st, gd)) fs.writeFileSync(F, JSON.stringify(st)); } catch (e) { logLine('WARN', 'push musiman: ' + e.message); }
  const list = Object.values(st.plans); if (!list.length) return;
  pushBusy = true;
  try { const due = list.map(x => ({ uid: x.uid, want: pushWant(x, gd) })).filter(x => x.want > (st.plans[x.uid].done || st.plans[x.uid].start)); if (due.length) { const r = await CH.pushStep(due); for (const x of due) st.plans[x.uid].done = x.want; }
    for (const x of list) if ((st.plans[x.uid].done || 0) >= x.target) delete st.plans[x.uid]; fs.writeFileSync(F, JSON.stringify(st)); }
  catch (e) { logLine('WARN', 'push bertahap: ' + e.message); } finally { pushBusy = false; }
}, 30000);
// Update aplikasi: rilis terbaru di github.com/Patimua/asisten-fm27 (cache 6 jam). Tidak mengirim data pengguna apa pun.
let APP_UPD = null, APP_UPD_AT = 0;
const verCmp = (a, b) => { const x = String(a).replace(/^v/, '').split('.').map(Number), y = String(b).replace(/^v/, '').split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
async function appUpdate(force) {
  if (!force && APP_UPD && Date.now() - APP_UPD_AT < 6 * 3600e3) return APP_UPD;
  const r = await fetch('https://api.github.com/repos/Patimua/asisten-fm27/releases/latest', { headers: { 'User-Agent': 'Asisten-FM27', Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('GitHub ' + r.status);
  const j = await r.json(), latest = String(j.tag_name || '').replace(/^v/, ''), setup = (j.assets || []).find(x => /setup.*.exe$/i.test(x.name)) || (j.assets || []).find(x => /.exe$/i.test(x.name));
  APP_UPD = { current: APP.version, latest, newer: !!latest && verCmp(latest, APP.version) > 0, name: j.name || ('Asisten FM27 v' + latest), notes: String(j.body || '').slice(0, 4000), url: j.html_url, asset: setup ? { name: setup.name, size: setup.size, dl: setup.browser_download_url } : null, at: j.published_at };
  APP_UPD_AT = Date.now(); return APP_UPD;
}
// Update senyap (seperti Teknik Oda): hanya untuk salinan yang dipasang lewat Setup (folder = InstallLocation di registry).
// Antarmuka menampilkan "Asisten harus diperbarui" → pengguna klik OK → POST /api/app-update {install:1} → unduh Setup dari
// rilis GitHub resmi → cek ukuran & header → "Setup.exe /silent" (menutup Asisten, menimpa berkas tanpa menyentuh data\,
// menampilkan balon "Update selesai" yang hilang sendiri, lalu membuka Asisten lagi).
const AUTO = { state: 'idle', latest: null, error: null, installed: null };
function installedHere() {
  if (AUTO.installed !== null) return AUTO.installed;
  try {
    const out = require('child_process').execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\AsistenFM27', '/v', 'InstallLocation'], { encoding: 'utf8', windowsHide: true });
    const m = /InstallLocation\s+REG_\w+\s+(.+)/.exec(out); AUTO.installed = !!m && path.resolve(m[1].trim()).toLowerCase() === path.resolve(__dirname).toLowerCase();
  } catch { AUTO.installed = false; }
  return AUTO.installed;
}
async function installUpdate() {
  if (!installedHere() || AUTO.state === 'downloading' || AUTO.state === 'installing') return;
  const u = await appUpdate(); if (!u.newer || !u.asset || !u.asset.dl) return;
  if (!/^https:\/\/github\.com\/Patimua\/asisten-fm27\/releases\/download\//.test(u.asset.dl)) return logLine('WARN', 'update: tautan unduhan tidak dikenal');
  AUTO.state = 'downloading'; AUTO.latest = u.latest; AUTO.error = null;
  try {
    const r = await fetch(u.asset.dl, { headers: { 'User-Agent': 'Asisten-FM27' }, signal: AbortSignal.timeout(180000) });
    if (!r.ok) throw new Error('unduh ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length !== u.asset.size || buf.slice(0, 2).toString() !== 'MZ') throw new Error('berkas unduhan tidak utuh (' + buf.length + ' / ' + u.asset.size + ' byte)');
    const dir = path.join(DATA_DIR, 'update'); fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(dir)) try { fs.rmSync(path.join(dir, f), { force: true }); } catch { }
    const exe = path.join(dir, 'Setup Asisten FM27 v' + u.latest + '.exe'); fs.writeFileSync(exe, buf);
    AUTO.state = 'installing'; logLine('INFO', `update senyap ${APP.version} → ${u.latest}`);
    setTimeout(() => { // beri waktu antarmuka menerima status sebelum installer menutup Asisten
      try { require('child_process').spawn(exe, ['/silent'], { detached: true, stdio: 'ignore', windowsHide: true, cwd: dir }).unref(); }
      catch (e) { AUTO.state = 'error'; AUTO.error = e.message; logLine('WARN', 'update: ' + e.message); }
    }, 1500);
  } catch (e) { AUTO.state = 'error'; AUTO.error = e.message; logLine('WARN', 'update: ' + e.message); }
}
// Catatan dari installer senyap (data\update-done.json) → antarmuka menampilkan "sudah diperbarui" sekali
function updateDone() { try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'update-done.json'), 'utf8')); } catch { return null; } }
// Cek berkala: ada versi baru → balon "Asisten harus diperbarui" sekali per versi (tombol OK ada di jendela Asisten)
async function updateNotice() {
  if (!installedHere()) return; const u = await appUpdate(); if (!u.newer) return;
  const f = path.join(DATA_DIR, 'update-notif.json'); if (readJSON(f, {}).v === u.latest) return;
  fs.writeFileSync(f, JSON.stringify({ v: u.latest, at: new Date().toISOString() }));
  notify('Asisten FM27 harus diperbarui', `Versi ${u.latest} tersedia. Buka Asisten lalu klik OK, pembaruan berjalan sendiri di latar.`);
}
setTimeout(() => updateNotice().catch(e => logLine('WARN', 'cek update: ' + e.message)), 20000);
setInterval(() => updateNotice().catch(e => logLine('WARN', 'cek update: ' + e.message)), 6 * 3600e3 + 60e3);
function resolveScope(s) {
  const pool = s.kind === 'S' ? DB.staff : DB.players;
  const maxAge = s.maxAge ? Number(s.maxAge) : 999, minAge = s.minAge ? Number(s.minAge) : 0;
  let rows;
  switch (s.type) {
    case 'person': rows = pool.filter(x => x.id === Number(s.value)); break;
    case 'myclub': rows = pool.filter(x => x.club === myClub()); break;
    case 'club': rows = pool.filter(x => x.club === s.value); break;
    case 'div': rows = pool.filter(x => x.div === s.value); break;
    case 'nat': rows = pool.filter(x => (x.nat || []).includes(s.value)); break;
    case 'all': rows = pool; break;
    default: rows = [];
  }
  return rows.filter(x => (x.age || 0) <= maxAge && (x.age || 0) >= minAge);
}


// ---------------- Buka di game lewat plugin dalam-game Teknik Oda (format flag v1.0.10) ----------------
const EKLENTI = path.join(process.env.LOCALAPPDATA || '', 'TeknikOda', 'eklenti');
let OPEN_BUSY = false;
function odaPlugin() {
  const kalp = path.join(EKLENTI, 'kalp.txt');
  if (!fs.existsSync(kalp)) return { ok: false, why: 'Plugin dalam-game Teknik Oda belum terpasang' };
  const age = (Date.now() - fs.statSync(kalp).mtimeMs) / 1000;
  let game = ''; try { game = JSON.parse(fs.readFileSync(kalp, 'utf8')).oyun || ''; } catch {}
  if (age > 90) return { ok: false, why: 'Plugin dalam-game Teknik Oda tidak memberi sinyal sejak ' + Math.round(age) + ' dtk — FM sedang sibuk/tertutup, atau plugin Teknik Oda di FM belum aktif (Teknik Oda → Settings → Cards inside FM). Profil tetap bisa dibuka: FM difokuskan, lalu cari pemainnya manual.', game };
  if (game && !/^27./.test(game)) return { ok: false, why: 'Plugin Teknik Oda berjalan di FM ' + game + ', bukan FM27', game };
  return { ok: true, game };
}
async function openInGame(person, kind) {
  const st = odaPlugin(); if (!st.ok) return { ok: false, pesan: st.why };
  if (!person || person.dbi == null) return { ok: false, pesan: 'Nomor database (dbi) orang ini tidak ada di data' };
  if (OPEN_BUSY) return { ok: false, pesan: 'Permintaan sebelumnya masih diproses' };
  OPEN_BUSY = true;
  try {
    const anchor = (DB.players.find(x => x.club === myClub() && x.teamType === 0 && x.dbi !== person.dbi) || person).dbi;
    const flag = path.join(EKLENTI, 'oyunda-ac.flag'), yanit = path.join(EKLENTI, 'oyunda-ac-yanit.json');
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    let r = {};
    // Plugin Teknik Oda menanyakan status laga ke FM sebelum membuka profil; di FM 27.2 jawaban itu kadang terlambat → coba sampai 3 kali
    for (let k = 0; k < 3; k++) {
      if (k) await sleep(1200);
      const t0 = Date.now(); fs.writeFileSync(flag, `ac;${person.dbi};<link=;${anchor}`);
      while (fs.existsSync(flag) && Date.now() - t0 < 6000) await sleep(50);
      if (fs.existsSync(flag)) { try { fs.unlinkSync(flag); } catch {} return { ok: false, pesan: 'FM tidak merespons (jangan minimalkan jendela FM)' }; }
      r = {};
      while (Date.now() - t0 < 9000) { try { r = JSON.parse(fs.readFileSync(yanit, 'utf8')); if ((r.zaman || 0) >= t0 - 1000) break; } catch {} await sleep(100); }
      if (r.tamam || !/durumu/.test(r.hata || '')) break;
    }
    if (r.tamam) return { ok: true, pesan: 'Profil dibuka di FM27' };
    let why = r.hata || 'plugin tidak memberi jawaban';
    if (/durumu/.test(why)) why = 'FM tidak menjawab pertanyaan status laga dari Teknik Oda (sudah dicoba 3×). Teknik Oda v1.1.1 belum resmi mendukung FM 27.2. Pastikan FM tidak sedang memproses hari/berlibur, lalu coba lagi; bila tetap gagal, tunggu update Teknik Oda';
    else if (/yok/.test(why)) why = 'layar FM tidak memuat nama yang bisa diklik; buka layar Skuad atau Portal';
    return { ok: false, pesan: why };
  } finally { OPEN_BUSY = false; }
}

// ---------------- Proses ----------------
function processRunning(name) {
  return new Promise(res => execFile('tasklist', ['/FI', `IMAGENAME eq ${name}`, '/NH'], { windowsHide: true }, (e, out) => res(!e && out.toLowerCase().includes(name.toLowerCase()))));
}
function launch(exe, args = []) {
  if (!fs.existsSync(exe)) return { ok: false, error: 'File tidak ditemukan: ' + exe };
  const ch = spawn(exe, args, { detached: true, stdio: 'ignore', cwd: path.dirname(exe) });
  ch.on('error', () => {}); ch.unref();
  return { ok: true };
}

// ---------------- HTTP ----------------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const body = req => new Promise(r => { let b = ''; req.on('data', c => (b += c)); req.on('end', () => { try { r(JSON.parse(b || '{}')); } catch { r({}); } }); });

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const q = Object.fromEntries(u.searchParams);
  const p = u.pathname;
  try {
    if (p === '/api/status') {
      const [fm, reader] = await Promise.all([processRunning('fm.exe'), processRunning('TeknikOda.exe')]);
      let dumpAge = null; try { dumpAge = Date.now() - fs.statSync(cfg.dumpPath).mtimeMs; } catch {}
      return send(res, 200, { ok: !DB.error, error: DB.error, meta: DB.meta && { ...DB.meta, clubIds: undefined }, players: DB.players.length, staff: DB.staff.length, loadedAt: DB.loadedAt, dumpAge, fm, reader, club: myClub(), clubId: DB.meta && DB.meta.clubIds ? DB.meta.clubIds[myClub()] : null, clubs: DB.clubs, oda: odaStatus(), youth: myYouth(), notif: NOTIF_LAST,
        paths: Object.fromEntries(Object.keys(DEFAULTS).filter(k => k !== 'club').map(k => [k, { value: cfg[k], exists: fs.existsSync(cfg[k]) }])) });
    }
    if (p === '/api/mode') { // Mode Karier: GET = status, POST {mode} = pilih (sekali per save)
      const known = careerKnown(), jobless = known && !myClub();
      const cur = known ? modeRec() : null;
      if (req.method === 'POST') {
        if (!known) return send(res, 409, { error: 'Save belum terbaca dari Teknik Oda. Muat save di FM dan tunggu Teknik Oda selesai membaca.' });
        if (cur) return send(res, 409, { error: 'Mode karier save ini sudah dipilih (' + MD.MODES[cur.mode].name + ') dan tidak bisa diubah.' });
        const b = await body(req); if (!MD.MODES[b.mode]) return send(res, 400, { error: 'Mode tidak dikenal' });
        const rec = { mode: b.mode, at: new Date().toISOString(), gameDate: DB.meta.gameDate || null, club: myClub() || null, manager: DB.meta.manager || null, managerDbi: DB.meta.managerDbi || null, career: careerKey() };
        fs.writeFileSync(MODE_FILE(), JSON.stringify(rec, null, 1)); KUNCI_LAST = null; kunciEditorSync();
        if (b.mode !== 'sandbox') { try { const c = CH.youthCfg(); if (c.active) { c.active = false; CH.youthSave(c); } } catch { } }
        logLine('INFO', 'mode karier ' + rec.career + ' = ' + b.mode);
        return send(res, 200, { known, jobless, ...rec, policy: MD.policy() });
      }
      return send(res, 200, { known, jobless, career: known ? careerKey() : null, ...(cur || { mode: null }), club: known ? (myClub() || null) : null, manager: DB.meta && DB.meta.manager || null, policy: MD.policy() });
    }
    if (p === '/api/shutdown' && req.method === 'POST') { send(res, 200, { ok: true }); setTimeout(() => process.exit(0), 200); return; }
    // Kolom CA/PA di tabel FM (native/kolom.exe): nama hasil OCR → "ca pa" per baris ("-" bila tidak dikenali)
    if (p === '/api/kolom' && req.method === 'POST') {
      const b = await body(req); const names = Array.isArray(b.names) ? b.names.slice(0, 400) : [];
      if (b.strict) return send(res, 200, { rows: names.map(n => { const x = kolomStrict(String(n || '')); return x ? x.ca + ' ' + x.pa : '-'; }) });
      return send(res, 200, { rows: names.map(n => { const x = kolomMatch(String(n || ''), b.pos); return x ? x.ca + ' ' + x.pa : '-'; }) });
    }
    if (p === '/api/fmopen') {
      const o = fmOpen() || { found: false };
      if (o.found && !o.staff) {
        if (!LIVE_C || LIVE_C.id !== o.id || Date.now() - LIVE_C.at > 1500) { try { const l = await CH.liveCaPa(o.id); LIVE_C = { id: o.id, at: Date.now(), l }; } catch { LIVE_C = { id: o.id, at: Date.now(), l: null }; } }
        if (LIVE_C.l) return send(res, 200, { ...o, ...LIVE_C.l, live: true });
      }
      return send(res, 200, o);
    }
    if (p === '/api/notif-test') { notify('⚽ Uji notifikasi', 'Balon Asisten FM27 tampil di pojok kanan bawah jendela FM.'); return send(res, 200, { ok: true }); }
    if (p === '/api/reload') { DB.mtime = 0; loadDump(); return send(res, 200, { ok: !DB.error, error: DB.error }); }
    if (DB.error && p.startsWith('/api/') && !['/api/settings', '/api/cheats', '/api/launch'].includes(p)) return send(res, 503, { error: DB.error });
    if (p === '/api/dashboard') return send(res, 200, dashboard());
    if (p === '/api/kantor') {
      if (!myClub()) { // menganggur: tampilkan lowongan manajer, bukan data karier lain
        const reps = clubReps(), hasMgr = new Set(DB.staff.filter(x => x.job === 'Manager' && x.club).map(x => x.club));
        const clubs = {}; for (const pl of DB.players) if (pl.club && !pl.teamType) (clubs[pl.club] = clubs[pl.club] || { club: pl.club, div: pl.div || '', cas: [] }).cas.push(pl.ca || 0);
        const vac = Object.values(clubs).filter(c => !hasMgr.has(c.club) && c.cas.length >= 11).map(c => { const top = c.cas.sort((x, y) => y - x).slice(0, 16); return { club: c.club, div: c.div, rep: reps[c.club] || 0, ca: Math.round(top.reduce((t, x) => t + x, 0) / top.length), n: c.cas.length, clubId: DB.meta && DB.meta.clubIds ? DB.meta.clubIds[c.club] : null }; }).sort((x, y) => y.rep - x.rep).slice(0, 60);
        return send(res, 200, { ok: false, unemployed: true, manager: DB.meta && DB.meta.manager, gameDate: DB.meta && DB.meta.gameDate, vacancies: vac, dash: dashboard() });
      }
      const src = LT.findSrc(LOCAL, myClub()), ofis = src ? readJSON(src.ofis, null) : null;
      const dash = dashboard();
      if (!ofis) return send(res, 200, { ok: false, error: 'Data karier Teknik Oda (ofis.json) belum ada — buka Teknik Oda & muat save.', dash });
      const season = src.season ? readJSON(src.season, null) : null, club = myClub();
      let latihan = null; try { latihan = LT.build({ ofis, season, players: DB.players.filter(x => x.club === club), staff: DB.staff.filter(x => x.club === club), offset: 0, gameDate: DB.meta && DB.meta.gameDate, metode: ltMetode() }); } catch (e) { logLine('WARN', 'kantor/latihan: ' + e.message); }
      return send(res, 200, { ...KT.build({ E, DB, club, lite, dash, ofis, season, targets: readJSON(TF_FILE(), []), shortlist: readJSON(SHORT_FILE(), []), latihan }), dash });
    }
    if (p === '/api/search') return send(res, 200, search(q));
    if (p === '/api/attrmeta') return send(res, 200, { groups: E.GROUPS, labels: E.ATTR_LABEL, divs: [...new Set(DB.players.map(x => x.div).filter(Boolean))].sort(), nats: [...new Set(DB.players.flatMap(x => x.nat || []))].sort() });
    if (p === '/api/latihan/metode' && req.method === 'POST') { const b = await body(req); fs.writeFileSync(LT_METODE, JSON.stringify({ metode: b.metode === 'klasik' ? 'klasik' : 'optimal' })); return send(res, 200, { metode: ltMetode() }); }
    if (p === '/api/latihan') {
      const src = LT.findSrc(LOCAL, myClub());
      if (!src) return send(res, 200, { ok: false, error: !myClub() ? 'Anda sedang tanpa klub di save ini. Jadwal latihan muncul lagi setelah Anda menerima pekerjaan di FM — lihat daftar lowongan di Ruang Manajer.' : 'Data karier Teknik Oda untuk klub ini belum ada. Buka Teknik Oda, muat save di FM, lalu tunggu Teknik Oda selesai membaca.' });
      const ofis = readJSON(src.ofis, null), season = src.season ? readJSON(src.season, null) : null;
      if (!ofis) return send(res, 200, { ok: false, error: 'Berkas ofis.json Teknik Oda tidak terbaca. Coba lagi beberapa detik lagi.' });
      const club = myClub();
      const r = LT.build({ ofis, season, players: DB.players.filter(x => x.club === club), staff: DB.staff.filter(x => x.club === club), offset: Math.max(0, Math.min(3, Number(q.w) || 0)), gameDate: DB.meta && DB.meta.gameDate, metode: ltMetode() });
      r.updated = ofis.zaman || new Date(src.mtime).toISOString();
      r.cek = ((readJSON(LT_FILE(), {}).cek) || {})[r.week.start] || {};
      try { r.program = PR.build({ local: LOCAL, ofis, gameDate: DB.meta && DB.meta.gameDate }); r.program.applied = readJSON(cfile('program-diterapkan.json'), {}); } catch (e) { r.program = { ok: false, error: e.message }; logLine('WARN', 'program mingguan: ' + e.message); }
      return send(res, 200, r);
    }
    if (p === '/api/apa-baru') { const fl = path.join(DATA_DIR, 'baru-diperbarui.flag'); const baru = fs.existsSync(fl); if (baru) { try { fs.unlinkSync(fl); } catch { } } return send(res, 200, { baru }); } // dipasang installer saat update senyap
    if (p === '/api/changelog') { try { return send(res, 200, { md: fs.readFileSync(path.join(__dirname, 'CHANGELOG.md'), 'utf8') }); } catch { return send(res, 200, { md: '' }); } }
    if (p === '/api/jembatan') {
      if (req.method === 'POST') { const b = await body(req); const lines = (b.lines || []).map(String).filter(Boolean).slice(0, 200); if (!lines.length) return send(res, 400, { error: 'tidak ada perintah' }); return send(res, 200, await jembatan(lines)); }
      return send(res, 200, { status: jembatanStatus() });
    }
    // Cetakan event di plugin Jembatan sudah ada untuk save ini? (dipakai UI untuk menunggu pengguna mengganti fokus sekali)
    if (p === '/api/jembatan/punya') { const r = await jembatan(['punya ' + Number(q.id || 1280659764)]); const m = r.ok && r.hasil.match(/punya [0-9]+ (ya|tidak|lain)/); return send(res, 200, { ok: !!m, punya: m ? m[1] === 'ya' : false, status: m ? m[1] : null, error: r.ok ? (m ? null : 'Plugin Jembatan perlu diperbarui (versi logika 1.3)') : r.error }); }
    if (p === '/api/latihan/oda' && req.method === 'POST') { // Jadwal sesi harian Asisten → FM lewat Teknik Oda. {range: minggu|n|setengah|semusim, n, dry} atau {undo:true}
      const b = await body(req); const UF = cfile('latihan-oda-undo.json');
      if (laga()) return send(res, 200, { ok: false, error: 'Sedang di dalam laga. Coba lagi setelah laga selesai.' });
      try {
        if (b.undo) { const u = readJSON(UF, []); if (!u.length) return send(res, 200, { ok: false, error: 'Tidak ada perubahan yang bisa dibatalkan.' }); const r = await LO.apply(u, false); if (!r.stop) fs.writeFileSync(UF, '[]'); logLine('INFO', 'latihan oda dibatalkan: ' + r.applied); return send(res, 200, { ok: true, ...r }); }
        const count = b.range === 'semusim' ? 38 : b.range === 'setengah' ? 19 : b.range === 'n' ? Math.max(1, Math.min(38, Number(b.n) || 2)) : 1;
        const src = LT.findSrc(LOCAL, myClub()), ofis = src ? readJSON(src.ofis, null) : null, season = src && src.season ? readJSON(src.season, null) : null;
        if (!ofis) return send(res, 200, { ok: false, error: 'Data Teknik Oda untuk klub ini belum ada.' });
        const club = myClub(), args = { ofis, season, players: DB.players.filter(x => x.club === club), staff: DB.staff.filter(x => x.club === club), gameDate: DB.meta && DB.meta.gameDate, metode: ltMetode() };
        const weeks = []; for (let o = 0; o < count; o++) { const d = LT.build({ ...args, offset: o }); weeks.push({ start: d.week.start, label: d.week.label, days: d.days }); }
        const fmw = await LO.readWeeks(weeks.map(w => w.start));
        const avail = weeks.filter(w => fmw[w.start]);
        const { changes, rows } = LO.diffPlan(avail, fmw);
        const out = { ok: true, weeks: weeks.length, readable: avail.length, changes: changes.length, rows };
        if (!changes.length) return send(res, 200, { ...out, dry: true, note: 'Tidak ada sesi yang perlu diubah (hari yang sudah lewat & hari laga dilewati).' });
        // Uji kering satu perubahan dulu: bila FM menolak semua (mis. latihan dipegang Asisten Manajer), beri tahu sebelum apa pun dikirim
        const block = await LO.check(changes[0]);
        if (block) return send(res, 200, { ...out, ok: false, dry: true, error: block });
        if (b.dry) return send(res, 200, { ...out, dry: true });
        const r = await LO.apply(changes, false);
        const old = readJSON(UF, []); fs.writeFileSync(UF, JSON.stringify([...r.undo, ...old].slice(0, 2000)));
        logLine('INFO', 'latihan oda: ' + r.applied + '/' + r.sent + ' sesi diterapkan');
        return send(res, 200, { ...out, ...r, undo: undefined, canUndo: r.undo.length });
      } catch (e) { return send(res, 200, { ok: false, error: e.message }); }
    }
    if (p === '/api/latihan/push' && req.method === 'POST') { // Push Latihan: latihan individu tercepat ke PA, lewat plugin Teknik Oda
      const b = await body(req); const club = myClub(); const want = new Set((b.ids || []).map(Number));
      if (laga()) return send(res, 200, { ok: false, error: 'Sedang di dalam laga. Coba lagi setelah laga selesai.' });
      const src = LT.findSrc(LOCAL, club), season = src && src.season ? readJSON(src.season, null) : null;
      const d = ID.build({ E, players: DB.players.filter(x => x.club === club), staff: DB.staff.filter(x => x.club === club), season, club, metode: ltMetode() });
      const rows = d.rows.filter(r => want.size ? want.has(r.id) : true);
      const list = rows.map(r => ({ p: DB.byId.get(r.id), rec: r })).filter(x => x.p && x.p.club === club);
      if (!list.length) return send(res, 200, { ok: false, error: 'Push Latihan hanya untuk pemain klub Anda.' });
      try { const r = await PL.push(list); logLine('INFO', 'push latihan: ' + r.applied + ' perubahan, gagal ' + r.failed); return send(res, 200, r); }
      catch (e) { return send(res, 200, { ok: false, error: e.message }); }
    }
    if (p === '/api/latihan/terapkan-individu' && req.method === 'POST') {
      // Pasang "Fokus Tambahan" rekomendasi ke FM lewat plugin Jembatan (memutar ulang event ganti-fokus FM sendiri)
      const b = await body(req); const ids = Array.isArray(b.ids) && b.ids.length ? new Set(b.ids.map(Number)) : null;
      const src = LT.findSrc(LOCAL, myClub()), season = src && src.season ? readJSON(src.season, null) : null, club = myClub();
      const d = ID.build({ E, players: DB.players.filter(x => x.club === club), staff: DB.staff.filter(x => x.club === club), season, club, metode: ltMetode() });
      const pick = d.rows.filter(r => (!ids || ids.has(r.id)) && (!b.team || r.team === b.team));
      const ok = pick.filter(r => r.pers && r.fmFocus), skipped = pick.filter(r => !(r.pers && r.fmFocus)).map(r => ({ name: r.name, why: !r.pers ? 'regen (nomor internal belum diketahui)' : r.role && r.role.pos === 'GK' ? 'kiper (katalog fokus kiper belum direkam)' : 'tidak ada fokus yang dibutuhkan' }));
      if (!ok.length) return send(res, 200, { ok: false, error: 'Tidak ada pemain yang bisa diterapkan.', skipped });
      const r = await jembatan(ok.map(x => `replay 1280659764 pers=${x.pers} set=1916366157/1886680684:n:${x.fmFocus.id};1916366157/1903577654:s:${x.fmFocus.name}`));
      if (!r.ok) return send(res, 200, { ok: false, error: r.error, skipped });
      const lines = r.hasil.split('\n').filter(l => /^(OK replay|GAGAL)/.test(l)), fail = lines.filter(l => l.startsWith('GAGAL'));
      if (fail.length && /belum ada cetakan/.test(fail[0])) return send(res, 200, { ok: false, needTemplate: true, error: 'FM belum punya contoh perintah ganti fokus di sesi ini. Di FM: buka profil satu pemain → Latihan → ganti Fokus Tambahan sekali.', skipped });
      const log = readJSON(cfile('fokus-diterapkan.json'), {}); const at = new Date().toISOString();
      ok.forEach((x, i) => { if (lines[i] && lines[i].startsWith('OK')) log[x.id] = { id: x.fmFocus.id, name: x.fmFocus.name, at }; });
      fs.writeFileSync(cfile('fokus-diterapkan.json'), JSON.stringify(log));
      logLine('INFO', `fokus individu diterapkan ke FM: ${ok.length - fail.length} pemain, gagal ${fail.length}`);
      return send(res, 200, { ok: true, applied: ok.length - fail.length, failed: fail.length, failDetail: fail.slice(0, 5), skipped });
    }
    // Cetakan "pilih program" harus dari jadwal TIM UTAMA (bukan U21/U18): 27 Nov, cetakan dari tim muda membuat FM crash/blank
    if (p === '/api/latihan/program-cetakan') { return send(res, 200, await programCetakan()); }
    if (p === '/api/latihan/terapkan-program' && req.method === 'POST') {
      // Program mingguan → FM lewat Teknik Oda (antrenman-yaz), jalur aman yang sama dengan Toby. {starts:[minggu]} atau {undo:true}
      const b = await body(req); const UF = cfile('program-oda-undo.json'), gd = DB.meta && DB.meta.gameDate;
      if (laga()) return send(res, 200, { ok: false, error: 'Sedang di dalam laga. Coba lagi setelah laga selesai.' });
      if (PR_BUSY) return send(res, 200, { ok: false, error: 'Masih memasang program sebelumnya, tunggu sebentar.' });
      PR_BUSY = true;
      try {
        if (b.undo) { const r = await PR.odaUndo(PL.oda, readJSON(UF, []), gd); if (r.ok) fs.writeFileSync(UF, '[]'); logLine('INFO', 'program mingguan dikembalikan: ' + (r.applied || 0)); return send(res, 200, r); }
        const src = LT.findSrc(LOCAL, myClub()); const ofis = src ? readJSON(src.ofis, null) : null;
        if (!ofis) return send(res, 200, { ok: false, error: 'Data Teknik Oda untuk klub ini belum ada.' });
        const rd = await PL.oda('antrenman-oku', gd ? { oyunTarihi: gd } : {}, 90000); // baca segar: katalog & nama program minggu ini
        if (!rd.tamam) return send(res, 200, { ok: false, error: 'Jadwal FM tidak terbaca: ' + (rd.hata || '?') });
        if (rd.takimTur !== 0) return send(res, 200, { ok: false, error: 'Teknik Oda membaca jadwal tim lain (bukan tim utama). Buka jadwal tim utama di FM, lalu coba lagi.' });
        const plan = PR.build({ local: LOCAL, ofis, gameDate: gd });
        if (plan.source !== 'oda') return send(res, 200, { ok: false, error: 'Kalender latihan FM belum terbaca. Coba lagi sebentar lagi.' });
        const r = await PR.odaApply(PL.oda, plan, b.starts, gd);
        if (r.undo && r.undo.length) fs.writeFileSync(UF, JSON.stringify(r.undo));
        if (r.applied) { const log = readJSON(cfile('program-diterapkan.json'), {}), at = new Date().toISOString(); for (const w of r.weeks) log[w.start || w.week] = { name: w.name, at }; fs.writeFileSync(cfile('program-diterapkan.json'), JSON.stringify(log)); }
        logLine('INFO', 'program mingguan (Oda): ' + (r.applied || 0) + ' minggu' + (r.failed && r.failed.length ? ', gagal ' + r.failed.length + ' (' + r.failed[0].why + ')' : '') + (r.error ? ' — ' + r.error : ''));
        return send(res, 200, { ...r, undo: undefined, canUndo: !!(r.undo && r.undo.length) });
      } catch (e) { return send(res, 200, { ok: false, error: e.message }); }
      finally { PR_BUSY = false; }
    }
    if (p === '/api/latihan/individu') {
      const src = LT.findSrc(LOCAL, myClub()), season = src && src.season ? readJSON(src.season, null) : null, club = myClub();
      return send(res, 200, { ...ID.build({ E, players: DB.players.filter(x => x.club === club), staff: DB.staff.filter(x => x.club === club), season, club, metode: ltMetode() }), applied: readJSON(cfile('fokus-diterapkan.json'), {}), jembatan: jembatanStatus() });
    }
    if (p === '/api/latihan/cek' && req.method === 'POST') {
      const b = await body(req); const d = readJSON(LT_FILE(), {}); d.cek = d.cek || {};
      const w = d.cek[b.week] = d.cek[b.week] || {}; if (b.on) w[b.key] = true; else delete w[b.key];
      const keep = Object.keys(d.cek).sort().slice(-12); d.cek = Object.fromEntries(keep.map(k => [k, d.cek[k]]));
      fs.writeFileSync(LT_FILE(), JSON.stringify(d)); return send(res, 200, { ok: true });
    }
    if (p === '/api/squad') { const c = q.club || myClub(); return send(res, 200, { club: c, rows: DB.players.filter(x => x.club === c).sort((a, b) => b._bpr - a._bpr).map(lite) }); }
    if (p === '/api/mentor') { // Mentoring: kelompok mentor, pemain beracun, calon promosi, mentor di pasar (hanya baca)
      const c = q.club || myClub(); if (!c) return send(res, 200, { club: null, error: 'Belum ada klub. Mentoring butuh skuad klub Anda.' });
      const src = LT.findSrc(LOCAL, c), season = src && src.season ? readJSON(src.season, null) : null;
      const opt = {}; for (const k of ['maxMenteeAge', 'minMentorAge']) if (q[k] && Number(q[k]) > 0) opt[k] = Number(q[k]);
      const budget = Number(q.budget) || 0;
      const market = DB.players.filter(x => x.club && x.club !== c && x.age >= 26 && x.age <= 35 && !x.teamType && (!budget || (x.value > 0 && x.value <= budget)));
      const d = MT.build({ players: DB.players.filter(x => x.club === c), season, market, opt });
      return send(res, 200, { club: c, budget, ...d });
    }
    if (p === '/api/mentor/pasang' && req.method === 'POST') { // pasang satu kelompok mentor ke FM lewat Teknik Oda (bukan cheat: sama seperti mengatur di FM)
      const b = await body(req); const club = myClub();
      if (laga()) return send(res, 200, { ok: false, error: 'Sedang di dalam laga. Coba lagi setelah laga selesai.' });
      const list = (b.ids || []).map(Number).map(id => DB.byId.get(id)).filter(x => x && x.club === club).map(x => ({ name: x.name, dbi: x.dbi }));
      if (list.length !== (b.ids || []).length) return send(res, 200, { ok: false, error: 'Hanya pemain klub Anda yang bisa dimasukkan.' });
      try { const r = await MP.pasang(list, cfile('mentor-batal.json')); logLine('INFO', 'mentor pasang ' + list.map(x => x.name).join(', ') + ' → ' + (r.ok ? 'ok grup ' + r.grup : r.error)); return send(res, 200, r); }
      catch (e) { return send(res, 200, { ok: false, error: e.message }); }
    }
    if (p === '/api/mentor/ganti-semua' && req.method === 'POST') { // ganti semua kelompok FM dengan saran (kelompok lama dicadangkan)
      const b = await body(req); const club = myClub();
      if (laga()) return send(res, 200, { ok: false, error: 'Sedang di dalam laga. Coba lagi setelah laga selesai.' });
      const groups = (b.groups || []).map(ids => (ids || []).map(Number).map(id => DB.byId.get(id)).filter(x => x && x.club === club).map(x => ({ name: x.name, dbi: x.dbi })));
      if (!groups.length || groups.some((g, i) => g.length !== (b.groups[i] || []).length)) return send(res, 200, { ok: false, error: 'Hanya pemain klub Anda yang bisa dimasukkan.' });
      try { const r = await MP.gantiSemua(groups, cfile('mentor-batal.json'), cfile('mentor-cadangan.json')); logLine('INFO', 'mentor ganti semua: hapus ' + (r.removed || 0) + ', pasang ' + (r.res || []).filter(x => x.ok).length + '/' + groups.length + (r.error ? ' — ' + r.error : '')); return send(res, 200, r); }
      catch (e) { return send(res, 200, { ok: false, error: e.message }); }
    }
    if (p === '/api/mentor/pulihkan' && req.method === 'POST') {
      if (laga()) return send(res, 200, { ok: false, error: 'Sedang di dalam laga. Coba lagi setelah laga selesai.' });
      try { const r = await MP.pulihkanSemua(cfile('mentor-batal.json'), cfile('mentor-cadangan.json')); logLine('INFO', 'mentor pulihkan: ' + (r.made || 0) + '/' + (r.total || 0) + (r.error ? ' — ' + r.error : '')); return send(res, 200, r); }
      catch (e) { return send(res, 200, { ok: false, error: e.message }); }
    }
    if (p === '/api/mentor/batal' && req.method === 'POST') {
      if (laga()) return send(res, 200, { ok: false, error: 'Sedang di dalam laga. Coba lagi setelah laga selesai.' });
      try { const r = await MP.batal(cfile('mentor-batal.json')); logLine('INFO', 'mentor batal → ' + (r.ok ? 'ok' : r.error)); return send(res, 200, r); }
      catch (e) { return send(res, 200, { ok: false, error: e.message }); }
    }
    if (p === '/api/mentor/fm') { // kelompok mentor yang sekarang ada di FM (hanya baca)
      try { const mine = DB.players.filter(x => x.club === myClub() && !x.teamType && x.dbi > 0 && x.dbi < 4294967295); const byDbi = new Map(mine.map(x => [x.dbi, x]));
        const st = await MP.status(mine.slice(0, 40).map(x => x.dbi));
        return send(res, 200, { ok: true, izin: true, cadangan: fs.existsSync(cfile('mentor-cadangan.json')), gruplar: (st.gruplar || []).map(g => ({ sira: g.sira, enFazla: g.enFazla, pemain: (g.oyuncular || []).map(d => { const x = byDbi.get(d); return x ? { id: x.id, name: x.name } : { name: '#' + d }; }) })), batal: (() => { try { return JSON.parse(fs.readFileSync(cfile('mentor-batal.json'), 'utf8'))[0] || null; } catch { return null; } })() }); }
      catch (e) { return send(res, 200, { ok: false, error: e.message }); }
    }
    if (p === '/api/fasilitas') { // Fasilitas klub + perbandingan liga, dibaca dari memori FM (hanya baca)
      const c = q.club || myClub(); if (!c) return send(res, 200, { club: null, error: 'Belum ada klub. Buka halaman ini saat melatih klub, atau pilih klub lain di bawah.' });
      const cn = clubNations(), me = cn.get(c); if (!me) return send(res, 200, { club: c, error: 'Klub tidak ditemukan di data save.' });
      const key = c + '|' + DB.loadedAt; if (FAC_CACHE.key === key && Date.now() - FAC_CACHE.at < 10 * 60e3 && !q.force) return send(res, 200, FAC_CACHE.data);
      const rep = clubReps(); const sen = {}; for (const x of DB.players) if (x.club && !x.teamType) (sen[x.club] = sen[x.club] || []).push(x);
      const league = [...cn.entries()].filter(([k, v]) => v.div === me.div && sen[k] && sen[k].length >= 11).map(([k]) => k);
      if (!league.includes(c)) league.push(c);
      const groups = league.map(k => ({ club: k, uids: (sen[k] || []).sort((a, b) => b.ca - a.ca).slice(0, 4).map(x => x.id) }));
      let fac; try { fac = await CH.facilities(groups); } catch (e) { return send(res, 200, { club: c, error: 'FM27 belum terbaca: ' + e.message }); }
      const rows = league.map(k => ({ club: k, clubId: DB.meta && DB.meta.clubIds ? DB.meta.clubIds[k] : null, rep: rep[k] || 0, mine: k === c, ...(fac[k] || {}), ok: !!fac[k] })).filter(r => r.ok);
      const data = { club: c, div: me.div, nation: me.nat, mine: rows.find(r => r.mine) || null, rows, clubs: DB.clubs, at: new Date().toISOString() };
      FAC_CACHE = { key, at: Date.now(), data }; return send(res, 200, data);
    }
    if (p.startsWith('/api/similar/')) { const x = DB.byId.get(Number(p.split('/').pop())); return send(res, 200, x ? similar(x) : []); }
    if (p.startsWith('/api/player/')) { const d = playerDetail(p.split('/').pop()); return d ? send(res, 200, d) : send(res, 404, { error: 'Pemain tidak ditemukan' }); }
    if (p === '/api/compare') return send(res, 200, (q.ids || '').split(',').filter(Boolean).slice(0, 3).map(playerDetail).filter(Boolean));
    // Terapkan Susunan Terbaik ke taktik FM (formasi + peran ip/oop per slot) lewat Teknik Oda — dry = pratinjau tanpa menulis
    if (p === '/api/taktik/terapkan' && req.method === 'POST') {
      const b = await body(req), f = String(b.formation || '4-3-3'), slots = E.FORMATIONS[f];
      if (!slots) return send(res, 400, { error: 'Formasi tidak dikenal' });
      try {
        const x = E.bestXI(DB.players.filter(y => y.club === myClub()), f);
        const players = (x.xi || []).map(s => (s.pick ? s.pick.name : null));
        const r = await TO.apply({ formation: f, asSlots: slots, roleName: id => (E.ROLES.find(z => z.id === id) || { name: id }).name, dry: !!b.dry, players });
        if (!b.dry) logLine('INFO', `taktik ke FM: ${f} · ${r.applied || 0}/${r.total || 0} peran${r.formChanged ? ' + formasi' : ''}${r.failed && r.failed.length ? ' · gagal ' + r.failed.length : ''}`);
        return send(res, 200, r);
      } catch (e) { return send(res, 200, { ok: false, error: e.message }); }
    }
    // Buat Taktik Baru ala FM27: daftar gaya (+ kecocokan skuad), formasi per gaya (+ kekuatan XI), susunan & instruksi
    if (p === '/api/taktik/gaya') {
      const mine = DB.players.filter(y => y.club === myClub()), fits = GY.fit(mine);
      const styles = GY.STYLES.map(s => { const I = GY.instructions(s.id); return { ...s, w: undefined, roles: undefined, fit: (fits.find(f => f.id === s.id) || {}).score, mental: I.mental, ipChg: I.ip.filter(x => !x.def), oopChg: I.oop.filter(x => !x.def) }; });
      const ranked = styles.filter(s => s.fit != null).sort((a, b) => b.fit - a.fit).map(s => s.id);
      let st = q.style && GY.STYLES.find(s => s.id === q.style);
      if (!st && q.formation) st = GY.STYLES.find(s => s.id === ranked.find(id => (GY.STYLES.find(x => x.id === id) || {}).forms.includes(q.formation))) || GY.STYLES.find(s => s.id === ranked[0]); // taktik rekomendasi
      const forms = st ? st.forms.map(f => ({ id: f, fm: GY.FM_NAME[f], strength: E.bestXI(mine, f, GY.slotsFor(E, st, f)).strength, oop: (GY.OOP_OF[f] || []).map(n => ({ name: n, shape: GY.OOP_SHAPES[n] || [] })) })) : null;
      let tactic = null;
      if (st && q.formation && E.FORMATIONS[q.formation]) {
        const x = E.bestXI(mine, q.formation, GY.slotsFor(E, st, q.formation)), oops = GY.OOP_OF[q.formation] || [];
        const oop = oops.includes(q.oop) ? q.oop : oops[st.oopPick] || oops[0], I = GY.instructions(st.id);
        x.xi.forEach(s => { s.oopRole = (GY.OOP_ROLE[s.pos] || ['', ''])[st.press ? 0 : 1]; s.ipCode = GY.IP_CODE[s.roleId] || s.pos; s.oopCode = (GY.OOP_CODE[s.pos] || [s.pos, s.pos])[st.press ? 0 : 1]; });
        tactic = { ...x, style: st.name, styleId: st.id, fm: GY.FM_NAME[q.formation], oop, oopShape: GY.OOP_SHAPES[oop] || [], mental: I.mental, ins: I, press: st.press };
      }
      return send(res, 200, { styles, suggested: ranked.slice(0, 3), forms, tactic, styleId: st ? st.id : null });
    }
    if (p === '/api/bestxi') { const c = q.club || myClub(); return send(res, 200, E.bestXI(DB.players.filter(x => x.club === c), q.formation || '4-3-3')); }
    if (p === '/api/formations') return send(res, 200, Object.keys(E.FORMATIONS));
    if (p === '/api/guide') return send(res, 200, Object.keys(GD.G).map(k => ({ ...GD.forPosition(k, E.ATTR_LABEL), ladder: GD.LADDER })));
    if (p === '/api/guide-search') {
      const g = GD.G[q.pos]; const t = GD.TIERS.find(x => x.id === q.tier);
      if (!g) return send(res, 400, { error: 'posisi?' });
      const keys = g.key.map(x => x[0]); const mine = myClub();
      const maxAge = Number(q.maxAge || 99), maxValue = q.maxValue ? Number(q.maxValue) : Infinity;
      let rows = DB.players.filter(x => E.familiarity(x, q.pos) === 1 && x.age <= maxAge && (x.value || 0) <= maxValue && (q.includeMine === '1' || x.club !== mine));
      const L = GD.LADDER.find(x => x.id === q.tier);
      if (L) {
        rows = rows.filter(x => x.age >= L.age[0] && x.age <= L.age[1] && (x.ca || 0) >= L.ca && (!L.pa || (x.pa || 0) >= L.pa)
          && keys.filter(k => (x.attrs[k] || 0) >= L.keyMin).length >= keys.length - 1
          && (!L.det || (x.attrs.Determination || 0) >= L.det) && (!L.prof || (x.professionalism || 0) >= L.prof) && (!L.nf || (x.attrs.NaturalFitness || 0) >= L.nf));
      } else if (q.tier === 'muda') {
        const Y = GD.YOUTH;
        rows = rows.filter(x => x.age <= 21 && x.pa >= Y.pa && keys.filter(k => (x.attrs[k] || 0) >= Y.keyAt18).length >= keys.length - 2 && (x.attrs.Determination || 0) >= 14 && (x.professionalism || 0) >= 13);
      } else if (t) {
        rows = rows.filter(x => keys.every(k => (x.attrs[k] || 0) >= t.key));
      }
      const sum = x => keys.reduce((s, k) => s + (x.attrs[k] || 0), 0);
      rows.sort((a, b) => (q.tier === 'muda' || (L && L.pa) ? b.pa - a.pa || sum(b) - sum(a) : sum(b) - sum(a)));
      return send(res, 200, { total: rows.length, rows: rows.slice(0, 80).map(x => ({ ...lite(x), keyAvg: Math.round((sum(x) / keys.length) * 10) / 10, keyVals: keys.map(k => x.attrs[k] || 0) })), keys: keys.map(k => E.ATTR_LABEL[k]) });
    }
    if (p === '/api/roles') return send(res, 200, E.ROLES.map(r => ({ id: r.id, name: r.name, en: r.en, pos: r.pos, key: r.key.map(k => E.ATTR_LABEL[k]), imp: r.imp.map(k => E.ATTR_LABEL[k]) })));
    if (p === '/api/role-search') {
      const role = E.ROLES.find(r => r.id === q.role); if (!role) return send(res, 400, { error: 'peran?' });
      const maxAge = Number(q.maxAge || 99), maxValue = q.maxValue ? Number(q.maxValue) : Infinity, mine = myClub();
      const rows = DB.players.filter(x => x.age <= maxAge && (x.value || 0) <= maxValue && E.familiarity(x, role.pos) === 1 && (q.includeMine === '1' || x.club !== mine))
        .map(x => ({ x, s: E.roleScore(x, role) })).sort((a, b) => b.s - a.s).slice(0, 60).map(({ x, s }) => ({ ...lite(x), roleScore: s }));
      return send(res, 200, { role: role.name, rows });
    }
    if (p === '/api/staff') {
      let rows = DB.staff;
      if (q.q) { const s = q.q.toLowerCase(); rows = rows.filter(x => x._search.includes(s)); }
      if (q.job) rows = rows.filter(x => x.job === q.job);
      else if (q.mine !== '1') { const BOARD = ['President', 'Voorzitter', 'Eigenaar', 'Algemeen directeur', 'Directeur', 'Algemeen manager']; rows = rows.filter(x => !BOARD.includes(x.job)); }
      if (q.mine === '1') rows = rows.filter(x => x.club === myClub());
      if (q.free === '1') rows = rows.filter(x => !x.club);
      const role = E.STAFF_ROLES.find(r => r.id === q.role);
      let out = rows.map(x => ({ id: x.id, name: x.name, age: x.age, nat: (x.nat || [])[0], club: x.club || 'Tanpa Klub', job: x._jobLabel, wage: x.wage, expires: x.expires,
        best: x._best, fit: role ? { ...E.staffScore(x, role), name: role.name } : x._best }));
      out = out.filter(x => x.fit);
      // Kelas (dari bintang peran) & peluang direkrut (reputasi klub Anda vs. tuntutan staf)
      const repOf = clubReps();
      const mr = myRep() / 100;
      const CLS = st => (st >= 4.5 ? ['dunia', 'Kelas Dunia'] : st >= 4 ? ['elit', 'Elit'] : st >= 3.5 ? ['sbagus', 'Sangat Bagus'] : st >= 3 ? ['bagus', 'Bagus'] : ['standar', 'Standar']);
      const REPN = r => (r >= 85 ? 'Dunia' : r >= 70 ? 'Kontinental' : r >= 55 ? 'Nasional' : r >= 35 ? 'Regional' : 'Lokal');
      // Minat bergabung (0–100), meniru logika FM: reputasi staf vs klub saya, jabatan sekarang, klub asal, kontrak, usia
      const interest = (st, x) => {
        const ca = (st && st.ca) || 0, cr = x.club !== 'Tanpa Klub' ? (repOf[x.club] || 0) / 100 : 0;
        const sr = Math.max(cr * 0.9, Math.min(99, 15 + Math.max(0, ca - 40) * 0.52)); // reputasi staf (perkiraan)
        let s = 55; const why = [];
        if (sr > mr) { const d = (sr - mr) * 1.3; s -= d; if (d >= 6) why.push(`reputasinya lebih tinggi (${REPN(sr)})`); } else { s += Math.min(12, (mr - sr) * 0.3); if (mr - sr >= 10) why.push('naik kelas ke klub Anda'); }
        if (cr > mr + 3) { s -= 10; why.push('klubnya sekarang lebih besar'); } else if (cr && cr < mr - 10) { s += 6; }
        if (st && st.job === 'Manager' && x.club !== 'Tanpa Klub') { s -= 25; why.push('manajer aktif, enggan turun jabatan'); }
        if (x.club === 'Tanpa Klub') { s += 12; why.push('tanpa klub'); }
        const ex = st && st.expires ? monthsUntil(st.expires, DB.meta && DB.meta.gameDate) : null;
        if (ex != null && ex <= 6) { s += 6; why.push('kontrak hampir habis'); }
        if (x.age >= 60) s += 5; else if (x.age < 40 && st && st.pa >= 150) { s -= 5; why.push('pelatih muda berambisi'); }
        return { score: Math.max(0, Math.min(100, Math.round(s))), why, rep: Math.round(sr), repName: REPN(sr) };
      };
      out = out.map(x => {
        const st = DB.staffById.get(x.id);
        if (x.club === myClub()) { const [cid, cname] = CLS(x.fit.stars || 0); return { ...x, cls: cid, clsName: cname, chance: 'milik', chanceName: 'Staf Anda', interest: null, interestWhy: '', repName: '' }; }
        const it = interest(st, x);
        const chance = it.score >= 65 ? ['mudah', 'Realistis'] : it.score >= 40 ? ['sulit', 'Sulit'] : ['ssulit', 'Sangat sulit'];
        const [cid, cname] = CLS(x.fit.stars || 0);
        const club = x.club === 'Tanpa Klub' && st && st.ca >= 150 ? 'Tanpa klub*' : x.club;
        return { ...x, club, clubNote: club === 'Tanpa klub*' ? 'Teknik Oda tidak membaca jabatan tim nasional — staf top tanpa klub bisa jadi sedang melatih tim nasional.' : null, cls: cid, clsName: cname, chance: chance[0], chanceName: chance[1], interest: it.score, interestWhy: it.why.join(' · '), rep: it.rep, repName: it.repName };
      });
      if (q.cls) out = out.filter(x => x.cls === q.cls); // tiap kelas berdiri sendiri (Elit tidak memuat Kelas Dunia)
      if (q.chance) out = out.filter(x => x.chance === q.chance);
      out.sort((a, b) => b.fit.score - a.fit.score);
      return send(res, 200, { total: out.length, rows: out.slice(0, 200), roles: E.STAFF_ROLES.map(r => ({ id: r.id, name: r.name })), jobs: Object.entries(E.JOB_LABEL).map(([k, v]) => ({ k, v })) });
    }
    if (p.startsWith('/api/staffone/')) {
      const s = DB.staffById.get(Number(p.split('/').pop())); if (!s) return send(res, 404, { error: 'tidak ada' });
      return send(res, 200, { id: s.id, name: s.name, age: s.age, nat: s.nat, club: s.club, job: s._jobLabel, wage: s.wage, expires: s.expires, ca: s.ca, pa: s.pa,
        attrs: Object.entries(s.staffAttrs || {}).map(([k, v]) => ({ k, label: E.STAFF_LABEL[k] || k.replace(/_/g, ' '), v })),
        groups: E.STAFF_GROUPS.map(([g, keys]) => ({ g, items: keys.filter(k => s.staffAttrs && k in s.staffAttrs).map(k => ({ k, label: E.STAFF_LABEL[k] || k, v: s.staffAttrs[k] })) })),
        fits: E.STAFF_ROLES.map(r => ({ name: r.name, ...E.staffScore(s, r) })).sort((a, b) => b.score - a.score) });
    }
    if (p === '/api/cheats') { try { return send(res, 200, parseCT()); } catch { return send(res, 200, []); } } // sisa Cheat Table lama (tidak dipakai UI)
    // ---------- Cheat FM27 langsung ke memori ----------
    if (p === '/api/lists') {
      const cnt = f => { const m = {}; DB.players.forEach(x => [].concat(f(x)).forEach(k => k && (m[k] = (m[k] || 0) + 1))); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ k, n })); };
      return send(res, 200, { clubs: cnt(x => x.club), divs: cnt(x => x.div), nats: cnt(x => x.nat || []) });
    }
    if (p === '/api/cheat/status') return send(res, 200, await CH.status());
    if (p === '/api/cheat/history') return send(res, 200, CH.history());
    if (p === '/api/cheat/undo' && req.method === 'POST') { const b = await body(req); return send(res, 200, await CH.undo(b.id)); }
    if (p === '/api/cheat/finance') { // baca keuangan klub live (default: klub saya)
      const club = q.club || myClub();
      const ids = resolveScope({ kind: 'P', type: 'club', value: club }).map(x => x.id);
      if (!ids.length) return send(res, 400, { error: 'Klub tidak ditemukan' });
      try { const f = await CH.clubFinance(ids); return send(res, 200, { club, balance: f.balance, transfer: f.transfer, wageBudget: f.wageBudget, wageBill: f.wageBill }); } catch (e) { return send(res, 200, { club, error: e.message }); }
    }
    if (p === '/api/cheat/scope') { const s = resolveScope(q); return send(res, 200, { count: s.length, sample: s.slice(0, 5).map(x => x.name) }); }
    if (p === '/api/app-update') { // cek rilis terbaru Asisten di GitHub (publik); POST {open:1} membuka halaman unduhan
      const pb = req.method === 'POST' ? await body(req) : {};
      if (pb.install) { // tombol OK di pemberitahuan "Asisten harus diperbarui"
        if (!installedHere()) return send(res, 400, { error: 'Update senyap hanya untuk Asisten yang dipasang lewat Setup.' });
        installUpdate().catch(e => logLine('WARN', 'update: ' + e.message)); return send(res, 200, { ok: true });
      }
      if (req.method === 'POST') { const u = APP_UPD && APP_UPD.url; if (!u || !u.startsWith('https://github.com/Patimua/asisten-fm27/')) return send(res, 400, { error: 'Tautan update tidak tersedia' }); require('child_process').spawn('cmd.exe', ['/c', 'start', '', u], { windowsHide: true, detached: true, stdio: 'ignore' }).unref(); return send(res, 200, { ok: true }); }
      const extra = () => ({ auto: installedHere() ? { state: AUTO.state, latest: AUTO.latest, error: AUTO.error } : null, done: updateDone() });
      try { const u = await appUpdate(q.force === '1'); return send(res, 200, { ...u, asset: u.asset && { name: u.asset.name, size: u.asset.size }, ...extra() }); }
      catch (e) { return send(res, 200, { current: APP.version, error: e.message, ...extra() }); }
    }
    if (p === '/api/versi') { try { return send(res, 200, await VS.status(q.force === '1')); } catch (e) { return send(res, 200, { app: APP, mode: 'error', msg: e.message }); } }
    // Hancurkan tim: target = klub tertentu atau semua klub di liga (liga tim senior); klub saya selalu dilewati.
    // Unlockables bawaan FM (semua pemain tertarik, tak bisa dipecat, scouting tanpa batas, masking)
    if (p === '/api/unlock') {
      const vs = await VS.status().catch(() => null); if (vs && vs.mode === 'terkunci') return send(res, 423, { error: vs.msg });
      const m = mgrRow(); if (!m) return send(res, 200, { error: 'Data manajer belum terbaca dari Teknik Oda' });
      try {
        let f; if (req.method === 'POST') { if (!MD.allows(modeNow(), 'unlock')) return send(res, 403, { error: MD.denyMsg(modeNow(), 'Saklar FM'), modeLock: true }); const b = await body(req); f = await CH.unlockSet(myIds(), m.id, String(b.key), !!b.on); } else f = await CH.unlockFlags(myIds(), m.id);
        return send(res, 200, { minat: f.minat, pecat: f.pecat, scout: f.scout, masking: f.masking, raw: f.raw, lain: f.lain });
      } catch (e) { return send(res, 200, { error: e.message }); }
    }
    // Laporan pemandu bakat (rekomendasi di Pusat Pemandu Bakat FM, dari Teknik Oda)
    if (p === '/api/pandu') {
      const src = LT.findSrc(LOCAL, myClub()), of = src ? readJSON(src.ofis, null) : null, g = (of && of.gozlem) || {};
      const done = readJSON(cfile('dof-target.json'), {});
      const rows = (g.oneri || []).map(id => DB.byId.get(Number(id))).filter(Boolean).map(x => ({ ...lite(x), can: x.dbi > 0 && x.dbi < 4294967295, dof: done[x.id] || null }));
      return send(res, 200, { focus: g.odak || null, total: g.toplamOneri || rows.length, windowOpen: !!g.pencereAcik, windowDays: g.pencereGun, rows });
    }
    // Tugaskan Direktur Olahraga/manajemen mengejar banyak pemain sekaligus (event asli FM: AddDofTarget, transfer permanen)
    if (p === '/api/dof' && req.method === 'POST') {
      const b = await body(req), ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).slice(0, 60);
      if (laga()) return send(res, 200, { ok: false, error: 'Sedang di dalam laga. Coba lagi setelah laga selesai.' });
      const m = mgrRow(); if (!m || !(m.dbi > 0)) return send(res, 200, { ok: false, error: 'Nomor internal manajer belum terbaca dari Teknik Oda.' });
      const all = ids.map(i => DB.byId.get(i)).filter(Boolean), me = myClub();
      const ok = all.filter(x => x.club !== me && x.dbi > 0 && x.dbi < 4294967295);
      const skipped = all.filter(x => !ok.includes(x)).map(x => ({ name: x.name, why: x.club === me ? 'pemain Anda sendiri' : 'regen (nomor internal tidak diketahui)' }));
      if (!ok.length) return send(res, 200, { ok: false, error: 'Tidak ada pemain yang bisa ditugaskan.', skipped });
      let club; try { club = 0x03000000 + await CH.clubDbi(myIds()); } catch (e) { return send(res, 200, { ok: false, error: e.message }); }
      const hum = 0x01000000 + m.dbi, ke = `825307168:39,1198877028:G,1348620377:${hum},1668052322:${club}`;
      const r = await jembatan(ok.map(x => `kirim 859393332 ke=${ke} ref=825307168:38,1145468020:-1,1164201830:0,1198877028:G,1348620377:${hum},1349809236:4,1483434337:${0x01000000 + x.dbi},1668052322:${club}`));
      if (!r.ok) return send(res, 200, { ok: false, error: r.error, skipped });
      const lines = r.hasil.split('\n').filter(l => /^(OK kirim|GAGAL)/.test(l)), fail = lines.filter(l => l.startsWith('GAGAL'));
      const log = readJSON(cfile('dof-target.json'), {}); ok.forEach((x, i) => { if (lines[i] && lines[i].startsWith('OK')) log[x.id] = { at: new Date().toISOString(), game: DB.meta && DB.meta.gameDate }; });
      fs.writeFileSync(cfile('dof-target.json'), JSON.stringify(log)); logLine('INFO', `DoF target: ${lines.length - fail.length} pemain dikirim, gagal ${fail.length}`);
      return send(res, 200, { ok: lines.length > fail.length, sent: lines.length - fail.length, failed: fail.length, error: fail.length === lines.length ? (fail[0] || 'FM tidak menjawab').replace(/^GAGAL .*:: /, '') : null, skipped });
    }
    if (p === '/api/comeback' || p === '/api/comeback/restore') {
      const F = path.join(__dirname, 'data', 'cheat', 'comeback.json');
      const st = (() => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch { return { undo: [] }; } })();
      const save = x => { fs.mkdirSync(path.dirname(F), { recursive: true }); fs.writeFileSync(F, JSON.stringify(x)); };
      if (req.method !== 'POST') {
        const s0 = LT.findSrc(LOCAL, myClub()), of0 = s0 ? readJSON(s0.ofis, null) : null, nx = of0 && of0.siradaki;
        return send(res, 200, { active: (st.undo || []).length > 0, ...st, live: laga(), next: nx ? { club: nx.rakipKulup || nx.rakip, name: nx.rakip, date: nx.tarih } : null });
      }
      const vs = await VS.status().catch(() => null); if (vs && vs.mode === 'terkunci') return send(res, 423, { error: vs.msg });
      try {
        if (p === '/api/comeback/restore') {
          let ok = 0; for (const id of [...(st.undo || [])].reverse()) { try { const u = await CH.undo(id); ok += u.ok || 0; } catch (e) { logLine('WARN', 'comeback undo ' + e.message); } }
          save({ undo: [] }); logLine('INFO', 'comeback dikembalikan: ' + ok + ' penulisan'); return send(res, 200, { ok });
        }
        if (!MD.allows(modeNow(), 'comeback')) return send(res, 403, { error: MD.denyMsg(modeNow(), 'Mode Comeback'), modeLock: true });
        const b = await body(req); const me = myClub();
        if (laga()) return send(res, 409, { error: 'Laga sudah kick-off. FM mengunci kemampuan pemain saat kick-off, jadi boost sekarang tidak berpengaruh. Aktifkan sebelum kick-off laga berikutnya.' });
        if ((st.undo || []).length) return send(res, 409, { error: 'Mode Comeback sudah aktif. Tekan Kembalikan dulu bila ingin mengganti pilihan.' });
        const mine = DB.players.filter(x => x.club === me).map(x => x.id);
        if (!mine.length) return send(res, 400, { error: 'Klub Anda tidak ditemukan' });
        const out = { undo: [...(st.undo || [])], at: Date.now(), power: b.power, opp: b.opp || '', gameDate: (st.undo || []).length ? st.gameDate : (DB.meta && DB.meta.gameDate) || null };
        const r1 = await CH.comeback(mine, b.power); if (r1.undoId) out.undo.push(r1.undoId);
        let r2 = null;
        if (b.opp) {
          const ok = youthClubFilter({ type: 'club', value: String(b.opp) });
          const opp = DB.players.filter(x => x.club && x.club !== me && ok(x.club)).map(x => x.id);
          if (opp.length) { r2 = await CH.destroyTeam(opp, Number(b.oppFactor) || 0.4, { full: true, hidden: true, pers: true }, '(comeback) ' + b.opp); if (r2.undoId) out.undo.push(r2.undoId); }
        }
        save(out); logLine('INFO', 'comeback: ' + r1.players + ' pemain ' + r1.avgBefore + '→' + r1.avgAfter + (r2 ? ', lawan ' + b.opp + ' CA ' + r2.caBefore + '→' + r2.caAfter : ''));
        return send(res, 200, { mine: r1, opp: r2 });
      } catch (e) { return send(res, 500, { error: e.message }); }
    }
    if (p === '/api/board') { try { if (req.method === 'POST') { if (!MD.allows(modeNow(), 'boardAgree')) return send(res, 403, { error: MD.denyMsg(modeNow(), 'Board selalu setuju'), modeLock: true }); const b = await body(req); bpBusy = true; try { return send(res, 200, await boardSet(!!b.on)); } finally { bpBusy = false; } } return send(res, 200, await boardState()); } catch (e) { return send(res, 500, { error: e.message }); } }
    if (p === '/api/destroy/restore') { // daftar (GET) / kembalikan (POST {ids}) tim yang dihancurkan
      try {
        if (req.method !== 'POST') { const st = await CH.status(); if (st.ok && CH.pid !== st.pid) await CH.index(); return send(res, 200, { rows: CH.destroyed(careerKey()) }); }
        const vs = await VS.status().catch(() => null); if (vs && vs.mode === 'terkunci') return send(res, 423, { error: vs.msg });
        const b = await body(req), ids = Array.isArray(b.ids) ? b.ids : [];
        const r = await CH.restoreDestroyed(ids, careerKey(), !!b.dry); if (!b.dry) logLine('INFO', `kembalikan tim: ${r.players} pemain, ${r.writes} penulisan`);
        return send(res, 200, r);
      } catch (e) { return send(res, 500, { error: e.message }); }
    }
    if (p === '/api/destroy' ) {
      const b = req.method === 'POST' ? await body(req) : q; const t = b.type === 'div' ? 'div' : 'club', v = String(b.value || '');
      if (!v) return send(res, 400, { error: 'Pilih klub / liga dulu.' });
      const ok = youthClubFilter({ type: t, value: v }), me = myClub(), senior = String(b.senior) !== '0' && b.senior !== false;
      const targets = DB.players.filter(x => x.club && x.club !== me && ok(x.club) && (!senior || !x.teamType));
      const clubs = [...new Set(targets.map(x => x.club))];
      if (req.method !== 'POST') return send(res, 200, { count: targets.length, clubs: clubs.length, sample: clubs.slice(0, 6), avgCa: targets.length ? Math.round(targets.reduce((s, x) => s + x.ca, 0) / targets.length) : 0, skippedMine: t === 'div' && DB.players.some(x => x.club === me && ok(x.club)) });
      if (!targets.length) return send(res, 400, { error: 'Tidak ada pemain di target ini (klub Anda tidak bisa dihancurkan).' });
      if (!MD.allows(modeNow(), 'destroy')) return send(res, 403, { error: MD.denyMsg(modeNow(), 'Hancurkan Tim'), modeLock: true });
      const vs = await VS.status().catch(() => null); if (vs && vs.mode === 'terkunci') return send(res, 423, { error: vs.msg });
      try { const r = await CH.destroyTeam(targets.map(x => x.id), Number(b.factor), { lockPA: !!b.lockPA, hidden: b.hidden !== false, pers: b.pers !== false, full: !!b.full }, t === 'div' ? 'liga ' + v : v); logLine('INFO', `destroy ${t}=${v}: ${r.players} pemain mental ${r.mentalBefore}→${r.mentalAfter} CA ${r.caBefore}→${r.caAfter}`); return send(res, 200, { ...r, clubs: clubs.length }); }
      catch (e) { return send(res, 500, { error: e.message }); }
    }
    if (p === '/api/oda/ofis') { // data Teknik Oda untuk Kalender, Catatan pertandingan, Pertandingan berikutnya, Medis, Musim, Klub
      try {
        const src = LT.findSrc(LOCAL, myClub()), o = src ? readJSON(src.ofis, null) : null;
        if (!o) return send(res, 200, { ok: false, error: 'Data Teknik Oda belum ada. Buka Teknik Oda dan FM dengan save ini.' });
        let hist = []; if (q.hafiza) { try { const h = readJSON(path.join(src.dir, 'mac-hafiza.json'), []); hist = (Array.isArray(h) ? h : []).map(m => ({ tarih: m.tarih, rakip: m.rakip, evde: m.evde, turnuva: m.turnuva, atilan: m.atilan, yenilen: m.yenilen, sonuc: m.sonuc, biz: m.biz && { xg: m.biz.xg, sut: m.biz.sut, isabet: m.biz.isabet, top: m.biz.top }, on: m.on && { xg: m.on.xg, sut: m.on.sut, isabet: m.on.isabet, top: m.on.top } })); } catch { } }
        const strip = a => (a || []).map(m => { const c = JSON.parse(JSON.stringify(m)); for (const s of ['biz', 'on']) if (c[s] && c[s].pas) { delete c[s].pas.ag; } return c; });
        const pick = ['lig', 'ligSira', 'medyaSira', 'dizilis', 'kaptan', 'hedef', 'tablo', 'fikstur', 'siradaki', 'sakatlar', 'macBilgi', 'xgTablo', 'cezalilar', 'guven', 'beklenti', 'menajer', 'oyunTarihi', 'taktik', 'rapor'];
        const out = { ok: true, club: myClub(), gameDate: DB.meta && DB.meta.gameDate }; for (const k of pick) out[k] = o[k];
        out.analiz = strip(o.analiz); out.hafiza = hist; return send(res, 200, out);
      } catch (e) { return send(res, 500, { error: e.message }); }
    }
    if (p === '/api/push') { // rencana push CA bertahap: GET daftar, POST {batal: uid | 'semua'}
      const F = cfile('push-ca.json'), st = readJSON(F, { plans: {} }); st.plans = st.plans || {};
      const MF = cfile('push-musiman.json'), mus = readJSON(MF, { players: {} }); mus.players = mus.players || {};
      if (req.method === 'POST') { const b = await body(req); if (b.batal === 'semua') { st.plans = {}; mus.players = {}; } else { delete st.plans[Number(b.batal)]; delete mus.players[Number(b.batal)]; } fs.writeFileSync(F, JSON.stringify(st)); fs.writeFileSync(MF, JSON.stringify(mus)); }
      const gd = DB.meta && DB.meta.gameDate;
      const rows = Object.values(st.plans).map(x => { const pl = DB.byId && DB.byId.get(x.uid); const now = pl ? pl.ca : (x.done || x.start); const end = new Date(Date.parse(x.from) + x.days * 864e5).toISOString().slice(0, 10);
        return { uid: x.uid, musiman: !!mus.players[x.uid], name: pl ? pl.name : 'UID ' + x.uid, club: pl && pl.club, start: x.start, target: x.target, now, pa: pl && pl.pa, from: x.from, end, want: gd ? pushWant(x, gd) : x.start, pct: Math.round(Math.max(0, Math.min(1, ((x.done || x.start) - x.start) / Math.max(1, x.target - x.start))) * 100) }; })
        .sort((a, b) => a.name.localeCompare(b.name));
      const waiting = Object.keys(mus.players).map(Number).filter(uid => !st.plans[uid]).map(uid => { const pl = DB.byId && DB.byId.get(uid); return { uid, name: pl ? pl.name : 'UID ' + uid, ca: pl && pl.ca, pa: pl && pl.pa }; });
      return send(res, 200, { rows, waiting, musimPer: MUSIM_PER, musimDays: MUSIM_DAYS, days: PUSH_DAYS, gameDate: gd, mode: modeNow() });
    }
    if (p === '/api/cheat/run' && req.method === 'POST') {
      const vs = await VS.status().catch(() => null);
      if (vs && vs.mode === 'terkunci') return send(res, 423, { error: vs.msg });
      const b = await body(req);
      { const md = modeNow(), P0 = b.params || {}; if (!MD.allows(md, b.action, { op: P0.op, kind: (b.scope || {}).kind })) return send(res, 403, { error: MD.denyMsg(md, 'Cheat ini'), modeLock: true }); }
      const people = resolveScope(b.scope || {});
      if (!people.length) return send(res, 400, { error: 'Tidak ada orang dalam cakupan ini.' });
      const uids = people.map(x => x.id);
      const gk = new Set(people.filter(x => x._bp === 'GK').map(x => x.id));
      const a = b.action, P = b.params || {};
      let r;
      if (a === 'push' && P.stage === 'musiman') { // daftarkan ke Push Musiman (rencana dibuat otomatis oleh penjadwal push)
        const MF = cfile('push-musiman.json'), m = readJSON(MF, { players: {} }), gd = (DB.meta && DB.meta.gameDate) || null; m.players = m.players || {}; let n = 0;
        for (const uid of uids) { const pl = DB.byId.get(Number(uid)); if (!pl || !(pl.pa - pl.ca >= 2)) continue; m.players[pl.id] = { per: MUSIM_PER, since: (m.players[pl.id] || {}).since || gd }; n++; }
        fs.writeFileSync(MF, JSON.stringify(m)); r = n ? { ok: n, players: n, musiman: true } : { ok: 0, msg: 'Tidak ada pemain yang CA-nya masih di bawah PA.' };
      } else if (a === 'push') { const pl = await CH.pushPlan(uids, P.stage), F = cfile('push-ca.json'), st = readJSON(F, { plans: {} }), gd = (DB.meta && DB.meta.gameDate) || new Date().toISOString().slice(0, 10); for (const x of pl) { const o = st.plans[x.uid]; if (o) { x.start = o.start; x.target = Math.max(o.target, Math.min(x.pa, o.start + Math.max(1, Math.round((x.pa - o.start) * x.frac)))); x.from = o.from; x.done = o.done; } st.plans[x.uid] = { uid: x.uid, start: x.start, target: x.target, from: x.from || gd, days: Math.max(o ? o.days || 0 : 0, PUSH_DAYS_BY[P.stage] || PUSH_DAYS), done: x.done }; } fs.writeFileSync(F, JSON.stringify(st)); r = { ok: pl.length, players: pl.length, gradual: true, days: PUSH_DAYS_BY[P.stage] || PUSH_DAYS, avgGain: pl.length ? Math.round(pl.reduce((s, x) => s + x.target - x.start, 0) / pl.length * 10) / 10 : 0 }; }
      else if (a === 'pa') r = await CH.setPA(uids, Number(P.value || 200));
      else if (a === 'ca') r = await CH.setCA(uids, Number(P.value), P.withAttrs !== false, gk);
      else if (a === 'hidden') r = await CH.hiddenBest(uids);
      else if (a === 'pers') r = await CH.personality(uids);
      else if (a === 'contract') r = await CH.contract(uids, P.op, Number(P.n || 0));
      else if (a === 'staffPush') r = await CH.staffPush(uids, P.stage);
      else if (a === 'staffMax') r = await CH.staffMax(uids, P.groups || ['melatih'], Number(P.level || 20));
      else if (a === 'attr') r = await CH.setAttr(Number(b.scope.value), P.key, Number(P.value));
      else if (a === 'template') { const t = tplGet(P.tpl); if (!t) return send(res, 400, { error: 'Template tidak ditemukan' }); const x = people[0]; r = await CH.templateApply(x.id, t, { ...(P.opts || {}), name: x.name }); r.template = t.name; }
      else if (a === 'caweight') { // High CA weight: atribut kunci posisi ±step, CA ikut RCA bila withCA
        const uid = Number(b.scope.value), pos = E.POSITIONS[P.pos] ? P.pos : 'ST', step = Math.max(-5, Math.min(5, Number(P.step) || 0));
        const lv = await CH.live(uid); if (!lv || lv.kind !== 'P') return send(res, 400, { error: 'Pemain tidak terbaca dari memori FM' });
        const na = RC.shift(E, lv.attrs, pos, step), changed = {}; for (const k in na) if (na[k] !== lv.attrs[k]) changed[k] = na[k];
        const nca = P.withCA ? RC.rca(E, na, pos) : null;
        if (!Object.keys(changed).length && !nca) return send(res, 200, { ok: 0, msg: 'Tidak ada atribut yang berubah' });
        r = { ...(await CH.setAttrsCA(uid, changed, nca)), changed, ca: nca };
      }
      else if (a === 'cond' && P.op === 'trait') r = await CH.pushTraits(people.map(x => ({ uid: x.id, pos: x._bp, foot: x.foot })));
      else if (a === 'cond') r = await CH.condition(uids, P.op, Number(P.value || 0));
      else if (a === 'finance') r = await CH.finance(uids, P.op, Number(P.value || 0));
      else if (a === 'board') r = await CH.boardComplete(DB.players.filter(p => p.club === myClub()).map(p => p.id));
      else if (a === 'know') r = await CH.knowledgeMax(DB.staff.filter(x => x.club === myClub()).map(x => x.id), DB.players.filter(p => p.club === myClub()).map(p => p.id));
      else if (a === 'citizen') { // kewarganegaraan kedua; default = negara LIGA klub saya (Inggris untuk Premier League, Italia untuk Serie A)
        // → lolos aturan non-UE / pemain asing, dan di Inggris: tidak perlu izin kerja sama sekali
        const myDiv = (DB.players.find(p => p.club === myClub() && !p.teamType && p.div) || {}).div;
        const cnt = {}; DB.players.filter(p => (myDiv ? p.div === myDiv : p.club === myClub()) && p.nat && p.nat[0]).forEach(p => cnt[p.nat[0]] = (cnt[p.nat[0]] || 0) + 1);
        const natName = P.nat || Object.entries(cnt).sort((x, y) => y[1] - x[1])[0]?.[0];
        const ref = DB.players.find(p => p.nat && p.nat[0] === natName && p.id < 2000000000) || DB.players.find(p => p.nat && p.nat[0] === natName); // nat[0] = kewarganegaraan utama
        if (!ref) return send(res, 400, { error: 'Negara ' + natName + ' tidak ditemukan' });
        r = { ...(await CH.citizenship(uids, ref.id)), nat: natName };
      }
      else if (a === 'rep') r = await CH.teamRep(DB.players.filter(p => p.club === myClub()).map(p => p.id), Number(P.value || 9999));
      else if (a === 'love') r = await CH.managerLove(uids, myIds(), (mgrRow() || {}).id);
      else if (a === 'legend') { const x = people[0]; r = await CH.legendApply(x.id, P.legend, { ...P, name: x.name, age: P.age || x.age }); }
      else if (a === 'register') r = await CH.register(uids, (Array.isArray(P.codes) ? P.codes : [8]).map(Number).filter(c => [0, 8, 19].includes(c)));
      else return send(res, 400, { error: 'aksi?' });
      return send(res, 200, { ...r, scope: people.length });
    }
    if (p === '/api/legends') { const qq = (q.q || '').toLowerCase(); return send(res, 200, CH.legends().filter(l => (!q.grp || l.grp === q.grp) && (!qq || l.name.toLowerCase().includes(qq))).map(l => ({ id: l.id, name: l.name, age: l.age, nat: l.nat, grp: l.grp, ca: l.ca, pa: l.pa, best: l.best, h: l.h }))); }
    if (p === '/api/legenda' && req.method === 'GET') return send(res, 200, CH.legCfg());
    if (p === '/api/legenda' && req.method === 'POST') { const b = await body(req); const c = CH.legCfg(); delete c.players[b.uid]; CH.legSave(c); return send(res, 200, c); }
    if (p === '/api/youth' && req.method === 'GET') { const c = CH.youthCfg(); const { done, ...rest } = c; return send(res, 200, { ...rest, label: youthLabel(c.scope || {}), last: YOUTH_LAST, watching: !!(CH.yw && c.active), schedule: youthSchedule(c.scope || {}).slice(0, 12), nats: [...new Set([...clubNations().values()].map(v => v.nat).filter(Boolean))].sort() }); }
    if (p === '/api/youth' && req.method === 'POST') {
      if (!MD.allows(modeNow(), 'youth')) return send(res, 403, { error: MD.denyMsg(modeNow(), 'Youth Intake'), modeLock: true });
      const b = await body(req); const c = CH.youthCfg();
      if (b.min != null) c.min = Math.max(1, Math.min(200, Number(b.min))); if (b.max != null) c.max = Math.max(1, Math.min(200, Number(b.max)));
      const before = JSON.stringify(c.scope || {}) + '|' + !!c.active;
      if (b.scope) { const t = ['myclub', 'club', 'div', 'nat', 'all'].includes(b.scope.type) ? b.scope.type : null; if (!t) return send(res, 400, { error: 'Youth intake hanya untuk Klub saya, Klub tertentu, Liga, Negara, atau Semua.' }); if (['club', 'div', 'nat'].includes(t) && !b.scope.value) return send(res, 400, { error: 'Pilih nama klub / liga / negara dulu.' }); c.scope = { type: t, value: String(b.scope.value || '') }; }
      c.label = youthLabel(c.scope || {});
      if (b.active != null) c.active = !!b.active;
      // Sesuai jadwal: pemain intake yang SUDAH datang sebelum booster aktif/cakupan diganti tidak disentuh;
      // hanya kandidat yang muncul saat intake klub masing-masing tiba yang dinaikkan.
      if (c.active && JSON.stringify(c.scope || {}) + '|true' !== before) { const base = youthCands(c.scope || {}); c.done = [...new Set([...(c.done || []), ...base])].slice(-20000); c.baselineAt = DB.meta && DB.meta.gameDate; }
      CH.youthSave(c); CH.yw = null; YOUTH_LAST = null; const { done, ...rest } = c; return send(res, 200, { ...rest, schedule: youthSchedule(c.scope || {}).slice(0, 12) });
    }
    if (p.startsWith('/api/live/')) { try { return send(res, 200, await CH.live(Number(p.split('/').pop()))); } catch (e) { return send(res, 200, null); } }
    if (p === '/api/openfm' && req.method === 'POST') {
      const b = await body(req);
      const person = b.id ? (b.kind === 'S' ? DB.staffById : DB.byId).get(Number(b.id)) : null;
      const g = person ? await openInGame(person, b.kind) : { ok: false, pesan: '' };
      if (g.ok) { focusFM(150); return send(res, 200, { ok: true, direct: true, pesan: g.pesan }); }
      try { await CH.focus(); return send(res, 200, { ok: true, direct: false, why: g.pesan }); } catch (e) { return send(res, 200, { ok: false, error: e.message }); }
    }
    if (p === '/api/plugin') return send(res, 200, odaPlugin());
    if (p === '/api/launch' && req.method === 'POST') {
      const b = await body(req);
      if (b.what === 'ce') return send(res, 200, launch(cfg.cePath, [cfg.ctPath]));
      if (b.what === 'reader') return send(res, 200, launch(cfg.readerExe));
      if (b.what === 'genie') return send(res, 200, launch(path.join(cfg.genieDir, 'FMGenieScout.exe')));
      return send(res, 400, { error: 'apa?' });
    }
    if (p === '/api/settings') {
      if (req.method === 'POST') { const b = await body(req); for (const k of Object.keys(DEFAULTS)) if (typeof b[k] === 'string') cfg[k] = b[k]; saveCfg(); CT_CACHE = null; DB.mtime = 0; loadDump(); }
      return send(res, 200, cfg);
    }
    if (p === '/api/tawaran') { // Tawaran Saya — rangkuman pemain yang ditawar/didekati di FM, per posisi
      const TW = require('./lib/tawaran'); const f = cfile('tawaran.json');
      if (req.method === 'POST') { const b = await body(req); if (b.remove) TW.remove(f, DB.players, b.remove); }
      return send(res, 200, TW.build({ file: f, logFile: path.join(JB_DIR, 'event.log'), players: DB.players, myClub: myClub(), gameDate: DB.meta && DB.meta.gameDate, POS: E.POSITIONS }));
    }
    if (p === '/api/template') { // Template pemain: GET daftar · POST {action: save|delete|import}
      if (req.method !== 'POST') return send(res, 200, tplList());
      const b = await body(req); fs.mkdirSync(TPL_DIR(), { recursive: true });
      if (b.action === 'save') {
        const x = DB.byId.get(Number(b.id)); if (!x) return send(res, 404, { error: 'Pemain tidak ditemukan' });
        let t; try { t = await CH.templateCapture(x.id); } catch (e) { return send(res, 200, { error: e.message }); }
        const name = String(b.name || x.name).slice(0, 60), id = (name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'template') + '-' + Date.now().toString(36);
        fs.writeFileSync(tplFile(id), JSON.stringify({ name, from: x.name, posLabel: x.pos, at: new Date().toISOString(), ...t }, null, 1));
        logLine('INFO', 'template disimpan: ' + name); return send(res, 200, { ok: true, id, list: tplList() });
      }
      if (b.action === 'delete') { if (TPL_BUILTIN[b.id]) return send(res, 400, { error: 'Preset bawaan tidak bisa dihapus' }); try { fs.unlinkSync(tplFile(b.id)); } catch { } return send(res, 200, { ok: true, list: tplList() }); }
      if (b.action === 'import') {
        const t = b.data || {}; if (!t.attrs || typeof t.attrs !== 'object') return send(res, 400, { error: 'Berkas template tidak dikenali' });
        const name = String(t.name || 'Template impor').slice(0, 60), id = (name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'template') + '-' + Date.now().toString(36);
        const clean = { name, from: t.from || 'impor', posLabel: t.posLabel || null, at: new Date().toISOString(), ca: Number(t.ca) || null, pa: Number(t.pa) || null, attrs: Object.fromEntries(Object.entries(t.attrs).filter(([k, v]) => /^[A-Za-z]+$/.test(k) && v >= 1 && v <= 20).map(([k, v]) => [k, Math.round(v)])), feet: Array.isArray(t.feet) ? t.feet.slice(0, 2).map(Number) : null, pos: t.pos && typeof t.pos === 'object' ? t.pos : null, pers: Array.isArray(t.pers) && t.pers.length === 8 ? t.pers.map(Number) : null, traits: /^[0-9a-f]{1,16}$/i.test(String(t.traits || '')) ? String(t.traits) : null };
        fs.writeFileSync(tplFile(id), JSON.stringify(clean, null, 1)); return send(res, 200, { ok: true, id, list: tplList() });
      }
      return send(res, 400, { error: 'aksi?' });
    }
    if (p.startsWith('/api/template/')) { const t = tplGet(p.split('/').pop()); return t ? send(res, 200, t) : send(res, 404, { error: 'Template tidak ditemukan' }); }
    if (p.startsWith('/api/trait/')) { // trait pemain: GET (sekarang + saran per posisi), POST {bits} tulis ke FM
      const TR = require('./lib/trait'); const x = DB.byId.get(Number(p.split('/').pop())); if (!x) return send(res, 404, { error: 'Pemain tidak ditemukan' });
      if (req.method === 'POST') {
        if (!MD.allows(modeNow(), 'cond', { op: 'trait', kind: 'P' })) return send(res, 403, { error: MD.denyMsg(modeNow(), 'Ubah trait'), modeLock: true });
        const vs = await VS.status().catch(() => null); if (vs && vs.mode === 'terkunci') return send(res, 423, { error: vs.msg });
        const b = await body(req); try { return send(res, 200, await CH.setTraits(x.id, (b.bits || []).map(Number))); } catch (e) { return send(res, 500, { error: e.message }); }
      }
      let attrs = x.attrs || {}, cur = null; try { const lv = await CH.live(x.id); if (lv) { if (lv.attrs) attrs = lv.attrs; if (lv.traitsHex != null) cur = TR.decode(BigInt('0x' + lv.traitsHex)); } } catch { }
      const pos = E.POSITIONS[q.pos] ? q.pos : x._bp;
      return send(res, 200, { pos, foot: x.foot, cur, live: cur != null, suggest: TR.suggest(pos, x.foot, attrs), list: TR.LIST.map(([bit, en, id]) => ({ bit, en, id, bad: TR.BAD.has(bit) })), positions: Object.keys(E.POSITIONS).map(k => [k, E.POSITIONS[k].label]) });
    }
    if (p.startsWith('/api/rca/')) { // RCA per posisi + pratinjau High CA weight (tanpa menulis apa pun)
      const x = DB.byId.get(Number(p.split('/').pop())); if (!x) return send(res, 404, { error: 'Pemain tidak ditemukan' });
      let attrs = x.attrs || {}; try { const lv = await CH.live(x.id); if (lv && lv.attrs) attrs = lv.attrs; } catch { }
      const pos = E.POSITIONS[q.pos] ? q.pos : x._bp, step = Math.max(-5, Math.min(5, Number(q.step) || 0));
      const na = RC.shift(E, attrs, pos, step); const diff = {}; for (const k in na) if (na[k] !== attrs[k]) diff[k] = [attrs[k], na[k]];
      return send(res, 200, { pos, step, ca: x.ca, pa: x.pa, rcaNow: RC.rca(E, attrs, pos), rcaNew: RC.rca(E, na, pos), diff, all: Object.fromEntries(Object.keys(E.POSITIONS).map(k => [k, RC.rca(E, attrs, k)])) });
    }
    if (p === '/api/bayangan') { // Skuad Bayangan: pilihan utama + target per posisi, filter profil/anggaran/usia/mau gabung
      let budget = null;
      try { const st = await CH.status(); if (st.ok) { const ids = DB.players.filter(x => x.club === myClub()).map(x => x.id); const f = await CH.clubFinance(ids); if (f) budget = { transfer: f.transfer, wageRoom: (f.wageBudget || 0) - (f.wageBill || 0) }; } } catch { }
      const r = SB.build({ E, players: DB.players, myClub: myClub(), budget, growth, joinEst: p => joinEst(p), q });
      return send(res, 200, r);
    }
    if (p === '/api/targets') { // Target Transfer ⭐ — daftar terpisah dengan prioritas & status penawaran
      const TF = TF_FILE();
      let list = readJSON(TF, []);
      if (req.method === 'POST') {
        const b = await body(req); const id = Number(b.id);
        if (b.action === 'add' && !list.some(x => x.id === id)) list.push({ id, prio: Number(b.prio || 2), status: 'baru', note: b.note || '', added: new Date().toISOString() });
        if (b.action === 'remove') list = list.filter(x => x.id !== id);
        if (b.action === 'update') list = list.map(x => (x.id === id ? { ...x, ...(b.prio != null ? { prio: Number(b.prio) } : {}), ...(b.status ? { status: String(b.status), statusAt: new Date().toISOString() } : {}), ...(b.note != null ? { note: String(b.note) } : {}) } : x));
        fs.writeFileSync(TF, JSON.stringify(list, null, 2));
      }
      const mine = myClub();
      return send(res, 200, list.map(x => {
        const pl = DB.byId.get(x.id); if (!pl) return { ...x, p: null };
        const l = lite(pl); const base = Math.max(pl.askingPrice || 0, pl.value || 0);
        const bid = pl.listed ? Math.round((pl.value || base) * 0.9) : Math.round(base * (pl._exp != null && pl._exp <= 12 ? 0.85 : 1.1));
        return { ...x, p: l, own: pl.club === mine, askingPrice: pl.askingPrice || null, bid, wageOffer: Math.round((pl.wage || 0) * 1.2), notForSale: pl.notForSale };
      }).sort((a, b) => (a.status === 'selesai') - (b.status === 'selesai') || b.prio - a.prio));
    }
    if (p === '/api/shortlist') {
      let list = readJSON(SHORT_FILE(), []);
      if (req.method === 'POST') {
        const b = await body(req);
        if (b.action === 'add' && !list.some(x => x.id === b.id)) list.push({ id: b.id, note: b.note || '', added: new Date().toISOString(), tag: b.tag || 'Pantau' });
        if (b.action === 'remove') list = list.filter(x => x.id !== b.id);
        if (b.action === 'note') list = list.map(x => (x.id === b.id ? { ...x, note: b.note, tag: b.tag || x.tag } : x));
        fs.writeFileSync(SHORT_FILE(), JSON.stringify(list, null, 2));
      }
      return send(res, 200, list.map(x => ({ ...x, p: DB.byId.get(x.id) ? lite(DB.byId.get(x.id)) : null })));
    }
    if (p.startsWith('/face/')) { // wajah dari facepack FM27/FM26 (DocumentsSports Interactive...graphicsaces)
      const id = p.split('/').pop().replace(/D/g, '');
      const docs = path.join(require('os').homedir(), 'Documents', 'Sports Interactive');
      const f = id && ['Football Manager 27', 'Football Manager 26'].map(v => path.join(docs, v, 'graphics', 'faces', id + '.png')).find(x => fs.existsSync(x));
      if (f) { res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=86400' }); return fs.createReadStream(f).pipe(res); }
      res.writeHead(404); return res.end();
    }
    if (p.startsWith('/logo/')) {
      const id = p.split('/').pop().replace(/\D/g, '');
      const f = path.join(cfg.genieDir, 'Pictures', 'Clubs', id + '.png');
      if (id && fs.existsSync(f)) { res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=86400' }); return fs.createReadStream(f).pipe(res); }
      res.writeHead(404); return res.end();
    }
    // statis
    const rel = p === '/' ? 'index.html' : p.slice(1);
    const file = path.join(__dirname, 'public', path.normalize(rel).replace(/^(\.\.[\\/])+/, ''));
    if (file.startsWith(path.join(__dirname, 'public')) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      return fs.createReadStream(file).pipe(res);
    }
    res.writeHead(404); res.end('404');
  } catch (e) { console.error(e); send(res, 500, { error: String(e.message || e) }); }
});

server.on('error', e => { if (e.code === 'EADDRINUSE') { console.log(`Port ${PORT} sudah dipakai — Asisten FM27 mungkin sudah berjalan.`); process.exit(0); } else throw e; });
server.listen(PORT, '127.0.0.1', () => console.log(`Asisten FM27 berjalan di http://localhost:${PORT}`));
