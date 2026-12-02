'use strict';
// Terapkan "Susunan Terbaik" Asisten ke taktik FM lewat plugin Teknik Oda (fitur eksperimen rol-yaz / dizilis-yaz).
// Format perintah dibaca dari TeknikOda.Mantik.dll (RolKural.RolCoz / DizilisCoz):
//   dizilis-yaz { dizilis:<FM.UI.Formation>, onay:true, once?:<formasi sekarang>, geriAl?:bool }
//   rol-yaz     { slot:<0..10>, faz:'ip'|'oop', rol:<bit peran>, once?:<peran sekarang>, geriAl?:bool }  — satu slot per perintah
// Oda memeriksa ulang setelah menulis dan melapor bila slot lain ikut berubah. Pemain per posisi tidak bisa ditulis.
const { oda } = require('./pushlatih');

// FM.UI.Formation
const FORM_ID = { '4-3-3': 4, '4-2-3-1': 29, '4-4-2': 3, '3-5-2': 6, '3-4-3': 9, '4-1-4-1': 32 };
const FORM_NAME = { 4: '4-3-3 DM Lebar', 29: '4-2-3-1 DM Lebar', 3: '4-4-2', 6: '3-5-2', 9: '3-4-3', 32: '4-1-4-1 DM' };

// PlayingDataFlags.PositionMask
const M = { GK: 1, DR: 4, DL: 8, DC: 16, WBR: 32, WBL: 64, DM: 128, MR: 256, ML: 512, MC: 1024, AMR: 2048, AML: 4096, AMC: 8192, ST: 16384, LEFT: 1048576, RIGHT: 2097152 };
const BASE = m => m & 0xFFFFF;
// Posisi Asisten → posisi FM yang boleh dipakai (urutan = paling cocok dulu), sisi kiri/kanan dari koordinat x
const FIT = {
  GK: () => [M.GK], DC: () => [M.DC], DM: () => [M.DM], MC: () => [M.MC, M.DM], AMC: () => [M.AMC, M.MC], ST: () => [M.ST],
  FB: l => (l ? [M.DL, M.WBL] : [M.DR, M.WBR]), WB: l => (l ? [M.WBL, M.DL, M.ML] : [M.WBR, M.DR, M.MR]),
  WM: l => (l ? [M.ML, M.AML] : [M.MR, M.AMR]), W: l => (l ? [M.AML, M.ML] : [M.AMR, M.MR]),
};
// FM.UI.InPossessionRole
const IP = {
  gk: 1, sk: 4096, cd: 2, bpd: 16777216, stp: 2, fb: 4, ifb: 4503599627370496, wb: 8, iwb: 17592186044416,
  dm: 16, dlp: 32768, bwm: 268435456, cm: 32, b2b: 65536, mez: 140737488355328, wm: 64, wp: 8796093022208,
  am: 512, ss: 2199023255552, w: 128, if: 134217728, iw: 562949953421312,
  af: 2048, tm: 262144, cf: 1048576, f9: 1099511627776, p: 524288, pf: 2048,
};
// FM.UI.OutOfPossessionRole — dipilih dari posisi tanpa bola slot di FM (+ varian menekan untuk peran agresif)
const PRESS = new Set(['bwm', 'pf', 'stp']);
function oopRole(oopMask, roleId) {
  const b = BASE(oopMask), pr = PRESS.has(roleId);
  if (b & M.GK) return roleId === 'sk' ? 2 : 1;
  if (b & M.DC) return roleId === 'stp' ? 16 : 8;
  if (b & (M.DR | M.DL)) return pr ? 1024 : 512;
  if (b & (M.WBR | M.WBL)) return pr ? 8192 : 4096;
  if (b & M.DM) return pr ? 131072 : roleId === 'dlp' ? 65536 : 32768;
  if (b & M.MC) return pr ? 134217728 : 1048576;
  if (b & (M.MR | M.ML)) return 34359738368;
  if (b & M.AMC) return 1073741824;
  if (b & (M.AMR | M.AML)) return 274877906944;
  if (b & M.ST) return roleId === 'pf' ? 8796093022208 : 4398046511104;
  return 0;
}
const POSN = m => Object.entries(M).filter(([k, v]) => k !== 'LEFT' && k !== 'RIGHT' && (BASE(m) & v)).map(([k]) => k).join('/') + (m & M.LEFT ? ' kiri' : m & M.RIGHT ? ' kanan' : '');

// Cocokkan slot Asisten ke slot FM (posisi + sisi). Asisten: [pos, roleId, x, y]
function match(asSlots, fmSlots) {
  const used = new Set(), out = [];
  asSlots.forEach((s, i) => {
    const left = s[2] < 50, fits = (FIT[s[0]] || (() => []))(left);
    let best = null;
    for (const [rank, want] of fits.entries()) for (const f of fmSlots) {
      if (used.has(f.no) || !(BASE(f.ipMevki) & want)) continue;
      const sideOk = s[2] === 50 || (!(f.ipMevki & (M.LEFT | M.RIGHT))) || (left ? f.ipMevki & M.LEFT : f.ipMevki & M.RIGHT);
      const sc = rank * 10 + (sideOk ? 0 : 5);
      if (!best || sc < best.sc) best = { f, sc };
    }
    if (best) used.add(best.f.no);
    out.push({ i, pos: s[0], roleId: s[1], fm: best ? best.f : null });
  });
  return out;
}

async function read() {
  const r = await oda('rol-oku', {}, 25000);
  if (!r.tamam) throw new Error(r.hata === 'mac-basladi' ? 'Sedang laga — terapkan setelah laga selesai.' : r.hata || 'Taktik FM tidak terbaca');
  return r.taktik;
}

// formation: kunci FORMATIONS Asisten; asSlots: E.FORMATIONS[formation]; roleName(id) → nama Indonesia
async function apply({ formation, asSlots, roleName, dry, players }) {
  const fid = FORM_ID[formation]; if (!fid) throw new Error('Formasi ' + formation + ' belum didukung');
  let t = await read(); const steps = [];
  const fit = match(asSlots, t.slotlar || []);
  const needForm = !t.dizilis || Number(t.dizilis) !== fid || fit.some(x => !x.fm);
  if (needForm) {
    steps.push({ kind: 'formasi', from: t.dizilisAdi || (t.dizilis ? String(t.dizilis) : 'kustom'), to: FORM_NAME[fid] });
    if (!dry) {
      const r = await oda('dizilis-yaz', { dizilis: fid, onay: true }, 40000);
      if (!r.tamam) return { ok: false, error: /yol-dogrulanmadi|deneysel-kapali/.test(r.hata || '') ? 'Teknik Oda belum mendukung tulis formasi/peran (belum ada jalur terverifikasi dari pembuatnya).' : 'Formasi ditolak Oda: ' + (r.hata || '?'), steps, raw: r };
      t = await read();
    }
  }
  const plan = dry && needForm ? null : match(asSlots, t.slotlar || []);
  const changes = [];
  if (plan) for (const x of plan) {
    if (!x.fm) { steps.push({ kind: 'lewati', slot: null, pos: x.pos, why: 'tidak ada posisi FM yang cocok' }); continue; }
    const ip = IP[x.roleId], oop = oopRole(x.fm.oopMevki || x.fm.ipMevki, x.roleId);
    const who = players && players[x.i] ? players[x.i] : null;
    if (ip && ip !== x.fm.ipRol) changes.push({ slot: x.fm.no, faz: 'ip', rol: ip, once: x.fm.ipRol, label: `${POSN(x.fm.ipMevki)} · ${roleName(x.roleId)}`, who });
    if (oop && oop !== x.fm.oopRol) changes.push({ slot: x.fm.no, faz: 'oop', rol: oop, once: x.fm.oopRol, label: `${POSN(x.fm.oopMevki || x.fm.ipMevki)} · tanpa bola`, who });
    steps.push({ kind: 'slot', slot: x.fm.no, pos: POSN(x.fm.ipMevki), role: roleName(x.roleId), who, same: ip === x.fm.ipRol && oop === x.fm.oopRol });
  }
  if (dry) return { ok: true, dry: true, formation: FORM_NAME[fid], needForm, steps, changes: changes.length, note: needForm ? 'Formasi diganti dulu; peran per slot dihitung ulang setelah itu.' : null };
  const results = [];
  for (const c of changes) {
    let r; try { r = await oda('rol-yaz', { slot: c.slot, faz: c.faz, rol: c.rol, once: c.once }, 30000); } catch (e) { r = { tamam: false, hata: e.message }; }
    results.push({ ...c, ok: !!r.tamam, why: r.tamam ? null : (r.hata || (r.sonuc && r.sonuc.neden) || '?'), raw: r.tamam ? undefined : r });
    if (!r.tamam && /mac|mesgul|deneysel|zaman/.test(String(r.hata || ''))) break;
  }
  return { ok: results.every(r => r.ok), formation: FORM_NAME[fid], formChanged: needForm, steps, applied: results.filter(r => r.ok).length, failed: results.filter(r => !r.ok), total: changes.length };
}

module.exports = { apply, read, FORM_ID, FORM_NAME, IP, oopRole, match, POSN };
