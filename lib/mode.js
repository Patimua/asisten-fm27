'use strict';
// Mode Karier — dipilih sekali per save (seperti pengaturan awal karier di FM), tidak bisa diubah selama save itu.
//   legit   = Ironman / save murni: semua cheat Asisten mati, editor pensil FM diblokir.
//   hybrid  = Quality of Life: hanya cheat manajemen yang tidak mengubah performa tim mana pun; editor FM diblokir.
//   sandbox = Mode Bebas: semua cheat terbuka, editor FM bebas.
const fs = require('fs');

const MODES = {
  legit: { name: 'Legit (Ironman)', icon: '🏆', short: 'Legit' },
  hybrid: { name: 'Hybrid (QoL)', icon: '⚖️', short: 'Hybrid' },
  sandbox: { name: 'Sandbox (Bebas)', icon: '🔓', short: 'Sandbox' },
};

// Semua mode (termasuk Legit): pengaman pemain kesayangan — izin kerja/non-UE, hapus klausul rilis, trait
const ALL_ACTIONS = new Set(['citizen']);
const ALL_COND = new Set(['klausul', 'trait', 'izinkerja', 'tanpaizin']);
const ALL_TABS = ['Izin & Klausul', 'Riwayat'];
// Hybrid: aksi /api/cheat/run yang diizinkan (manajemen, bukan performa)
const HYB_ACTIONS = new Set(['contract', 'finance', 'board', 'know', 'citizen', 'rep', 'register']);
// Hybrid: operasi "cond" yang bersifat administrasi kontrak/transfer
const HYB_COND = new Set(['rilisMurah', 'izinkerja', 'tanpaizin', 'klausul']);
// Hybrid: tab Pusat Cheat yang tampil
const HYB_TABS = ['Kontrak', 'Izin & Klausul', 'Minat Bergabung', 'Klub Terima Tawaran', 'Klub Superstar', 'Registrasi', 'Board', 'Keuangan Klub', 'Disukai Staf', 'Atribut Tanpa Filter', 'Riwayat'];

// Fitur tambahan di luar /api/cheat/run
//   unlock (minat/pecat/scout/masking), boardAgree → hybrid boleh
//   comeback, destroy, youth, legend → hanya sandbox
const HYB_EXTRA = new Set(['unlock', 'boardAgree']);

function allows(mode, action, ctx = {}) {
  if (mode === 'sandbox') return true;
  if (mode && (ALL_ACTIONS.has(action) || (action === 'cond' && ALL_COND.has(String(ctx.op || ''))))) return true;
  if (mode !== 'hybrid') return false; // legit atau belum dipilih
  if (action === 'cond') return HYB_COND.has(String(ctx.op || ''));
  if (action === 'love') return ctx.kind === 'S'; // staf menyukai manajer: tidak mengubah performa pemain
  return HYB_ACTIONS.has(action) || HYB_EXTRA.has(action);
}

function denyMsg(mode, what) {
  if (!mode) return 'Pilih Mode Karier dulu (muncul saat Asisten dibuka untuk save ini).';
  const m = MODES[mode] || { name: mode };
  return `${what ? what + ': ' : ''}terkunci di Mode ${m.name}. Mode karier dikunci untuk save ini dan tidak bisa diubah.`;
}

function read(file) { try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); return MODES[j.mode] ? j : null; } catch { return null; } }

function policy() {
  return { modes: MODES, allActions: [...ALL_ACTIONS], allCond: [...ALL_COND], allTabs: ALL_TABS, hybridActions: [...HYB_ACTIONS], hybridCond: [...HYB_COND], hybridTabs: HYB_TABS, hybridExtra: [...HYB_EXTRA] };
}

// Editor pensil FM (In-Game Editor) diblokir di Legit & Hybrid — dibaca plugin Jembatan dari kunci-editor.txt
const editorLocked = mode => mode === 'legit' || mode === 'hybrid';

module.exports = { MODES, allows, denyMsg, read, policy, editorLocked };
