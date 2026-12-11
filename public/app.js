'use strict';
/* Asisten FM27 — antarmuka */
const LOC = window.LANG === 'en' ? 'en-GB' : 'id-ID'; // format tanggal/angka mengikuti bahasa tampilan
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const api = async (u, opt) => { const r = await fetch(u, opt); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.statusText); return j; };
const post = (u, b) => api(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
let YI = null, STATUS = null, SHORT = new Set(), COMPARE = [], PLUGIN = { ok: false };
const CUR = { GBP: '£', EUR: '€', USD: '$' };
const cur = () => CUR[STATUS?.meta?.currency] || '£';
const money = v => { if (v == null || v < 0) return '—'; if (v === 0) return cur() + '0'; if (v >= 1e6) return cur() + (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + ' jt'; if (v >= 1e3) return cur() + Math.round(v / 1e3) + ' rb'; return cur() + v; };
const wage = v => (v ? money(v) + '/mg' : '—');
const sCls = r => (r >= 90 ? 's6' : r >= 80 ? 's5' : r >= 70 ? 's4' : r >= 60 ? 's3' : r >= 50 ? 's2' : 's1');
const aCls = v => (v >= 18 ? 'a6' : v >= 15 ? 'a5' : v >= 12 ? 'a4' : v >= 9 ? 'a3' : v >= 6 ? 'a2' : 'a1');
const HUES = [162, 210, 28, 262, 340, 190, 8, 120];
const ava = (name, size, id) => { const h = HUES[[...name].reduce((t, c) => t + c.charCodeAt(0), 0) % HUES.length]; const ini = name.split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase(); return `<span class="ava" style="background:hsl(${h} 42% 42%)${size ? `;width:${size}px;height:${size}px` : ''}">${esc(ini)}${id ? `<img class="ava-img" src="/face/${id}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`; };
const logo = (id, cls = 'mini-logo') => (id ? `<img class="${cls}" src="/logo/${id}" onerror="this.style.display='none'" alt="">` : '');
const capa = (ca, pa) => `<div class="capa"><div class="t"><span>${ca}</span><span class="muted">${pa}</span></div><div class="bar b-${sCls(ca / 2)}"><i class="pa" style="width:${pa / 2}%"></i><i class="ca" style="width:${ca / 2}%"></i></div></div>`;
const toast = (m, kind) => {
  const t = $('#toast'); const k = kind || (/^(gagal|error)|tidak berjalan|tidak ditemukan/i.test(m) ? 'err' : /^✓|✓|berhasil|dibuka|disimpan|selesai/i.test(m) ? 'ok' : 'info');
  t.className = 'toast ' + k; t.innerHTML = `<span class="ti">${k === 'ok' ? '✓' : k === 'err' ? '!' : 'i'}</span><span>${esc(String(m).replace(/^✓\s*/, ''))}</span>`;
  requestAnimationFrame(() => t.classList.add('show')); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), k === 'err' ? 5000 : 3200);
};
// Dialog konfirmasi: ask({ icon, title, body, ok, tone }) → Promise<boolean>
function ask({ icon = '⚡', title, body = '', ok = 'Lanjutkan', cancel = 'Batal', tone = '', noEnter = false }) {
  return new Promise(res => {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ${tone}" role="dialog" aria-modal="true" aria-labelledby="mT"><div class="mi">${icon}</div><h2 id="mT">${esc(title)}</h2><div class="mb">${body}</div><div class="ma">${cancel === null ? '' : `<button class="btn" data-a="0">${esc(cancel)}</button>`}<button class="btn primary" data-a="1">${esc(ok)}</button></div></div>`;
    const done = v => { bg.remove(); document.removeEventListener('keydown', key, true); res(v); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } if (e.key === 'Enter' && !noEnter) { e.preventDefault(); done(true); } };
    bg.onclick = e => { if (e.target === bg) done(false); const b = e.target.closest('[data-a]'); if (b) done(b.dataset.a === '1'); };
    document.addEventListener('keydown', key, true); document.body.appendChild(bg); bg.querySelector(noEnter ? '[data-a="0"]' : '[data-a="1"]').focus();
  });
}
window.ask = ask;
// Catatan perubahan (CHANGELOG.md) — dibuka dari nomor versi di menu samping
async function showChangelog() {
  let md = ''; try { md = (await api('/api/changelog')).md; } catch { }
  const fmt = t => t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const html = esc(md || 'Catatan perubahan tidak ditemukan.').split(/\r?\n/).map(l =>
    l.startsWith('## ') ? `<h3 style="margin:14px 0 4px;font-size:16px">${fmt(l.slice(3))}</h3>` :
    l.startsWith('# ') ? '' :
    l.startsWith('  - ') ? `<div style="margin:2px 0 2px 22px">◦ ${fmt(l.slice(4))}</div>` :
    l.startsWith('- ') ? `<div style="margin:2px 0 2px 4px">• ${fmt(l.slice(2))}</div>` :
    l ? `<p class="muted" style="margin:4px 0">${fmt(l)}</p>` : '').join('');
  await ask({ icon: '📝', title: 'Apa yang baru di Asisten FM27', body: `<div style="max-height:60vh;overflow:auto;text-align:left;font-size:13px;line-height:1.5">${html}</div>`, ok: 'Tutup', cancel: 'OK' });
}
window.showChangelog = showChangelog;
const fmBtn = (id, kind = 'P', name = '') => `<button class="fmq" data-fm="${id}" data-fmk="${kind}" data-fmn="${esc(name)}" title="Buka di FM27" aria-label="Buka ${esc(name)} di FM27">${ic('play', 15)}</button>`;
const loading = (t = 'Memuat…') => `<div class="loading"><div class="spinner"></div>${t}</div>`;
// Kotak error untuk bagian yang dimuat terpisah (supaya tidak "loading terus" saat server gagal / lambat)
const apiT = (u, ms = 30000) => api(u, { signal: AbortSignal.timeout(ms) }).catch(e => { throw new Error(e.name === 'TimeoutError' ? 'Server tidak menjawab dalam ' + ms / 1000 + ' detik.' : e.message); });
function failBox(el, e, retry) {
  const m = String(e && e.message || e);
  const hint = /dump|tidak ada|ENOENT|503|belum|Teknik Oda/i.test(m) ? 'Pastikan Teknik Oda berjalan dan save sudah dimuat di FM, lalu tunggu Teknik Oda selesai membaca.' : /tidak menjawab|Failed to fetch|NetworkError/i.test(m) ? 'Server Asisten mungkin tertutup. Klik shortcut Asisten FM27 lagi.' : 'Coba lagi. Bila tetap gagal, kirim isi berkas data\\asisten.log ke pembuat Asisten.';
  el.innerHTML = `<div class="empty" style="padding:28px"><div style="font-size:36px">⚠️</div><h2 style="font-size:18px">Gagal memuat daftar pemain</h2><p>${esc(m)}</p><p class="muted">${esc(hint)}</p><button class="btn primary">${ic('refresh', 16)} Coba lagi</button></div>`;
  el.querySelector('button').onclick = retry;
}
const persBadge = (p, tone) => `<span class="badge ${tone || 'ok'}">${esc(p)}</span>`;
const expTxt = p => (p.exp == null ? '—' : p.exp <= 0 ? '<span class="badge bad">Habis</span>' : p.exp <= 6 ? `<span class="badge warn">${p.expires}</span>` : esc(p.expires));

const I = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  squad: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c2.6 0 4.6 1.6 5.4 4.5"/>',
  xi: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18"/><circle cx="12" cy="12" r="3"/>',
  scout: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8 11h6M11 8v6"/>',
  role: '<path d="M12 2l3 6 6 .9-4.5 4.3 1 6.3L12 16.6 6.5 19.5l1-6.3L3 8.9 9 8z"/>',
  youth: '<path d="M12 22V12"/><path d="M12 12C12 7 8 4 4 4c0 5 3 8 8 8z"/><path d="M12 14c0-4 3-7 8-7 0 4-3 7-8 7z"/>',
  staff: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
  list: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  cmp: '<path d="M8 3v18M16 3v18"/><path d="M3 8h5M16 16h5"/>',
  cheat: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h3v3H8z"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.9-1.5 4.6h-5L8 10.4z"/><path d="M12 3v4.5M16 10.4l4.3-1.4M14.5 15l2.6 3.7M9.5 15l-2.6 3.7M8 10.4 3.7 9"/>',
  shirt: '<path d="M8.5 3 3 6l2 4.2 2.2-1V21h9.6V9.2l2.2 1L21 6l-5.5-3c-.6 1.6-1.9 2.6-3.5 2.6S9.1 4.6 8.5 3z"/>',
  whistle: '<circle cx="9" cy="14.5" r="5"/><path d="M12.6 11 21 6.5v4.2l-6.5 2.1"/><path d="M4.5 5.5 6.3 7.3M9.5 3v3"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3.2 3.2 0 0 0 3.4 4M17 6h3a3.2 3.2 0 0 1-3.4 4"/><path d="M12 14v4M8 21h8M9.5 18h5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
  coin: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M2 20.5h20"/>', star: '<path d="M12 2l3 6 6 .9-4.5 4.3 1 6.3L12 16.6 6.5 19.5l1-6.3L3 8.9 9 8z"/>',
};
const ic = (n, w = 18) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

const ROUTES = [
  { id: 'beranda', hint: 'Ringkasan klub, lawan berikutnya & tugas hari ini', name: 'Kantor', icon: 'ball', fn: pBeranda },
  { id: 'laga', hint: 'Lawan berikutnya, prakiraan, harapan dewan & suporter, pertemuan sebelumnya', name: 'Pertandingan berikutnya', icon: 'target', fn: pLaga },
  { id: 'xi', hint: 'Taktik rekomendasi, susunan terbaik & cara terapkan di FM', name: 'Taktik', icon: 'xi', fn: pXI },
  { id: 'latihan', hint: 'Jadwal latihan mingguan otomatis & daftar tindakan', name: 'Latihan', icon: 'cal', fn: pLatihan },
  { id: 'catatan', hint: 'Catatan laga: angka, yang baik/kurang, pola berulang, riwayat', name: 'Catatan pertandingan', icon: 'list', fn: pCatatan },
  { id: 'kalender', hint: 'Jadwal laga, hasil & klasemen', name: 'Kalender', icon: 'cal', fn: pKalender },
  { id: 'skuad', hint: 'Semua pemain klub Anda', name: 'Skuad', icon: 'shirt', fn: pSkuad },
  { id: 'medis', hint: 'Pemain cedera & larangan bertanding', name: 'Medis', icon: 'plus', fn: pMedis },
  { id: 'kontrak', hint: 'Semua kontrak skuad, urut dari yang paling cepat habis', name: 'Kontrak', icon: 'list', fn: pKontrak },
  { id: 'akademi', hint: 'Pemain muda & potensinya', name: 'Akademi', icon: 'youth', fn: pAkademi },
  { id: 'mentor', hint: 'Kelompok mentor terbaik, pemain berpengaruh buruk & cari mentor', name: 'Mentoring', icon: 'whistle', fn: pMentor },
  { id: 'banding', hint: 'Bandingkan hingga 3 pemain', name: 'Analisis', icon: 'cmp', fn: pBanding },
  { id: 'scout', hint: 'Cari pemain di seluruh database', name: 'Pemanduan bakat', icon: 'scout', fn: pScout },
  { id: 'pandu', hint: 'Rekomendasi pemandu bakat: pilih banyak, tugaskan DoF', name: 'Laporan Pemandu', icon: 'scout', fn: pPandu },
  { id: 'peran', hint: 'Cari pemain untuk peran tertentu', name: 'Pencari Peran', icon: 'target', fn: pPeran },
  { id: 'panduan', hint: 'Atribut kunci per posisi & standar kelas dunia', name: 'Panduan Rekrutmen', icon: 'trophy', fn: pPanduan },
  { id: 'target', hint: 'Incaran transfer & sesi minta DoF menawar', name: 'Target Transfer', icon: 'star', fn: pTarget },
  { id: 'bayangan', hint: 'Skuad bayangan: pilihan utama + target per posisi', name: 'Skuad Bayangan', icon: 'xi', fn: pBayangan },
  { id: 'tawaran', hint: 'Pemain yang Anda tawar di FM', name: 'Tawaran Saya', icon: 'list', fn: pTawaran },
  { id: 'pantau', hint: 'Pemain yang Anda tandai', name: 'Daftar Pantau', icon: 'list', fn: pPantau },
  { id: 'musim', hint: 'Target dewan, klasemen, klasemen xG & rekor manajer', name: 'Musim', icon: 'trophy', fn: pMusim },
  { id: 'klub', hint: 'Ringkasan klub', name: 'Klub', icon: 'ball', fn: pKlub },
  { id: 'fasilitas', hint: 'Fasilitas latihan & akademi, peringkat di liga & prioritas permintaan ke dewan', name: 'Fasilitas', icon: 'trophy', fn: pFasilitas },
  { id: 'staf', hint: 'Cari pelatih, scout & staf medis', name: 'Staf', icon: 'whistle', fn: pStaf },
  { id: 'cheat', hint: 'Ubah data langsung di FM27', name: 'Pusat Cheat', icon: 'cheat', fn: pCheat },
  { id: 'template', hint: 'Simpan & terapkan template pemain', name: 'Template Pemain', icon: 'list', fn: pTemplate },
  { id: 'atur', hint: 'Lokasi file & sumber data', name: 'Pengaturan', icon: 'set', fn: pAtur },
];
// Menu samping ala Teknik Oda. Item boleh punya beberapa halaman (tab di atas halaman).
const NAV_TREE = [
  { items: [['beranda']] },
  { sec: 'Pertandingan', cls: 'hi', items: [['laga'], ['xi'], ['latihan'], ['catatan'], ['kalender']] },
  { sec: 'Tim', cls: 'tim', items: [['skuad'], ['medis'], ['kontrak'], ['akademi'], ['mentor'], ['banding']] },
  { sec: 'Transfer', cls: 'pasar', items: [['scout', null, null, ['pandu', 'peran', 'panduan', 'target', 'bayangan', 'tawaran', 'pantau']], ['database', 'Basis data', 'list']] },
  { sec: 'Klub', cls: 'klub', items: [['musim'], ['klub'], ['fasilitas'], ['staf']] },
  { foot: true, cls: 'alat', items: [['cheat', 'Pusat Cheat', 'cheat', ['template']], ['atur']] },
];
const navGroup = id => { for (const g of NAV_TREE) for (const it of g.items) { const ids = [it[0], ...(it[3] || [])]; if (ids.includes(id)) return ids; } return [id]; };

let KT_SUM = null, KT_REQ = false;
const navBadge = id => { const k = KT_SUM || {}; const v = { medis: [ODA && ODA.ok ? (ODA.sakatlar || []).length : 0, 1], skuad: [k.squadN, 0], latihan: [k.training && k.training.issues, 1], target: [k.targetsN, 0], pantau: [k.shortlistN, 0], beranda: [k.jobs && k.jobs.length, 0], akademi: [k.youthN, 0] }[id]; return v && v[0] ? `<span class="nb${v[1] ? ' r' : ''}">${v[0]}</span>` : ''; };
const navLast = g => { try { return localStorage.getItem('navLast_' + g); } catch { return null; } };
// Menu samping ala Teknik Oda: kartu klub, kelompok Pertandingan/Tim/Transfer/Klub, Di FM & Pengaturan di bawah
let ODA_REQ = false;
function renderNav() {
  const cur = (location.hash.slice(1).split('?')[0]) || 'beranda';
  if (!KT_SUM && !KT_REQ && STATUS && STATUS.ok) { KT_REQ = true; api('/api/kantor').then(k => { KT_SUM = k; renderNav(); }).catch(() => { }); }
  if (!ODA && !ODA_REQ && STATUS && STATUS.ok) { ODA_REQ = true; odaOfis().then(() => renderNav()).catch(() => { }); }
  const me = ODA && ODA.ok ? (ODA.tablo || []).find(x => x.biz) : null;
  const html = [STATUS && STATUS.ok ? `<a href="#klub" class="nav-club"><img src="/logo/${STATUS.clubId || ''}" onerror="this.outerHTML='<span class=logo-ph>${esc((STATUS.club || '?')[0])}</span>'"><div><b>${esc(STATUS.club || '')}</b><span>${me ? `Peringkat ${me.sira} · ${me.p} poin` : esc((STATUS.meta && STATUS.meta.manager) || '')}</span></div></a>` : ''];
  for (const g of NAV_TREE) {
    if (g.foot) html.push('<div class="nav-sp"></div>');
    if (g.sec) html.push(`<div class="nav-label s-${g.cls}">${g.sec}</div>`);
    for (const it of g.items) {
      const r = ROUTES.find(x => x.id === it[0]); if (!r) continue;
      const on = navGroup(it[0]).includes(cur) || it[0] === cur;
      const name = it[1] || r.name, icon = it[2] || r.icon;
      html.push(`<a href="#${r.id}" class="nv s-${g.cls || 'hi'}${on ? ' on' : ''}" title="${esc(r.hint || name)}"${on ? ' aria-current="page"' : ''}>${ic(icon, 17)}<span>${name}</span>${navBadge(r.id)}</a>`);
    }
  }
  $('#nav').innerHTML = html.join('');
}
function hubTabs(page, id) { const g = navGroup(id); if (g.length < 2) return; const bar = document.createElement('div'); bar.className = 'hubnav od-tabs'; bar.innerHTML = g.map(x => { const r = ROUTES.find(y => y.id === x); return r ? `<a href="#${x}" class="${x === id ? 'on' : ''}">${esc(r.name)}</a>` : ''; }).join(''); page.prepend(bar); }
async function route() {
  renderNav();
  const id = (location.hash.slice(1).split('?')[0]) || 'beranda';
  const r = ROUTES.find(x => x.id === id) || ROUTES.find(x => x.id === 'beranda');
  const page = $('#page'); page.scrollTop = 0; page.dataset.p = id;
  if (renderGate()) { page.innerHTML = ''; return; } // Pengaturan tetap bisa dibuka (gerbang disingkirkan di sana)
  if (STATUS && !STATUS.ok && !['cheat', 'atur'].includes(id)) { page.innerHTML = noData(); return; }
  if (id === 'cheat' && MODE && MODE.known && !modeId()) { modeLockPage(page); return; }
  page.innerHTML = loading();
  try { await r.fn(page); hubTabs(page, r.id); buildSubnav(page); } catch (e) { page.innerHTML = `<div class="empty"><div style="font-size:46px">🙈</div><h2>Ups, ada yang tidak beres</h2><p>${esc(e.message)}</p><button class="btn primary" onclick="reload()">${ic('refresh', 16)} Coba lagi</button></div>`; }
}
// Sub-menu yang menempel di atas halaman panjang (Pusat Cheat, Panduan, dll.)
const secLabel = h => { const t = (h.childNodes[0] ? h.childNodes[0].textContent : h.textContent) || ''; return t.replace(/^[^A-Za-z0-9À-ÿ]+/, '').replace(/^\d+\s*·\s*/, '').replace(/\s*\(.*\)\s*$/, '').trim().slice(0, 24); };
// Mode TAB: kartu bertanda [data-tab] — hanya tab aktif yang tampil ([data-keep] selalu tampil)
let TAB_CUR = {};
const TAB_SHORT = [[/^Atribut Tanpa Filter/, 'Atribut Tanpa Filter'], [/^Board/, 'Board'], [/^Minat Bergabung/, 'Minat Bergabung'], [/^Tim:/, 'Tim'], [/^Push CA/, 'Push CA→PA'], [/^Potensi/, 'Potensi'], [/^Kontrak/, 'Kontrak'], [/^Kondisi/, 'Kondisi'], [/^Izin Kerja/, 'Izin & Klausul'], [/^Klub Menerima/, 'Klub Terima Tawaran'], [/^Klub Superstar/, 'Klub Superstar'], [/^Manajer Disukai Staf/, 'Disukai Staf'], [/^Manajer Disukai/, 'Manajer Disukai'], [/^Registrasi/, 'Registrasi'], [/^Youth/, 'Youth Intake'], [/^Edit per/, 'Edit Atribut'], [/^Riwayat/, 'Riwayat'], [/^Sedang Dipetakan/, 'Segera Hadir'], [/^Mode Comeback/, 'Mode Comeback'], [/^Maksimalkan Atribut Staf/, 'Atribut Staf']];
// Pusat Cheat: kelompok + penjelasan singkat tiap tab [kelompok, penjelasan, kata kunci]
const TAB_GROUPS = [['Pemain', '💪', 'pemain Anda jadi lebih bagus'], ['Klub & Board', '🏛️', 'skuad, board & keuangan'], ['Kontrak & Transfer', '🤝', 'gaji, izin, minat, registrasi'], ['Staf', '🧑‍💼', 'pelatih, scout, fisio'], ['Lainnya', '🧰', 'tampilan FM & riwayat']];
// Cheat yang tidak memakai kartu "Pilih Cakupan" (punya target sendiri / selalu klub saya)
const NO_SCOPE = new Set(['Tim', 'Minat Bergabung', 'Klub Superstar', 'Board', 'Keuangan Klub', 'Youth Intake', 'Hancurkan Tim', 'Mode Comeback', 'Riwayat', 'Segera Hadir', 'Atribut Tanpa Filter']);
const TAB_META = {
  'Push CA→PA': ['Pemain', 'Naikkan kemampuan sekarang mendekati potensi', 'ca kemampuan naik cepat'],
  'Potensi': ['Pemain', 'Ubah potensi maksimal (PA)', 'pa bakat'],
  'Pemain Legenda': ['Pemain', 'Jadikan pemain seperti legenda dunia', 'legend'],
  'Youth Intake': ['Pemain', 'Pemain muda baru otomatis berbakat', 'akademi muda intake'],
  'Kontrak': ['Kontrak & Transfer', 'Atur gaji & lama kontrak', 'gaji kontrak'],
  'Izin & Klausul': ['Kontrak & Transfer', 'Izin kerja, klausul rilis, push trait sesuai posisi', 'work permit klausul trait'],
  'Minat Bergabung': ['Kontrak & Transfer', 'Semua pemain mau bernegosiasi dengan klub Anda', 'tertarik minat bergabung menolak reputasi pecat'],
  'Registrasi': ['Kontrak & Transfer', 'Daftarkan pemain di kompetisi', 'registrasi daftar liga'],
  'Board': ['Klub & Board', 'Selesaikan permintaan fasilitas yang sudah disetujui board (board selalu setuju: belum tersedia)', 'board dewan fasilitas'],
  'Keuangan Klub': ['Klub & Board', 'Saldo, anggaran transfer & gaji', 'uang saldo anggaran'],
  'Tim': ['Klub & Board', 'Aksi cepat seluruh skuad: kekompakan, cedera, larangan, ketidakpuasan, moral', 'kekompakan cedera larangan moral bahagia kondisi'],
  'Disukai Staf': ['Staf', 'Semua staf menyukai Anda', 'staf suka'],
  'Atribut Staf': ['Staf', 'Maksimalkan atribut staf', 'pelatih staf'],
  'Atribut Tanpa Filter': ['Lainnya', 'Angka atribut pasti tampil di FM', 'masking scout angka'],
  'Riwayat': ['Lainnya', 'Lihat & batalkan perubahan', 'undo batal'],
  'Segera Hadir': ['Lainnya', 'Cheat yang sedang dikerjakan', ''],
};
function buildTabs(page) {
  page.querySelectorAll('.subnav').forEach(n => n.remove());
  const key = location.hash.split('?')[0];
  const all = [...page.querySelectorAll('[data-tab]')].filter(c => !c.closest('[data-panel-off]'));
  if (!all.length) return false;
  const names = [...new Set(all.map(c => c.dataset.tab))];
  if (!names.includes(TAB_CUR[key]) && TAB_CUR[key] !== '*') TAB_CUR[key] = null;
  const nav = document.createElement('nav'); nav.className = 'subnav tabs-mode';
  const grouped = names.filter(n => TAB_META[n]).length >= 4;
  const M = n => TAB_META[n] || ['Lainnya', '', ''];
  const gs = TAB_GROUPS.map(([g, ic, sub]) => [g, ic, sub, names.filter(n => M(n)[0] === g)]).filter(x => x[3].length);
  const qOf = n => (n + ' ' + M(n)[1] + ' ' + M(n)[2]).toLowerCase();
  if (grouped && gs.length && TAB_CUR[key] !== '*' && !gs.some(x => x[3].includes(TAB_CUR[key]))) TAB_CUR[key] = gs[0][3][0]; // mulai dari kelompok pertama (Klub & Board)
  if (TAB_CUR[key] == null) TAB_CUR[key] = names[0];
  if (grouped) {
    // Bar atas 2 tingkat: baris 1 = kelompok, baris 2 = cheat di kelompok terpilih saja
    nav.className = 'subnav cgbar';
    nav.innerHTML = `<div class="cg-groups">${gs.map(([g, ic, sub]) => `<button class="cg-g" data-grp="${esc(g)}" title="${esc(sub)}"><span>${ic}</span>${esc(g)}</button>`).join('')}<input class="inp cg-q" placeholder="🔎 Cari cheat…"></div>
      <div class="cg-items"></div><div class="cg-hint"></div>`;
  } else nav.innerHTML = names.map(n => `<button data-tabgo="${esc(n)}">${esc(n)}</button>`).join('') + '<button data-tabgo="*" class="all">Semua</button>';
  const head = page.querySelector('.page-head');
  const anchor = grouped && head ? head : (page.querySelector('[data-keep]') || head); anchor.after(nav);
  const items = nav.querySelector('.cg-items'), hint = nav.querySelector('.cg-hint');
  const show = n => {
    TAB_CUR[key] = n;
    page.querySelectorAll('[data-tab]').forEach(c => { const on = n === '*' || c.dataset.tab === n; c.classList.toggle('tab-hide', !on); c.classList.toggle('tab-solo', on && n !== '*'); });
    page.querySelectorAll('.sec-h').forEach(h => h.classList.toggle('tab-hide', n !== '*'));
    nav.querySelectorAll('[data-tabgo]').forEach(b => b.classList.toggle('on', b.dataset.tabgo === n));
    if (hint) hint.textContent = n !== '*' && M(n)[1] ? 'ℹ️ ' + M(n)[1] : '';
    const keep = page.querySelector('[data-keep]'); if (keep && grouped) keep.classList.toggle('tab-hide', n !== '*' && NO_SCOPE.has(n)); const at = page.querySelector('#autoTgt'); if (at && grouped) at.classList.toggle('tab-hide', n !== '*' && NO_SCOPE.has(n));
  };
  const bind = () => nav.querySelectorAll('[data-tabgo]').forEach(b => b.onclick = () => { show(b.dataset.tabgo); });
  const fill = list => { items.innerHTML = list.map(n => `<button data-tabgo="${esc(n)}" title="${esc(M(n)[1])}">${esc(n)}</button>`).join('') || '<span class="muted">Tidak ada cheat yang cocok</span>'; bind(); };
  const pickGroup = (g, keep) => {
    TAB_CUR[key + '#g'] = g;
    nav.querySelectorAll('.cg-g').forEach(b => b.classList.toggle('on', b.dataset.grp === g));
    const ns = (gs.find(x => x[0] === g) || [, , , []])[3]; fill(ns);
    show(keep && ns.includes(TAB_CUR[key]) ? TAB_CUR[key] : ns[0]);
  };
  if (grouped) {
    nav.querySelectorAll('.cg-g').forEach(b => b.onclick = () => { nav.querySelector('.cg-q').value = ''; pickGroup(b.dataset.grp); });
    const q = nav.querySelector('.cg-q');
    q.oninput = () => { const s = q.value.trim().toLowerCase(); if (!s) return pickGroup(TAB_CUR[key + '#g'] || gs[0][0], true); nav.querySelectorAll('.cg-g').forEach(b => b.classList.remove('on')); const hit = names.filter(n => qOf(n).includes(s)); fill(hit); if (hit.length) show(hit[0]); };
    const qt = new URLSearchParams(location.hash.split('?')[1] || '').get('tab'); if (qt && names.includes(qt)) TAB_CUR[key] = qt;
    const cur = TAB_CUR[key] && TAB_CUR[key] !== '*' ? TAB_CUR[key] : names[0];
    TAB_CUR[key] = cur; pickGroup(M(cur)[0], true);
    return true;
  }
  bind();
  show(TAB_CUR[key]);
  return true;
}
function buildSubnav(page) {
  if (page.querySelector('[data-tab]')) return buildTabs(page);
  const heads = [...page.querySelectorAll('.sec-h, .card > h3')].filter(h => h.offsetParent !== null);
  if (heads.length < 6) return;
  const label = secLabel;
  const items = heads.map((h, i) => { h.id = h.id || 'sec-' + i; return { id: h.id, t: label(h), el: h }; }).filter(x => x.t);
  const nav = document.createElement('nav'); nav.className = 'subnav';
  nav.innerHTML = items.map(x => `<button data-go="${x.id}">${esc(x.t)}</button>`).join('');
  const head = page.querySelector('.page-head'); (head ? head.after(nav) : page.prepend(nav));
  nav.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const el = document.getElementById(b.dataset.go); if (!el) return; const y = el.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop - nav.offsetHeight - 14; page.scrollTo({ top: y, behavior: 'smooth' }); });
  const spy = () => { let cur = items[0]; for (const x of items) { if (x.el.offsetParent && x.el.getBoundingClientRect().top - page.getBoundingClientRect().top < nav.offsetHeight + 40) cur = x; } nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.go === cur.id)); };
  page.onscroll = spy; spy();
}
function noData() {
  return `<div class="empty"><div style="font-size:46px">⚽</div><h2>Belum ada data save</h2>
  <p style="max-width:520px;margin:8px auto 20px">${esc(STATUS?.error || '')}<br>Buka Football Manager, muat save Anda, lalu jalankan pembaca data. Aplikasi akan memuat ulang otomatis.</p>
  <div class="row-flex" style="justify-content:center"><button class="btn primary" onclick="launch('reader')">${ic('play', 16)} Jalankan Pembaca Data</button><button class="btn" onclick="reload()">${ic('refresh', 16)} Muat Ulang</button></div></div>`;
}

// ---------- Status & header ----------
async function refreshStatus() {
  try { STATUS = await api('/api/status'); } catch { STATUS = { ok: false, error: 'Server tidak merespons' }; }
  try { PLUGIN = await api('/api/plugin'); } catch { PLUGIN = { ok: false }; }
  try { VERSI = await api('/api/versi'); } catch { VERSI = null; }
  try { YI = await api('/api/youth'); } catch { YI = null; }
  if (VERSI && VERSI.app) document.title = 'Asisten FM27 v' + VERSI.app.version;
  const m = STATUS.meta || {};
  $('#clubChip').innerHTML = STATUS.ok ? `${m.clubIds ? '' : ''}<img src="/logo/${STATUS.clubId || ''}" onerror="this.outerHTML='<span class=logo-ph>${esc((STATUS.club || '?')[0])}</span>'" id="clubLogo"><div><b>${esc(STATUS.club)}</b><span>${esc(m.manager || '')} · ${m.gameDate ? new Date(m.gameDate).toLocaleDateString(LOC, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</span></div>` : '<div><b>Asisten FM27</b><span>Menunggu data</span></div>';
  const age = STATUS.dumpAge != null ? Math.round(STATUS.dumpAge / 60000) : null;
  // Status: yang normal digabung jadi satu kapsul "Semua siap"; hanya yang bermasalah tampil dengan label
  const st = [
    { tone: STATUS.fm ? 'ok' : 'bad', label: 'FM ' + (STATUS.fm ? 'aktif' : 'tertutup') },
    VERSI && VERSI.mode !== 'tanpa-fm' ? { tone: VERSI.mode === 'cocok' ? 'ok' : VERSI.mode === 'baru-lolos' ? 'warn' : 'bad', label: VERSI.mode === 'cocok' ? 'Versi cocok' : VERSI.mode === 'baru-lolos' ? 'Update FM · lolos uji' : /Menunggu save/.test(VERSI.msg || '') ? 'Menunggu save' : 'Update FM · cheat dikunci', title: VERSI.msg } : null,
    { tone: STATUS.reader ? 'ok' : 'warn', label: 'Pembaca ' + (STATUS.reader ? 'aktif' : 'mati'), title: 'Pembaca memori (Teknik Oda / FMSuperScout)' },
    { tone: PLUGIN.ok ? 'ok' : 'warn', label: 'Buka di FM ' + (PLUGIN.ok ? 'siap' : 'manual'), title: PLUGIN.ok ? 'Profil bisa dibuka langsung di FM27' : PLUGIN.why },
    { tone: age == null ? 'bad' : age < 30 ? 'ok' : 'warn', label: age == null ? 'Tanpa data' : age < 1 ? 'Data baru saja' : age < 60 ? `Data ${age} mnt lalu` : `Data ${Math.round(age / 60)} jam lalu` },
  ].filter(Boolean);
  if (YI && YI.active) st.push({ tone: 'warn', label: '🌱 Youth intake aktif · ' + (YI.label || '') + ' · PA ' + YI.min + '–' + YI.max, title: 'Youth intake emas berjalan otomatis. Klik untuk mengatur / mematikan di Pusat Cheat.', yi: true });
  const okS = st.filter(x => x.tone === 'ok'), badS = st.filter(x => x.tone !== 'ok');
  $('#pills').innerHTML = badS.map(x => `<span class="pill ${x.tone}" title="${esc(x.title || x.label)}"${x.yi ? ' style="cursor:pointer" onclick="location.hash=&quot;cheat&quot;"' : ''}><i></i>${esc(x.label)}</span>`).join('')
    + (okS.length ? `<span class="pill ok" title="${esc(okS.map(x => '✓ ' + x.label).join('\n'))}"><i></i>${badS.length ? okS.length + ' siap' : 'Semua siap'}</span>` : '');
  const av = VERSI && VERSI.app ? `<br><b class="app-ver" style="cursor:pointer;text-decoration:underline dotted" title="Lihat catatan perubahan" onclick="showChangelog()">Asisten v${esc(VERSI.app.version)}</b> · untuk FM ${esc(VERSI.app.fm)}${VERSI.fp && VERSI.fp.built ? ` · build FM ${esc(VERSI.fp.built)}` : ''}` : '';
  renderStatbar();
  await loadMode();
  $('#sideFoot').innerHTML = (STATUS.ok ? `${(STATUS.players || 0).toLocaleString('id')} pemain · ${(STATUS.staff || 0).toLocaleString('id')} staf<br>${esc(m.game || '')} v${esc(m.gameVersion || '')}` : 'Data belum dimuat') + av;
}
// ---------- Mode Karier (dipilih sekali per save, seperti pengaturan awal karier FM) ----------
let MODE = null, MODE_ASKING = false;
const modeId = () => (MODE && MODE.known ? MODE.mode : null);
// Cermin lib/mode.js (server tetap penjaga utama)
function canCheat(action, ctx = {}) {
  const m = modeId(); if (m === 'sandbox') return true;
  const P = (MODE && MODE.policy) || {};
  if (m && ((P.allActions || []).includes(action) || (action === 'cond' && (P.allCond || []).includes(String(ctx.op || ''))))) return true;
  if (m !== 'hybrid') return false;
  if (action === 'cond') return (P.hybridCond || []).includes(String(ctx.op || ''));
  if (action === 'love') return ctx.kind === 'S';
  return (P.hybridActions || []).includes(action) || (P.hybridExtra || []).includes(action);
}
const modeName = () => { const m = MODE && MODE.policy && MODE.policy.modes[modeId()]; return m ? m.name : ''; };
const modeDeny = () => modeId() ? `Terkunci di Mode ${modeName()} (dikunci untuk save ini).` : 'Pilih Mode Karier dulu.';
async function loadMode() {
  try { MODE = await api('/api/mode'); } catch { MODE = null; }
  renderModeChip();
  renderGate();
}
// ---------- Gerbang awal: Mode Karier wajib dipilih sebelum fitur Asisten lain terbuka ----------
// Belum ada save terbaca / mode belum dipilih → layar penuh (cek FM → save terbaca → pilih mode).
// Mode save ini sudah tercatat → gerbang tidak muncul / hilang sendiri dan fitur langsung terbuka.
let GATE_POLL = null, GATE_ON = false;
const gateNeeded = () => !(MODE && MODE.known && MODE.mode);
const curRoute = () => location.hash.slice(1).split('?')[0];
function renderGate() {
  let g = document.getElementById('modeGate');
  if (!gateNeeded() || curRoute() === 'atur') {
    if (g) g.remove(); document.body.classList.remove('gated');
    if (GATE_POLL) { clearInterval(GATE_POLL); GATE_POLL = null; }
    if (GATE_ON && !gateNeeded()) { // baru saja lolos gerbang → buka fitur
      GATE_ON = false; const info = MODE.policy.modes[MODE.mode];
      toast(`✓ Mode ${info ? info.name : MODE.mode} untuk save ${MODE.club || (MODE.jobless ? 'tanpa klub' : '')} — fitur Asisten dibuka`, 'ok'); renderNav(); route();
    }
    return false;
  }
  GATE_ON = true;
  if (!g) { g = document.createElement('div'); g.id = 'modeGate'; g.className = 'mode-bg gate'; document.body.appendChild(g); }
  document.body.classList.add('gated');
  const fmOn = !!(STATUS && STATUS.fm), known = !!(MODE && MODE.known), m = (STATUS && STATUS.meta) || {};
  const lbl = MODE && (MODE.club || (MODE.jobless ? 'Tanpa klub (menganggur)' : '')) || '';
  const key = [fmOn, known, MODE && MODE.club, MODE && MODE.career].join('|');
  if (g.dataset.k !== key) {
    g.dataset.k = key;
    const step = (st, n, t, s) => `<div class="gt-st ${st}"><i>${st === 'ok' ? '✓' : n}</i><div><b>${t}</b><small>${s}</small></div></div>`;
    const date = m.gameDate && m.gameDateSource !== 'derived' ? new Date(m.gameDate).toLocaleDateString(LOC, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    g.innerHTML = `<div class="gate-box">
      <div class="gt-head"><div class="gt-logo">⚽</div><div><small>Asisten FM27${VERSI && VERSI.app ? ' v' + esc(VERSI.app.version) : ''}</small><h1>${known ? 'Pilih Mode Karier' : 'Siapkan karier Anda'}</h1><p>Sebelum fitur Asisten dibuka, pilih dulu mode karier untuk save ini. Bila save ini sudah punya mode, Asisten langsung terbuka.</p></div></div>
      <div class="gt-steps">
        ${step(fmOn || known ? 'ok' : 'now', 1, 'Buka FM27', fmOn || known ? 'FM27 terdeteksi' : 'Jalankan Football Manager 27')}
        ${step(known ? 'ok' : fmOn ? 'now' : '', 2, 'Muat save', known ? `${esc(lbl)}${date ? ' · ' + date : ''}` : 'Muat save di FM, tunggu Teknik Oda selesai membaca')}
        ${step(known ? 'now' : '', 3, 'Pilih mode karier', known ? 'Pilih salah satu — dikunci untuk save ini' : 'Muncul setelah save terbaca')}
      </div>
      ${known ? `<div class="mode-grid">${MODE_CARDS.map(([k, ico, n, sub, pts, foot]) => `<button class="mode-card md-${k}" data-mode="${k}"><span class="mc-i">${ico}</span><b>${n}</b><small>${sub}</small><ul>${pts.map(t => `<li>${esc(t)}</li>`).join('')}</ul><em>${esc(foot)}</em></button>`).join('')}</div>
        <p class="muted gt-note">Berlaku untuk save <b>${esc(lbl)}</b> dan <b>tidak bisa diubah</b> selama save ini dimainkan. Save/karier lain akan ditanya lagi.${MODE && MODE.jobless ? ' Mode ini <b>ikut terbawa</b> saat Anda mendapat klub di save ini.' : ''}</p>`
        : `<div class="gt-wait"><span class="gt-spin"></span>Menunggu save terbaca… diperiksa otomatis setiap beberapa detik.</div>`}
      <div class="gt-foot"><button class="btn sm" id="gtCek">↻ Periksa sekarang</button><button class="btn sm" id="gtAtur">⚙️ Pengaturan</button></div></div>`;
    g.querySelector('#gtCek').onclick = async e => { e.target.disabled = true; try { await api('/api/reload').catch(() => {}); await refreshStatus(); } finally { if (e.target.isConnected) e.target.disabled = false; } };
    g.querySelector('#gtAtur').onclick = () => { location.hash = 'atur'; };
    g.querySelectorAll('[data-mode]').forEach(b => b.onclick = async () => {
      const k = b.dataset.mode, c = MODE_CARDS.find(x => x[0] === k);
      if (!(await ask({ icon: c[1], tone: 'bad', noEnter: true, title: `Kunci Mode ${c[2]} untuk save ini?`, body: `Mode <b>${c[2]} (${c[3]})</b> akan dikunci untuk save <b>${esc(lbl)}</b> dan tidak bisa diganti lagi selama save ini.`, ok: 'Ya, kunci mode ini' }))) return;
      try { MODE = await post('/api/mode', { mode: k }); MODE.known = true; renderModeChip(); renderGate(); }
      catch (e) { toast('Gagal: ' + e.message); if (/sudah dipilih/.test(e.message)) loadMode(); }
    });
  }
  if (!GATE_POLL) GATE_POLL = setInterval(() => refreshStatus().catch(() => {}), 5000);
  return true;
}
function renderModeChip() {
  const el = $('#pills'); if (!el) return; el.querySelectorAll('.pill.mode').forEach(x => x.remove());
  const m = modeId(); if (!MODE || !MODE.known) return;
  const info = m ? MODE.policy.modes[m] : null;
  el.insertAdjacentHTML('afterbegin', `<span class="pill mode md-${m || 'none'}" title="${esc(info ? `Mode Karier: ${info.name}\nDikunci untuk save ${MODE.club || ''} sejak ${MODE.gameDate ? fmtDate(MODE.gameDate) : 'awal'}. Tidak bisa diubah.` : 'Mode karier belum dipilih')}"><i></i>${info ? info.icon + ' ' + esc(info.short) : 'Pilih mode'}</span>`);
  const pc = el.querySelector('.pill.mode'); if (pc && !m) pc.onclick = () => modeChooser();
}
const MODE_CARDS = [
  ['legit', '🏆', 'Legit', 'Ironman · save murni', ['Semua cheat Asisten terkunci', 'Kecuali pengaman pemain kesayangan: izin kerja & non-UE, hapus klausul rilis, push trait sesuai posisi', 'Pensil editor FM (In-Game Editor) diblokir', 'Tetap ada: scouting, database, CA/PA, susunan terbaik, latihan, laporan pemandu, target transfer, staf'], 'Untuk tantangan sejati: hasilnya murni kerja manajer.'],
  ['hybrid', '⚖️', 'Hybrid', 'Quality of Life', ['Boleh: keuangan, kontrak & gaji, izin kerja & non-UE, hapus klausul rilis, push trait, registrasi, minat bergabung, reputasi klub, fasilitas board, atribut tanpa masking', 'Terkunci: CA/PA, atribut, kondisi & moral, kekompakan, youth intake, legenda, Mode Comeback, Hancurkan Tim, atribut staf', 'Pensil editor FM diblokir'], 'Urusan kantor dipermudah, performa tim di lapangan tetap murni.'],
  ['sandbox', '🔓', 'Sandbox', 'Mode Bebas · cheat on', ['Semua cheat Asisten terbuka', 'Pensil editor FM bebas dipakai', 'Cocok untuk save eksperimen / bersenang-senang'], 'Tanpa batas. Prestasi di save ini tidak dihitung legit.'],
];
function modeChooser() { if (curRoute() === 'atur') location.hash = 'kantor'; else renderGate(); }
// Tombol cheat → aksi (untuk menandai & mencegah klik yang terkunci di Legit/Hybrid)
const LOCK_MAP = [
  ['[data-pstage],[data-stage]', () => ['push']], ['[data-sstage]', () => ['staffPush']], ['[data-sg]', () => ['staffMax']],
  ['[data-pq]', e => [{ pa: 'pa', hidden: 'hidden', pers: 'pers', gaji: 'contract', perpanjang: 'contract' }[e.dataset.pq] || 'push']],
  ['[data-abil]', e => [e.dataset.abil === 'pa' ? 'pa' : 'ca']], ['#dLeg', () => ['legend']], ['#paBtn', () => ['pa']], ['#hidBtn', () => ['hidden']], ['#persBtn', () => ['pers']],
  ['[data-pc],[data-cond]', e => ['cond', { op: e.dataset.pc || e.dataset.cond }]], ['[data-prel],#relBtn,#relAll', () => ['cond', { op: 'rilisMurah' }]],
  ['[data-pcit],#citBtn', () => ['citizen']], ['[data-plove]', () => ['love', { kind: 'P' }]], ['#loveBtn', () => ['love', { kind: 'P' }]], ['#loveBtnS', () => ['love', { kind: 'S' }]],
  ['[data-preg],[data-reg]', () => ['register']], ['[data-edit],[data-sedit]', () => ['attr']], ['[data-con]', () => ['contract']],
  ['[data-sq]', e => e.dataset.sq === 'fm' ? null : [e.dataset.sq === 'push' ? 'staffPush' : 'staffMax']],
  ['#knowBtn', () => ['know']], ['#cawGo', () => ['caweight']], ['#tplGo', () => ['template']], ['#boardBtn', () => ['board']], ['#repBtn', () => ['rep']], ['[data-fin],[data-fset],[data-fadd]', () => ['finance']],
  ['[data-ul]', () => ['unlock']], ['#bpOn', () => ['boardAgree']], ['#cbGo,#cbBtn', () => ['comeback']], ['#dsGo,#dsBtn', () => ['destroy']],
];
const LOCK_SEL = LOCK_MAP.map(x => x[0]).join(',');
function lockedAction(el) {
  for (const [sel, f] of LOCK_MAP) if (el.matches(sel)) { const a = f(el); if (!a) return null; return canCheat(a[0], a[1] || {}) ? null : a[0]; }
  return null;
}
function applyModeLock(root = document) {
  if (!MODE || !MODE.known || modeId() === 'sandbox') return;
  root.querySelectorAll(LOCK_SEL).forEach(el => { if (el.closest('.mode-bg')) return; const l = lockedAction(el); el.classList.toggle('mode-locked', !!l); if (l) el.title = '🔒 ' + modeDeny(); });
}
document.addEventListener('click', e => {
  if (!MODE || !MODE.known || modeId() === 'sandbox') return;
  const el = e.target.closest && e.target.closest(LOCK_SEL); if (!el || el.closest('.mode-bg')) return;
  if (lockedAction(el)) { e.preventDefault(); e.stopImmediatePropagation(); toast('🔒 ' + modeDeny(), 'info'); }
}, true);
document.addEventListener('change', e => { const el = e.target; if (!MODE || !MODE.known || modeId() === 'sandbox' || !el.matches || !el.matches('[data-ul],#bpOn')) return; if (lockedAction(el)) { e.stopImmediatePropagation(); el.checked = !el.checked; toast('🔒 ' + modeDeny(), 'info'); } }, true);
new MutationObserver(() => { clearTimeout(applyModeLock.t); applyModeLock.t = setTimeout(() => applyModeLock(), 60); }).observe(document.documentElement, { childList: true, subtree: true });
function modeLockPage(page) {
  page.innerHTML = `<div class="empty" style="padding:40px"><div style="font-size:52px">🏆</div><h2>Pusat Cheat terkunci</h2><p>${modeId() ? `Save ini memakai <b>Mode ${esc(modeName())}</b>: semua cheat Asisten dan pensil editor FM dimatikan, dikunci sampai save ini selesai.` : 'Pilih Mode Karier untuk save ini dulu. <button class="btn primary sm" onclick="modeChooser()">Pilih mode</button>'}</p><p class="muted">Yang tetap bisa: scouting, database, susunan terbaik, latihan, laporan pemandu, target transfer, staf. Riwayat cheat lama tetap bisa dibatalkan di bawah.</p><div id="lkHist" style="max-width:640px;margin:16px auto 0;text-align:left"></div></div>`;
  api('/api/cheat/history').then(h => {
    const el = $('#lkHist'); if (!el || !h.length) return;
    el.innerHTML = `<div class="card"><h3>↩️ Riwayat cheat (batalkan)</h3>${histHtml(h)}</div>`;
    el.querySelectorAll('[data-undo]').forEach(b => b.onclick = async () => { if (!(await ask({ icon: '↩️', title: 'Batalkan perubahan ini?', body: 'Nilai di FM27 akan dikembalikan seperti sebelum perubahan.', ok: 'Ya, kembalikan' }))) return; try { const r = await post('/api/cheat/undo', { id: Number(b.dataset.undo) }); toast(`↩️ ${r.ok} nilai dikembalikan`); } catch (e) { toast('Gagal: ' + e.message); } });
  }).catch(() => { });
}

// ---------- Status bar bawah (gaya Teknik Oda): klik = muat ulang data ----------
function renderStatbar() {
  const el = $('#statbar'); if (!el || !STATUS) return;
  const o = STATUS.oda || {}; const m = STATUS.meta || {}; const y = STATUS.youth;
  const reading = o.state && o.state !== 'done' && o.state !== 'idle';
  const pct = o.progress != null ? Math.round(o.progress) + '%' : '';
  const last = o.at ? new Date(o.at).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }) : '—';
  let yt = '';
  if (y && !y.unknown) {
    const rng = `${fmtDM(y.start)}–${fmtDM(y.end)}`;
    yt = y.phase === 'berlangsung' ? `<span class="sb-y now" title="Youth intake ${esc(y.nation)} sedang berlangsung">⚽ Youth intake ${esc(y.nation)} berlangsung · ${rng}</span>`
      : `<span class="sb-y ${y.phase === 'segera' ? 'soon' : ''}" title="Jadwal youth intake ${esc(y.nation)} (${esc(y.div || '')})">⚽ Youth intake ${esc(y.nation)}: ${rng} · ${y.daysToStart} hari lagi</span>`;
  } else if (y && y.unknown) yt = `<span class="sb-y" title="Jadwal negara ini belum ada di tabel">⚽ Youth intake ${esc(y.nation)}: jadwal tidak diketahui</span>`;
  el.innerHTML = `<button class="sb-st ${reading ? 'busy' : STATUS.reader ? 'ok' : 'off'}" id="sbReload" title="Klik untuk memuat ulang data sekarang"><i></i>${reading ? 'Membaca… ' + pct : STATUS.reader ? 'Siap' : 'Pembaca mati'}</button>
    <span>Terakhir dibaca ${last}</span><span>Tanggal game ${fmtDate(m.gameDate) || '—'}</span>${o.players ? `<span>${o.players.toLocaleString('id')} pemain · ${(o.staff || 0).toLocaleString('id')} staf</span>` : ''}${yt}`;
  $('#sbReload').onclick = async () => { const b = $('#sbReload'); b.classList.add('spin'); try { await reload(); } finally { b.classList.remove('spin'); } };
  const sy = el.querySelector('.sb-y'); if (sy) sy.onclick = () => { location.hash = '#cheat'; };
  if (y && !y.unknown && (y.phase === 'segera' || y.phase === 'berlangsung')) { // pengingat sekali per tahap
    const d = y.daysToStart; const k = 'yt|' + y.club + '|' + y.start + '|' + (y.phase === 'berlangsung' ? 0 : d <= 1 ? 1 : d <= 7 ? 7 : d <= 14 ? 14 : 30);
    let seen = ''; try { seen = localStorage.getItem(k); } catch { }
    if (!seen) { try { localStorage.setItem(k, '1'); } catch { } youthPrompt(y); }
  }
}
const fmtDM = d => { const t = new Date(d + 'T00:00:00'); return isNaN(t) ? d : t.toLocaleDateString(LOC, { day: 'numeric', month: 'short' }); };
async function youthPrompt(y) {
  if (modeId() !== 'sandbox') return;
  const c = await api('/api/youth').catch(() => ({}));
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal" role="dialog"><div class="mi">⚽</div><h2>${y.phase === 'berlangsung' ? 'Youth intake sedang berlangsung' : 'Youth intake ' + (y.daysToStart <= 1 ? 'besok' : 'dalam ' + y.daysToStart + ' hari')}</h2>
    <div class="mb"><b>${esc(y.club)}</b> · ${esc(y.div || '')} (${esc(y.nation)})<br>Jadwal FM: <b>${fmtDM(y.start)} – ${fmtDM(y.end)}</b>
    <p style="margin:10px 0 0">${c.active ? `✅ Booster aktif: PA <b>${c.min}–${c.max}</b> · cakupan ${esc(c.label || '')}` : '⚠️ Booster youth intake <b>belum diatur</b>. Atur sekarang supaya regen dari intake ini langsung mendapat PA tinggi.'}</p></div>
    <div class="ma"><button class="btn" data-a="0">Nanti</button><button class="btn primary" data-a="1">${c.active ? 'Lihat pengaturan' : 'Atur sekarang'}</button></div></div>`;
  document.body.appendChild(bg);
  bg.querySelector('[data-a="0"]').onclick = () => bg.remove();
  bg.querySelector('[data-a="1"]').onclick = () => { bg.remove(); location.hash = '#cheat'; setTimeout(() => { const t = document.querySelector('[data-tab-btn*="youth" i], [data-tab="youth"]'); if (t) t.click(); }, 400); };
}
const fmtDate = d => { if (!d) return ''; const t = new Date(d); return isNaN(t) ? d : t.toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' }); };
async function launch(what) { try { const r = await post('/api/launch', { what }); toast(r.ok ? 'Dijalankan ✓' : r.error); } catch (e) { toast(e.message); } }
async function reload() { await api('/api/reload'); await refreshStatus(); route(); toast('Data dimuat ulang'); }
window.launch = launch; window.reload = reload;

// ---------- Tabel pemain generik ----------
// Puncak realistis tanpa cheat (lib/perkembangan.js)
const PK_TONE = { good: 'good', mid: 'warn', bad: 'bad' };
const peakCell = p => p.peak == null ? '<td class="muted">—</td>' : `<td class="num" title="${esc((p.peakLbl || '') + (p.peakTag ? ' · ' + p.peakTag : ''))}"><span class="badge ${PK_TONE[p.peakTone] || 'ok'}">${p.peak}</span>${p.peakTag ? ` <small class="pk-tag">${esc(p.peakTag)}</small>` : ''}</td>`;
window.peakCell = peakCell;
function playerTable(rows, opts = {}) {
  const cols = opts.cols || ['name', 'pos', 'age', 'capa', 'rating', 'pers', 'value', 'wage', 'exp'];
  const H = { name: 'Pemain', pos: 'Posisi', age: 'Usia', capa: 'CA / PA', rating: 'Rating', pers: 'Kepribadian', value: 'Nilai', wage: 'Gaji', exp: 'Kontrak', club: 'Klub', role: 'Skor Peran', gap: 'Ruang Tumbuh', sim: 'Kemiripan', join: 'Mau Gabung?', peak: 'Puncak Realistis' };
  const sortKey = { age: 'age', capa: 'ca', rating: 'rating', value: 'value', wage: 'wage', exp: 'exp', gap: 'gap', name: 'name', join: 'join', peak: 'peak' };
  const C = {
    name: p => `<td><div class="pname">${ava(p.name, 0, p.id)}<div><b${p.noName ? ' class="muted" title="Pemain buatan FM saat karier dimulai — namanya tidak terbaca oleh Teknik Oda. Tekan ▶ untuk melihat namanya di FM."' : ''}>${esc(p.name)}</b><small>${logo(p.clubId)}${esc(p.club)} · ${esc(p.nat)}</small></div>${fmBtn(p.id, 'P', p.name)}</div></td>`,
    pos: p => `<td><span class="badge pos">${esc(p.pos)}</span></td>`,
    age: p => `<td class="num">${p.age}</td>`,
    capa: p => `<td>${capa(p.ca, p.pa)}</td>`,
    rating: p => `<td><span class="score ${sCls(p.rating)}" title="${esc(p.bpLabel)}">${p.rating.toFixed(0)}</span> <small class="muted">${esc(p.bp)}</small></td>`,
    pers: p => `<td>${persBadge(p.pers, p.persTone)}</td>`,
    value: p => `<td class="num">${money(p.value)}</td>`,
    wage: p => `<td class="num">${wage(p.wage)}</td>`,
    exp: p => `<td>${expTxt(p)}</td>`,
    club: p => `<td>${logo(p.clubId)}${esc(p.club)}</td>`,
    role: p => `<td><span class="score ${sCls(p.roleScore)}">${p.roleScore.toFixed(1)}</span></td>`,
    gap: p => `<td class="num"><b style="color:var(--brand)">+${p.pa - p.ca}</b></td>`,
    sim: p => `<td class="num">${p.sim}%</td>`,
    peak: peakCell,
    join: p => p.join == null ? '<td class="muted">—</td>' : `<td title="${esc('Perkiraan ' + p.join + '/100' + (p.joinWhy ? ': ' + p.joinWhy : ''))}"><span class="badge ${p.join >= 70 ? 'good' : p.join >= 50 ? 'ok' : p.join >= 30 ? 'warn' : 'bad'}">${p.join >= 70 ? 'Sangat mungkin' : p.join >= 50 ? 'Mungkin' : p.join >= 30 ? 'Sulit' : 'Hampir mustahil'}</span> <small class="muted">${p.join}</small></td>`,
  };
  if (!rows.length) return `<div class="empty" style="padding:36px"><div style="font-size:34px">🔍</div><b style="color:var(--ink)">Tidak ada pemain yang cocok</b><p style="margin:6px 0 0">Coba longgarkan filter, misalnya batas usia atau nilai.</p></div>`;
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${cols.map(c => `<th data-sort="${sortKey[c] || ''}" class="${opts.sort === sortKey[c] ? 'sorted' : ''} ${['age', 'value', 'wage', 'gap', 'sim'].includes(c) ? 'num' : ''}">${H[c]}${opts.sort === sortKey[c] ? (opts.dir === 'asc' ? ' ↑' : ' ↓') : ''}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(p => `<tr class="click" data-id="${p.id}">${cols.map(c => C[c](p)).join('')}</tr>`).join('')}</tbody></table></div>`;
}
document.addEventListener('click', e => {
  const fb = e.target.closest('[data-fm]');
  if (fb) { e.stopPropagation(); openInFM(fb.dataset.fmn, Number(fb.dataset.fm), fb.dataset.fmk); return; }
  const tr = e.target.closest('[data-id]');
  if (tr && !e.target.closest('button')) openPlayer(Number(tr.dataset.id));
});

// ---------- Halaman: Beranda ----------
const greet = () => { const h = new Date().getHours(); return h < 11 ? ['Selamat pagi', '🌤️'] : h < 15 ? ['Selamat siang', '☀️'] : h < 18 ? ['Selamat sore', '🌇'] : ['Selamat malam', '🌙']; };
async function pBeranda(page) {
  const k = await api('/api/kantor');
  const d = k.dash || {}, m = d.meta || {};
  KT_SUM = k; renderNav();
  if (k.unemployed) { // manajer tanpa klub: jangan tampilkan data karier lain — tampilkan lowongan
    const v = k.vacancies || [];
    page.innerHTML = `<div class="rm-head"><div><h1>Ruang Manajer</h1><p>${greet()[0]}, ${esc((k.manager || 'Manajer').split(' ')[0])} · ${esc(fmtDate(k.gameDate))}</p></div><div class="row-flex"><button class="btn" onclick="reload()">${ic('refresh', 16)} Muat ulang</button></div></div>
      <div class="card" style="margin-bottom:14px"><h3>💼 Anda sedang tanpa klub</h3><p class="muted" style="margin:0;line-height:1.6">Fitur skuad, latihan & cheat klub aktif kembali begitu Anda menerima pekerjaan di FM (lalu Teknik Oda membaca save lagi). Sementara itu, berikut <b>klub yang belum punya manajer</b> — lamar lewat FM: <b>Profil Anda → Lowongan Pekerjaan</b>. Klub dengan reputasi tinggi biasanya menolak manajer baru tanpa pengalaman; mulailah dari klub yang realistis.</p></div>
      <div class="card"><h3>Lowongan Manajer <small>${v.length} klub · urut reputasi</small></h3>${v.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Klub</th><th>Liga</th><th class="num">Reputasi</th><th class="num">Kekuatan (CA 16 terbaik)</th><th class="num">Pemain senior</th></tr></thead><tbody>${v.map(c => `<tr><td>${logo(c.clubId)} <b>${esc(c.club)}</b></td><td>${esc(c.div || '—')}</td><td class="num">${c.rep ? (c.rep / 100).toFixed(0) : '—'}</td><td class="num">${c.ca}</td><td class="num">${c.n}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Tidak ada klub tanpa manajer yang terbaca saat ini.</p>'}</div>`;
    return;
  }
  const kpi = `<div class="rm-kpi">
    <div><small>Kekuatan skuad</small><b>${d.avgCa ?? '—'}</b><span>CA rata-rata · #${d.leagueRank || '—'} di liga</span></div>
    <div><small>Nilai skuad</small><b>${money(d.squadValue)}</b><span>${d.squadSize || 0} pemain</span></div>
    <div><small>Beban gaji</small><b>${money(d.wageBill)}</b><span>per minggu</span></div>
    <div><small>Kondisi tim</small><b>${k.fitness && k.fitness.avgCond != null ? k.fitness.avgCond + '%' : '—'}</b><span>${k.fitness ? k.fitness.tired + ' pemain lelah' : 'menunggu data'}</span></div></div>`;
  const head = `<div class="rm-head"><div><h1>Ruang Manajer</h1><p>${greet()[0]}, ${esc((m.manager || 'Manajer').split(' ')[0])} · ${esc(k.todayTxt ? k.todayTxt + ' ' + String(k.today).slice(0, 4) : fmtDate(m.gameDate))}${k.updated ? ` · dibaca dari FM ${esc(String(k.updated).slice(11, 16))}` : ''}</p></div>
    <div class="row-flex"><button class="btn" onclick="reload()">${ic('refresh', 16)} Muat ulang</button><a class="btn primary" href="#latihan">${ic('cal', 16)} Latihan minggu ini</a></div></div>`;
  if (!k.ok) {
    page.innerHTML = head + kpi + `<div class="card"><h3>Data karier belum tersedia</h3><p class="muted">${esc(k.error)}</p></div><div class="grid g-main" style="margin-top:14px"><div class="card"><h3>Pemain Bintang</h3><div class="list">${(d.stars || []).map(liPlayer).join('')}</div></div><div class="card"><h3>Saran Asisten</h3>${(d.alerts || []).map(a => `<div class="alert ${a.tone}" data-id="${a.id}"><span class="dot"></span><span>${esc(a.text)}</span></div>`).join('')}</div></div>`;
    return;
  }
  const RES = { G: 'Menang', M: 'Kalah', B: 'Imbang' };
  const card = (icon, lbl, ttl, meta, body, href) => `<${href ? `a href="${href}"` : 'div'} class="rm-card"><div class="rm-lbl">${ic(icon, 13)}<span>${lbl}</span></div><div class="rm-ttl">${ttl}</div>${meta ? `<div class="rm-meta">${meta}</div>` : ''}${body || ''}</${href ? 'a' : 'div'}>`;
  const n = k.next, t = k.tactic, f = k.fitness, l = k.last, tb = k.table;
  const left = [
    n ? card('target', 'Lawan berikutnya', esc(n.rakip), `${n.inDays === 0 ? 'hari ini' : n.inDays === 1 ? 'besok' : n.inDays + ' hari lagi'} · ${n.evde ? 'kandang' : 'tandang'} · ${esc(n.kisa || n.turnuva)}${n.theirPos ? ` · peringkat ${n.theirPos}` : ''}`, `<div class="rm-txt clamp">${esc(n.note)}${n.importance ? ' ' + esc(n.importance) + '.' : ''}</div>`) : '',
    t ? card('xi', 'Taktik', esc(t.name), `${esc(t.shape || '')} · ${esc(t.mentality || '')}${t.pressing ? ` · pressing ${t.pressing}` : ''}`, t.captain ? `<div class="rm-txt">Kapten: <b>${esc(t.captain)}</b></div>` : '', '#xi') : '',
    f ? card('squad', 'Kebugaran & absen', `${f.injured.length} cedera${f.bans.length ? ` · ${f.bans.length} larangan` : ''}`, f.lowXI ? `Terendah di XI: ${esc(f.lowXI.name)} ${f.lowXI.cond}%` : '', `<div class="rm-txt">${f.injured.length ? 'Cedera: ' + f.injured.map(x => esc(x.name)).join(', ') + '. ' : ''}${f.bans.length ? 'Larangan: ' + f.bans.map(x => esc(x.name)).join(', ') + '. ' : ''}${f.tired} pemain senior lelah / kondisi &lt; 85%.</div>`, '#latihan') : '',
    l ? card('ball', 'Laga terakhir', `${RES[l.res] || ''} ${l.gf}-${l.ga} ${l.evde ? 'vs' : 'di'} ${esc(l.rakip)}`, `${l.xgF != null ? `xG ${l.xgF}–${l.xgA} · ` : ''}${l.shots != null ? l.shots + ' tembakan · ' : ''}${l.tgl}${l.form.length ? `<span class="rm-form">${l.form.map(r => `<i class="${r}">${r === 'G' ? 'M' : r === 'M' ? 'K' : 'S'}</i>`).join('')}</span>` : ''}`, `<div class="rm-txt clamp">${esc(l.summary)}</div>`) : '',
    tb ? card('trophy', 'Target musim', `${esc(tb.league)}: #${tb.pos}, ${tb.pts} poin`, `${tb.played} laga · selisih gol ${tb.gd > 0 ? '+' : ''}${tb.gd}${tb.vs ? ` · ${tb.pos === 1 ? 'unggul' : 'tertinggal'} ${Math.abs(tb.gap)} poin dari ${esc(tb.vs)}` : ''}`, `<div class="rm-txt">${esc(k.target.text || '')}${k.target.board ? `<br><span class="muted">Dewan: ${esc(k.target.board.text)}</span>` : ''}</div>${k.target.board ? `<div class="rm-meter" title="Kepuasan dewan ${k.target.board.note}/10"><i style="width:${Math.max(0, Math.min(10, k.target.board.note)) * 10}%"></i></div>` : ''}`) : '',
  ].join('');
  const tr = k.training, w = k.window;
  const right = [
    tr ? card('cal', 'Latihan', tr.today ? esc(tr.today.label) : 'Jadwal minggu ini', tr.today ? esc(tr.today.sessions.join(' · ')) : '', `<div class="rm-txt">Fokus minggu ini: <b>${esc(tr.focus)}</b>${tr.rating ? ` · rating latihan FM ${tr.rating} (${esc(tr.status || '')})` : ''}.${tr.issue ? `<br><span style="color:var(--red)">⚠ ${esc(tr.issue)}</span>` : ''}</div>`, '#latihan') : '',
    card('list', 'Kontrak', k.contractsN ? `${k.contractsN} kontrak habis ≤ 6 bln` : k.contracts.length ? `${k.contracts.length} habis dalam setahun` : 'Kontrak aman', '', k.contracts.length ? `<div class="rm-mini">${k.contracts.slice(0, 3).map(c => `<div data-id="${c.id}"><b>${esc(c.name)}</b><span>${esc(c.expires)}</span></div>`).join('')}</div>` : '<div class="rm-txt">Tidak ada kontrak senior yang habis dalam 12 bulan.</div>'),
    card('star', 'Transfer', k.targets.length ? esc(k.targets[0].name) : 'Belum ada target', w ? (w.open ? `Jendela transfer terbuka · tutup ${w.days} hari lagi` : `Jendela tutup · buka ${w.days} hari lagi`) : '', k.targets.length ? `<div class="rm-mini">${k.targets.slice(0, 3).map(x => `<div data-id="${x.id}"><b>${esc(x.name)}</b><span>${esc(x.club)}</span></div>`).join('')}</div>` : `<div class="rm-txt">Cari pemain yang realistis mau bergabung lewat preset 🤝 Mau Gabung.</div>`, k.targets.length ? '#target' : '#scout?preset=mau'),
    k.need.length ? card('scout', 'Kebutuhan skuad', esc(k.need[0].label), `${k.need[0].depth} pemain natural · rating terbaik ${k.need[0].top}`, k.need[1] ? `<div class="rm-txt">Berikutnya: ${esc(k.need[1].label)} (${k.need[1].top}).</div>` : '', `#peran?pos=${k.need[0].k}`) : '',
    card('youth', 'Akademi', `${k.youthN} prospek muda`, k.youth[0] ? `Terbaik: ${esc(k.youth[0].name)} (${k.youth[0].age} th)` : '', k.youth.length ? `<div class="rm-mini">${k.youth.map(y => `<div data-id="${y.id}"><b>${esc(y.name)}</b><span>CA ${y.ca} · PA ${y.pa}</span></div>`).join('')}</div>` : '', '#akademi'),
  ].join('');
  const col = c => c >= 85 ? '#22d47f' : c >= 75 ? '#f6a623' : '#ff4d5e';
  const lu = k.lineup;
  const pitch = lu ? `<div class="rm-pitch"><span class="cap">${esc(t ? t.name : 'Susunan FM')}</span><i class="ln half"></i><i class="ln circ"></i><i class="ln box1"></i><i class="ln box2"></i>
    ${lu.players.map(p => `<div class="rm-pl" data-id="${p.id}" style="left:${p.x}%;top:${p.y}%;--c:${p.cond == null ? '#cbd3e0' : col(p.cond)}" title="${esc(p.name)} · ${esc(p.pos)}${p.cond != null ? ' · kondisi ' + p.cond + '%' : ''}"><span class="dot">${p.no || ''}</span><span class="nm">${esc(p.short)}</span>${p.cond != null ? `<span class="cd">${p.cond}%</span>` : ''}</div>`).join('')}
    </div><div class="rm-legend">Susunan dari taktik FM · warna = kondisi (hijau ≥85 · kuning ≥75 · merah)</div>` : `<div class="rm-pitch" style="display:grid;place-items:center"><span style="font-size:13px;opacity:.8">Susunan taktik belum terbaca</span></div>`;
  const ini = String(k.club || '?').split(/\s+/).map(x => x[0]).join('').slice(0, 3).toUpperCase();
  const hero = `<div class="rm-hero"><div class="rm-club">
      <div><div class="rm-crest"><span class="cr">${k.clubId ? `<img src="/logo/${k.clubId}" alt="" onerror="this.replaceWith(document.createTextNode('${esc(ini)}'))">` : esc(ini)}</span><div><h2>${esc(k.club)}</h2><p>${esc(m.manager || '')} · ${esc(d.div || (tb && tb.league) || '')}</p></div></div>
      ${tb ? `<div class="rm-pos"><span>Posisi ${tb.pos} dari ${tb.size}</span><span>${tb.pts} poin</span><span>${k.in7} laga dalam 7 hari</span></div>` : ''}</div>
      ${n ? `<div class="rm-note"><div class="k">Catatan laga berikutnya · ${esc(n.rakip)}</div><div class="v">${esc(n.note || 'Belum ada penilaian dari FM.')}</div><div class="s">${esc([n.expect, n.weather ? 'Cuaca ' + n.weather : ''].filter(Boolean).join(' · '))}</div></div>` : ''}
      <div class="rm-next">${k.upcoming.map(u => `<span><b>${u.evde ? 'K' : 'T'}</b> ${esc(u.rakip)} · ${esc(u.kisa || '')} · ${u.tgl}</span>`).join('')}</div>
    </div><div class="rm-pw">${pitch}</div></div>`;
  const jobs = k.jobs.length ? `<div class="rm-sec">Tugas hari ini</div><div class="rm-jobs">${k.jobs.map((j, i) => `<div class="rm-job"><div class="h"><span class="n">${i + 1}</span>${esc(j.kind)}</div><div class="t">${esc(j.title)}</div><details><summary>Kenapa?</summary>${esc(j.why || '')}</details><div class="a"><a href="${j.link}">${esc(j.linkText)} ›</a>${j.fm ? fmBtn(j.fm, 'P', '') : ''}</div></div>`).join('')}</div>` : '';
  const ask = `<div class="rm-sec">Tanya asisten</div><div class="rm-ask"><input id="rmQ" placeholder="Ketik lalu Enter: siapa yang perlu istirahat? kapan laga berikutnya?"><button class="btn primary" id="rmGo">Tanya</button></div>
    <div class="rm-chips">${['Siapa perlu istirahat?', 'Kapan laga berikutnya?', 'Siapa yang cedera?', 'Posisi apa yang perlu dibeli?', 'Kontrak siapa yang habis?', 'Bagaimana laga terakhir?'].map(q => `<button data-q="${q}">${q}</button>`).join('')}</div><div id="rmA"></div>`;
  page.innerHTML = head + kpi + `<div class="rm-grid"><div class="rm-col">${left}</div><div class="rm-center">${hero}${jobs}${ask}</div><div class="rm-col rm-right">${right}</div></div>`;
  const answer = q => {
    const s = q.toLowerCase(), li = a => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
    if (/istirahat|lelah|rotasi|capek|bugar/.test(s)) return k.restList.length ? `<b>Perlu dikurangi bebannya:</b>${li(k.restList.map(esc))}Detailnya ada di halaman <a href="#latihan">Latihan</a>.` : 'Tidak ada pemain senior yang perlu diistirahatkan saat ini.';
    if (/laga|main|jadwal|lawan|pertandingan/.test(s) && !/terakhir|hasil/.test(s)) return n ? `<b>${esc(n.rakip)}</b> · ${n.evde ? 'kandang' : 'tandang'} · ${esc(n.turnuva)} · ${n.tgl} (${n.inDays === 0 ? 'hari ini' : n.inDays + ' hari lagi'}).${li(k.upcoming.slice(1).map(u => `${u.tgl}: ${u.evde ? 'vs' : '@'} ${esc(u.rakip)} (${esc(u.kisa || '')})`))}` : 'Belum ada jadwal laga.';
    if (/cedera|sakit|absen|larangan|kartu/.test(s)) return f && (f.injured.length || f.bans.length) ? li([...f.injured.map(x => `<b>${esc(x.name)}</b> — ${esc(x.txt)}`), ...f.bans.map(x => `<b>${esc(x.name)}</b> — terkena larangan bermain`)]) : 'Tidak ada pemain senior yang cedera atau terkena larangan.';
    if (/beli|posisi|butuh|lemah|rekrut/.test(s)) return k.need.length ? `<b>Posisi terlemah:</b>${li(k.need.map(x => `${esc(x.label)} — rating terbaik ${x.top}, ${x.depth} pemain natural`))}<a href="#peran?pos=${k.need[0].k}">Cari kandidat ${esc(k.need[0].label)} ›</a>` : 'Semua posisi sudah terisi dengan baik.';
    if (/kontrak|habis|perpanjang/.test(s)) return k.contracts.length ? li(k.contracts.map(c => `<b>${esc(c.name)}</b> — habis ${esc(c.expires)}${c.note ? ' · ' + esc(c.note) : ''}`)) : 'Tidak ada kontrak senior yang habis dalam 12 bulan.';
    if (/terakhir|hasil|skor/.test(s)) return l ? `<b>${RES[l.res] || ''} ${l.gf}-${l.ga} ${l.evde ? 'vs' : 'di'} ${esc(l.rakip)}</b>${l.xgF != null ? ` (xG ${l.xgF}–${l.xgA})` : ''}. ${esc(l.summary)}` : 'Belum ada analisis laga.';
    if (/latihan|training/.test(s)) return tr ? `Hari ini: <b>${esc(tr.today ? tr.today.sessions.join(' · ') : '—')}</b>. Fokus minggu ini: ${esc(tr.focus)}. <a href="#latihan">Buka Latihan ›</a>` : 'Data latihan belum tersedia.';
    return 'Saya belum paham pertanyaan itu. Coba salah satu tombol di atas: istirahat, laga berikutnya, cedera, posisi yang perlu dibeli, kontrak, atau laga terakhir.';
  };
  const go = q => { if (!q.trim()) return; $('#rmA').innerHTML = `<div class="rm-ans"><div class="muted" style="font-size:12px;margin-bottom:4px">${esc(q)}</div>${answer(q)}</div>`; };
  $('#rmGo').onclick = () => go($('#rmQ').value);
  $('#rmQ').onkeydown = e => { if (e.key === 'Enter') go(e.target.value); };
  page.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { $('#rmQ').value = b.dataset.q; go(b.dataset.q); });
}

const liPlayer = p => `<div class="li" data-id="${p.id}">${ava(p.name, 0, p.id)}<div class="grow"><b>${esc(p.name)}</b><small>${esc(p.pos)} · ${p.age} th · ${esc(p.pers)}</small></div>${capa(p.ca, p.pa)}<span class="score ${sCls(p.rating)}">${p.rating.toFixed(0)}</span>${fmBtn(p.id, 'P', p.name)}</div>`;
function leagueBars(rows, mine) {
  const max = Math.max(...rows.map(r => r.ca), 1), min = Math.min(...rows.map(r => r.ca)) - 10;
  return `<div style="display:flex;flex-direction:column;gap:6px">${rows.map((r, i) => `<div style="display:grid;grid-template-columns:22px 180px 1fr 34px;gap:10px;align-items:center;font-size:12.5px;${r.club === mine ? 'font-weight:700;color:var(--brand)' : ''}"><span class="muted">${i + 1}</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.club)}</span><div class="bar"><i style="width:${((r.ca - min) / (max - min)) * 100}%;${r.club === mine ? 'background:var(--gold)' : ''}"></i></div><span class="num">${r.ca}</span></div>`).join('')}</div>`;
}

// ---------- Skuad ----------
async function pSkuad(page) {
  const d = await api('/api/squad');
  const qs0 = new URLSearchParams(location.hash.split('?')[1] || '');
  let sort = 'rating', dir = 'desc', filter = qs0.get('f') || 'all', team = localStorage.getItem('skTeam') || 'all';
  // Tim di FM27: 0 = senior, 10 = U21/cadangan, 11/12 = U19/U18; kandidat youth intake = belum berkontrak (Agen Bebas).
  const cand = p => !p.expires && !p.wage && p.age <= 17;
  const TEAM = { all: () => true, senior: p => !p.teamType && !cand(p), u21: p => p.teamType === 10, u18: p => [11, 12].includes(p.teamType) && !cand(p), kandidat: cand };
  const draw = () => {
    let rows = d.rows.filter(p => (TEAM[team] || TEAM.all)(p) && (filter === 'all' || (filter === 'muda' ? p.age <= 21 : filter === 'kontrak' ? p.exp != null && p.exp <= 12 : p.bp === filter)));
    const k = { rating: 'rating', ca: 'ca', age: 'age', value: 'value', wage: 'wage', exp: 'exp', name: 'name' }[sort];
    rows = [...rows].sort((a, b) => ((a[k] ?? 999) > (b[k] ?? 999) ? 1 : -1) * (dir === 'asc' ? 1 : -1));
    page.querySelector('#tb').innerHTML = playerTable(rows, { sort, dir }); const nEl = page.querySelector('#skN'); if (nEl) nEl.textContent = rows.length + ' pemain';
    page.querySelectorAll('th[data-sort]').forEach(th => th.onclick = () => { const s = th.dataset.sort; if (!s) return; dir = sort === s && dir === 'desc' ? 'asc' : 'desc'; sort = s; draw(); });
  };
  const F = [['all', 'Semua'], ['GK', 'Kiper'], ['DC', 'Bek Tengah'], ['FB', 'Bek Sayap'], ['DM', 'Gel. Bertahan'], ['MC', 'Gel. Tengah'], ['AMC', 'Gel. Serang'], ['W', 'Sayap'], ['ST', 'Penyerang'], ['muda', 'Usia ≤ 21'], ['kontrak', 'Kontrak habis < 1 th']];
  page.innerHTML = `<div class="page-head"><div><h1>Skuad ${esc(d.club)}</h1><p>${d.rows.length} pemain · rating posisi gaya Genie Scout (0–100) di posisi natural terbaik</p></div>
    <div class="seg" style="display:flex;gap:6px"><button class="btn sm" data-skv="tabel">📋 Tabel</button><button class="btn sm" data-skv="posisi">🧩 Per posisi</button></div></div>
  <div id="skMap" style="display:none"></div>
  <div class="sk-bar"><label>Tim <select id="ft" class="inp">${[['all', 'Semua tim'], ['senior', 'Senior'], ['u21', 'U-21'], ['u18', 'U-18'], ['kandidat', 'Kandidat youth']].map(([k, v]) => `<option value="${k}"${k === team ? ' selected' : ''}>${v} (${d.rows.filter(TEAM[k]).length})</option>`).join('')}</select></label>
    <label>Posisi / filter <select id="fc" class="inp">${F.map(([k, v]) => `<option value="${k}"${k === filter ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
    <span class="muted" id="skN"></span></div>
  <div class="card" id="tb"></div>`;
  $('#ft').onchange = e => { team = e.target.value; try { localStorage.setItem('skTeam', team); } catch { } draw(); };
  $('#fc').onchange = e => { filter = e.target.value; draw(); };
  // Tampilan: tabel biasa atau peta per posisi (inti/pelapis + kebutuhan + yang sedang ditawar) — skuad senior
  let view = (() => { try { return localStorage.getItem('skView') || 'tabel'; } catch { return 'tabel'; } })();
  const setView = async v => {
    view = v; try { localStorage.setItem('skView', v); } catch { }
    page.querySelectorAll('[data-skv]').forEach(b => b.classList.toggle('primary', b.dataset.skv === v));
    const map = $('#skMap'), bar = page.querySelector('.sk-bar'), tb = $('#tb');
    if (v === 'posisi') {
      bar.style.display = 'none'; tb.style.display = 'none'; map.style.display = ''; map.innerHTML = '<p class="muted">Memetakan skuad…</p>';
      try {
        const t = await api('/api/tawaran');
        map.innerHTML = (t.butuh && t.butuh.length ? `<div class="card" style="margin-bottom:12px"><h3 style="margin-bottom:8px">🧩 Posisi yang masih butuh pemain <small class="muted">skuad senior · rata-rata rating 11 terbaik: ${t.xiAvg}</small></h3><div class="row-flex" style="gap:6px">${t.butuh.map(b => `<span class="badge ${b.need === 'pelapis' ? 'warn' : 'bad'}">${esc(b.label)} · ${b.need === 'kosong' ? 'kosong' : b.need === 'kualitas' ? 'butuh inti' : 'butuh pelapis'}${b.proses ? ` · ⏳ ${b.proses} ditawar` : ''}</span>`).join('')}</div></div>` : '<div class="tip">✅ <span>Semua posisi aman.</span></div>')
          + posCards(t, { offers: false }) + '<p class="muted" style="font-size:12px">Inti = pemain terbaik di posisi itu (2 untuk bek tengah, gelandang tengah & penyerang). Rincian semua tawaran ada di menu <a href="#tawaran">Tawaran Saya</a>.</p>';
        bindPosCards(map);
      } catch (e) { map.innerHTML = '<p class="bad">Gagal memetakan: ' + esc(e.message) + '</p>'; }
    } else { bar.style.display = ''; tb.style.display = ''; map.style.display = 'none'; }
  };
  page.querySelectorAll('[data-skv]').forEach(b => b.onclick = () => setView(b.dataset.skv));
  draw(); setView(view);
}

// ---------- Best XI ----------
let XI_T = null;
async function pXI(page) {
  const forms = await api('/api/formations');
  const sel = localStorage.getItem('xi') || '4-3-3';
  page.innerHTML = `<div class="page-head"><div><h1>Susunan Terbaik</h1><p>Asisten memilih XI terbaik berdasarkan rating peran & keakraban posisi</p></div>
  <div class="chips">${forms.map(f => `<button class="chip ${f === sel ? 'on' : ''}" data-f="${f}">${f}</button>`).join('')}</div></div>
  <div class="row-flex" style="justify-content:flex-end;margin:-6px 0 12px;gap:10px"><span class="muted" id="xiStyle" style="font-size:13px"></span><button class="btn" id="xiNew">➕ Taktik Baru</button><button class="btn primary" id="xiFM">🎓 Cara terapkan di FM</button></div>
  <div class="grid g-main"><div class="card"><div id="pitch">${loading()}</div></div><div class="grid" style="align-content:start" id="xiSide"></div></div>`;
  const load = async f => {
    localStorage.setItem('xi', f);
    const g = await api('/api/taktik/gaya?formation=' + encodeURIComponent(f)), x = g.tactic; XI_T = { t: x, styles: g.styles };
    const xs = $('#xiStyle'); if (xs) xs.innerHTML = `Taktik rekomendasi: <b>${esc(x.style)}</b> · mentalitas ${esc(x.mental)} · tanpa bola ${esc(x.oop)}`;
    $('#pitch').innerHTML = `<div class="pitch"><div class="box t"></div><div class="box b"></div>${x.xi.map(s => `<div class="slot ${s.pick && !s.pick.natural ? 'nonnat' : ''}" style="left:${s.x}%;top:${s.y}%" ${s.pick ? `data-id="${s.pick.id}"` : ''}><div class="disc">${s.pick ? Math.round(s.pick.score) : '–'}</div><div class="nm">${esc(s.pick ? s.pick.name : 'Kosong')}</div><div class="rl">${esc(s.role)}</div></div>`).join('')}</div>`;
    const weak = [...x.xi].filter(s => s.pick).sort((a, b) => a.pick.score - b.pick.score).slice(0, 3);
    $('#xiSide').innerHTML = `<div class="card hero stat"><div class="k">Kekuatan XI</div><div class="v">${x.strength}</div><div class="s">Formasi ${esc(x.formation)} · lingkaran oranye = bukan posisi natural</div></div>
    <div class="card"><h3>Titik Lemah</h3>${weak.map(s => `<div class="li" onclick="location.hash='peran?role=${s.roleId}'"><span class="score ${sCls(s.pick.score)}">${Math.round(s.pick.score)}</span><div class="grow"><b>${esc(s.role)}</b><small>${esc(s.pick.name)}${s.pick.natural ? '' : ' · bukan posisi natural'}</small></div><span class="btn sm">Cari pengganti →</span></div>`).join('')}</div>
    <div class="card"><h3>Cadangan Ideal</h3><div class="list">${x.bench.map(b => `<div class="li" data-id="${b.id}"><span class="badge pos">${esc(b.for)}</span><div class="grow"><b>${esc(b.name)}</b></div><span class="score ${sCls(b.score)}">${Math.round(b.score)}</span></div>`).join('')}</div></div>`;
  };
  page.querySelectorAll('.chips .chip').forEach(b => b.onclick = () => { page.querySelectorAll('.chips .chip').forEach(x => x.classList.toggle('on', x === b)); load(b.dataset.f); });
  $('#xiFM').onclick = () => { if (XI_T) tkTutor(XI_T.t, XI_T.styles); };
  $('#xiNew').onclick = () => tkWizard(page, () => pXI(page));
  load(sel);
}

// ---------- Taktik ala FM27: lapangan berkode peran, kartu Instruksi Tim, tutorial pasang, wizard Taktik Baru ----------
const TK_ICO = {
  umpan: '<path d="M6 30h34M6 22h28M6 14h22M6 38h16"/><path d="M36 26l6 4-6 4M30 18l6 4-6 4"/>',
  tempo: '<path d="M8 36a18 18 0 0 1 36 0"/><path d="M26 36l8-12"/><circle cx="26" cy="36" r="2.5"/>',
  lebar: '<path d="M8 12v28M44 12v28M12 26h28"/><path d="M16 22l-4 4 4 4M36 22l4 4-4 4"/>',
  transisi: '<circle cx="26" cy="26" r="4"/><path d="M26 6v10M26 36v10M6 26h10M36 26h10"/><path d="M22 10l4-4 4 4M22 42l4 4 4-4"/>',
  kreatif: '<circle cx="26" cy="26" r="9"/><path d="M26 17v18M17 26h18"/><path d="M10 12l3 3M42 12l-3 3M10 40l3-3M42 40l-3-3"/>',
  jam: '<circle cx="26" cy="28" r="15"/><path d="M26 28V18M26 28l7 4M22 8h8"/>',
  bendera: '<path d="M14 44V8"/><path d="M14 10h20l-5 7 5 7H14"/><path d="M36 34l6-6M36 28l6 6"/>',
  sabar: '<path d="M6 40l10-14 10 8 10-16 10 10"/><circle cx="16" cy="26" r="2"/><circle cx="36" cy="18" r="2"/>',
  gawang: '<path d="M8 14h36v14H8z"/><path d="M26 44V30M22 34l4-4 4 4"/>',
  silang: '<path d="M8 16h36v20H8z"/><path d="M10 34c10-16 22-16 32-4"/><path d="M38 28l4 2-1 4"/>',
  dribel: '<circle cx="12" cy="36" r="3"/><path d="M15 34l6-6 6 4 6-8 8-6"/><path d="M36 14l6 0 0 6"/><path d="M20 18l4 4M28 26l4-4"/>',
  lapangan: '<rect x="6" y="10" width="40" height="32" rx="2"/><path d="M26 10v32"/><circle cx="26" cy="26" r="6"/>',
  progres: '<rect x="6" y="10" width="40" height="32" rx="2"/><path d="M12 20h22M12 26h26M12 32h22"/><path d="M34 16l6 4-6 4M36 28l6 4-6 4"/>',
  terima: '<path d="M8 34c8-14 18-18 30-16"/><path d="M34 14l6 4-5 5"/><rect x="34" y="28" width="10" height="10" rx="2"/><circle cx="14" cy="38" r="3"/>',
  buildup: '<circle cx="26" cy="12" r="3"/><circle cx="12" cy="26" r="3"/><circle cx="40" cy="26" r="3"/><circle cx="26" cy="40" r="3"/><path d="M26 37V15M15 26h22"/>',
  gawangkecil: '<path d="M10 12h32v16H10z"/><path d="M18 40l4-8M26 42v-10M34 40l-4-8"/>',
  kecepatan: '<path d="M26 8v30M18 16l8-8 8 8M18 26l8-8 8 8"/><path d="M14 42h24"/>',
  target: '<rect x="6" y="10" width="40" height="32" rx="2"/><rect x="8" y="20" width="8" height="12" fill="currentColor" opacity=".5"/><path d="M26 10v32"/>',
  garis: '<rect x="12" y="8" width="28" height="36" rx="2"/><path d="M8 16h36" stroke-width="3"/>',
  lini: '<rect x="8" y="12" width="36" height="28" rx="2"/><circle cx="16" cy="24" r="2"/><circle cx="24" cy="24" r="2"/><circle cx="32" cy="24" r="2"/><circle cx="40" cy="24" r="2"/>',
  perilaku: '<rect x="8" y="12" width="36" height="28" rx="2"/><path d="M12 26h28" stroke-dasharray="3 3"/><circle cx="18" cy="26" r="2"/><circle cx="34" cy="26" r="2"/>',
  pemicu: '<circle cx="26" cy="34" r="4"/><path d="M26 8v12M20 14l6-6 6 6M12 20l6 6M40 20l-6 6"/>',
  transisiB: '<rect x="16" y="6" width="20" height="40" rx="2"/><path d="M20 30l6-6 6 6M20 22l6-6 6 6"/>',
  tekel: '<path d="M8 26l6-6v12zM18 26l6-6v12zM28 26l6-6v12z"/><path d="M36 22h10v8H36z"/>',
  cegah: '<path d="M10 12h32"/><path d="M26 16v16M18 24l8 8 8-8"/><path d="M14 38l6 6M20 38l-6 6"/>',
  perangkap: '<rect x="16" y="6" width="20" height="40" rx="2"/><rect x="20" y="12" width="12" height="28" rx="1"/>',
  silangB: '<path d="M8 36c6-10 30-10 36 0"/><circle cx="20" cy="30" r="2"/><circle cx="32" cy="30" r="2"/><path d="M10 18l6 6M16 18l-6 6M36 18l6 6M42 18l-6 6"/>',
};
const tkIcon = k => `<svg viewBox="0 0 52 52" width="58" height="58" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TK_ICO[k] || TK_ICO.lapangan}</svg>`;
// Lapangan taktik ala FM: titik/pil dengan kode peran (+ nama pemain)
function tkPitch(slots, o = {}) {
  return `<div class="tk-fmpitch${o.small ? ' sm' : ''}"><div class="tk-box t"></div><div class="tk-box b"></div><div class="tk-half"></div><div class="tk-circle"></div>${slots.map(s => `<div class="tk-dot${s.hl ? ' hl' : ''}" style="left:${s.x}%;top:${s.y}%">${o.dots ? '<i></i>' : `<span class="tk-pill${s.pos === 'GK' ? ' gk' : ''}">${esc(s.code || s.pos)}</span>${s.name ? `<small>${esc(s.name)}</small>` : ''}`}</div>`).join('')}</div>`;
}
// Kartu Instruksi Tim ala FM (semua kartu, nilai default ditandai redup)
const tkTiles = list => `<div class="tk-tiles">${list.map(i => `<div class="tk-tile${i.def ? ' def' : ' chg'}" title="${i.def ? 'Default FM' : 'Diubah oleh gaya ini'}"><b>${esc(i.t)}</b><div class="ico">${tkIcon(i.ico)}</div><span>${esc(i.v)}</span></div>`).join('')}</div>`;
const tkSide = s => (s.x < 45 ? ' kiri' : s.x > 55 ? ' kanan' : '');
const tkShort = n => { const p = String(n || '').split(' '); return p.length > 1 ? p[p.length - 1] : n; };

// Tutorial pasang di FM — langkah demi langkah dengan gambar seperti layar FM
async function tkTutor(t, styles) {
  const stObj = (styles || []).find(s => s.id === t.styleId) || { name: t.style, pts: [] };
  const ipSlots = t.xi.map(s => ({ x: s.x, y: s.y, pos: s.pos, code: s.ipCode, name: s.pick ? tkShort(s.pick.name) : '' }));
  const oopSlots = t.oopShape.map((s, i) => ({ ...s, code: (t.xi.find(z => z.pos === s.pos) || {}).oopCode || s.pos }));
  const steps = [
    { h: 'Buka layar Taktik di FM', b: `<div class="tk-bar"><span class="n">1</span><span class="n">2</span><span class="n on">3 + Buat Taktik Baru</span><span class="g">Gaya</span><span class="g">Mentalitas</span></div><p>Di FM buka <b>Taktik</b>. Di kiri atas ada slot taktik <b>1 2 3</b>: pilih slot yang <b>kosong</b> supaya taktik lama tetap aman, lalu pilih <b>Buat Taktik Baru</b>.</p>` },
    { h: '1. Gaya Taktis', b: `<div class="tk-fmlist">${(styles || [stObj]).map(s => `<div class="tk-fmrow${s.id === t.styleId ? ' on' : ''}"><i></i><div><b>${esc(s.name)}</b>${(s.pts || []).map(p => `<small>• ${esc(p)}</small>`).join('')}</div></div>`).join('')}</div><p>Pilih <b>${esc(t.style)}</b>, lalu tekan <b>Formasi (Saat Menguasai Bola)</b>.</p>` },
    { h: '2. Formasi — Saat Menguasai Bola', b: `<div class="tk-two"><div class="tk-fmlist"><div class="tk-fmrow on"><i></i><div><b>${esc(t.fm)}</b><small>Disarankan 👍</small></div></div></div><div><h4>${esc(t.fm)}</h4><small class="muted">Saat Menguasai Bola</small>${tkPitch(ipSlots, { dots: true, small: true })}</div></div><p>Pilih <b>${esc(t.fm)}</b> (tab <i>Disarankan</i> atau <i>Semua</i>), lalu <b>Formasi (Saat Kehilangan Penguasaan Bola)</b>.</p>` },
    { h: '3. Formasi — Saat Kehilangan Penguasaan Bola', b: `<div class="tk-two"><div><h4>${esc(t.fm)}</h4><small class="muted">Saat Menguasai Bola</small>${tkPitch(ipSlots, { dots: true, small: true })}</div><div><h4>${esc(t.oop)}</h4><small class="muted">Saat Tidak Menguasai Bola</small>${tkPitch(oopSlots, { dots: true, small: true })}</div></div><p>Pilih <b>${esc(t.oop)}</b>, lalu tekan <b>Konfirmasi</b>.</p>` },
    { h: 'Mentalitas', b: `<div class="tk-bar"><span class="n on">${esc(t.style)} · Gaya</span><span class="n on">${esc(t.mental)} · Mentalitas</span></div><p>Di bar atas, pastikan <b>Gaya: ${esc(t.style)}</b> dan <b>Mentalitas: ${esc(t.mental)}</b>.</p>` },
    { h: 'Bentuk Tim — Saat Menguasai Bola', b: `<div class="tk-two"><div>${tkPitch(ipSlots)}</div><div class="tk-roles">${t.xi.map(s => `<div><span class="tk-pill">${esc(s.ipCode)}</span><b>${esc(s.role)}</b><small>${esc(s.pos + tkSide(s))} · ${esc(s.pick ? s.pick.name : '—')}</small></div>`).join('')}</div></div><p>Tab <b>Bentuk Tim → Saat Menguasai Bola</b>: klik tiap posisi, pilih perannya, lalu seret pemain ke posisinya.</p>` },
    { h: 'Bentuk Tim — Saat Tidak Menguasai Bola', b: `<div class="tk-two"><div>${tkPitch(oopSlots)}</div><div class="tk-roles">${t.xi.map(s => `<div><span class="tk-pill">${esc(s.oopCode)}</span><b>${esc(s.oopRole)}</b><small>${esc(s.pos + tkSide(s))} · ${esc(s.pick ? s.pick.name : '—')}</small></div>`).join('')}</div></div><p>Tab <b>Saat Tidak Menguasai Bola</b>: atur peran tanpa bola tiap posisi. ${t.press ? 'Gaya ini menekan, jadi pilih varian peran yang menekan.' : 'Gaya ini bertahan rapat, jadi pilih varian peran yang menahan/melacak.'}</p>` },
    { h: 'Instruksi Tim — Saat Menguasai Bola', b: `${tkTiles(t.ins.ip)}<p><b>Instruksi Tim → Saat Menguasai Bola</b>. Kartu terang = diubah oleh gaya ini; kartu redup = biarkan default. Gaya FM biasanya sudah mengisinya — cocokkan saja.</p>` },
    { h: 'Instruksi Tim — Saat Tidak Menguasai Bola', b: `${tkTiles(t.ins.oop)}<p><b>Saat Tidak Menguasai Bola</b>: cocokkan kartu di atas. Selesai — taktik siap dipakai.</p>` },
  ];
  let i = 0;
  const ov = document.createElement('div'); ov.className = 'tk-tutor';
  const draw = () => {
    ov.innerHTML = `<div class="tk-tbox"><div class="tk-thead"><div><small>Cara pasang di FM · ${esc(t.style)} · ${esc(t.fm)}</small><h2>${esc(steps[i].h)}</h2></div><button class="btn" data-x="1">✕</button></div>
      <div class="tk-dots">${steps.map((s, k) => `<button class="${k === i ? 'on' : k < i ? 'done' : ''}" data-go="${k}" title="${esc(s.h)}">${k + 1}</button>`).join('')}</div>
      <div class="tk-tbody">${steps[i].b}</div>
      <div class="tk-tfoot"><button class="btn" data-p="1"${i ? '' : ' disabled'}>‹ Sebelumnya</button><span class="muted">Langkah ${i + 1} dari ${steps.length}</span>${i < steps.length - 1 ? '<button class="btn primary" data-n="1">Berikutnya ›</button>' : '<button class="btn primary" data-x="1">Selesai ✓</button>'}</div></div>`;
    ov.querySelectorAll('[data-x]').forEach(b => b.onclick = () => ov.remove());
    ov.querySelector('[data-p]').onclick = () => { i--; draw(); };
    const n = ov.querySelector('[data-n]'); if (n) n.onclick = () => { i++; draw(); };
    ov.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { i = Number(b.dataset.go); draw(); });
  };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov); draw();
}

// Wizard Taktik Baru (di dalam halaman Susunan Terbaik), alur sama seperti FM
async function tkWizard(page, back) {
  const S = (() => { try { return JSON.parse(localStorage.getItem('tkWiz') || '{}'); } catch { return {}; } })();
  const save = () => { try { localStorage.setItem('tkWiz', JSON.stringify(S)); } catch { } };
  let step = 1; const base = await api('/api/taktik/gaya');
  const steps = ['Gaya Taktis', 'Formasi - Saat Menguasai Bola', 'Formasi - Saat Kehilangan Penguasaan Bola'];
  const shell = (title, list, side, foot) => `<div class="page-head"><div><h1>${title}</h1><p>Taktik Baru · alur sama seperti di FM, disesuaikan dengan skuad Anda</p></div></div>
    <div class="tk-wiz"><div class="card tk-steps"><b>Buat Taktik Baru</b>${steps.map((t, i) => `<div class="${i + 1 === step ? 'on' : ''}${i + 1 < step ? ' done' : ''}">${i + 1}. ${t}</div>`).join('')}</div>
    <div class="card tk-list">${list}</div><div class="card tk-side">${side}</div></div><div class="row-flex tk-foot">${foot}</div>`;
  const draw = async () => {
    save();
    if (step === 1) {
      const st = base.styles.find(s => s.id === S.style) || base.styles.find(s => s.id === base.suggested[0]) || base.styles[0]; S.style = st.id;
      page.innerHTML = shell('Pilih Gaya Taktik', base.styles.map(s => `<label class="tk-opt${s.id === st.id ? ' on' : ''}"><input type="radio" name="tkS" value="${s.id}"${s.id === st.id ? ' checked' : ''}><div><b>${esc(s.name)}</b>${s.pts.map(t => `<small>• ${esc(t)}</small>`).join('')}</div>${base.suggested.includes(s.id) ? '<span class="tk-sug">Disarankan 👍</span>' : ''}${s.fit != null ? `<span class="tk-fit" title="Kecocokan skuad Anda">${s.fit}</span>` : ''}</label>`).join(''),
        `<div class="row-flex" style="justify-content:space-between"><h3 style="margin:0">${esc(st.name)}</h3><span>${st.tags.map(t => `<span class="badge">${esc(t)}</span>`).join(' ')}</span></div><p>${esc(st.desc)}</p>
        <h4>Masukan Staf</h4>${st.plus.map(t => `<div class="tk-pm good">+ ${esc(t)}</div>`).join('')}${st.minus.map(t => `<div class="tk-pm bad">− ${esc(t)}</div>`).join('')}
        ${st.fit != null ? `<p class="muted" style="font-size:12.5px">Kecocokan dengan atribut 16 pemain senior terbaik Anda: <b>${st.fit}</b>/100 · Mentalitas <b>${esc(st.mental)}</b></p>` : ''}
        <h4>Saat Menguasai Bola</h4>${st.ipChg.length ? `<ul>${st.ipChg.map(x => `<li>${esc(x.t)}: <b>${esc(x.v)}</b></li>`).join('')}</ul>` : '<p class="muted">Semua default.</p>'}
        <h4>Saat Tidak Menguasai Bola</h4>${st.oopChg.length ? `<ul>${st.oopChg.map(x => `<li>${esc(x.t)}: <b>${esc(x.v)}</b></li>`).join('')}</ul>` : '<p class="muted">Semua default.</p>'}`,
        '<button class="btn" id="tkCancel">Batal</button><button class="btn primary" id="tkNext">Formasi (Saat Menguasai Bola) →</button>');
      page.querySelectorAll('[name=tkS]').forEach(r => r.onchange = () => { S.style = r.value; S.formation = null; S.oop = null; draw(); });
    } else if (step === 2) {
      const d = await api('/api/taktik/gaya?style=' + S.style), best = d.forms.slice().sort((a, b) => b.strength - a.strength)[0];
      if (!d.forms.some(f => f.id === S.formation)) S.formation = best.id;
      const fx = await api('/api/taktik/gaya?style=' + S.style + '&formation=' + S.formation), t = fx.tactic;
      page.innerHTML = shell('Pilih Formasi (Saat Menguasai Bola)', d.forms.map(f => `<label class="tk-opt${f.id === S.formation ? ' on' : ''}"><input type="radio" name="tkF" value="${f.id}"${f.id === S.formation ? ' checked' : ''}><div><b>${esc(f.fm)}</b><small>Kekuatan XI dari skuad Anda: ${f.strength}</small></div>${f.id === best.id ? '<span class="tk-sug">Terkuat 👍</span>' : '<span class="tk-sug muted">Disarankan</span>'}</label>`).join(''),
        `<div class="tk-two"><div><h4>${esc(t.fm)}</h4><small class="muted">Saat Menguasai Bola</small>${tkPitch(t.xi.map(s => ({ x: s.x, y: s.y, pos: s.pos, code: s.ipCode, name: s.pick ? tkShort(s.pick.name) : '' })), { small: true })}</div><div><h4>Tidak ada formasi</h4><small class="muted">Saat Tidak Menguasai Bola</small>${tkPitch([], { small: true })}</div></div>`,
        '<button class="btn" id="tkBack">‹</button><button class="btn primary" id="tkNext">Formasi (Saat Kehilangan Penguasaan Bola) →</button>');
      page.querySelectorAll('[name=tkF]').forEach(r => r.onchange = () => { S.formation = r.value; S.oop = null; draw(); });
    } else if (step === 3) {
      const d = await api('/api/taktik/gaya?style=' + S.style + '&formation=' + S.formation + '&oop=' + encodeURIComponent(S.oop || '')), t = d.tactic, opts = (d.forms.find(f => f.id === S.formation) || {}).oop || [];
      if (!opts.some(o => o.name === S.oop)) S.oop = t.oop;
      const sel = opts.find(o => o.name === S.oop) || opts[0];
      page.innerHTML = shell('Pilih Formasi (Saat Kehilangan Penguasaan Bola)', opts.map(o => `<label class="tk-opt${o.name === S.oop ? ' on' : ''}"><input type="radio" name="tkO" value="${esc(o.name)}"${o.name === S.oop ? ' checked' : ''}><div class="row-flex" style="gap:12px">${tkPitch(o.shape, { dots: true, small: true, mini: true }).replace('tk-fmpitch sm', 'tk-fmpitch xs')}<div><b>${esc(o.name)}</b><small>${o.name === t.oop ? 'Paling cocok dengan gaya ini' : 'Alternatif'}</small></div></div><span class="tk-sug">Disarankan 👍</span></label>`).join(''),
        `<div class="tk-two"><div><h4>${esc(t.fm)}</h4><small class="muted">Saat Menguasai Bola</small>${tkPitch(t.xi.map(s => ({ x: s.x, y: s.y, pos: s.pos })), { dots: true, small: true })}</div><div><h4>${esc(sel.name)}</h4><small class="muted">Saat Tidak Menguasai Bola</small>${tkPitch(sel.shape, { dots: true, small: true })}</div></div>`,
        '<button class="btn" id="tkBack">‹</button><button class="btn primary" id="tkNext">Konfirmasi</button>');
      page.querySelectorAll('[name=tkO]').forEach(r => r.onchange = () => { S.oop = r.value; draw(); });
    } else {
      const d = await api('/api/taktik/gaya?style=' + S.style + '&formation=' + S.formation + '&oop=' + encodeURIComponent(S.oop || ''));
      tkResult(page, d.tactic, base.styles, () => { step = 1; draw(); }, back);
      tkTutor(d.tactic, base.styles);
      return;
    }
    const nx = $('#tkNext'), bk = $('#tkBack'), cc = $('#tkCancel');
    if (nx) nx.onclick = () => { step++; draw(); };
    if (bk) bk.onclick = () => { step--; draw(); };
    if (cc) cc.onclick = back;
  };
  await draw();
}

// Tampilan taktik lengkap: bentuk tim (menguasai & tanpa bola) + semua kartu instruksi
function tkResult(page, t, styles, redo, back) {
  const ipSlots = t.xi.map(s => ({ x: s.x, y: s.y, pos: s.pos, code: s.ipCode, name: s.pick ? tkShort(s.pick.name) : '' }));
  const oopSlots = t.oopShape.map(s => ({ ...s, code: (t.xi.find(z => z.pos === s.pos) || {}).oopCode || s.pos }));
  page.innerHTML = `<div class="page-head"><div><h1>${esc(t.style)} · ${esc(t.fm)}</h1><p>Mentalitas ${esc(t.mental)} · tanpa bola ${esc(t.oop)} · kekuatan XI ${t.strength}</p></div><div class="row-flex">${back ? '<button class="btn" id="tkHome">‹ Susunan Terbaik</button>' : ''}<button class="btn" id="tkRe">↺ Ubah</button><button class="btn primary" id="tkHow">🎓 Cara terapkan di FM</button></div></div>
    <div class="tk-res"><div class="card"><div class="tk-tabs"><button class="on" data-ph="ip">Saat Menguasai Bola</button><button data-ph="oop">Saat Tidak Menguasai Bola</button></div><div id="tkPh">${tkPitch(ipSlots)}</div></div>
    <div class="card"><div class="tk-tabs"><button class="on" data-in="ip">Instruksi · Saat Menguasai Bola</button><button data-in="oop">Saat Tidak Menguasai Bola</button></div><div id="tkIn">${tkTiles(t.ins.ip)}</div><p class="muted" style="font-size:12px;margin:8px 0 0">Kartu terang = diubah oleh gaya ini · kartu redup = default FM.</p></div></div>`;
  page.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { page.querySelectorAll('[data-ph]').forEach(x => x.classList.toggle('on', x === b)); $('#tkPh').innerHTML = tkPitch(b.dataset.ph === 'ip' ? ipSlots : oopSlots); });
  page.querySelectorAll('[data-in]').forEach(b => b.onclick = () => { page.querySelectorAll('[data-in]').forEach(x => x.classList.toggle('on', x === b)); $('#tkIn').innerHTML = tkTiles(t.ins[b.dataset.in]); });
  $('#tkRe').onclick = redo; $('#tkHow').onclick = () => tkTutor(t, styles); const h = $('#tkHome'); if (h) h.onclick = back;
}

// ---------- Halaman ala Teknik Oda: Kalender, Catatan pertandingan, Pertandingan berikutnya, Medis, Kontrak, Musim, Klub ----------
let ODA = null, ODA_AT = 0;
async function odaOfis(hafiza) {
  if (!hafiza && ODA && Date.now() - ODA_AT < 20000) return ODA;
  const o = await api('/api/oda/ofis' + (hafiza ? '?hafiza=1' : '')); if (!hafiza) { ODA = o; ODA_AT = Date.now(); } return o;
}
const odaHead = (t, sub) => `<div class="page-head"><h1>${esc(t)}</h1><p>${sub}</p></div>`;
const odaEmpty = (t, msg) => `${odaHead(t, 'Data dari Teknik Oda')}<div class="card"><p class="muted">${esc(msg)}</p></div>`;
const odaTgl = (d, wd = true) => { const x = new Date(String(d) + 'T00:00:00'); return isNaN(x) ? (d || '—') : x.toLocaleDateString(LOC, wd ? { weekday: 'short', day: '2-digit', month: 'short' } : { day: '2-digit', month: 'short', year: 'numeric' }); };
const odaRes = s => s ? `<span class="od-f od-${s}">${{ G: 'M', B: 'S', M: 'K' }[s] || s}</span>` : '';
const odaN = (v, d = 1) => Number.isFinite(v) ? (Math.round(v * 10 ** d) / 10 ** d).toLocaleString(LOC) : '—';
const odaOlcu = (lbl, val, sub = '', wide = '') => `<div class="od-o ${wide}"><small>${lbl}</small><b>${val}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
function odaTabel(o, compact) {
  const t = o.tablo || []; if (!t.length) return '';
  return `<table class="od-lig${compact ? ' sm' : ''}"><thead><tr><th>#</th><th>Tim</th><th>Main</th><th>M</th><th>S</th><th>K</th><th>SG</th><th>Poin</th></tr></thead><tbody>${t.map(x => `<tr class="${x.biz ? 'biz' : ''}"><td>${x.sira ?? ''}</td><td>${esc(x.ad || '')}</td><td>${x.o ?? ''}</td><td>${x.g ?? ''}</td><td>${x.b ?? ''}</td><td>${x.m ?? ''}</td><td class="${x.av > 0 ? 'up' : x.av < 0 ? 'dn' : ''}">${x.av > 0 ? '+' : ''}${x.av ?? ''}</td><td><b>${x.p ?? ''}</b></td></tr>`).join('')}</tbody></table>`;
}

// Kalender: ringkasan, laga mendatang, laga terakhir (dengan pencetak gol), klasemen
async function pKalender(page) {
  const o = await odaOfis();
  if (!o.ok || !(o.fikstur || []).length) { page.innerHTML = odaEmpty('Kalender', o.error || 'Jadwal muncul setelah Teknik Oda membaca FM (FM terbuka & save dimuat).'); return; }
  const by = (a, b) => String(a.tarih).localeCompare(String(b.tarih));
  const next = o.fikstur.filter(m => !m.oynandi).sort(by), past = o.fikstur.filter(m => m.oynandi).sort(by);
  const me = (o.tablo || []).find(x => x.biz), s5 = past.slice(-5), home = next.filter(m => m.evde).length, n0 = next[0];
  const row = (m, first) => `<div class="od-tk ${m.oynandi ? 'gone' : ''} ${first ? 'nx' : ''}"><span>${esc(odaTgl(m.tarih))}</span><b>${esc(m.rakip)}</b><em class="${m.evde ? 'ev' : 'dep'}">${m.evde ? 'Kandang' : 'Tandang'}</em><em>${esc(m.turnuva || '')}</em>
    <span class="sc">${m.oynandi ? `${odaRes(m.sonuc)}<b>${m.atilan ?? ''}-${m.yenilen ?? ''}${/p/.test(m.skorMetni || '') ? ' p' : ''}</b>` : (m.rakipSira ? `<small>peringkat ${m.rakipSira}</small>` : '')}</span>${m.oynandi && m.golMetni ? `<small class="gol">⚽ ${esc(m.golMetni)}</small>` : ''}</div>`;
  const hd = last => `<div class="od-tk hd"><span>Tanggal</span><b>Lawan</b><em>Tempat</em><em>Kompetisi</em><span class="sc">${last}</span></div>`;
  page.innerHTML = `${odaHead('Kalender', `${next.length} laga tersisa${o.lig ? ' · ' + esc(o.lig) : ''}`)}
    <div class="od-strip">${n0 ? odaOlcu('Laga berikutnya', esc(n0.rakip), `${esc(odaTgl(n0.tarih))} · ${n0.evde ? 'Kandang' : 'Tandang'}${n0.turnuva ? ' · ' + esc(n0.turnuva) : ''}`, 'w') : ''}
      ${o.ligSira != null || me ? odaOlcu('Posisi liga', esc(String(o.ligSira ?? me.sira)), me ? `${me.p} poin · ${me.o} main` : '') : ''}
      ${s5.length ? odaOlcu(`${s5.length} laga terakhir`, `<span class="od-form">${s5.map(m => odaRes(m.sonuc)).join('')}</span>`, 'lama → baru') : ''}
      ${odaOlcu('Laga tersisa', String(next.length), next.length ? `${home} kandang · ${next.length - home} tandang` : '')}</div>
    <div class="od-two"><div>
      <div class="card"><h3>Laga mendatang <small>${next.length}</small></h3>${next.length ? hd('Posisi lawan') + next.map((m, i) => row(m, i === 0)).join('') : '<p class="muted">Tidak ada laga mendatang.</p>'}</div>
      ${past.length ? `<div class="card"><h3>Laga terakhir <small>baru → lama</small></h3>${hd('Hasil')}${[...past].reverse().map(m => row(m)).join('')}</div>` : ''}
    </div>${o.tablo && o.tablo.length ? `<aside class="od-side"><div class="card"><h3>Klasemen <small>${esc(o.lig || '')}</small></h3>${odaTabel(o, true)}</div></aside>` : ''}</div>`;
}

// Penilaian satu laga (aturan sederhana dari angka FM: xG, tembakan, penguasaan, sepertiga akhir)
function odaNilai(m) {
  const b = m.biz || {}, r = m.on || {}, iyi = [], buruk = [], N = Number.isFinite;
  if (N(b.xg) && N(r.xg)) { if (b.xg - r.xg >= 0.4) iyi.push(`Peluang kita lebih bagus: xG ${odaN(b.xg)} lawan ${odaN(r.xg)}.`); else if (r.xg - b.xg >= 0.4) buruk.push(`Lawan menciptakan peluang lebih bagus: xG ${odaN(r.xg)} lawan ${odaN(b.xg)}.`); }
  if (N(b.xg) && m.atilan != null) { if (m.atilan - b.xg >= 1) iyi.push(`Penyelesaian tajam: ${m.atilan} gol dari xG ${odaN(b.xg)}.`); else if (b.xg - m.atilan >= 1) buruk.push(`Penyelesaian boros: ${m.atilan} gol dari xG ${odaN(b.xg)}.`); }
  if (N(r.xg) && m.yenilen != null) { if (m.yenilen - r.xg >= 1) buruk.push(`Kebobolan ${m.yenilen} dari xG lawan cuma ${odaN(r.xg)}: cek kiper & duel di kotak.`); }
  if (m.yenilen === 0) iyi.push('Clean sheet.');
  if (N(b.top)) { if (b.top >= 58) iyi.push(`Menguasai bola ${b.top}%.`); else if (b.top <= 40) buruk.push(`Penguasaan bola cuma ${b.top}%.`); }
  if (N(b.sut) && N(r.sut)) { if (r.sut - b.sut >= 6) buruk.push(`Lawan menembak jauh lebih banyak: ${r.sut} lawan ${b.sut}.`); else if (b.sut - r.sut >= 6) iyi.push(`Kita menembak jauh lebih banyak: ${b.sut} lawan ${r.sut}.`); }
  if (N(b.isabet) && b.sut > 0) { const p = b.isabet / b.sut; if (p >= 0.5 && b.sut >= 6) iyi.push(`Akurasi tembakan bagus: ${b.isabet}/${b.sut} tepat sasaran.`); else if (p < 0.3 && b.sut >= 6) buruk.push(`Akurasi tembakan rendah: ${b.isabet}/${b.sut} tepat sasaran.`); }
  if (b.bolge && r.bolge && N(b.bolge[2]) && N(r.bolge[2]) && r.bolge[2] - b.bolge[2] >= 5) buruk.push(`Lawan lebih lama di sepertiga akhir: ${r.bolge[2]}% lawan ${b.bolge[2]}%.`);
  if (N(b.faul) && b.faul >= 15) buruk.push(`Terlalu banyak pelanggaran: ${b.faul}.`);
  let saran = 'Pertahankan rencana; angka laga ini seimbang.';
  if (N(r.xg) && N(b.xg) && r.xg - b.xg >= 0.8) saran = 'Lawan terlalu mudah membuat peluang: turunkan garis tekanan atau tambah gelandang bertahan pada laga sejenis.';
  else if (N(b.xg) && m.atilan != null && b.xg - m.atilan >= 1) saran = 'Peluang sudah tercipta, penyelesaian yang kurang: latih finishing dan pilih penyerang dengan Penyelesaian & Ketenangan tinggi.';
  else if (N(b.sut) && b.sut < 8) saran = 'Serangan kurang menghasilkan tembakan: coba "Lebih sering menembak" atau tambah pemain di kotak penalti.';
  else if (N(b.top) && b.top <= 40 && N(r.sut) && r.sut >= 15) saran = 'Kalah kuasai bola dan banyak ditembak: rapatkan blok tengah dan percepat transisi.';
  else if (iyi.length > buruk.length) saran = 'Laga yang baik. Pertahankan susunan dan instruksi ini.';
  return { iyi, buruk, saran };
}
const ZONA = [['iç', 'Dalam kotak'], ['dış', 'Luar kotak']];
function odaZona(h) { if (!h || !h.yer) return null; const y = h.yer, x = h.yerXg || []; const sum = (ix) => ix.reduce((s, i) => [s[0] + (y[i] || 0), s[1] + (x[i] || 0)], [0, 0]); return { dalam: sum([0, 1, 2, 3, 4, 5]), luar: sum([6, 7, 8, 9, 10, 11, 12]) }; }

// Catatan pertandingan: laga terakhir rinci + catatan per laga + tren 100 laga
async function pCatatan(page) {
  const o = await odaOfis(true);
  const L = ((o && o.analiz) || []).filter(m => m && m.sonuc);
  if (!o.ok || !L.length) { page.innerHTML = odaEmpty('Catatan pertandingan', (o && o.error) || 'Belum ada laga yang terbaca. Setelah laga pertama dengan FM & Teknik Oda terbuka, catatan muncul di sini.'); return; }
  const m = L[0], b = m.biz || {}, r = m.on || {}, v = odaNilai(m);
  const stat = [['xG', b.xg, r.xg, x => odaN(x, 2)], ['Tembakan', b.sut, r.sut], ['Tepat sasaran', b.isabet, r.isabet], ['Penguasaan bola', b.top, r.top, x => x + '%'], ['Bola di sepertiga akhir', b.bolge && b.bolge[2], r.bolge && r.bolge[2], x => x + '%'], ['Umpan sukses', b.pas && b.pas.toplam, r.pas && r.pas.toplam], ['Sepak pojok', b.korner, r.korner], ['Pelanggaran', b.faul, r.faul]]
    .filter(([, x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const bar = ([n, x, y, f]) => { const t = (x + y) || 1; return `<div class="od-vs"><b>${f ? f(x) : x}</b><div><small>${n}</small><i><u style="width:${(x / t) * 100}%"></u></i></div><b>${f ? f(y) : y}</b></div>`; };
  const zb = odaZona(b.harita), zr = odaZona(r.harita);
  const xs = L.filter(x => Number.isFinite(x.biz && x.biz.xg) && Number.isFinite(x.on && x.on.xg));
  const H = (o.hafiza || []).filter(x => x.sonuc), pts = a => a.reduce((s, x) => s + (x.sonuc === 'G' ? 3 : x.sonuc === 'B' ? 1 : 0), 0);
  const tr = n => { const a = H.slice(0, n); if (a.length < 3) return ''; const xg = a.filter(x => x.biz && Number.isFinite(x.biz.xg)); const sm = (f) => xg.reduce((s, x) => s + f(x), 0);
    return `<tr><td>${a.length} laga</td><td>${pts(a)} (${odaN(pts(a) / a.length, 2)}/laga)</td><td>${a.reduce((s, x) => s + (x.atilan || 0), 0)}-${a.reduce((s, x) => s + (x.yenilen || 0), 0)}</td><td>${xg.length ? odaN(sm(x => x.biz.xg) / xg.length, 2) + ' - ' + odaN(sm(x => x.on.xg) / xg.length, 2) : '—'}</td><td>${a.filter(x => x.yenilen === 0).length}</td></tr>`; };
  // pola berulang di laga-laga terakhir
  const cnt = {}; L.forEach(x => odaNilai(x).buruk.forEach(t => { const k = t.split(':')[0]; cnt[k] = (cnt[k] || 0) + 1; }));
  const pola = Object.entries(cnt).filter(([, n]) => n >= 2).sort((a, c) => c[1] - a[1]);
  page.innerHTML = `${odaHead('Catatan pertandingan', 'Catatan laga dari data analisis FM yang dibaca Teknik Oda.')}
    <div class="card od-last"><div class="od-lt"><small>LAGA TERAKHIR · ${esc(m.turnuva || '')} · ${esc(odaTgl(m.tarih, false))}</small><h2>${m.evde === false ? '@ ' : ''}${esc(m.rakip)} <span>${m.atilan}-${m.yenilen}</span> ${odaRes(m.sonuc)}</h2>
      ${m.golMetni ? `<p class="muted">⚽ ${esc(m.golMetni)}</p>` : ''}${m.macinOyuncusuAd ? `<p>⭐ Pemain terbaik: <b>${esc(m.macinOyuncusuAd)}</b>${m.macinOyuncusuPuan ? ` (${odaN(m.macinOyuncusuPuan)})` : ''}${m.macinOyuncusuBizden === false ? ' · dari lawan' : ''}</p>` : ''}</div>
      <p class="od-saran">💡 ${esc(v.saran)}</p></div>
    <div class="od-two eq"><div class="card"><h3>Laga dalam angka <small>Kita · ${esc(m.rakip)}</small></h3>${stat.map(bar).join('')}</div>
      <div class="card"><h3>Dari mana tembakan</h3>${zb || zr ? `<table class="od-lig"><thead><tr><th></th><th>Dalam kotak</th><th>Luar kotak</th><th>Total xG</th></tr></thead><tbody>${zb ? `<tr><td>Kita</td><td>${zb.dalam[0]} (${odaN(zb.dalam[1], 2)})</td><td>${zb.luar[0]} (${odaN(zb.luar[1], 2)})</td><td>${odaN(b.xg, 2)}</td></tr>` : ''}${zr ? `<tr><td>${esc(m.rakip)}</td><td>${zr.dalam[0]} (${odaN(zr.dalam[1], 2)})</td><td>${zr.luar[0]} (${odaN(zr.luar[1], 2)})</td><td>${odaN(r.xg, 2)}</td></tr>` : ''}</tbody></table>
        ${b.sut > 0 && r.sut > 0 ? `<p class="muted">xG per tembakan: kita ${odaN(b.xg / b.sut, 2)}, lawan ${odaN(r.xg / r.sut, 2)}.</p>` : ''}` : '<p class="muted">Peta tembakan tidak tersedia.</p>'}
        ${b.pas && b.pas.merkez && b.pas.merkez.ad ? `<p>🔗 Pusat aliran umpan: <b>${esc(b.pas.merkez.ad)}</b> (${b.pas.merkez.yuzde}% sukses)</p>` : ''}</div></div>
    <div class="od-two eq"><div class="card"><h3>✅ Yang berjalan baik</h3>${v.iyi.length ? v.iyi.map(t => `<div class="od-n ok">${esc(t)}</div>`).join('') : '<p class="muted">Tidak ada yang menonjol.</p>'}</div>
      <div class="card"><h3>⚠️ Yang kurang</h3>${v.buruk.length ? v.buruk.map(t => `<div class="od-n bad">${esc(t)}</div>`).join('') : '<p class="muted">Tidak ada kelemahan jelas di angka.</p>'}</div></div>
    ${m.ozet ? `<div class="card"><h3>Ringkasan FM</h3>${String(m.ozet).split(/\n+/).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}
    <div class="od-two eq">${xs.length >= 2 ? `<div class="card"><h3>${xs.length} laga terakhir · xG</h3>${xs.map(x => { const mx = Math.max(x.biz.xg, x.on.xg, 0.5); return `<div class="od-xg"><span>${odaRes(x.sonuc)} ${x.evde === false ? '@ ' : ''}${esc(x.rakip)} ${x.atilan}-${x.yenilen}</span><i><u style="width:${(x.biz.xg / mx) * 100}%"></u></i><b>${odaN(x.biz.xg, 2)}</b><i class="r"><u style="width:${(x.on.xg / mx) * 100}%"></u></i><b>${odaN(x.on.xg, 2)}</b></div>`; }).join('')}<small class="muted">Hijau = xG kita, merah = xG lawan</small></div>` : ''}
      <div class="card"><h3>Pola berulang</h3>${pola.length ? pola.map(([k, n]) => `<div class="od-n bad">${n} dari ${L.length} laga terakhir: ${esc(k)}.</div>`).join('') : '<p class="muted">Belum ada masalah yang berulang.</p>'}
        ${H.length >= 3 ? `<h3 style="margin-top:14px">Tren</h3><table class="od-lig"><thead><tr><th></th><th>Poin</th><th>Gol</th><th>xG rata-rata</th><th>Clean sheet</th></tr></thead><tbody>${tr(5)}${tr(10)}${tr(38)}${H.length > 38 ? tr(H.length) : ''}</tbody></table>` : ''}</div></div>
    <h3 class="sec-h">Catatan per laga</h3><div class="grid g2">${L.map(x => { const n = odaNilai(x); return `<div class="card"><h4 style="margin:0 0 8px">${odaRes(x.sonuc)} ${x.evde === false ? '@ ' : ''}${esc(x.rakip)} ${x.atilan}-${x.yenilen} <small>${esc(x.turnuva || '')} · ${esc(odaTgl(x.tarih, false))}</small></h4>${n.iyi.map(t => `<div class="od-n ok">${esc(t)}</div>`).join('')}${n.buruk.map(t => `<div class="od-n bad">${esc(t)}</div>`).join('')}<p class="muted">💡 ${esc(n.saran)}</p></div>`; }).join('')}</div>
    ${H.length > L.length ? `<div class="card"><h3>Riwayat laga <small>${H.length} laga</small></h3><div style="max-height:420px;overflow:auto"><table class="od-lig"><thead><tr><th>Tanggal</th><th>Lawan</th><th>Kompetisi</th><th>Skor</th><th>xG</th><th>Tembakan</th><th>Bola</th></tr></thead><tbody>${H.map(x => `<tr><td>${esc(odaTgl(x.tarih, false))}</td><td>${x.evde === false ? '@ ' : ''}${esc(x.rakip)}</td><td>${esc(x.turnuva || '')}</td><td>${odaRes(x.sonuc)} ${x.atilan}-${x.yenilen}</td><td>${x.biz ? odaN(x.biz.xg, 2) + '-' + odaN(x.on && x.on.xg, 2) : '—'}</td><td>${x.biz ? `${x.biz.sut ?? '—'}-${x.on ? x.on.sut ?? '—' : '—'}` : '—'}</td><td>${x.biz && x.biz.top != null ? x.biz.top + '%' : '—'}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`;
}

// Pertandingan berikutnya: lawan, tempat, harapan dewan & suporter, bentuk kedua tim, rekor pertemuan
async function pLaga(page) {
  const o = await odaOfis(true), s = o.siradaki;
  if (!o.ok || !s) { page.innerHTML = odaEmpty('Pertandingan berikutnya', (o && o.error) || 'Belum ada laga berikutnya yang terbaca.'); return; }
  const opp = (o.tablo || []).find(x => x.kulup === s.rakipKulup || x.ad === s.rakip), me = (o.tablo || []).find(x => x.biz);
  const h2h = (o.hafiza || []).filter(x => x.rakip === s.rakip);
  const past = (o.fikstur || []).filter(m => m.oynandi).sort((a, b) => String(a.tarih).localeCompare(String(b.tarih))).slice(-5);
  page.innerHTML = `${odaHead('Pertandingan berikutnya', `${esc(s.gunMetni || odaTgl(s.tarih))} · ${esc(s.turnuva || '')}`)}
    <div class="od-strip">${odaOlcu('Lawan', esc(s.rakip), `${s.evde ? 'Kandang' : 'Tandang'} · ${esc(odaTgl(s.tarih))}`, 'w')}
      ${opp ? odaOlcu('Posisi lawan', String(opp.sira), `${opp.p} poin · SG ${opp.av > 0 ? '+' : ''}${opp.av}`) : ''}${me ? odaOlcu('Posisi kita', String(me.sira), `${me.p} poin`) : ''}
      ${o.macBilgi ? odaOlcu('Kondisi laga', esc(o.macBilgi.hava || '—'), esc(o.macBilgi.onem || '')) : ''}
      ${past.length ? odaOlcu('Bentuk kita', `<span class="od-form">${past.map(m => odaRes(m.sonuc)).join('')}</span>`, 'lama → baru') : ''}</div>
    <div class="od-two eq"><div class="card"><h3>Prakiraan</h3>${s.degerlendirme ? `<p>${esc(s.degerlendirme)}</p>` : '<p class="muted">—</p>'}
      ${o.beklenti ? `${o.beklenti.yonetim ? `<p>🏛️ <b>Dewan:</b> ${esc(o.beklenti.yonetim)}</p>` : ''}${o.beklenti.taraftar ? `<p>📣 <b>Suporter:</b> ${esc(o.beklenti.taraftar)}</p>` : ''}` : ''}
      <p><a class="btn" href="#xi">Taktik</a> <a class="btn" href="#latihan">Latihan</a> <a class="btn" href="#catatan">Catatan laga terakhir</a></p></div>
      <div class="card"><h3>Pertemuan sebelumnya <small>${h2h.length}</small></h3>${h2h.length ? `<table class="od-lig"><tbody>${h2h.slice(0, 8).map(x => `<tr><td>${esc(odaTgl(x.tarih, false))}</td><td>${x.evde ? 'Kandang' : 'Tandang'}</td><td>${esc(x.turnuva || '')}</td><td>${odaRes(x.sonuc)} ${x.atilan}-${x.yenilen}</td><td>${x.biz ? 'xG ' + odaN(x.biz.xg, 2) + '-' + odaN(x.on && x.on.xg, 2) : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Belum pernah bertemu di catatan Teknik Oda.</p>'}</div></div>
    ${o.tablo && o.tablo.length ? `<div class="card"><h3>Klasemen <small>${esc(o.lig || '')}</small></h3>${odaTabel(o)}</div>` : ''}`;
}

// Medis: daftar cedera dari Teknik Oda + pemain yang perlu dijaga
async function pMedis(page) {
  const [o, sq] = await Promise.all([odaOfis(), api('/api/squad').catch(() => null)]);
  const rows = (sq && (sq.rows || sq.players || sq)) || [], by = new Map((Array.isArray(rows) ? rows : []).map(p => [p.id, p]));
  const ids = (o && o.sakatlar) || [], inj = ids.map(id => by.get(id) || { id, name: 'Pemain #' + id });
  page.innerHTML = `${odaHead('Medis', `${ids.length} pemain cedera`)}
    <div class="card"><h3>Cedera <small>${ids.length}</small></h3>${inj.length ? `<table class="od-lig"><thead><tr><th>Pemain</th><th>Posisi</th><th>Usia</th><th>CA</th></tr></thead><tbody>${inj.map(p => `<tr data-id="${p.id}" class="clk"><td><b>${esc(p.name)}</b></td><td>${esc(p.pos || p.position || '')}</td><td>${p.age ?? ''}</td><td>${p.ca ?? ''}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Tidak ada pemain cedera. 👍</p>'}
      <p class="muted" style="margin-top:10px">Pemulihan instan ada di Pusat Cheat → Kondisi (Mode Sandbox).</p></div>
    ${(o.cezalilar || []).length ? `<div class="card"><h3>Larangan bertanding <small>${o.cezalilar.length}</small></h3><table class="od-lig"><thead><tr><th>Pemain</th><th>Posisi</th><th>Sisa larangan</th><th>Berlaku di</th></tr></thead><tbody>${o.cezalilar.map(c => { const id = c && typeof c === 'object' ? c.id : c, p = by.get(id) || {}; return `<tr data-id="${id}" class="clk"><td><b>${esc(p.name || 'Pemain #' + id)}</b></td><td>${esc(p.pos || p.position || '')}</td><td>${c && c.mac ? c.mac + ' laga' : '—'}</td><td>${esc((c && c.kapsam) || '—')}</td></tr>`; }).join('')}</tbody></table></div>` : ''}`;
  page.querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = () => typeof openPlayer === 'function' && openPlayer(Number(tr.dataset.id)));
}

// Kontrak: semua kontrak skuad, urut dari yang paling cepat habis
async function pKontrak(page) {
  const sq = await api('/api/squad'); const rows = (sq.rows || sq.players || sq || []).filter(p => p.expires);
  rows.sort((a, b) => String(a.expires).localeCompare(String(b.expires)));
  const soon = rows.filter(p => p.exp != null && p.exp <= 6), mid = rows.filter(p => p.exp != null && p.exp > 6 && p.exp <= 12);
  page.innerHTML = `${odaHead('Kontrak', `${rows.length} kontrak · ${soon.length} habis ≤ 6 bulan`)}
    <div class="od-strip">${odaOlcu('Habis ≤ 6 bulan', String(soon.length), 'perpanjang atau jual sekarang')}${odaOlcu('Habis 6–12 bulan', String(mid.length), 'mulai bicarakan')}${odaOlcu('Total gaji / minggu', money(rows.reduce((s, p) => s + (p.wage || 0), 0)), '')}</div>
    <div class="card"><table class="od-lig"><thead><tr><th>Pemain</th><th>Usia</th><th>CA/PA</th><th>Gaji</th><th>Nilai</th><th>Habis</th><th>Sisa</th></tr></thead><tbody>${rows.map(p => `<tr data-id="${p.id}" class="clk ${p.exp != null && p.exp <= 6 ? 'warn' : ''}"><td><b>${esc(p.name)}</b> <small class="muted">${esc(p.pos || '')}</small></td><td>${p.age ?? ''}</td><td>${p.ca ?? ''}/${p.pa ?? ''}</td><td>${p.wage != null ? money(p.wage) : '—'}</td><td>${p.value != null ? money(p.value) : '—'}</td><td>${esc(p.expires)}</td><td>${p.exp != null ? Math.round(p.exp) + ' bln' : '—'}</td></tr>`).join('')}</tbody></table>
    <p class="muted" style="margin-top:10px">Ubah gaji/lama kontrak di Pusat Cheat → Kontrak.</p></div>`;
  page.querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = () => typeof openPlayer === 'function' && openPlayer(Number(tr.dataset.id)));
}

// Musim: target dewan, klasemen, klasemen xG, rekor manajer
async function pMusim(page) {
  const o = await odaOfis(true);
  if (!o.ok) { page.innerHTML = odaEmpty('Musim', o.error); return; }
  const me = (o.tablo || []).find(x => x.biz), xt = o.xgTablo || [], H = (o.hafiza || []), mg = o.menajer;
  const lig = (o.fikstur || []).filter(m => m.turnuva === o.lig), done = lig.filter(m => m.oynandi).length;
  page.innerHTML = `${odaHead('Musim', esc(o.lig || ''))}
    <div class="od-strip">${me ? odaOlcu('Posisi', String(me.sira), `${me.p} poin dari ${me.o} laga`) : ''}${me ? odaOlcu('Poin per laga', odaN(me.p / Math.max(1, me.o), 2), `${me.g}M ${me.b}S ${me.m}K`) : ''}${me ? odaOlcu('Gol', `${me.a}-${me.y}`, `SG ${me.av > 0 ? '+' : ''}${me.av}`) : ''}${o.medyaSira ? odaOlcu('Prediksi media', String(o.medyaSira), me ? (me.sira <= o.medyaSira ? 'di atas prediksi' : 'di bawah prediksi') : '') : ''}</div>
    ${o.hedef ? `<div class="card"><h3>🎯 Target dewan</h3><p>${esc(o.hedef)}</p>${o.guven ? `<p>🏛️ ${esc(o.guven.yonetim || '')} ${o.guven.yonetimNot ? `<small class="muted">(${o.guven.yonetimNot}/5)</small>` : ''}</p><p>📣 ${esc(o.guven.taraftar || '')} ${o.guven.taraftarNot ? `<small class="muted">(${o.guven.taraftarNot}/5)</small>` : ''}</p>${(o.guven.artilar || []).length ? `<ul>${o.guven.artilar.slice(0, 6).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}` : ''}</div>` : ''}
    <div class="od-two eq"><div class="card"><h3>Klasemen</h3>${odaTabel(o)}</div>
      ${xt.length ? `<div class="card"><h3>Klasemen xG <small>berdasarkan peluang</small></h3><table class="od-lig"><thead><tr><th>xPos</th><th>Tim</th><th>Pos</th><th>xPoin</th><th>xG</th><th>xGA</th></tr></thead><tbody>${xt.map(x => `<tr class="${me && x.ad === me.ad ? 'biz' : ''}"><td>${x.xSira}</td><td>${esc(x.ad)}</td><td>${x.sira}</td><td>${odaN(x.xPuan)}</td><td>${odaN(x.xGol)}</td><td>${odaN(x.xYenilen)}</td></tr>`).join('')}</tbody></table></div>` : ''}</div>
    ${mg ? `<div class="card"><h3>Manajer: ${esc(mg.ad || '')}</h3><p>${esc(mg.lisans || '')} · gaya ${esc(mg.stil || '')} · ${mg.mac} laga: ${mg.g}M ${mg.b}S ${mg.m}K (${esc(mg.oran || '')})</p>${(mg.sezonlar || []).length ? `<table class="od-lig"><thead><tr><th>Musim</th><th>Tim</th><th>Detail</th></tr></thead><tbody>${mg.sezonlar.map(s => `<tr><td>${esc(s.sezon || '')}</td><td>${esc(s.takim || '')}</td><td>${esc(Object.entries(s).filter(([k]) => !['sezon', 'takim'].includes(k)).map(([k, v]) => k + ' ' + v).join(' · '))}</td></tr>`).join('')}</tbody></table>` : ''}</div>` : ''}
    <p class="muted">${done}/${lig.length || '—'} laga liga terbaca · ${H.length} laga di catatan Teknik Oda.</p>`;
}

// Klub: ringkasan klub + pintasan
async function pKlub(page) {
  const o = await odaOfis(); const me = o.ok ? (o.tablo || []).find(x => x.biz) : null;
  page.innerHTML = `${odaHead('Klub', esc(myClubName()))}
    <div class="od-strip">${me ? odaOlcu('Liga', esc(o.lig || ''), `peringkat ${me.sira}`) : ''}${o.dizilis ? odaOlcu('Formasi utama', esc(String(o.dizilis)), '') : ''}${o.guven ? odaOlcu('Dewan', `${o.guven.yonetimNot ?? '—'}/5`, 'kepercayaan') : ''}${o.guven ? odaOlcu('Suporter', `${o.guven.taraftarNot ?? '—'}/5`, 'kepuasan') : ''}</div>
    <div class="grid g2"><div class="card"><h3>Keuangan</h3><p class="muted">Saldo & anggaran bisa diatur di Pusat Cheat → Keuangan Klub.</p><a class="btn" href="#cheat">Buka Pusat Cheat</a></div>
      <div class="card"><h3>Tim & staf</h3><p><a class="btn" href="#skuad">Skuad</a> <a class="btn" href="#staf">Staf</a> <a class="btn" href="#akademi">Akademi</a> <a class="btn" href="#musim">Musim</a></p>${o.hedef ? `<p class="muted">🎯 ${esc(o.hedef)}</p>` : ''}</div></div>`;
}
function myClubName() { return (STATUS && STATUS.club) || (ODA && ODA.club) || ''; }

// ---------- Akademi ----------
async function pAkademi(page) {
  const d = await api('/api/squad');
  const young = d.rows.filter(p => p.age <= 21).sort((a, b) => b.pa - a.pa);
  const tier = p => (p.pa >= 170 ? ['Calon Bintang Dunia', 'great'] : p.pa >= 150 ? ['Calon Pemain Inti', 'good'] : p.pa >= 130 ? ['Pemain Rotasi', 'ok'] : ['Kurang Menjanjikan', 'bad']);
  const plan = p => (p.ca >= 130 ? 'Siap tim utama — beri menit bermain rutin' : p.pa - p.ca >= 40 && p.age >= 18 ? 'Pinjamkan ke liga setara/lebih rendah agar bermain reguler' : p.age <= 17 ? 'Fokus latihan individu + mentoring senior' : 'Rotasi di piala domestik & U-21');
  page.innerHTML = `<div class="page-head"><div><h1>Akademi & Pengembangan</h1><p>${young.length} pemain usia ≤21 · urut berdasarkan potensi</p></div><a class="btn" href="#scout?preset=wonderkid">${ic('scout', 16)} Cari wonderkid lain</a></div>
  <div class="grid g3" style="margin-bottom:16px">${young.slice(0, 3).map(p => `<div class="card" data-id="${p.id}" style="cursor:pointer"><div class="row-flex">${ava(p.name, 44, p.id)}<div><b style="font-size:15px">${esc(p.name)}</b><div class="muted">${p.age} th · ${esc(p.pos)}</div></div></div><div style="margin:14px 0 8px">${capa(p.ca, p.pa)}</div><span class="badge ${tier(p)[1]}">${tier(p)[0]}</span> ${persBadge(p.pers, p.persTone)}<p class="muted" style="margin:10px 0 0;font-size:12.5px">💡 ${plan(p)}</p></div>`).join('')}</div>
  <div class="card"><h3>Semua Pemain Muda</h3>${playerTable(young, { cols: ['name', 'pos', 'age', 'capa', 'gap', 'rating', 'pers', 'exp'] })}</div>`;
}

// ---------- Mentoring (ala Mentoring Optimizer) — hanya saran, tidak menulis ke FM ----------
const MT_ST = { maxMenteeAge: 21, minMentorAge: 24, budget: '' };
async function pMentor(page) {
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  const club = qs.get('club') || '';
  page.innerHTML = `<div class="page-head"><div><h1>Mentoring</h1><p>Kelompok mentor terbaik agar pemain muda menyerap kepribadian yang baik — bukan yang buruk</p></div></div>
  <div class="card mt-set"><div class="filters">
    <div class="field"><label>Usia maks anak didik</label><input id="mt_a" type="number" min="15" max="25" value="${MT_ST.maxMenteeAge}"></div>
    <div class="field"><label>Usia min mentor</label><input id="mt_m" type="number" min="20" max="35" value="${MT_ST.minMentorAge}"></div>
    <div class="field"><label>Anggaran beli mentor (${cur()})</label><input id="mt_b" type="number" placeholder="kosong = semua" value="${MT_ST.budget}"></div>
  </div><p class="muted" style="margin:8px 0 0;font-size:12px">ℹ️ Di FM, mentoring memindahkan sebagian <b>kepribadian</b> (Tekad, Profesionalisme, Ambisi, Tekanan, Temperamen, Sportivitas) dari pemain yang <b>berpengaruh</b> ke anggota kelompok. Mentor berkepribadian buruk justru menurunkan anak didiknya. FM hanya memasukkan pemain <b>tim utama</b>. Tombol <b>▶ Pasang ke FM</b> membuat kelompoknya langsung di FM lewat Teknik Oda (atau manual: <i>Latihan → Mentoring</i>).</p></div>
  <div id="mt_res">${loading()}</div>`;
  const load = async () => {
    const box = $('#mt_res'); box.innerHTML = loading();
    try {
      const p = new URLSearchParams({ maxMenteeAge: MT_ST.maxMenteeAge, minMentorAge: MT_ST.minMentorAge, ...(MT_ST.budget ? { budget: MT_ST.budget } : {}), ...(club ? { club } : {}) });
      const d = await api('/api/mentor?' + p);
      if (d.error) { box.innerHTML = `<div class="card empty" style="padding:40px"><div style="font-size:34px">🧑‍🏫</div><b style="color:var(--ink)">${esc(d.error)}</b><p class="muted">Halaman ini terbuka otomatis saat Anda melatih klub.</p></div>`; return; }
      box.innerHTML = mentorBody(d);
      box.querySelectorAll('[data-mtfm]').forEach(b => b.onclick = () => mtPasang(b.dataset.mtfm.split(',').map(Number), b.dataset.mtn, b, d));
      const all = $('#mtAll'); if (all) all.onclick = () => mtPasangSemua(box, d, all);
      mtFmNow();
    } catch (e) { failBox(box, e, load); }
  };
  let t; const deb = () => { clearTimeout(t); t = setTimeout(load, 350); };
  $('#mt_a').oninput = e => { MT_ST.maxMenteeAge = Number(e.target.value) || 21; deb(); };
  $('#mt_m').oninput = e => { MT_ST.minMentorAge = Number(e.target.value) || 24; deb(); };
  $('#mt_b').oninput = e => { MT_ST.budget = e.target.value; deb(); };
  load();
}
// Pasang kelompok mentor ke FM lewat Teknik Oda (bukan cheat — sama seperti mengatur di FM, tersedia di semua mode)
async function mtPasang(ids, n, btn, d) {
  const name = id => (d.rows.find(r => r.id === id) || {}).name || id;
  if (!(await ask({ icon: '🧑‍🏫', title: `Pasang Kelompok ${n} ke FM?`, body: `FM akan membuat <b>kelompok mentor baru</b> berisi: <b>${ids.map(name).map(esc).join(', ')}</b>.<br><br>Pemain yang sedang berada di kelompok lain akan dipindah oleh FM. Bisa dibatalkan (kelompok dihapus lagi). Jangan saat laga berlangsung.`, ok: 'Ya, pasang' }))) return;
  btn.disabled = true; const t = btn.textContent; btn.textContent = 'Memasang lewat Teknik Oda…';
  try {
    const r = await post('/api/mentor/pasang', { ids });
    if (r.ok) toast(`✓ Kelompok ${n} terpasang di FM: ${r.applied.join(', ')}${r.sinir ? ' (batas FM ' + r.sinir + ')' : ''}`, 'ok');
    else await ask({ icon: '⚠️', title: 'Kelompok belum terpasang', body: esc(r.error || 'Ditolak FM'), ok: 'Tutup', cancel: 'OK' });
  } catch (e) { toast('Gagal: ' + e.message); }
  finally { if (btn.isConnected) { btn.disabled = false; btn.textContent = t; } mtFmNow(); }
}
// Pasang semua kelompok yang disarankan. Kelompok lama di FM dicadangkan lalu diganti (bisa dipulihkan dengan satu tombol).
async function mtPasangSemua(box, d, btn) {
  const groups = [...box.querySelectorAll('[data-mtfm]')].map(b => ({ ids: b.dataset.mtfm.split(',').map(Number), n: b.dataset.mtn, b }));
  const name = id => (d.rows.find(r => r.id === id) || {}).name || id;
  let cur = 0; try { const f = await api('/api/mentor/fm'); cur = f.ok ? f.gruplar.length : 0; } catch { }
  const list = '<div class="mt-askl">' + groups.map(g => '<div><b>Kelompok ' + g.n + '</b> ' + g.ids.map(name).map(esc).join(', ') + '</div>').join('') + '</div>';
  if (!(await ask({ icon: '🧑‍🏫', title: `Pasang ${groups.length} kelompok mentor ke FM?`, ok: cur ? 'Ganti semua' : 'Ya, pasang semua',
    body: (cur ? `<p>Di FM sekarang ada <b>${cur} kelompok</b>. Kelompok lama itu <b>dicadangkan</b>, dihapus, lalu diganti dengan kelompok saran di bawah. Bisa dikembalikan kapan saja dengan <b>↩️ Pulihkan kelompok lama</b>.</p>` : '<p>FM membuat kelompok baru berikut, satu per satu:</p>') + list + '<p class="muted" style="margin-bottom:0">Simpan game di FM dulu. Jangan saat laga berlangsung.</p>' }))) return;
  const t = btn.textContent; btn.disabled = true; btn.textContent = cur ? 'Mengganti kelompok di FM…' : 'Memasang kelompok…';
  groups.forEach(g => { g.b.disabled = true; g.b.textContent = 'Menunggu…'; });
  let r; try { r = await post('/api/mentor/ganti-semua', { groups: groups.map(g => g.ids) }); } catch (e) { r = { ok: false, error: e.message, res: [] }; }
  btn.disabled = false; btn.textContent = t;
  groups.forEach(g => { const x = (r.res || []).find(y => String(y.n) === String(g.n)); g.b.disabled = false; g.b.textContent = x ? (x.ok ? '✓ Terpasang di FM' : '⚠️ Belum terpasang') : '▶ Pasang ke FM'; });
  mtFmNow();
  const res = r.res || [], ok = res.filter(x => x.ok).length;
  await ask({ icon: r.ok && ok === groups.length ? '✅' : '⚠️', title: r.ok ? `${ok} dari ${groups.length} kelompok terpasang di FM` : 'Kelompok belum diganti', ok: 'Tutup', cancel: null,
    body: (r.error ? '<p class="bad">' + esc(r.error) + '</p>' : '') + (r.removed ? '<p class="muted">' + r.removed + ' kelompok lama dicadangkan & dihapus.</p>' : '')
      + '<div class="mt-askl">' + res.map(x => '<div>' + (x.ok ? '✓' : '⚠️') + ' <b>Kelompok ' + x.n + '</b> ' + esc(x.txt) + '</div>').join('') + '</div>' });
}
async function mtFmNow() {
  const el = $('#mt_fm'); if (!el) return;
  try {
    const r = await api('/api/mentor/fm'); if (!el.isConnected) return;
    if (!r.ok) { el.innerHTML = `<p class="muted" style="font-size:12px">Kelompok di FM tidak terbaca: ${esc(r.error || '')}</p>`; return; }
    const g = r.gruplar.length ? r.gruplar.map((x, i) => `<div><b>Kelompok ${i + 1}</b>: ${x.pemain.map(p => esc(p.name)).join(', ') || '<i class="muted">kosong</i>'}</div>`).join('') : '<span class="muted">Belum ada kelompok mentor di FM.</span>';
    el.innerHTML = `<div class="card"><h3>📋 Kelompok mentor di FM sekarang</h3>${!r.izin ? '<p class="bad" style="margin-top:0">⚠️ FM tidak mengizinkan Anda mengatur mentoring. Di FM: <b>Staf → Tanggung Jawab → Latihan → Mentoring</b> → set ke Anda (Manajer).</p>' : ''}<div style="line-height:1.8">${g}</div>
      <div class="row-flex" style="margin-top:10px">${r.cadangan ? '<button class="btn sm" id="mtRestore">↩️ Pulihkan kelompok lama</button>' : ''}${r.batal ? `<button class="btn sm" id="mtUndo">↩️ Batalkan kelompok terakhir (${esc(r.batal.names.join(', '))})</button>` : ''}</div></div>`;
    const rs = $('#mtRestore'); if (rs) rs.onclick = async () => {
      if (!(await ask({ icon: '↩️', title: 'Pulihkan kelompok lama?', body: 'Kelompok di FM sekarang dihapus, lalu kelompok sebelum "Pasang semua" dibuat lagi.', ok: 'Ya, pulihkan' }))) return;
      rs.disabled = true; rs.textContent = 'Memulihkan…'; try { const x = await post('/api/mentor/pulihkan', {}); toast(x.ok ? '↩️ ' + x.made + ' kelompok lama dipulihkan' : 'Gagal: ' + x.error, x.ok ? 'ok' : undefined); } catch (e) { toast('Gagal: ' + e.message); } mtFmNow();
    };
    const u = $('#mtUndo'); if (u) u.onclick = async () => {
      if (!(await ask({ icon: '↩️', title: 'Hapus kelompok ini dari FM?', body: esc(r.batal.names.join(', ')), ok: 'Ya, hapus' }))) return;
      u.disabled = true; try { const x = await post('/api/mentor/batal', {}); toast(x.ok ? '↩️ Kelompok dihapus dari FM' : 'Gagal: ' + x.error, x.ok ? 'ok' : undefined); } catch (e) { toast('Gagal: ' + e.message); } mtFmNow();
    };
  } catch { }
}
const mtQ = q => `<span class="score ${sCls(q * 5)} mt-q" title="Kualitas kepribadian 1–20">${q.toFixed(1)}</span>`;
const mtInf = v => `<span class="mt-inf" title="Pengaruh di skuad ${Math.round(v * 100)}%"><i style="width:${Math.round(v * 100)}%"></i></span>`;
const mtWho = (r, extra = '') => `<div class="mt-who" data-id="${r.id}">${ava(r.name, 34, r.id)}<div><b>${esc(r.name)}</b><small>${r.age} th · ${esc(r.pos || '')}${extra}</small></div></div>`;
function mtMap(rows, o) {
  const W = 520, H = 320, P = 46, x = q => P + (q - 1) / 19 * (W - P - 10), y = v => H - P - v * (H - P - 10);
  const dots = rows.filter(r => r.senior).map(r => {
    const tox = r.q <= o.toxicQ && r.inf >= o.toxicInf, men = r.q >= o.minMentorQ && r.inf >= o.minMentorInf && r.age >= o.minMentorAge, kid = r.age <= o.maxMenteeAge;
    return `<circle cx="${x(r.q).toFixed(1)}" cy="${y(r.inf).toFixed(1)}" r="${kid ? 4.5 : 5.5}" class="${tox ? 'd-tox' : men ? 'd-men' : kid ? 'd-kid' : 'd-n'}"><title>${esc(r.name)} · ${r.age} th · kepribadian ${r.q} · pengaruh ${Math.round(r.inf * 100)}%</title></circle>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="mt-map">
    <rect x="${x(o.minMentorQ)}" y="10" width="${W - 10 - x(o.minMentorQ)}" height="${y(o.minMentorInf) - 10}" class="z-men"/><text x="${W - 14}" y="30" text-anchor="end" class="zt">Mentor bagus</text>
    <rect x="${P}" y="10" width="${x(o.toxicQ) - P}" height="${y(o.toxicInf) - 10}" class="z-tox"/><text x="${P + 8}" y="30" class="zt">Beracun</text>
    <line x1="${P}" y1="${H - P}" x2="${W - 10}" y2="${H - P}" class="ax"/><line x1="${P}" y1="10" x2="${P}" y2="${H - P}" class="ax"/>
    ${[1, 5, 10, 15, 20].map(q => `<text x="${x(q)}" y="${H - P + 20}" text-anchor="middle" class="tk">${q}</text>`).join('')}
    ${[0, 1].map(v => `<text x="${P - 6}" y="${y(v) + 4}" text-anchor="end" class="tk">${v * 100}%</text>`).join('')}
    <text x="${(W + P) / 2}" y="${H - 2}" text-anchor="middle" class="tl">Kualitas kepribadian →</text><text x="14" y="${(H - P) / 2}" transform="rotate(-90 14 ${(H - P) / 2})" text-anchor="middle" class="tl">Pengaruh →</text>
    ${dots}</svg>
    <div class="mt-leg"><span><i class="d-men"></i>Mentor</span><span><i class="d-kid"></i>Muda (≤${o.maxMenteeAge})</span><span><i class="d-tox"></i>Beracun</span><span><i class="d-n"></i>Lainnya</span></div>`;
}
function mentorBody(d) {
  const o = d.opt, s = d.stats;
  const grp = d.groups.length ? `<div class="grid g3 mt-groups">${d.groups.map((g, i) => `<div class="card mt-g"><div class="mt-gh"><b>Kelompok ${i + 1}</b><span class="badge ${g.eff[1]}">${g.eff[0]}</span></div>
      <div class="mt-lbl">Mentor</div>${mtWho(g.mentor, ` · ${mtQ(g.mentor.q)} ${mtInf(g.mentor.inf)}`)}
      <div class="mt-lbl">Anak didik</div>${g.mentees.map(y => mtWho(y, ` · ${mtQ(y.q)} <span class="badge ${y.eff[1]}" title="Perkiraan dorongan kepribadian">+${y.lift}</span>`)).join('')}
      <button class="btn primary sm" style="margin-top:12px;width:100%" data-mtfm="${[g.mentor.id, ...g.mentees.map(y => y.id)].join(',')}" data-mtn="${i + 1}">▶ Pasang ke FM</button></div>`).join('')}</div>`
    : `<div class="card empty" style="padding:28px"><b style="color:var(--ink)">Belum ada kelompok yang layak</b><p class="muted">${s.mentors ? 'Tidak ada pemain muda tim utama yang butuh mentor.' : 'Belum ada mentor yang memenuhi syarat (kepribadian ≥ ' + o.minMentorQ + ', pengaruh ≥ ' + Math.round(o.minMentorInf * 100) + '%). Lihat “Cari mentor” di bawah.'}</p></div>`;
  const tox = d.toxic.length ? `<div class="card mt-warn"><h3>⛔ Jangan masukkan ke kelompok mentor</h3><p class="muted" style="margin-top:0">Berpengaruh besar tapi kepribadiannya buruk — anak didik akan meniru kebiasaan buruknya. Keluarkan dari kelompok mentor mana pun.</p>${d.toxic.map(r => mtWho(r, ` · ${mtQ(r.q)} ${mtInf(r.inf)} · Kontroversi ${r.con} · Profesional ${r.pro}`)).join('')}</div>` : '';
  const pro = d.promote.length ? `<div class="card"><h3>⬆️ Naikkan ke tim utama agar bisa dimentori</h3><p class="muted" style="margin-top:0">Pemain muda berbakat di tim cadangan/U-21 yang kepribadiannya masih bisa ditingkatkan. FM hanya membentuk kelompok mentor dari tim utama.</p>${d.promote.map(r => mtWho(r, ` · PA ${r.pa} · ${mtQ(r.q)}${r.mentor ? ` · cocok dengan <b>${esc(r.mentor)}</b> <span class="badge ${r.eff[1]}">+${r.lift}</span>` : ''}`)).join('')}</div>` : '';
  const fine = d.fine.length ? `<div class="card"><h3>✓ Tidak perlu kelompok</h3>${d.fine.map(r => mtWho(r, ` · ${mtQ(r.q)} · <span class="muted">${esc(r.why)}</span>`)).join('')}</div>` : '';
  const spare = d.spareMentors.length ? `<div class="card"><h3>🧑‍🏫 Mentor cadangan</h3><p class="muted" style="margin-top:0">Layak jadi mentor tapi belum mendapat anak didik.</p>${d.spareMentors.map(r => mtWho(r, ` · ${mtQ(r.q)} ${mtInf(r.inf)}`)).join('')}</div>` : '';
  const rows = d.rows.filter(r => r.senior).sort((a, b) => b.q - a.q);
  const tbl = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th><th class="num">Usia</th><th>Kepribadian</th><th>Pengaruh</th><th class="num">Tekad</th><th class="num">Prof</th><th class="num">Ambisi</th><th class="num">Kontrov.</th><th class="num">Pimpin</th>${s.hasMinutes ? '<th class="num">Main</th><th class="num">Menit</th>' : ''}</tr></thead><tbody>${rows.map(r => `<tr class="click" data-id="${r.id}"><td><b>${esc(r.name)}</b> <small class="muted">${esc(r.pos || '')}</small></td><td class="num">${r.age}</td><td>${mtQ(r.q)} ${persBadge(r.pers, r.persTone)}</td><td>${mtInf(r.inf)}</td><td class="num">${r.det ?? '—'}</td><td class="num">${r.pro ?? '—'}</td><td class="num">${r.amb ?? '—'}</td><td class="num">${r.con ?? '—'}</td><td class="num">${r.lead ?? '—'}</td>${s.hasMinutes ? `<td class="num">${r.apps ?? '—'}</td><td class="num">${r.min ?? '—'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
  const mk = d.market.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th><th class="num">Usia</th><th>Klub</th><th>Kepribadian</th><th class="num">Pimpin</th><th class="num">CA</th><th class="num">Nilai</th><th class="num">Gaji</th></tr></thead><tbody>${d.market.map(r => `<tr class="click" data-id="${r.id}"><td><b>${esc(r.name)}</b> <small class="muted">${esc(r.pos || '')}</small></td><td class="num">${r.age}</td><td>${esc(r.club)}</td><td>${mtQ(r.q)} ${persBadge(r.pers, r.persTone)}</td><td class="num">${r.lead}</td><td class="num">${r.ca}</td><td class="num">${money(r.value)}</td><td class="num">${wage(r.wage)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Tidak ada mentor di pasar yang cocok dengan anggaran ini.</p>';
  return `<div class="grid g4 mt-kpi"><div class="card"><small>Calon mentor</small><b>${s.mentors}</b></div><div class="card"><small>Pemain muda tim utama</small><b>${s.mentees}</b></div><div class="card"><small>Kelompok disarankan</small><b>${d.groups.length}</b></div><div class="card ${s.toxic ? 'bad' : ''}"><small>Pengaruh buruk</small><b>${s.toxic}</b></div></div>
  <div class="mt-h" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><h2 class="mt-h" style="margin:0">Kelompok mentor yang disarankan</h2>${d.groups.length > 1 ? `<button class="btn primary sm" id="mtAll">▶ Pasang semua ke FM (${d.groups.length} kelompok)</button>` : ''}</div>${grp}<div id="mt_fm" style="margin-top:14px"></div>
  ${tox}<div class="grid g2">${pro}${spare}</div>${fine}
  <div class="grid g2 mt-mid"><div class="card"><h3>Peta skuad</h3>${mtMap(d.rows, o)}</div><div class="card"><h3>Cara membaca</h3><ul class="mt-help">
    <li><b>Kepribadian (1–20)</b> — gabungan Tekad, Profesionalisme, Ambisi, Tekanan, Temperamen & Sportivitas, dikurangi Kontroversi tinggi.</li>
    <li><b>Pengaruh</b> — seberapa didengar di ruang ganti: usia, status di skuad (urutan CA tim utama), reputasi, Kepemimpinan${s.hasMinutes ? ', menit bermain' : ''}.</li>
    <li><b>Mentor bagus</b> = kepribadian ≥ ${o.minMentorQ}, pengaruh ≥ ${Math.round(o.minMentorInf * 100)}%, usia ≥ ${o.minMentorAge}.</li>
    <li><b>Beracun</b> = kepribadian ≤ ${o.toxicQ} dengan pengaruh ≥ ${Math.round(o.toxicInf * 100)}% — jauhkan dari pemain muda.</li>
    <li><b>Dorongan</b> (+angka) = perkiraan selisih kepribadian × pengaruh mentor. ≥5 besar, ≥3 bagus, ≥1 kecil.</li>
    <li>Kelompok ${o.groupSize} orang (1 mentor + ${o.groupSize - 1} anak didik) agar pengaruh mentor tidak terbagi terlalu banyak.</li></ul></div></div>
  <div class="card"><h3>Semua pemain tim utama</h3>${tbl}</div>
  <div class="card"><h3>🔎 Cari mentor di klub lain${d.budget ? ` <small>nilai ≤ ${money(d.budget)}</small>` : ''}</h3><p class="muted" style="margin-top:0">Pemain senior (26–35) berkepribadian sangat baik (≥15) dan Kepemimpinan ≥12 — cocok dibeli/dipinjam sebagai mentor untuk skuad muda.</p>${mk}</div>`;
}

// ---------- Fasilitas klub (dibaca langsung dari memori FM, hanya baca) ----------
const FAC = [
  ['training', 'Fasilitas Latihan', '🏋️', 'Mempercepat perkembangan semua pemain senior & menahan penurunan pemain tua. Juga menarik pemain & staf.'],
  ['youth', 'Fasilitas Junior', '🏫', 'Menentukan kualitas (PA) pemain hasil youth intake & perkembangan pemain akademi.'],
  ['coaching', 'Pelatihan Akademi', '🧑‍🏫', 'Seberapa cepat pemain muda di akademi berkembang (dulu: Junior Coaching).'],
  ['recruit', 'Rekrutmen Pemuda', '🔭', 'Luas jaringan pencari bakat muda: makin tinggi, makin banyak & makin berbakat calon intake.'],
];
const facWord = (k, v) => {
  // Kata mengikuti layar Fasilitas FM27 versi Indonesia — dicocokkan: Liverpool (20 mutakhir, 16–17 Gemilang), Newcastle (16 luar biasa, 14 hebat, 13 Cukup, 17 Gemilang)
  if (k === 'coaching' || k === 'recruit') return v >= 20 ? 'Luar biasa' : v >= 16 ? 'Gemilang' : v >= 14 ? 'Bagus' : v >= 11 ? 'Cukup' : v >= 9 ? 'Rata-rata' : 'Dasar';
  return v >= 19 ? 'Mutakhir' : v >= 16 ? 'Luar biasa' : v >= 14 ? 'Hebat' : v >= 12 ? 'Bagus' : v >= 9 ? 'Cukup' : v >= 6 ? 'Dasar' : 'Minim';
};
const facTone = v => v >= 17 ? 'great' : v >= 14 ? 'good' : v >= 10 ? 'ok' : 'bad';
async function pFasilitas(page) {
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  const club = qs.get('club') || '';
  page.innerHTML = `<div class="page-head"><div><h1>Fasilitas</h1><p>Fasilitas latihan & akademi klub, dibandingkan dengan seluruh liga — dibaca langsung dari FM27</p></div>
    <div class="row-flex"><input id="fc_q" list="fc_l" placeholder="Lihat klub lain…" value="${esc(club)}" style="min-width:220px"><datalist id="fc_l"></datalist><button class="btn sm" id="fc_go">Tampilkan</button><button class="btn sm" id="fc_re" title="Baca ulang dari FM">↻</button></div></div>
  <div id="fc_res">${loading()}</div>`;
  const go = v => { location.hash = 'fasilitas' + (v ? '?club=' + encodeURIComponent(v) : ''); };
  $('#fc_go').onclick = () => go($('#fc_q').value.trim());
  $('#fc_q').onkeydown = e => { if (e.key === 'Enter') go(e.target.value.trim()); };
  const load = async force => {
    const box = $('#fc_res'); box.innerHTML = loading();
    try {
      const d = await api('/api/fasilitas?' + new URLSearchParams({ ...(club ? { club } : {}), ...(force ? { force: 1 } : {}) }));
      if (d.clubs && !$('#fc_l').children.length) $('#fc_l').innerHTML = d.clubs.map(c => `<option value="${esc(c)}">`).join('');
      if (d.error || !d.mine) { box.innerHTML = `<div class="card empty" style="padding:40px"><div style="font-size:34px">🏟️</div><b style="color:var(--ink)">${esc(d.error || 'Fasilitas klub ini belum terbaca dari FM27.')}</b><p class="muted">Pastikan FM27 terbuka dengan save dimuat. Ketik nama klub di atas untuk melihat klub lain.</p></div>`; if (!d.clubs) api('/api/fasilitas?club=Liverpool').then(x => x.clubs && ($('#fc_l').innerHTML = x.clubs.map(c => `<option value="${esc(c)}">`).join(''))).catch(() => { }); return; }
      box.innerHTML = facBody(d); bindFac(box, d);
    } catch (e) { failBox(box, e, () => load()); }
  };
  $('#fc_re').onclick = () => load(true);
  load();
}
function facBody(d) {
  const m = d.mine, rows = d.rows, n = rows.length;
  const avg = k => rows.reduce((t, r) => t + r[k], 0) / n;
  const rank = k => 1 + rows.filter(r => r[k] > m[k]).length;
  const best = k => rows.reduce((a, r) => (r[k] > a[k] ? r : a), rows[0]);
  const gaps = FAC.map(([k, nm]) => ({ k, nm, gap: m[k] - avg(k), v: m[k] })).sort((a, b) => a.gap - b.gap || a.v - b.v);
  const weak = gaps.filter(g => g.v < 20);
  const tip = { training: 'Minta dewan <b>meningkatkan fasilitas latihan</b> (Klub → Dewan → Permintaan → Fasilitas). Paling berdampak untuk tim senior.', youth: 'Minta dewan <b>meningkatkan fasilitas junior</b>. Berdampak ke kualitas youth intake berikutnya (butuh 1–2 musim).', coaching: 'Minta dewan <b>menambah dana pelatihan junior</b> (junior coaching). Biaya tahunan, efeknya ke perkembangan pemain akademi.', recruit: 'Minta dewan <b>memperluas rekrutmen pemuda</b>. Biaya tahunan, menaikkan jumlah & bakat calon intake.' };
  const total = r => r.training + r.youth + r.coaching + r.recruit;
  const sorted = [...rows].sort((a, b) => total(b) - total(a));
  const rk = 1 + sorted.findIndex(r => r.mine);
  return `<div class="fc-hero card"><div class="row-flex" style="gap:14px"><img class="fc-logo" src="/logo/${m.clubId || ''}" onerror="this.style.visibility='hidden'"><div><b style="font-size:20px">${esc(m.club)}</b><div class="muted">${esc(d.div || '')}${d.nation ? ' · ' + esc(d.nation) : ''}</div></div></div>
    <div class="fc-tot"><small>Peringkat fasilitas di liga</small><b>${rk}<span>/${n}</span></b></div></div>
  <div class="grid g4 fc-cards">${FAC.map(([k, nm, ico, why]) => `<div class="card fc-c"><div class="fc-h"><span>${ico}</span><b>${nm}</b></div>
    <div class="fc-v"><b>${m[k]}</b><span class="badge ${facTone(m[k])}">${facWord(k, m[k])}</span></div>
    <div class="fc-bar"><i style="width:${m[k] * 5}%"></i><em style="left:${avg(k) * 5}%" title="Rata-rata liga ${avg(k).toFixed(1)}"></em></div>
    <div class="fc-meta"><span>#${rank(k)} dari ${n}</span><span>rata-rata liga ${avg(k).toFixed(1)}</span></div>
    <p class="muted">${why}</p></div>`).join('')}</div>
  <div class="grid g2 fc-mid"><div class="card"><h3>📌 Prioritas permintaan ke dewan</h3>${weak.length ? weak.slice(0, 3).map((g, i) => `<div class="fc-tip"><b class="fc-n">${i + 1}</b><div><b>${g.nm}</b> <span class="badge ${g.gap < -1 ? 'bad' : g.gap < 0 ? 'warn' : 'ok'}">${g.gap >= 0 ? '+' : ''}${g.gap.toFixed(1)} vs liga</span><p class="muted" style="margin:4px 0 0">${tip[g.k]}</p></div></div>`).join('') : '<p class="muted">Semua fasilitas sudah maksimal (20). 🎉</p>'}
    <p class="muted" style="font-size:12px;margin:10px 0 0">💡 Dewan lebih mudah setuju bila klub sedang sukses & keuangan sehat. Permintaan yang sudah disetujui bisa langsung dirampungkan lewat <a href="#cheat">Pusat Cheat → Klub & Board</a> (mode Hybrid/Sandbox).</p></div>
    <div class="card"><h3>🏆 Terbaik di liga</h3>${FAC.map(([k, nm, ico]) => { const b = best(k), tie = rows.filter(r => r[k] === b[k]), meTop = m[k] === b[k], show = meTop ? m : b; return `<div class="fc-best"><span>${ico} ${nm}</span><b>${esc(show.club)}${tie.length > 1 ? ` <small class="muted">+${tie.length - 1} klub</small>` : ''}</b><span class="badge ${facTone(b[k])}">${b[k]}</span>${meTop ? '<small class="muted">✓ Anda teratas</small>' : `<small class="muted">Anda ${m[k]} (${m[k] - b[k]})</small>`}</div>`; }).join('')}</div></div>
  <div class="card"><h3>Semua klub ${esc(d.div || '')} <small>klik judul kolom untuk mengurutkan · klik klub untuk melihat fasilitasnya</small></h3><div class="tbl-wrap"><table class="tbl fc-tbl"><thead><tr><th data-fs="club">Klub</th>${FAC.map(([k, nm]) => `<th class="num" data-fs="${k}">${nm.replace('Fasilitas ', '')}</th>`).join('')}<th class="num sorted" data-fs="total">Total ↓</th></tr></thead><tbody>${facRows(sorted, total)}</tbody></table></div>
  <p class="muted" style="font-size:12px;margin:8px 0 0">Nilai 1–20 sesuai data FM27 (di FM tampil sebagai kata, mis. “Sangat baik”). Dibaca dari memori game tanpa mengubah apa pun.</p></div>`;
}
const facRows = (rows, total) => rows.map(r => `<tr class="click${r.mine ? ' fc-me' : ''}" data-fc="${esc(r.club)}"><td>${r.clubId ? `<img src="/logo/${r.clubId}" class="fc-sl" onerror="this.remove()">` : ''}<b>${esc(r.club)}</b></td>${FAC.map(([k]) => `<td class="num"><span class="fc-pill ${facTone(r[k])}">${r[k]}</span></td>`).join('')}<td class="num"><b>${total(r)}</b></td></tr>`).join('');
function bindFac(box, d) {
  const total = r => r.training + r.youth + r.coaching + r.recruit; let sk = 'total', dir = -1;
  const bind = () => box.querySelectorAll('tr[data-fc]').forEach(tr => tr.onclick = () => { location.hash = 'fasilitas?club=' + encodeURIComponent(tr.dataset.fc); });
  box.querySelectorAll('th[data-fs]').forEach(th => th.onclick = () => {
    const k = th.dataset.fs; dir = sk === k ? -dir : (k === 'club' ? 1 : -1); sk = k;
    const v = r => k === 'total' ? total(r) : r[k];
    const rows = [...d.rows].sort((a, b) => (k === 'club' ? a.club.localeCompare(b.club) : v(a) - v(b)) * dir);
    box.querySelector('.fc-tbl tbody').innerHTML = facRows(rows, total);
    box.querySelectorAll('th[data-fs]').forEach(x => { x.classList.toggle('sorted', x === th); x.textContent = x.textContent.replace(/ [↑↓]$/, '') + (x === th ? (dir > 0 ? ' ↑' : ' ↓') : ''); });
    bind();
  });
  bind();
}

// ---------- Scouting (gaya Genie Scout) ----------
const PRESETS = [['', 'Semua'], ['mau', '🤝 Mau Gabung'], ['wonderkid', '⭐ Wonderkid'], ['permata', '💎 Permata Tersembunyi'], ['murah', '💰 Murah Berkualitas'], ['gratis', '🆓 Kontrak Habis / Bebas'], ['siap', '🏆 Siap Pakai'], ['dijual', '🏷 Dijual / Dipinjamkan'], ['mental', '🧠 Mental Juara'], ['cepatpa', '🚀 Cepat ke PA'], ['semu', '⚠️ PA Menipu'], ['kaca', '🩹 Rawan Cedera']];
const POS = [['', 'Semua posisi'], ['GK', 'Kiper'], ['DC', 'Bek Tengah'], ['FB', 'Bek Sayap'], ['WB', 'Wing Back'], ['DM', 'Gel. Bertahan'], ['MC', 'Gel. Tengah'], ['WM', 'Gel. Sayap'], ['AMC', 'Gel. Serang'], ['W', 'Penyerang Sayap'], ['ST', 'Penyerang']];
async function pScout(page) {
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  const st = { preset: qs.get('preset') || '', pos: '', minAge: '', maxAge: '', minCa: '', minPa: '', maxValue: '', maxWage: '', nat: '', div: '', q: '', excludeMine: '1', sort: '', dir: 'desc', offset: 0 };
  page.innerHTML = `<div class="page-head"><div><h1>Scouting Database</h1><p>Seluruh pemain di save Anda — atribut asli, CA/PA & atribut tersembunyi terbuka</p></div></div>
  <div class="chips" id="pre" style="margin-bottom:14px">${PRESETS.map(([k, v]) => `<button class="chip ${k === st.preset ? 'on' : ''}" data-p="${k}">${v}</button>`).join('')}</div>
  <div class="card" style="margin-bottom:16px"><div class="filters">
    <div class="field"><label>Nama / klub</label><input id="f_q" placeholder="Ketik…"></div>
    <div class="field"><label>Posisi</label><select id="f_pos">${POS.map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    <div class="field"><label>Usia min</label><input id="f_minAge" type="number"></div>
    <div class="field"><label>Usia maks</label><input id="f_maxAge" type="number"></div>
    <div class="field"><label>CA min</label><input id="f_minCa" type="number"></div>
    <div class="field"><label>PA min</label><input id="f_minPa" type="number"></div>
    <div class="field"><label>Nilai maks (${cur()})</label><input id="f_maxValue" type="number" placeholder="mis. 5000000"></div>
    <div class="field"><label>Gaji maks/mg</label><input id="f_maxWage" type="number"></div>
    <div class="field"><label>Negara</label><input id="f_nat"></div>
    <div class="field"><label>Liga</label><input id="f_div"></div>
    <div class="field"><label title="Perkiraan dari reputasi klub & pemain, ambisi, loyalitas, kontrak, status jual, usia">Mau bergabung?</label><select id="f_minJoin"><option value="">Semua</option><option value="50">Mungkin ke atas</option><option value="70">Sangat mungkin</option></select></div>
    <div class="field"><label>&nbsp;</label><label style="text-transform:none;font-size:13px;color:var(--ink-2);display:flex;gap:6px;align-items:center"><input type="checkbox" id="f_ex" checked> Sembunyikan skuad saya</label></div>
  </div><p class="muted" style="margin:8px 0 0;font-size:12px">🤝 <b>Mau bergabung?</b> = perkiraan apakah pemain mau pindah ke klub Anda (reputasi klub asal vs klub Anda, reputasi pemain, ambisi, loyalitas, sisa kontrak, status dijual, usia). Arahkan kursor ke label untuk alasannya. Keputusan akhir tetap di FM.</p></div>
  <div class="card"><h3><span id="cnt">…</span><span class="row-flex"><button class="btn sm" id="prev">← Sebelumnya</button><button class="btn sm" id="next">Berikutnya →</button></span></h3><div id="res">${loading()}</div></div>`;
  let timer;
  const run = async () => { try { await run0(); } catch (e) { $('#cnt').textContent = '—'; failBox($('#res'), e, () => { $('#res').innerHTML = loading(); run(); }); } };
  const run0 = async () => {
    const p = new URLSearchParams(Object.entries(st).filter(([, v]) => v !== '' && v != null));
    const d = await apiT('/api/search?limit=60&' + p);
    $('#cnt').innerHTML = `${d.total.toLocaleString('id')} pemain <small>menampilkan ${d.total ? st.offset + 1 : 0}–${Math.min(st.offset + 60, d.total)}</small>`;
    $('#res').innerHTML = playerTable(d.rows, { cols: ['name', 'pos', 'age', 'capa', 'peak', 'rating', 'join', 'value', 'wage', 'exp'], sort: st.sort || 'rating', dir: st.dir });
    $('#res').querySelectorAll('th[data-sort]').forEach(th => th.onclick = () => { const s = th.dataset.sort; if (!s) return; st.dir = st.sort === s && st.dir === 'desc' ? 'asc' : 'desc'; st.sort = s; st.offset = 0; run(); });
    $('#prev').disabled = st.offset === 0; $('#next').disabled = st.offset + 60 >= d.total;
  };
  const deb = () => { clearTimeout(timer); timer = setTimeout(() => { st.offset = 0; run(); }, 280); };
  ['q', 'pos', 'minAge', 'maxAge', 'minCa', 'minPa', 'maxValue', 'maxWage', 'nat', 'div', 'minJoin'].forEach(k => { const el = $('#f_' + k); el.oninput = () => { st[k] = el.value; deb(); }; });
  $('#f_ex').onchange = e => { st.excludeMine = e.target.checked ? '1' : ''; deb(); };
  page.querySelectorAll('#pre .chip').forEach(b => b.onclick = () => { st.preset = b.dataset.p; st.sort = ''; page.querySelectorAll('#pre .chip').forEach(x => x.classList.toggle('on', x === b)); deb(); });
  $('#prev').onclick = () => { st.offset = Math.max(0, st.offset - 60); run(); };
  $('#next').onclick = () => { st.offset += 60; run(); };
  run();
}

// ---------- Pencari Peran ----------
async function pPeran(page) {
  const roles = await api('/api/roles');
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  let roleId = qs.get('role') || (qs.get('pos') ? (roles.find(r => r.pos === qs.get('pos')) || roles[0]).id : 'af');
  const groups = {}; roles.forEach(r => (groups[r.pos] = groups[r.pos] || []).push(r));
  const PL = Object.fromEntries(POS);
  let posSel = (roles.find(r => r.id === roleId) || roles[0]).pos;
  page.innerHTML = `<div class="page-head"><div><h1>Pencari Peran</h1><p>Pemain paling cocok untuk peran taktik tertentu · atribut kunci ×3, penting ×1,5</p></div></div>
  <div class="card rf">
    <div class="rf-row"><span class="rf-k">Posisi</span><div class="chips" id="rfPos">${Object.keys(groups).map(g => `<button class="chip" data-pos="${g}">${esc(PL[g] || g)}</button>`).join('')}</div></div>
    <div class="rf-row"><span class="rf-k">Peran</span><div class="chips" id="rfRole"></div></div>
    <div class="rf-row rf-f"><span class="rf-k">Filter</span>
      <label class="rf-in">Usia ≤ <input id="r_age" type="number" placeholder="semua"></label>
      <label class="rf-in">Nilai ≤ ${cur()} <input id="r_val" type="number" placeholder="semua"></label>
      <label class="rf-chk"><input type="checkbox" id="r_mine"> Termasuk skuad saya</label></div>
    <div id="rinfo" class="rf-info"></div>
  </div>
  <div class="card" style="margin-top:16px"><div id="rres">${loading()}</div></div>`;
  const drawRoles = () => {
    page.querySelectorAll('[data-pos]').forEach(b => b.classList.toggle('on', b.dataset.pos === posSel));
    $('#rfRole').innerHTML = groups[posSel].map(r => `<button class="chip ${r.id === roleId ? 'on' : ''}" data-role="${r.id}" title="${esc(r.en)}">${esc(r.name)}</button>`).join('');
    $('#rfRole').querySelectorAll('[data-role]').forEach(el => el.onclick = () => { roleId = el.dataset.role; drawRoles(); run(); });
  };
  page.querySelectorAll('[data-pos]').forEach(b => b.onclick = () => { posSel = b.dataset.pos; roleId = groups[posSel][0].id; drawRoles(); run(); });
  const run = async () => {
    const r = roles.find(x => x.id === roleId);
    $('#rinfo').innerHTML = `<div class="row-flex"><b class="rf-name">${esc(r.name)}</b><span class="muted">${esc(r.en)}</span></div><div class="row-flex" style="margin-top:8px"><span class="muted">Kunci:</span>${r.key.map(k => `<span class="badge good">${esc(k)}</span>`).join('')}</div><div class="row-flex" style="margin-top:8px"><span class="muted">Penting:</span>${r.imp.map(k => `<span class="badge">${esc(k)}</span>`).join('')}</div>`;
    const p = new URLSearchParams({ role: roleId, maxAge: $('#r_age').value || 99, includeMine: $('#r_mine').checked ? '1' : '0' }); if ($('#r_val').value) p.set('maxValue', $('#r_val').value);
    const d = await api('/api/role-search?' + p);
    $('#rres').innerHTML = playerTable(d.rows, { cols: ['name', 'role', 'pos', 'age', 'capa', 'value', 'wage', 'exp'] });
  };
  drawRoles();
  let t; ['#r_age', '#r_val'].forEach(s => $(s).oninput = () => { clearTimeout(t); t = setTimeout(run, 300); }); $('#r_mine').onchange = run;
  run();
}

// ---------- Daftar pantau ----------
async function loadShort() { const l = await api('/api/shortlist'); SHORT = new Set(l.map(x => x.id)); return l; }
// ---------- Target Transfer ⭐ + sesi "Minta DoF menawar" ----------
let TARGETS = new Set();
async function loadTargets() { const l = await api('/api/targets'); TARGETS = new Set(l.map(x => x.id)); return l; }
const ST_LBL = { baru: ['Belum ditawar', 'ok'], ditawar: ['DoF menawar', 'warn'], selesai: ['Selesai', 'good'], gagal: ['Gagal', 'bad'] };
async function pTarget(page) {
  const l = await loadTargets();
  const open = l.filter(x => x.p && x.status !== 'selesai');
  page.innerHTML = `<div class="page-head"><div><h1>Target Transfer</h1><p>${l.length} target · ${open.filter(x => x.status === 'baru').length} belum ditawar · urut prioritas</p></div>
    <div class="row-flex">${open.length ? `<button class="btn" id="relAll" title="Klub wajib menerima tawaran ≥ nilai ini (atur nilainya di Pusat Cheat → Klub Menerima Tawaran)">🤝 Klausul rilis ${money(relFeeGet())} ke semua target</button><button class="btn primary" id="dofGo">${ic('play', 16)} Mulai sesi “Minta DoF menawar”</button>` : ''}</div></div>
  <div class="tip">💡 <span>Tambahkan pemain lewat tombol <b>⭐ Target</b> di profil pemain. Sesi DoF membuka profil setiap target langsung di FM27 satu per satu — Anda cukup menekan <b>Transfer → Minta Direktur Sepak Bola menawar</b> di game, lalu klik <b>Berikutnya</b> di sini.</span></div>
  <div id="dofPanel"></div>
  <div class="card">${l.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th><th>Prioritas</th><th class="num">Usia</th><th>CA / PA</th><th class="num">Nilai</th><th class="num">Harga minta</th><th class="num">Saran tawaran</th><th class="num">Saran gaji</th><th>Status</th><th></th></tr></thead><tbody>
    ${l.map(x => !x.p ? '' : `<tr class="click" data-id="${x.id}"><td><div class="pname">${ava(x.p.name, 0, x.id)}<div><b>${esc(x.p.name)}</b><small>${logo(x.p.clubId)}${esc(x.p.club)} · ${esc(x.p.pos)}</small></div>${fmBtn(x.id, 'P', x.p.name)}</div></td>
      <td><span class="prio" data-prio="${x.id}" title="Klik untuk ubah prioritas">${'★'.repeat(x.prio)}<span class="star-off">${'★'.repeat(3 - x.prio)}</span></span></td>
      <td class="num">${x.p.age}</td><td>${capa(x.p.ca, x.p.pa)}</td><td class="num">${money(x.p.value)}</td><td class="num">${x.askingPrice ? money(x.askingPrice) : '—'}</td>
      <td class="num"><b>${money(x.bid)}</b></td><td class="num">${wage(x.wageOffer)}</td>
      <td><span class="badge ${ST_LBL[x.status]?.[1] || 'ok'}">${ST_LBL[x.status]?.[0] || x.status}</span>${x.notForSale ? ' <span class="badge bad">Tidak dijual</span>' : ''}${x.own ? ' <span class="badge good">Sudah di klub</span>' : ''}</td>
      <td><button class="btn sm ghost" data-rm="${x.id}" title="Hapus dari target">${ic('x', 14)}</button></td></tr>`).join('')}</tbody></table></div>`
    : `<div class="empty"><h2>Belum ada target</h2><p>Buka profil pemain incaran, lalu klik <b>⭐ Target</b>.</p><a class="btn primary" href="#scout">${ic('scout', 16)} Cari pemain</a></div>`}</div>`;
  page.querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = e => { if (e.target.closest('[data-rm],[data-prio],[data-fm]')) return; openPlayer(Number(tr.dataset.id)); });
  page.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { await post('/api/targets', { action: 'remove', id: Number(b.dataset.rm) }); toast('Dihapus dari target'); route(); });
  page.querySelectorAll('[data-prio]').forEach(b => b.onclick = async () => { const x = l.find(y => y.id === Number(b.dataset.prio)); await post('/api/targets', { action: 'update', id: x.id, prio: x.prio % 3 + 1 }); route(); });
  const ra = $('#relAll'); if (ra) ra.onclick = async () => { const ids = open.map(x => x.id); let ok = 0, skip = 0; if (!(await ask({ icon: '🤝', title: `Pasang klausul rilis ${money(relFeeGet())}?`, body: `Untuk <b>${ids.length} target</b>. Hanya pemain yang kontraknya sudah punya klausul rilis yang bisa diubah. Bisa dibatalkan di Riwayat Pusat Cheat.`, ok: 'Ya, pasang' }))) return; for (const id of ids) { try { const r = await post('/api/cheat/run', { action: 'cond', scope: { kind: 'P', type: 'person', value: id }, params: { op: 'rilisMurah', value: relFeeGet() } }); if (r.players) ok++; else skip++; } catch { skip++; } } toast(`✓ ${ok} target kini wajib dilepas klubnya di ${money(relFeeGet())} · ${skip} tanpa klausul rilis`, ok ? 'ok' : 'info'); };
  const go = $('#dofGo'); if (go) go.onclick = () => dofSession(open.filter(x => x.status === 'baru').length ? open.filter(x => x.status === 'baru') : open);
}
const relFeeGet = () => { try { const v = Number(localStorage.getItem('relFee')); return v >= 1 ? v : 1000000; } catch { return 1000000; } };
const relFeeSet = v => { try { localStorage.setItem('relFee', String(v)); } catch { } };
function dofSession(queue) {
  let i = 0; const panel = $('#dofPanel');
  const step = async () => {
    if (i >= queue.length) { panel.innerHTML = `<div class="card dof done"><h3>✅ Sesi selesai</h3><p class="muted" style="margin:0">Semua target sudah dibuka. Pantau hasilnya di FM27 (kotak masuk → negosiasi transfer).</p></div>`; return; }
    const x = queue[i];
    panel.innerHTML = `<div class="card dof"><div class="dof-top"><span class="dof-n">${i + 1}<small>/${queue.length}</small></span>${ava(x.p.name, 56, x.id)}<div class="grow"><h3 style="margin:0">${esc(x.p.name)}</h3><div class="muted">${esc(x.p.club)} · ${esc(x.p.pos)} · ${x.p.age} th</div></div>
      <div class="dof-money"><small>Saran tawaran</small><b>${money(x.bid)}</b><small>gaji ${wage(x.wageOffer)}</small></div></div>
      <ol class="dof-steps"><li>Profil sudah dibuka di FM27 (atau klik <b>Buka lagi</b>).</li><li>Di FM: <b>Transfer</b> → <b>Minta Direktur Sepak Bola menawar</b>${x.askingPrice ? ` — harga minta klub ±${money(x.askingPrice)}` : ''}.</li><li>Kembali ke sini, klik <b>Sudah ditawar → berikutnya</b>.</li></ol>
      <div class="row-flex"><button class="btn primary" id="dofDone">${ic('play', 15)} Sudah ditawar → berikutnya</button><button class="btn" id="dofOpen">Buka lagi di FM27</button><button class="btn" id="dofSkip">Lewati</button><button class="btn ghost" id="dofStop">Selesai sesi</button></div></div>`;
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    openInFM(x.p.name, x.id, 'P');
    $('#dofOpen').onclick = () => openInFM(x.p.name, x.id, 'P');
    $('#dofDone').onclick = async () => { await post('/api/targets', { action: 'update', id: x.id, status: 'ditawar' }); i++; step(); };
    $('#dofSkip').onclick = () => { i++; step(); };
    $('#dofStop').onclick = () => route();
  };
  step();
}

// Kartu per posisi (dipakai Skuad → "Per posisi" dan Tawaran Saya): kebutuhan, skuad inti/pelapis, dan tawaran berjalan.
function posCards(d, o = {}) {
  const tone = { good: 'good', warn: 'warn', info: 'info', bad: 'bad', muted: '' };
  const row = (inner, id) => `<div class="tw-row" data-id="${id}" style="display:flex;gap:10px;align-items:center;padding:7px 0;border-top:1px solid rgba(255,255,255,.06);cursor:pointer">${inner}</div>`;
  const cap = t => `<div class="muted" style="font-size:11px;letter-spacing:.06em;text-transform:uppercase;margin:10px 0 2px">${t}</div>`;
  return `<div class="grid g2">${d.positions.map(p => {
    const list = p.players.filter(r => !(o.hideTarget && r.status === 'target'));
    const offers = o.offers ? list : list.filter(r => r.status !== 'gabung' && r.status !== 'lain' && r.status !== 'target');
    return `<div class="card"><h3 style="display:flex;justify-content:space-between;gap:8px;align-items:baseline">${esc(p.label)} <small class="muted">skuad ${p.squad}/${p.depth}${p.squad ? ` · terbaik ${p.squadBest}` : ''}</small></h3>
      <div class="row-flex" style="gap:6px;margin:-4px 0 6px"><span class="badge ${tone[p.needTone] || ''}">${esc(p.needLabel)}</span>${p.joined ? `<span class="badge good">✅ ${p.joined} rekrutan baru</span>` : ''}${p.proses ? `<span class="badge warn">⏳ ${p.proses} ditawar</span>` : ''}${p.need !== 'aman' && !p.proses ? `<span class="badge bad">Belum ada tawaran</span>` : ''}</div>
      ${cap('Skuad saat ini')}
      ${p.squadPlayers.length ? p.squadPlayers.map(s => row(`<span class="badge ${s.role === 'Inti' ? 'good' : ''}" style="min-width:58px;text-align:center">${s.role}</span><div style="flex:1;min-width:0"><b>${esc(s.name)}</b>${p.players.some(r => r.id === s.id && r.status === 'gabung') ? ' <span class="badge good" style="font-size:10px">BARU</span>' : ''}<div class="muted" style="font-size:12px">${s.age} th · rating ${s.rating}</div></div><span class="n" style="white-space:nowrap">${s.ca}/${s.pa}</span>`, s.id)).join('') : `<p class="bad" style="margin:4px 0;font-size:13px">Tidak ada pemain di posisi ini</p>`}
      ${offers.length ? cap(o.offers ? 'Tawaran' : 'Sedang ditawar') + offers.map(r => row(`<div style="flex:1;min-width:0"><b>${esc(r.name)}</b><div class="muted" style="font-size:12px">${r.age} th · ${esc(r.pos || '')} · ${esc(r.status === 'gabung' ? 'dari ' + (r.club0 || 'agen bebas') : r.club)} · ${r.ca}/${r.pa}</div></div><span class="badge ${tone[r.tone] || ''}" style="white-space:normal;text-align:right;max-width:46%">${esc(r.statusLabel)}</span>${o.offers ? `<button class="btn sm ghost" data-twrm="${r.id}" title="Hapus dari daftar">${ic('x', 14)}</button>` : ''}`, r.id)).join('') : ''}</div>`;
  }).join('')}</div>`;
}
function bindPosCards(root) { root.querySelectorAll('.tw-row[data-id]').forEach(tr => tr.onclick = e => { if (e.target.closest('[data-twrm]')) return; openPlayer(Number(tr.dataset.id)); }); }

// Tawaran Saya — semua pemain yang Anda tawar / dekati / negosiasikan di FM, dikelompokkan per posisi.
// ---------- Laporan Pemandu Bakat: pilih semua → tugaskan DoF/manajemen menegosiasikan transfer ----------
// ---------- Skuad Bayangan (ala Teknik Oda, plus filter profil/anggaran/wonderkid/usia/mau gabung) ----------
async function pBayangan(page) {
  const sv = k => { try { return localStorage.getItem('sb_' + k); } catch { return null; } };
  const st = { mode: sv('mode') || 'seimbang', budget: sv('budget') !== '0', wonder: sv('wonder') === '1', maxAge: sv('maxAge') || '', minJoin: sv('minJoin') || '', n: sv('n') || '3' };
  const save = () => { try { for (const k in st) localStorage.setItem('sb_' + k, typeof st[k] === 'boolean' ? (st[k] ? '1' : '0') : st[k]); } catch { } };
  const MODES = [['seimbang', '⚖️ Seimbang'], ['siap', '🏆 Siap pakai'], ['masa', '🌱 Masa depan']];
  page.innerHTML = '<div class="page-head"><div><h1>Skuad Bayangan</h1><p>Pilihan utama klub & target terbaik per posisi. Target dinilai dari rating posisi sekarang dan puncak realistis tanpa cheat.</p></div></div>'
    + '<div class="card" style="margin-bottom:14px"><div class="chips" id="sbMode" style="margin-bottom:10px">' + MODES.map(([k, v]) => '<button class="chip ' + (k === st.mode ? 'on' : '') + '" data-m="' + k + '">' + v + '</button>').join('') + '</div>'
    + '<div class="row-flex" style="gap:14px;flex-wrap:wrap;align-items:center">'
    + '<label class="chk"><input type="checkbox" id="sbBud" ' + (st.budget ? 'checked' : '') + '> Sesuai anggaran klub</label>'
    + '<label class="chk"><input type="checkbox" id="sbWon" ' + (st.wonder ? 'checked' : '') + '> Wonderkid saja (≤21, PA ≥150)</label>'
    + '<label>Usia maks <input class="inp" id="sbAge" type="number" style="width:70px" value="' + esc(st.maxAge) + '" placeholder="—"></label>'
    + '<label>Mau gabung ≥ <select id="sbJoin"><option value="">semua</option>' + [40, 50, 60, 70].map(v => '<option ' + (String(v) === st.minJoin ? 'selected' : '') + '>' + v + '</option>').join('') + '</select></label>'
    + '<label>Target per posisi <select id="sbN">' + [3, 4, 6].map(v => '<option ' + (String(v) === st.n ? 'selected' : '') + '>' + v + '</option>').join('') + '</select></label>'
    + '<span class="muted" id="sbBudTxt"></span></div></div>'
    + '<div id="sbGrid" class="sb-grid">' + loading() + '</div>';
  const grid = $('#sbGrid');
  const row = (x, main) => '<div class="sb-row' + (main ? ' sb-main' : '') + '" data-id="' + x.id + '">' + ava(x.name, 34, x.id)
    + '<div class="sb-info"><b>' + esc(x.name) + '</b>' + (main ? ' <span class="badge ok">PILIHAN UTAMA</span>' : '')
    + '<small>' + x.age + ' th · ' + (main ? 'CA ' + x.ca + ' · PA ' + x.pa : esc(x.club) + ' · CA ' + x.ca + ' → puncak ' + x.peak + ' · ' + (x.free ? '<b>bebas/kontrak habis</b>' : money(x.price))) + '</small>' + capa(x.ca, x.pa) + '</div>'
    + (main ? '<span class="score ' + sCls(x.rating) + '" title="Rating posisi">' + x.rating + '</span>'
      : '<div class="sb-side"><span class="score ' + sCls(x.rating) + '" title="Rating posisi">' + x.rating + '</span><small class="' + (x.gain > 0 ? 'good' : 'muted') + '" title="Selisih dengan pilihan utama">' + (x.gain > 0 ? '+' + x.gain : x.gain) + '</small><span class="badge ' + (x.join >= 70 ? 'good' : x.join >= 50 ? 'ok' : 'warn') + '" title="Perkiraan mau gabung">' + x.join + '</span><button class="btn sm" data-add="' + x.id + '" title="Tambah ke Target Transfer">⭐</button></div>')
    + '</div>';
  const run = async () => {
    save(); grid.innerHTML = loading('Menyusun skuad bayangan…');
    const q = new URLSearchParams({ mode: st.mode, budget: st.budget ? '1' : '0', wonder: st.wonder ? '1' : '0', maxAge: st.maxAge, minJoin: st.minJoin, n: st.n });
    let d; try { d = await apiT('/api/bayangan?' + q, 60000); } catch (e) { return failBox(grid, e, run); }
    const b = d.budget || {};
    $('#sbBudTxt').textContent = b.transfer != null ? 'Anggaran transfer ' + money(b.transfer) + ' · ruang gaji ' + (b.wageRoom != null ? (b.wageRoom < 0 ? '−' + money(-b.wageRoom) : money(b.wageRoom)) + '/mg' : '?') : 'Anggaran belum terbaca dari FM (FM harus berjalan)';
    grid.innerHTML = d.slots.map(s => '<div class="card sb-card"><div class="sb-h"><h3>' + esc(s.label) + '</h3><small class="muted">kita punya ' + s.count + '</small></div>'
      + (s.best ? row(s.best, true) : '<p class="muted">Belum ada pemain natural di posisi ini</p>')
      + '<div class="sb-lbl">TARGET</div>' + (s.targets.length ? s.targets.map(t => row(t)).join('') : '<p class="muted" style="font-size:12.5px">Tidak ada target yang lebih baik dengan filter ini. Coba matikan "Sesuai anggaran" atau ganti profil.</p>') + '</div>').join('');
    grid.querySelectorAll('.sb-row').forEach(el => el.onclick = e => { if (e.target.closest('[data-add]')) return; openPlayer(Number(el.dataset.id)); });
    grid.querySelectorAll('[data-add]').forEach(b2 => b2.onclick = async () => { try { await post('/api/targets', { action: 'add', id: Number(b2.dataset.add), note: 'dari Skuad Bayangan' }); toast('⭐ Ditambahkan ke Target Transfer', 'ok'); b2.disabled = true; } catch (e) { toast('Gagal: ' + e.message); } });
  };
  page.querySelectorAll('#sbMode [data-m]').forEach(b => b.onclick = () => { st.mode = b.dataset.m; page.querySelectorAll('#sbMode .chip').forEach(x => x.classList.toggle('on', x === b)); run(); });
  $('#sbBud').onchange = e => { st.budget = e.target.checked; run(); };
  $('#sbWon').onchange = e => { st.wonder = e.target.checked; run(); };
  $('#sbAge').onchange = e => { st.maxAge = e.target.value; run(); };
  $('#sbJoin').onchange = e => { st.minJoin = e.target.value; run(); };
  $('#sbN').onchange = e => { st.n = e.target.value; run(); };
  run();
}
async function pPandu(page) {
  const d = await api('/api/pandu'); const sel = new Set(); let pos = '', sort = 'ca';
  const rowsOf = () => d.rows.filter(r => !pos || String(r.pos).split(', ').includes(pos)).sort((a, b) => sort === 'join' ? (b.join || 0) - (a.join || 0) : sort === 'value' ? (a.value || 0) - (b.value || 0) : (b[sort] || 0) - (a[sort] || 0));
  const draw = () => {
    const rows = rowsOf(), able = rows.filter(r => r.can), n = sel.size;
    page.innerHTML = `<div class="page-head"><div><h1>Laporan Pemandu Bakat</h1><p>${d.focus ? 'Fokus: ' + esc(d.focus) + ' · ' : ''}${d.rows.length} dari ${d.total} rekomendasi terbaca · bursa ${d.windowOpen ? 'buka' : 'tutup' + (d.windowDays ? ' (' + d.windowDays + ' hari lagi)' : '')}</p></div></div>
    <div class="card" style="position:sticky;top:0;z-index:20;margin-bottom:12px"><div class="row-flex" style="gap:10px;flex-wrap:wrap;align-items:center">
      <label class="chk"><input type="checkbox" id="pdAll"${able.length && able.every(r => sel.has(r.id)) ? ' checked' : ''}> <b>Pilih semua (${able.length})</b></label>
      <select class="inp" id="pdPos"><option value="">Semua posisi</option>${[...new Set(d.rows.flatMap(r => String(r.pos).split(', ')))].sort().map(x => `<option${x === pos ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <select class="inp" id="pdSort">${[['ca', 'CA tertinggi'], ['pa', 'PA tertinggi'], ['join', 'Paling mungkin gabung'], ['value', 'Termurah']].map(([k, t]) => `<option value="${k}"${k === sort ? ' selected' : ''}>${t}</option>`).join('')}</select>
      <span style="flex:1"></span><button class="btn" id="pdTgt"${n ? '' : ' disabled'}>⭐ Tambah ke Target</button><button class="btn primary" id="pdDof"${n ? '' : ' disabled'}>🤝 Tugaskan DoF negosiasi transfer (${n})</button></div></div>
    ${rows.length ? `<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Pemain</th><th>Posisi</th><th class="num">Usia</th><th>CA / PA</th><th class="num">Nilai</th><th>Peluang gabung</th><th>DoF</th></tr></thead><tbody>${rows.map(r => `<tr class="click" data-id="${r.id}"><td><input type="checkbox" data-c="${r.id}"${sel.has(r.id) ? ' checked' : ''}${r.can ? '' : ' disabled title="Regen: nomor internal tidak diketahui"'}></td><td><div class="pname">${ava(r.name, 0, r.id)}<div><b>${esc(r.name)}</b><small>${esc(r.club)}</small></div></div></td><td><span class="badge pos">${esc(r.pos)}</span></td><td class="num">${r.age}</td><td>${capa(r.ca, r.pa)}</td><td class="num">${money(r.value)}</td><td title="${esc(r.joinWhy || '')}">${r.join != null ? Math.round(r.join) + '%' : '—'}</td><td>${r.dof ? `<span class="badge good" title="Dikirim ke FM">ditugaskan</span>` : ''}</td></tr>`).join('')}</tbody></table></div></div>` : '<div class="empty"><h2>Belum ada rekomendasi</h2><p>Buka Teknik Oda dengan save ini dimuat; rekomendasi pemandu bakat akan muncul di sini.</p></div>'}`;
    $('#pdAll').onchange = e => { able.forEach(r => e.target.checked ? sel.add(r.id) : sel.delete(r.id)); draw(); };
    $('#pdPos').onchange = e => { pos = e.target.value; draw(); }; $('#pdSort').onchange = e => { sort = e.target.value; draw(); };
    page.querySelectorAll('[data-c]').forEach(c => { c.onclick = e => e.stopPropagation(); c.onchange = () => { const i = Number(c.dataset.c); c.checked ? sel.add(i) : sel.delete(i); draw(); }; });
    page.querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = () => openPlayer(Number(tr.dataset.id)));
    $('#pdTgt').onclick = async () => { let k = 0; for (const i of sel) { try { await post('/api/targets', { action: 'add', id: i }); k++; } catch { } } await loadTargets().catch(() => {}); toast(`⭐ ${k} pemain masuk Target Transfer`, 'ok'); };
    $('#pdDof').onclick = async () => {
      if (!(await ask({ icon: '🤝', title: `Tugaskan DoF mengejar ${sel.size} pemain?`, ok: 'Tugaskan', body: '<p>Pemain dimasukkan ke <b>Target Transfer Direktur Olahraga</b> di FM (transfer permanen). DoF/manajemen lalu menegosiasikan sesuai tanggung jawab transfer dan anggaran Anda.</p><p class="muted">FM harus terbuka dengan save dimuat dan tidak sedang memproses hari. Bisa dihapus di FM: Rekrutmen → Target Transfer.</p>' }))) return;
      try { const r = await post('/api/dof', { ids: [...sel] }); if (!r.ok) toast('Gagal: ' + (r.error || 'FM menolak')); else { toast(`🤝 ${r.sent} pemain ditugaskan ke DoF${r.failed ? ' · ' + r.failed + ' gagal' : ''}${r.skipped && r.skipped.length ? ' · ' + r.skipped.length + ' dilewati' : ''}`, 'ok'); sel.clear(); Object.assign(d, await api('/api/pandu')); draw(); } } catch (e) { toast('Gagal: ' + e.message); }
    };
  };
  draw();
}
async function pTawaran(page) {
  let hideTarget = (() => { try { return localStorage.getItem('twHide') !== '0'; } catch { return true; } })();
  const draw = d => {
    const tone = { good: 'good', warn: 'warn', info: 'info', bad: 'bad', muted: '' };
    const pos = d.positions;
    const need = pos.filter(p => !p.joined && !p.proses);
    page.innerHTML = `<div class="page-head"><div><h1>Tawaran Saya</h1><p>${esc(d.club)} · ${d.total} pemain ditawar/didekati · data per ${esc(fmtDate(d.gameDate))}</p></div>
      <div class="row-flex"><label class="muted" style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="twHide" ${hideTarget ? 'checked' : ''}> Sembunyikan yang hanya diincar</label><button class="btn" id="twRef">${ic('refresh', 16)} Muat ulang</button></div></div>
    <div class="row-flex" style="gap:8px;margin-bottom:12px">
      <span class="badge good">✅ Sudah bergabung: ${d.joined}</span><span class="badge warn">⏳ Masih proses: ${d.proses}</span>${d.gagal ? `<span class="badge bad">❌ Pindah ke klub lain: ${d.gagal}</span>` : ''}
      ${need.length ? `<span class="badge">Posisi tanpa tawaran: ${need.map(p => esc(p.label)).join(', ')}</span>` : ''}</div>
    ${d.butuh && d.butuh.length ? `<div class="card" style="margin-bottom:12px"><h3 style="margin-bottom:8px">🧩 Posisi yang masih butuh pemain <small class="muted">rata-rata rating 11 terbaik: ${d.xiAvg}</small></h3><div class="row-flex" style="gap:6px">${d.butuh.map(b => `<span class="badge ${b.need === 'pelapis' ? 'warn' : 'bad'}">${esc(b.label)} · ${b.need === 'kosong' ? 'kosong' : b.need === 'kualitas' ? 'butuh inti' : 'butuh pelapis'}${b.proses ? ` · ⏳ ${b.proses} ditawar` : ' · belum ditawar'}</span>`).join('')}</div></div>` : ''}
    <div class="tip">💡 <span>Dicatat otomatis dari aksi Anda di FM (buat tawaran, pendekatan bebas transfer, negosiasi kontrak) lewat plugin Jembatan, mulai dari save yang terakhir dimuat. Status <b>Sudah bergabung</b> mengikuti klub pemain di data Teknik Oda — bisa tertinggal beberapa menit setelah transfer resmi.</span></div>
    ${posCards(d, { offers: true, hideTarget })}`;
    bindPosCards(page);
    page.querySelectorAll('[data-twrm]').forEach(b => b.onclick = async () => draw(await post('/api/tawaran', { remove: Number(b.dataset.twrm) })));
    $('#twRef').onclick = async () => draw(await api('/api/tawaran'));
    $('#twHide').onchange = e => { hideTarget = e.target.checked; try { localStorage.setItem('twHide', hideTarget ? '1' : '0'); } catch { } draw(d); };
  };
  draw(await api('/api/tawaran'));
}
async function pPantau(page) {
  const l = await loadShort();
  const tags = ['Pantau', 'Target Utama', 'Alternatif', 'Pinjam', 'Bebas Transfer'];
  page.innerHTML = `<div class="page-head"><div><h1>Daftar Pantau</h1><p>${l.length} pemain · tersimpan permanen di komputer Anda</p></div><div class="row-flex">${l.length >= 2 ? `<button class="btn" onclick="COMPARE=${JSON.stringify(l.slice(0, 3).map(x => x.id))};location.hash='banding'">${ic('cmp', 16)} Bandingkan 3 teratas</button>` : ''}</div></div>
  ${l.length ? `<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th><th>Label</th><th>CA / PA</th><th>Nilai</th><th>Kontrak</th><th>Catatan</th><th></th></tr></thead><tbody>${l.map(x => x.p ? `<tr><td class="click" data-id="${x.id}" style="cursor:pointer"><div class="pname">${ava(x.p.name, 0, x.id)}<div><b>${esc(x.p.name)}</b><small>${esc(x.p.pos)} · ${x.p.age} th · ${esc(x.p.club)}</small></div></div></td>
    <td><select data-tag="${x.id}" class="badge" style="border:0">${tags.map(t => `<option ${t === x.tag ? 'selected' : ''}>${t}</option>`).join('')}</select></td><td>${capa(x.p.ca, x.p.pa)}</td><td class="num">${money(x.p.value)}</td><td>${expTxt(x.p)}</td>
    <td><input data-note="${x.id}" value="${esc(x.note)}" placeholder="Tulis catatan…" style="border:1px solid var(--line);border-radius:8px;padding:6px 9px;width:220px"></td><td><button class="btn sm ghost" data-rm="${x.id}">${ic('x', 14)}</button></td></tr>` : '').join('')}</tbody></table></div></div>`
    : `<div class="empty"><div style="font-size:42px">🔖</div><h2>Belum ada pemain dipantau</h2><p>Buka profil pemain mana pun lalu klik <b>Pantau</b>.</p><a class="btn primary" href="#scout">Mulai scouting</a></div>`}`;
  page.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { await post('/api/shortlist', { action: 'remove', id: Number(b.dataset.rm) }); pPantau(page); });
  page.querySelectorAll('[data-note]').forEach(i => i.onchange = () => post('/api/shortlist', { action: 'note', id: Number(i.dataset.note), note: i.value }).then(() => toast('Catatan disimpan')));
  page.querySelectorAll('[data-tag]').forEach(s => s.onchange = () => { const id = Number(s.dataset.tag); const note = page.querySelector(`[data-note="${id}"]`).value; post('/api/shortlist', { action: 'note', id, note, tag: s.value }).then(() => toast('Label diperbarui')); });
}

// ---------- Bandingkan ----------
async function pBanding(page) {
  if (!COMPARE.length) { page.innerHTML = `<div class="empty"><div style="font-size:42px">⚖️</div><h2>Pilih pemain untuk dibandingkan</h2><p>Buka profil pemain lalu klik <b>Bandingkan</b> (maks. 3 pemain).</p><a class="btn primary" href="#scout">Cari pemain</a></div>`; return; }
  const ps = await api('/api/compare?ids=' + COMPARE.join(','));
  const colors = ['#0f6b5c', '#b98a2e', '#2f5fb3'];
  const allAttrs = ps[0] ? Object.values(ps[0].attrs).flat().filter(a => !['Eccentricity', 'Punching', 'RushingOut'].includes(a.k) || ps[0].bp === 'GK') : [];
  const val = (p, k) => (Object.values(p.attrs).flat().find(a => a.k === k) || {}).v;
  page.innerHTML = `<div class="page-head"><div><h1>Bandingkan Pemain</h1><p>Nilai tertinggi di setiap baris ditandai</p></div><button class="btn" onclick="COMPARE=[];route()">${ic('x', 16)} Kosongkan</button></div>
  <div class="grid g-main"><div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Atribut</th>${ps.map((p, i) => `<th class="num" style="color:${colors[i]}">${esc(p.name)}</th>`).join('')}</tr></thead><tbody>
  ${[['Usia', p => p.age, -1], ['CA', p => p.ca, 1], ['PA', p => p.pa, 1], ['Rating posisi', p => p.rating, 1], ['Nilai', p => p.value, 0, money], ['Gaji', p => p.wage, 0, wage]].map(([l, f, b, fmt]) => cmpRow(l, ps.map(f), b, fmt)).join('')}
  ${allAttrs.map(a => cmpRow(a.label, ps.map(p => val(p, a.k)), a.k === 'InjuryProneness' || a.k === 'Dirtiness' ? -1 : 1)).join('')}</tbody></table></div></div>
  <div class="card" style="align-self:start"><h3>Profil Radar</h3>${radar(ps, colors)}<div class="row-flex" style="justify-content:center;margin-top:8px">${ps.map((p, i) => `<span class="row-flex" style="gap:5px"><i style="width:10px;height:10px;border-radius:3px;background:${colors[i]}"></i>${esc(p.name)} <button class="btn sm ghost" onclick="COMPARE=COMPARE.filter(x=>x!==${p.id});route()">✕</button></span>`).join('')}</div></div></div>`;
}
function cmpRow(label, vals, better, fmt) {
  const nums = vals.map(v => (typeof v === 'number' ? v : null));
  const best = better === 0 ? null : better > 0 ? Math.max(...nums.filter(v => v != null)) : Math.min(...nums.filter(v => v != null));
  return `<tr><td>${esc(label)}</td>${vals.map(v => `<td class="num" style="${v === best && vals.length > 1 ? 'font-weight:800;color:var(--brand)' : ''}">${fmt ? fmt(v) : v ?? '—'}</td>`).join('')}</tr>`;
}
// Radar 6 sumbu
const RADAR = [['Bertahan', ['Tackling', 'Marking', 'Positioning', 'Heading']], ['Fisik', ['Strength', 'Stamina', 'JumpingReach', 'NaturalFitness']], ['Kecepatan', ['Pace', 'Acceleration', 'Agility']], ['Kreativitas', ['Passing', 'Vision', 'Technique', 'Flair']], ['Serangan', ['Finishing', 'OffTheBall', 'Dribbling', 'Composure']], ['Mental', ['Decisions', 'Anticipation', 'Determination', 'Teamwork', 'WorkRate']]];
function radar(ps, colors) {
  const S = 300, c = S / 2, R = 108;
  const pt = (i, r) => [c + r * Math.sin((Math.PI * 2 * i) / 6), c - r * Math.cos((Math.PI * 2 * i) / 6)];
  const val = (p, ks) => { const all = Object.values(p.attrs).flat(); const xs = ks.map(k => (all.find(a => a.k === k) || {}).v || 0); return xs.reduce((t, x) => t + x, 0) / xs.length / 20; };
  let g = '';
  [0.25, 0.5, 0.75, 1].forEach(f => g += `<polygon points="${RADAR.map((_, i) => pt(i, R * f).join(',')).join(' ')}" fill="none" style="stroke:var(--line-2)"/>`);
  RADAR.forEach(([l], i) => { const [x, y] = pt(i, R + 22); g += `<line x1="${c}" y1="${c}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}" style="stroke:var(--line)"/><text x="${x}" y="${y + 4}" text-anchor="middle">${l}</text>`; });
  ps.forEach((p, j) => { const pts = RADAR.map(([, ks], i) => pt(i, R * val(p, ks)).join(',')).join(' '); g += `<polygon points="${pts}" fill="${colors[j]}" fill-opacity=".14" stroke="${colors[j]}" stroke-width="2"/>`; });
  return `<svg class="radar" viewBox="0 0 ${S} ${S}" style="width:100%;max-width:340px;display:block;margin:auto">${g}</svg>`;
}

// ---------- Staf ----------
async function pStaf(page) {
  const st = { role: '', q: '', free: '', mine: '', cls: '', chance: '' };
  page.innerHTML = `<div class="page-head"><div><h1>Staf & Pelatih</h1><p>Cari staf terbaik per peran — bintang dihitung dari atribut utama + tekad & motivasi</p></div></div>
  <div class="card" style="margin-bottom:16px"><div class="filters"><div class="field"><label>Peran</label><select id="s_role"><option value="">Kecocokan terbaik</option></select></div><div class="field"><label>Nama / klub</label><input id="s_q"></div>
  <div class="field"><label>&nbsp;</label><label style="text-transform:none;font-size:13px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="s_free"> Hanya tanpa klub</label></div><div class="field"><label>&nbsp;</label><label style="text-transform:none;font-size:13px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="s_mine"> Hanya staf saya</label></div></div></div>
  <div class="card rf" style="margin-bottom:16px">
    <div class="rf-row"><span class="rf-k">Kelas</span><div class="chips" id="sCls">${[['', 'Semua'], ['dunia', '🌍 Kelas Dunia'], ['elit', '⭐ Elit'], ['sbagus', 'Sangat Bagus'], ['bagus', 'Bagus'], ['standar', 'Standar']].map(([k, v]) => `<button class="chip ${k === '' ? 'on' : ''}" data-cls="${k}">${v}</button>`).join('')}</div></div>
    <div class="rf-row"><span class="rf-k">Peluang</span><div class="chips" id="sCh">${[['', 'Semua'], ['mudah', '✅ Realistis (mau ke klub saya)'], ['sulit', '⚠️ Sulit'], ['ssulit', '⛔ Sangat sulit']].map(([k, v]) => `<button class="chip ${k === '' ? 'on' : ''}" data-ch="${k}">${v}</button>`).join('')}</div></div>
  </div>
  <div class="card"><h3 id="s_cnt">…</h3><div id="s_res">${loading()}</div></div>`;
  let first = true;
  const run = async () => {
    const d = await api('/api/staff?' + new URLSearchParams(st));
    if (first) { $('#s_role').innerHTML += d.roles.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join(''); first = false; }
    $('#s_cnt').innerHTML = `${d.total.toLocaleString('id')} staf <small>menampilkan 200 teratas</small>`;
    $('#s_res').innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Jabatan</th><th>Klub</th><th class="num">Usia</th><th>Reputasi</th><th>Paling cocok</th><th>Bintang</th><th>Kelas</th><th>Mau ke klub Anda?</th><th class="num">Gaji</th><th>Kontrak</th></tr></thead><tbody>${d.rows.map(s => `<tr class="click" data-staff="${s.id}"><td><div class="pname">${ava(s.name, 0, s.id)}<div><b>${esc(s.name)}</b><small>${esc(s.nat || '')}</small></div></div></td><td>${esc(s.job)}</td><td${s.clubNote ? ` title="${esc(s.clubNote)}"` : ''}>${esc(s.club)}</td><td class="num">${s.age || '—'}</td><td><span class="muted" title="Perkiraan dari kemampuan & klubnya">${esc(s.repName || '')}</span></td><td>${esc(s.fit.name)}</td><td><span class="stars">${stars(s.fit.stars)}</span></td><td><span class="cls cls-${s.cls}">${esc(s.clsName)}</span></td><td title="${esc('Perkiraan ' + s.interest + '/100' + (s.interestWhy ? ': ' + s.interestWhy : ''))}"><span class="chn chn-${s.chance}">${esc(s.chanceName)}</span> <small class="muted">${s.interest ?? ''}</small></td><td class="num">${wage(s.wage)}</td><td>${esc(s.expires || '—')}</td></tr>`).join('')}</tbody></table></div>`;
    page.querySelectorAll('[data-staff]').forEach(tr => tr.onclick = () => openStaff(Number(tr.dataset.staff)));
  };
  let t; const deb = () => { clearTimeout(t); t = setTimeout(run, 280); };
  $('#s_role').onchange = e => { st.role = e.target.value; run(); };
  $('#s_q').oninput = e => { st.q = e.target.value; deb(); };
  $('#s_free').onchange = e => { st.free = e.target.checked ? '1' : ''; run(); };
  $('#s_mine').onchange = e => { st.mine = e.target.checked ? '1' : ''; run(); };
  page.querySelectorAll('[data-cls]').forEach(b => b.onclick = () => { st.cls = b.dataset.cls; page.querySelectorAll('[data-cls]').forEach(x => x.classList.toggle('on', x === b)); run(); });
  page.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { st.chance = b.dataset.ch; page.querySelectorAll('[data-ch]').forEach(x => x.classList.toggle('on', x === b)); run(); });
  run();
}
const stars = n => '★'.repeat(Math.floor(n)) + (n % 1 ? '½' : '') + '<span class="star-off">' + '★'.repeat(5 - Math.ceil(n)) + '</span>';
// ---------- Profil pemain (tata letak ala FM27) ----------
const FM_ORDER = {
  technical: ['Corners', 'Crossing', 'Dribbling', 'Finishing', 'FirstTouch', 'FreeKicks', 'Heading', 'LongShots', 'LongThrows', 'Marking', 'Passing', 'PenaltyTaking', 'Tackling', 'Technique'],
  goalkeeping: ['AerialReach', 'CommandOfArea', 'Communication', 'Eccentricity', 'FirstTouch', 'Handling', 'Kicking', 'OneOnOnes', 'Passing', 'Punching', 'Reflexes', 'RushingOut', 'Throwing'],
  mental: ['Aggression', 'Anticipation', 'Bravery', 'Composure', 'Concentration', 'Decisions', 'Determination', 'Flair', 'Leadership', 'OffTheBall', 'Positioning', 'Teamwork', 'Vision', 'WorkRate'],
  physical: ['Acceleration', 'Agility', 'Balance', 'JumpingReach', 'NaturalFitness', 'Pace', 'Stamina', 'Strength'],
};
const PITCH_POS = [['ST', 50, 10], ['AML', 15, 26], ['AMC', 50, 28], ['AMR', 85, 26], ['ML', 15, 44], ['MC', 50, 46], ['MR', 85, 44], ['WBL', 13, 60], ['DM', 50, 62], ['WBR', 87, 60], ['DL', 15, 77], ['DC', 50, 79], ['DR', 85, 77], ['GK', 50, 93]];
const POS_GROUP = { GK: 'GK', DC: 'DC', DL: 'FB', DR: 'FB', WBL: 'WB', WBR: 'WB', DM: 'DM', MC: 'MC', ML: 'WM', MR: 'WM', AMC: 'AMC', AML: 'W', AMR: 'W', ST: 'ST' };
const starsAb = v => { const n = Math.max(0.5, Math.min(5, Math.round((v / 200) * 10) / 2)); return stars(n); };

// Proyeksi "Lihat di PA": dihitung server (lib/proyeksi.js) dari profil pemain nyata di posisi yang sama pada CA sekarang vs PA.
// paProject lama (skala sebanding CA->PA) hanya cadangan bila server tidak mengirim paProj.
// Centang 'Tetap aktif': mode PA terbawa ke pemain lain (disimpan di browser)
const paKeep = () => localStorage.getItem('asisten.paKeep') === '1';
const PA_GK_KEEP = ['Anticipation', 'Decisions', 'Positioning', 'Concentration', 'Composure', 'Agility', 'FirstTouch', 'Passing', 'Acceleration', 'JumpingReach', 'Bravery'];
function paProject(raw, ca, pa, isGK) {
  if (!ca || !pa || pa <= ca) return null;
  const f = Math.min(1.8, pa / ca); const gkOnly = new Set(FM_ORDER.goalkeeping.filter(k => !FM_ORDER.technical.includes(k)));
  const out = { ...raw };
  for (const k of [...FM_ORDER.technical, ...FM_ORDER.goalkeeping, ...FM_ORDER.mental, ...FM_ORDER.physical]) {
    const v = raw[k]; if (!v || k === 'Determination') continue;
    if (!isGK && gkOnly.has(k)) continue;
    if (isGK && !gkOnly.has(k) && !PA_GK_KEEP.includes(k)) continue;
    out[k] = Math.min(20, Math.max(v, Math.round(v * f)));
  }
  return out;
}
function fmCol(title, keys, raw, hl, base) {
  return `<div class="fm-col"><div class="fm-col-h">${title}</div>${keys.filter(k => k in raw).map(k => {
    const v = raw[k]; const h = hl.key.includes(k) ? 'key' : hl.imp.includes(k) ? 'imp' : '';
    if (base) { const d = v - (base[k] ?? v); return `<div class="fm-attr ${h}"><span>${esc(LBL[k] || k)}</span><span class="pa-v">${d > 0 ? `<i class="pa-d">+${d}</i>` : ''}<b class="${aCls(v)}" title="Saat ini ${base[k]}">${v}</b></span></div>`; }
    return `<div class="fm-attr ${h}"><span>${esc(LBL[k] || k)}</span><b class="${aCls(v)} edit" data-edit="${k}" title="Klik untuk ubah di FM27">${v}</b></div>`;
  }).join('')}</div>`;
}
// Kartu "Perkembangan tanpa cheat": puncak realistis, skenario main rutin, penghambat & saran
// Kartu "Pemahaman Taktik": data Effectiveness FM + kecepatan belajar + saran latihan & peran
function tacCard(p) {
  const t = p.taktik; if (!t) return '';
  const bar = (l, v, hint) => v == null ? '' : `<div class="tc-row" title="${esc(hint || '')}"><span>${l}</span><i class="tc-bar"><b style="width:${Math.max(3, v)}%" class="${v >= 70 ? 'g' : v >= 50 ? 'm' : 'r'}"></b></i><em>${v}%</em></div>`;
  const roles = (p.roles || []).filter(r => r.natural).slice(0, 3).map(r => `<span class="badge ok" title="${esc(r.en)}">${esc(r.name)} ${Math.round(r.score)}</span>`).join(' ');
  const B = t.belajar || {}; const bTone = B.label === 'cepat' ? 'good' : B.label === 'sedang' ? 'ok' : 'warn';
  return `<div class="card tac-card"><h4>Pemahaman Taktik</h4>
    ${t.ada ? `<p class="muted tc-s">${esc(t.taktikNama || '')} · ${esc(t.gaya || '')}${t.dalamTaktik ? '' : ' · <b>belum masuk susunan taktik</b>'}</p>
    ${t.saya ? bar('Pemahaman', t.saya.anlayis, 'Seberapa paham ia dengan taktik ini (data FM)') + bar('Buy-in', t.saya.benimseme, 'Seberapa yakin ia dengan gaya main') + bar('Cocok peran', t.saya.rolUyumu, 'Kecocokan atribut dengan perannya di taktik') : ''}
    <p class="tc-s">Tim: pemahaman <b>${t.tim.anlayis}%</b> · buy-in <b>${t.tim.benimseme}%</b> · kompleksitas <b>${t.tim.kompleks}</b></p>` : '<p class="muted tc-s">Data taktik belum terbaca dari Teknik Oda.</p>'}
    <p class="tc-s">Kecepatan belajar: <span class="badge ${bTone}">${esc(B.label || '?')}</span> <small class="muted">rata-rata ${B.skor}${B.lemah && B.lemah.length ? ' · lemah: ' + esc(B.lemah.join(', ')) : ''}${B.kuat && B.kuat.length ? ' · kuat: ' + esc(B.kuat.join(', ')) : ''}</small></p>
    ${roles ? `<p class="tc-s">Peran paling cocok: ${roles}</p>` : ''}
    ${(t.saran || []).length ? `<ul class="gc-ul">${t.saran.map(x => `<li>👉 ${esc(x)}</li>`).join('')}</ul>` : ''}
    ${t.ada && t.areas && t.areas.length ? `<details class="tc-d"><summary>Area taktik tim (laga · latihan)</summary>${t.areas.map(x => bar(x.nama, x.deger, 'laga ' + x.mac + ' · latihan ' + x.latihan + ' · sesi FM: ' + x.sesi)).join('')}</details>` : ''}
    <small class="muted">Latih peran individu sesuai perannya di taktik, jangan sering ganti formasi, dan pakai program Tactical Understanding di minggu satu laga.</small></div>`;
}
function growCard(p) {
  const g = p.growth; if (!g || !p.pa) return '';
  const T = { good: 'good', mid: 'warn', bad: 'bad' }[g.tone] || 'ok';
  const li = (arr, ico) => arr.map(t => `<li>${ico} ${esc(t)}</li>`).join('');
  return `<div class="card grow-card"><h4>Perkembangan Tanpa Cheat</h4>
    <div class="gc-top"><div><small class="muted">Puncak realistis</small><b class="gc-n">${g.peak}</b><small class="muted">kisaran ${g.lo}–${g.hi} · PA ${p.pa}</small></div>${g.tag ? `<span class="badge ${g.tag === 'Wonderkid sejati' ? 'good' : g.tag === 'Wonderkid' ? 'ok' : 'bad'}">${esc(g.tag)}</span>` : ''}</div>
    <p class="gc-l"><span class="badge ${T}">${esc(g.label)}</span></p>
    ${g.ideal ? `<p class="gc-s">Kalau main rutin sebagai starter (mis. dipinjamkan) dan kepribadian membaik: <b>±CA ${g.ideal}</b></p>` : ''}
    <p class="muted gc-s">Situasi sekarang: ${esc(g.menit)} · faktor perkembangan ×${g.f}</p>
    ${g.why.length ? `<ul class="gc-ul">${li(g.why, '⛔')}</ul>` : ''}${g.plus.length ? `<ul class="gc-ul">${li(g.plus, '✅')}</ul>` : ''}
    ${g.saran.length ? `<div class="gc-sar"><b>Saran:</b><ul class="gc-ul">${li(g.saran, '👉')}</ul></div>` : ''}
    <small class="muted">Perkiraan dari usia, kepribadian, kebugaran, menit bermain & klub. Bukan rumus pasti FM.</small></div>`;
}
function posMap(p) {
  const nat = new Set(p.posArr || []);
  const rat = Object.fromEntries(p.positions.map(x => [x.k, x.r]));
  const tier = r => (r >= 80 ? 'r5' : r >= 70 ? 'r4' : r >= 65 ? 'r3' : r >= 55 ? 'r2' : 'r1');
  const lines = '<i class="pl half"></i><i class="pl circle"></i><i class="pl spot"></i><i class="pl box t"></i><i class="pl six t"></i><i class="pl box b"></i><i class="pl six b"></i>';
  return `<div class="posmap">${lines}${PITCH_POS.map(([k, x, y]) => {
    const g = POS_GROUP[k]; const r = Math.round(rat[g] || 0); const isNat = nat.has(k);
    return `<span class="pm ${isNat ? 'nat' : tier(r)}" style="left:${x}%;top:${y}%" title="${k}: rating ${r}${isNat ? ' (natural)' : ''}">${k}</span>`;
  }).join('')}</div><div class="pm-leg"><span><i class="pm nat"></i>Natural</span><span><i class="pm r5"></i>80+</span><span><i class="pm r4"></i>70+</span><span><i class="pm r3"></i>65+</span><span><i class="pm r2"></i>55+</span><span><i class="pm r1"></i>Lemah</span></div>`;
}
let LBL = {};
let VERSI = null;

// Radar 8 sisi ala FM: tiap sumbu = rata-rata atribut kelompoknya (1–20)
const FM_RADAR = [
  ['Bertahan', ['Marking', 'Tackling', 'Positioning']],
  ['Fisik', ['Agility', 'Balance', 'Stamina', 'Strength']],
  ['Kecepatan', ['Acceleration', 'Pace']],
  ['Visi', ['Passing', 'Flair', 'Vision']],
  ['Menyerang', ['Finishing', 'Composure', 'OffTheBall']],
  ['Teknis', ['Dribbling', 'FirstTouch', 'Technique']],
  ['Udara', ['Heading', 'JumpingReach']],
  ['Mental', ['Anticipation', 'Bravery', 'Concentration', 'Decisions', 'Determination', 'Teamwork']],
];
const FM_RADAR_GK = [
  ['Refleks', ['Reflexes', 'OneOnOnes']], ['Fisik', ['Agility', 'Balance', 'Stamina', 'Strength']], ['Kecepatan', ['Acceleration', 'Pace']],
  ['Distribusi', ['Kicking', 'Throwing', 'Passing']], ['Udara', ['AerialReach', 'CommandOfArea', 'JumpingReach']], ['Penanganan', ['Handling', 'FirstTouch']],
  ['Komunikasi', ['Communication', 'Eccentricity', 'RushingOut']], ['Mental', ['Anticipation', 'Bravery', 'Concentration', 'Decisions', 'Positioning']],
];
function fmRadar(raw, isGK, ghost) {
  const avg = (r, ks) => { const xs = ks.map(k => r[k]).filter(v => v != null); return xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : 0; };
  const axes = (isGK ? FM_RADAR_GK : FM_RADAR).map(([l, ks]) => [l, avg(raw, ks), ghost ? avg(ghost, ks) : null]);
  const S = 340, c = S / 2, R = 104, n = axes.length;
  const pt = (i, r) => [c + r * Math.sin((Math.PI * 2 * i) / n), c - r * Math.cos((Math.PI * 2 * i) / n)];
  let g = '';
  [0.25, 0.5, 0.75, 1].forEach(f => g += `<polygon points="${axes.map((_, i) => pt(i, R * f).join(',')).join(' ')}" class="rg${f === 1 ? ' out' : ''}"/>`);
  axes.forEach((_, i) => { const [x, y] = pt(i, R); g += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" class="rl"/>`; });
  const pts = axes.map(([, v], i) => pt(i, R * Math.max(0.04, v / 20)));
  g += `<polygon points="${pts.map(p => p.join(',')).join(' ')}" class="rv${ghost ? ' pa' : ''}"/>`;
  if (ghost) g += `<polygon points="${axes.map(([, , v], i) => pt(i, R * Math.max(0.04, v / 20)).join(',')).join(' ')}" class="rv now"/>`;
  pts.forEach(([x, y]) => g += `<circle cx="${x}" cy="${y}" r="3.6" class="rd${ghost ? ' pa' : ''}"/>`);
  axes.forEach(([l, v], i) => {
    const [x, y] = pt(i, R + 26); const anchor = Math.abs(x - c) < 8 ? 'middle' : x > c ? 'start' : 'end';
    const top = y < c - R; const bot = y > c + R;
    g += `<text x="${x}" y="${top ? y - 6 : bot ? y + 14 : y + 4}" text-anchor="${anchor}" class="rt">${l} <tspan class="${aCls(v)}t">${Math.round(v)}</tspan></text>`;
  });
  return `<svg class="fm-radar" viewBox="-82 -6 ${S + 164} ${S + 12}" role="img" aria-label="Grafik atribut">${g}</svg>`;
}
const MORALE = v => (v == null ? ['—', '😐', ''] : v >= 17 ? ['Sangat senang', '😄', 'good'] : v >= 12 ? ['Senang', '🙂', 'good'] : v >= 8 ? ['Biasa', '😐', ''] : v >= 5 ? ['Kurang senang', '🙁', 'warn'] : ['Tidak senang', '😠', 'bad']);
const FITNESS = (c, s) => (c == null ? ['—', ''] : c >= 95 && s >= 90 ? ['Puncak', 'good'] : c >= 90 ? ['Bugar', 'good'] : c >= 80 ? ['Cukup bugar', ''] : ['Lelah', 'warn']);
const face = (id, name, size) => `<span class="face" style="width:${size}px;height:${size}px"><img src="/face/${id}" alt="" onload="this.parentNode.classList.add('ok')" onerror="this.remove()">${ava(name, size)}</span>`;
const meter = (v, cls = '') => `<div class="meter ${cls}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div>`;

// Pemain terakhir yang dibuka di Asisten (dipakai Pusat Cheat untuk deteksi otomatis)
let ASIS_OPEN = null;
async function openPlayer(id) {
  SEL = { kind: 'P', id: Number(id) }; markRow(); ASIS_OPEN = { id: Number(id), at: Date.now() };
  showDrawer(`<div class="drawer-skel"><div class="sk sk-head"></div><div class="sk-row"><div class="sk sk-col"></div><div class="sk sk-col wide"></div><div class="sk sk-col"></div></div></div>`);
  const pP = api('/api/player/' + id);
  const pL = api('/api/live/' + id).catch(() => null); // dibaca di latar belakang — profil tampil dulu
  if (!SHORT.size) loadShort().catch(() => {});
  if (!TARGETS.size) await loadTargets().catch(() => {});
  const p = await pP;
  LBL = Object.fromEntries(Object.values(p.attrs).flat().map(a => [a.k, a.label]));
  let tab = 'profil', live = null, paView = paKeep();
  let role = p.roles.find(r => r.natural) ? p.roles.find(r => r.natural).id : p.roles[0].id;
  const watched = () => SHORT.has(p.id);
  const isGK = p.bp === 'GK';
  const foot = { Rechts: 'Kanan', Links: 'Kiri', Beide: 'Keduanya' }[p.foot] || '—';
  const head = () => `<div class="drawer-head pro-head">
    <div class="pro-top">
      ${face(p.id, p.name, 92)}
      <div class="pro-id"><h2>${esc(p.name)}</h2><div class="pro-pos">${esc(p.pos)} · ${p.age} tahun</div>
        <div class="row-flex" style="margin-top:8px">${persBadge(p.pers, p.persTone)}${p.assess ? `<span class="badge ${p.assess.tierId === 'dunia' ? 'great' : p.assess.tierId ? 'good' : 'ok'}">${esc(p.assess.posName)}: ${esc(p.assess.tier)}</span>` : ''}${p.listed ? '<span class="badge warn">Daftar transfer</span>' : ''}${p.loanListed ? '<span class="badge warn">Bisa dipinjam</span>' : ''}${p.notForSale ? '<span class="badge bad">Tidak dijual</span>' : ''}</div></div>
      <div class="pro-blk">${logo(p.clubId, 'pro-logo')}<div><b>${esc(p.club || 'Tanpa klub')}</b><small>${esc(p.div || '')}</small></div></div>
      <div class="pro-blk"><div><b>${esc(p.nat)}</b><small>Kaki ${foot.toLowerCase()} · ${p.height || '?'} cm</small></div></div>
      <div class="pro-blk"><div><b>${money(p.value)}</b><small>${wage(p.wage)} · s/d ${esc(p.expires || '—')}</small></div></div>
      <div class="pro-abil"><button class="abil-ed" data-abil="ca" title="Klik untuk ubah CA di FM27"><small>Kemampuan ✎</small><span class="stars">${starsAb(p.ca)}</span><b id="vCA">${p.ca}</b></button><button class="abil-ed" data-abil="pa" title="Klik untuk ubah PA di FM27"><small>Potensi ✎</small><span class="stars">${starsAb(p.pa)}</span><b id="vPA">${p.pa}</b></button><span class="live-tag" id="liveTag" title="Dibaca langsung dari memori FM27" style="display:none">LIVE</span></div>
    </div>
    <div class="pro-bar"><div class="pnav pro-nav"><button class="btn sm" id="dPrev" title="Pemain sebelumnya (←)">‹</button><span id="dIdx"></span><button class="btn sm" id="dNext" title="Pemain berikutnya (→)">›</button></div><div class="tabs">${[['profil', 'Ringkasan'], ['cheat', '✏️ Editor'], ['analisis', 'Analisis'], ['peran', 'Peran & Posisi'], ['mirip', 'Pemain Mirip']].map(([k, v]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${v}</button>`).join('')}</div>
      <div class="row-flex pro-act"><button class="btn sm ${TARGETS.has(p.id) ? 'gold' : ''}" id="dTarget">${ic('star', 14)} ${TARGETS.has(p.id) ? 'Target ✓' : 'Target'}</button><button class="btn sm ${watched() ? 'gold' : ''}" id="dWatch">${ic('list', 14)} ${watched() ? 'Dipantau' : 'Pantau'}</button><button class="btn sm" id="dCmp">${ic('cmp', 14)} Bandingkan</button><button class="btn sm gold-ol" id="dLeg" title="Jadikan pemain ini seperti legenda (atribut mengikuti usia)">👑 Legenda</button><button class="btn sm fm" id="dFM">${ic('play', 14)} Buka di FM27</button><button class="btn ghost pro-x" onclick="hideDrawer()" aria-label="Tutup">${ic('x')}</button></div></div>
  </div>`;
  const status = () => {
    const [ml, mi, mc] = MORALE(live?.morale); const [fl, fc] = FITNESS(live?.condition, live?.sharpness);
    const gap = Math.max(0, p.pa - p.ca); const prog = p.pa ? Math.round((p.ca / p.pa) * 100) : 0;
    return `<div class="pro-cards">
      <div class="card sc"><h4>Kebahagiaan</h4><div class="sc-big"><span class="emo">${mi}</span><b class="${mc}">${live ? ml : 'Memuat…'}</b></div>${live?.morale != null ? `${meter(live.morale * 5, mc)}<small class="muted">Moral ${live.morale}/20</small>` : '<small class="muted">Butuh FM27 berjalan</small>'}</div>
      <div class="card sc"><h4>Kebugaran</h4><div class="sc-big"><span class="emo">${live?.injured ? '🩹' : '💚'}</span><b class="${live?.injured ? 'bad' : fc}">${live ? (live.injured ? 'Cedera' : fl) : 'Memuat…'}</b></div>${live?.condition != null ? `<div class="kv"><span>Kondisi</span><b>${live.condition}%</b></div>${meter(live.condition, fc)}<div class="kv"><span>Ketajaman laga</span><b>${live.sharpness}%</b></div>${meter(live.sharpness)}` : ''}${live?.banned ? '<div class="badge bad" style="margin-top:8px">Sedang dilarang bermain</div>' : ''}</div>
      <div class="card sc"><h4>Perkembangan</h4><div class="sc-big"><span class="emo">📈</span><b>${gap ? `+${gap} ke PA` : 'Sudah maksimal'}</b></div>${meter(prog, prog >= 95 ? 'good' : '')}<small class="muted">CA ${p.ca} dari PA ${p.pa} (${prog}%)</small></div>
      <div class="card sc"><h4>Kontrak</h4><div class="kv"><span>Gaji</span><b>${wage(p.wage)}</b></div><div class="kv"><span>Berakhir</span><b>${esc(p.expires || '—')}</b></div><div class="kv"><span>Nilai</span><b>${money(p.value)}</b></div>${p.askingPrice ? `<div class="kv"><span>Harga minta</span><b>${money(p.askingPrice)}</b></div>` : ''}</div>
      <div class="card sc wide"><h4>Catatan Asisten</h4>${p.advice.length ? p.advice.slice(0, 3).map(a => `<div class="advice">${esc(a)}</div>`).join('') : '<p class="muted" style="margin:0">Tidak ada catatan khusus — pemain dalam kondisi wajar.</p>'}</div>
    </div>`;
  };
  const paLg = () => ` <small class="pa-lg"><i class="now"></i>CA ${p.ca} <i class="pa"></i>PA ${p.pa}</small>`;
  const paBar = proj => `<div class="pa-bar"><div class="pa-seg"><button data-paview="0" class="${!paView || !proj ? 'on' : ''}">Saat ini · CA ${p.ca}</button><button data-paview="1" class="${paView && proj ? 'on' : ''}" ${proj ? 'title="Perkiraan atribut bila CA mencapai PA"' : 'disabled title="CA sudah setara PA"'}>Lihat di PA · ${p.pa}</button></div><label class="pa-keep" title="Bila dicentang, pemain lain yang dibuka langsung tampil di PA"><input type="checkbox" data-pakeep ${paKeep() ? 'checked' : ''}> Tetap aktif</label></div>`;
  const body = () => {
    if (tab === 'profil') {
      const rk = p.roleKeys[role] || { key: [], imp: [] };
      const hidden = [...p.personality.map(a => ({ label: a.label, v: a.v, inv: a.k === 'controversy' })), ...p.attrs.hidden.map(a => ({ label: a.label, v: a.v, inv: ['InjuryProneness', 'Dirtiness'].includes(a.k) }))];
      const roles = [...p.roles].sort((a, b) => (b.natural - a.natural) || (b.score - a.score)).slice(0, 7);
      const proj = (p.paProj || paProject(p.raw, p.ca, p.pa, isGK)); const pv = paView && proj; const A = pv ? proj : p.raw; const B = pv ? p.raw : null;
      return `<div class="pro-grid">
        <div class="pro-left">
          <div class="card"><h4>Posisi <small>${esc(p.pos)}</small></h4>${posMap(p)}</div>
          <div class="card"><h4>Peran <small>klik untuk sorot atribut</small></h4><div class="role-list">${roles.map(r => `<button class="role ${r.id === role ? 'on' : ''}" data-role="${r.id}"><span class="stars">${stars(Math.max(0.5, Math.round((r.score / 100) * 10) / 2))}</span><span class="rn">${esc(r.name)}${r.natural ? '' : ' <small>(non-natural)</small>'}</span><b>${r.score.toFixed(0)}</b></button>`).join('')}</div>
            <div class="pm-leg" style="margin-top:10px"><span><i class="hl key"></i>Kunci</span><span><i class="hl imp"></i>Penting</span></div></div>
        </div>
        <div class="card pro-attrs${pv ? ' pa-on' : ''}">${paBar(proj)}<div class="fm-attrs">${isGK ? fmCol('Kiper', FM_ORDER.goalkeeping, A, rk, B) : fmCol('Teknik', FM_ORDER.technical, A, rk, B)}${fmCol('Mental', FM_ORDER.mental, A, rk, B)}${fmCol('Fisik', FM_ORDER.physical, A, rk, B)}</div>
          <div class="attr-legend"><b class="a6">18–20</b><b class="a5">15–17</b><b class="a4">12–14</b><b class="a3">9–11</b><b class="a2">6–8</b><b class="a1">1–5</b><span>${pv ? '· perkiraan saat CA mencapai PA, dari rata-rata pemain nyata di posisi yang sama (bukan nilai pasti FM)' : '· klik angka untuk mengubah di FM27'}</span></div></div>
        <div class="pro-right">
          <div class="card"><h4>Grafik Atribut${pv ? paLg() : ''}</h4>${fmRadar(A, isGK, B)}</div>
          <div class="card"><h4>Info</h4><div class="kv"><span>Tinggi</span><b>${p.height || '?'} cm</b></div><div class="kv"><span>Kaki</span><b>${foot}</b></div><div class="kv"><span>Kepribadian</span><b>${esc(p.pers || '—')}</b></div><div class="kv"><span>Reputasi dunia</span><b>${p.worldRep ?? '—'}</b></div>${p.dob ? `<div class="kv"><span>Lahir</span><b>${esc(p.dob)}</b></div>` : ''}</div>
          ${growCard(p)}
          ${tacCard(p)}
          <details class="card hid"><summary><h4>Atribut Tersembunyi</h4></summary><div class="fm-hidden">${hidden.map(h => `<div class="fm-attr"><span>${esc(h.label)}</span><b class="${aCls(h.inv ? 21 - h.v : h.v)}">${h.v ?? '—'}</b></div>`).join('')}</div></details>
        </div>
      </div>${status()}`;
    }
    if (tab === 'cheat') return `<div class="grid g2"><div class="card"><h3>🚀 Push CA → PA <small>CA ${p.ca} → PA ${p.pa}</small></h3><div class="stage-row">${PSTAGE_BTNS.map(([k, n, pct], i) => `<button class="stage s${i}" data-pstage="${k}"><b>${n}</b><small>${pct}</small></button>`).join('')}</div><small class="muted">Halus 10% ±30 hari · Ringan 25% ±60 hari · Sedang 50% ±120 hari · Maks 75% ±180 hari game. <b>Musiman</b> = tambahan ±10 CA per musim di atas perkembangan alami, diperbarui otomatis tiap ±300 hari (melambat dekat PA). Bertahap, tidak instan.</small></div><div class="card"><h3>Aksi Cepat</h3><div class="row-flex"><button class="btn" data-pq="pa">PA → 200</button><button class="btn" data-pq="hidden">Tersembunyi terbaik</button><button class="btn" data-pq="pers">Kepribadian teladan</button><button class="btn" data-pq="perpanjang">Kontrak +5 th</button><button class="btn" data-pq="gaji">Gaji −50%</button><button class="btn" data-pc="cedera">Pulihkan cedera</button><button class="btn" data-pc="ban">Hapus larangan</button><button class="btn" data-pc="bahagia">Bikin bahagia</button><button class="btn" data-pcit="1" title="Kewarganegaraan kedua negara liga klub Anda (Inggris untuk Premier League) — tidak perlu izin kerja & tidak dihitung non-UE">🛂 Lolos izin kerja & non-UE</button><button class="btn" data-pc="klausul">Hapus klausul rilis</button><button class="btn" data-pc="trait" title="Buang trait buruk dan pasang trait yang cocok dengan posisi & kakinya">🎯 Push trait</button><button class="btn sm" data-plat="1" title="Pasang latihan individu tercepat ke PA: peran latihan, fokus tambahan, intensitas (lewat Teknik Oda)">🏋️ Push latihan</button><button class="btn" data-preg="8,19,0">Daftarkan ke semua kompetisi</button><button class="btn" data-plove="1">❤️ Suka pada saya</button><button class="btn" data-prel="1">🤝 Klausul rilis ${money(relFeeGet())}</button></div><p class="muted" style="font-size:12.5px;margin:12px 0 0">Tip: di tab Ringkasan, klik angka atribut mana pun untuk mengubahnya langsung.</p></div></div>`;
    if (tab === 'analisis') { const proj = (p.paProj || paProject(p.raw, p.ca, p.pa, isGK)); const pv = paView && proj; return `<div class="grid g2"><div class="card">${paBar(proj)}<h3>Grafik Atribut${pv ? paLg() : ''}</h3>${pv ? fmRadar(proj, isGK, p.raw) : fmRadar(p.raw, isGK)}</div>
      <div class="card"><h3>Standar ${esc(p.assess?.posName || '')}</h3><p style="margin:0 0 10px">Level saat ini: <b>${esc(p.assess?.tier || '—')}</b></p>
      ${p.assess && p.assess.gaps.length ? `<p class="muted" style="margin:0 0 8px">Agar kelas dunia, atribut kunci ini perlu mencapai 16:</p>${p.assess.gaps.map(g => `<div class="fm-attr"><span>${esc(g.label)}</span><b class="${aCls(g.v)}">${g.v} → ${g.need}</b></div>`).join('')}` : '<div class="advice">Semua atribut kunci sudah di level kelas dunia.</div>'}
      <a class="btn sm" style="margin-top:12px" href="#panduan?pos=${p.bp}">Lihat panduan posisi →</a></div></div>
      <div class="card" style="margin-top:16px"><h3>Analisis Asisten</h3>${p.advice.length ? p.advice.map(a => `<div class="advice">${esc(a)}</div>`).join('') : '<p class="muted">Tidak ada catatan khusus.</p>'}</div>`; }
    if (tab === 'peran') return `<div class="grid g2 pr-wrap"><div class="card"><h3>Rating per Posisi</h3><div class="pr-list">${p.positions.map(x => `<div class="pr-row"><span class="pr-s s-${sCls(x.r)}">${x.r.toFixed(0)}</span><b>${esc(x.label)}</b><small class="pr-f f${x.fam === 1 ? 'n' : x.fam >= 0.9 ? 'a' : 'x'}">${x.fam === 1 ? 'Natural' : x.fam >= 0.9 ? 'Akrab' : 'Asing'}</small><i class="pr-bar b-${sCls(x.r)}"><u style="width:${x.r}%"></u></i></div>`).join('')}</div></div>
      <div class="card"><h3>Peran Terbaik <small>abu-abu = posisi tidak natural</small></h3><div class="pr-roles">${p.roles.map(r => `<div class="pr-role${r.natural ? '' : ' nn'}" title="${esc(r.en)}${r.natural ? '' : ' · posisi tidak natural'}"><span class="pr-s s-${sCls(r.score)}">${r.score.toFixed(0)}</span><span>${esc(r.name)}</span></div>`).join('')}</div></div></div>`;
    if (tab === 'mirip') return `<div class="card"><h3>Pemain dengan profil atribut mirip <small>posisi ${esc(p.bpLabel)}</small></h3>${p.similar ? playerTable(p.similar, { cols: ['name', 'sim', 'age', 'capa', 'rating', 'value', 'wage'] }) : loading('Mencari pemain mirip…')}</div>`;
  };
  const me = { kind: 'P', type: 'person', value: p.id };
  const reopen = () => setTimeout(() => openPlayer(p.id), 300);
  const bindBody = () => {
    const D = $('#drawer');
    D.querySelectorAll('[data-role]').forEach(b => b.onclick = () => { role = b.dataset.role; drawBody(); });
    D.querySelectorAll('[data-paview]').forEach(b => b.onclick = () => { paView = b.dataset.paview === '1'; if (paKeep() && !paView) localStorage.setItem('asisten.paKeep', '0'); drawBody(); });
    D.querySelectorAll('[data-pakeep]').forEach(c => c.onchange = () => { localStorage.setItem('asisten.paKeep', c.checked ? '1' : '0'); paView = c.checked; drawBody(); });
    D.querySelectorAll('[data-pstage]').forEach(b => b.onclick = async () => { if (await runCheat('push', me, { stage: b.dataset.pstage }, `${p.name}: push CA→PA tahap ${b.querySelector('b').textContent}`)) reopen(); });
    D.querySelectorAll('[data-pq]').forEach(b => b.onclick = async () => { const q = b.dataset.pq; const r = q === 'pa' ? await runCheat('pa', me, { value: 200 }, `${p.name}: PA → 200`) : q === 'perpanjang' ? await runCheat('contract', me, { op: 'perpanjang', n: 5 }, `${p.name}: kontrak +5 tahun`) : q === 'gaji' ? await runCheat('contract', me, { op: 'gaji', n: 50 }, `${p.name}: gaji −50%`) : await runCheat(q, me, {}, `${p.name}: ${b.textContent}`); if (r) reopen(); });
    D.querySelectorAll('[data-pcit]').forEach(b => b.onclick = async () => { const r = await runCheat('citizen', me, {}, `${p.name}: tambah kewarganegaraan kedua (lolos aturan non-UE)`); if (r && r.nat) toast(r.players ? `🛂 ${p.name} kini juga warga ${r.nat} — tidak perlu izin kerja / non-UE (buka ulang layar FM)` : (r.msg || 'Tidak ada perubahan'), r.players ? 'ok' : 'info'); });
    D.querySelectorAll('[data-plat]').forEach(b => b.onclick = () => pushLatihan([p.id], p.name));
    if (tab === 'cheat') { caWeightCard(D, p, reopen); templateCard(D, p, reopen); traitCard(D, p, reopen); }
    if (tab === 'peran') traitCard(D, p, reopen);
    D.querySelectorAll('[data-pc]').forEach(b => b.onclick = async () => { if (await runCheat('cond', me, { op: b.dataset.pc }, `${p.name}: ${b.textContent}`)) reopen(); });
    D.querySelectorAll('[data-prel]').forEach(b => b.onclick = async () => { const r = await runCheat('cond', me, { op: 'rilisMurah', value: relFeeGet() }, `${p.name}: klausul rilis ${money(relFeeGet())} (klub wajib menerima)`); if (r && r.msg) toast(r.msg, 'info'); });
    D.querySelectorAll('[data-plove]').forEach(b => b.onclick = async () => { await runCheat('love', me, {}, `${p.name}: menyukai manajer`); });
    D.querySelectorAll('[data-preg]').forEach(b => b.onclick = async () => { await runCheat('register', me, { codes: b.dataset.preg.split(',').map(Number) }, `${p.name}: ${b.textContent.toLowerCase()}`); });
    D.querySelectorAll('[data-edit]').forEach(b => b.onclick = async () => { const k = b.dataset.edit; const v = prompt(`Nilai baru untuk ${LBL[k] || k} (1-20):`, b.textContent); if (!v) return; try { await post('/api/cheat/run', { action: 'attr', scope: { kind: 'P', type: 'person', value: p.id }, params: { key: k, value: Number(v) } }); toast('✓ Diubah di FM27'); reopen(); } catch (e) { toast('Gagal: ' + e.message, 'err'); } });
    if (tab === 'mirip' && !p.similar) api('/api/similar/' + p.id).then(s => { p.similar = s; if (tab === 'mirip') drawBody(); });
  };
  const drawBody = () => { const b = $('#drawer .drawer-body'); if (b) { b.innerHTML = body(); bindBody(); } };
  const draw = () => {
    $('#drawer').innerHTML = head() + `<div class="drawer-body">${body()}</div>`;
    $('#drawer').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; $('#drawer').querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === b)); drawBody(); });
    $('#dFM').onclick = () => openInFM(p.name, p.id, 'P');
    { const rows = rowsOf('P'); const k = rows.findIndex(r => r.id === p.id); const ix = $('#dIdx');
      if (k < 0) { $('#drawer .pnav').style.visibility = 'hidden'; } else { ix.textContent = (k + 1) + ' / ' + rows.length; $('#dPrev').disabled = k === 0; $('#dNext').disabled = k === rows.length - 1; }
      $('#dPrev').onclick = () => moveRow(-1, true); $('#dNext').onclick = () => moveRow(1, true); }
    $('#dLeg').onclick = () => legendPick(p, reopen);
    $('#dTarget').onclick = async () => { const on = TARGETS.has(p.id); await post('/api/targets', { action: on ? 'remove' : 'add', id: p.id }); await loadTargets(); toast(on ? 'Dihapus dari Target Transfer' : '⭐ Ditambahkan ke Target Transfer'); draw(); };
    $('#dWatch').onclick = async () => { await post('/api/shortlist', { action: watched() ? 'remove' : 'add', id: p.id }); await loadShort(); toast(watched() ? 'Ditambahkan ke daftar pantau' : 'Dihapus dari daftar pantau'); draw(); };
    $('#dCmp').onclick = () => { if (!COMPARE.includes(p.id)) COMPARE = [...COMPARE, p.id].slice(-3); toast(`Ditambahkan ke perbandingan (${COMPARE.length}/3)`); if (COMPARE.length >= 2) { hideDrawer(true); location.hash = 'banding'; if (location.hash === '#banding') route(); } };
    if (live) { const t = $('#liveTag'); if (t) t.style.display = ''; }
    $('#drawer').querySelectorAll('[data-abil]').forEach(b => b.onclick = () => editAbility(p, b.dataset.abil, reopen));
    bindBody();
  };
  draw();
  // Data live menyusul tanpa menahan tampilan
  pL.then(l => {
    if (!l || l.kind !== 'P' || !$('#drawer').classList.contains('show') || !$('#drawer .pro-head')) return;
    live = l; p.ca = l.ca; p.pa = l.pa; Object.assign(p.raw, l.attrs);
    if ($('#vCA')) { $('#vCA').textContent = p.ca; $('#vPA').textContent = p.pa; }
    const t = $('#liveTag'); if (t) t.style.display = '';
    if (tab === 'profil') drawBody();
  });
}

async function openStaff(id) {
  SEL = { kind: 'S', id: Number(id) }; markRow();
  const s = await api('/api/staffone/' + id);
  const live = await api('/api/live/' + id).catch(() => null);
  if (live && live.kind === 'S') { s.ca = live.ca; s.pa = live.pa; s.groups.forEach(g => g.items.forEach(a => { if (a.k in live.attrs) a.v = live.attrs[a.k]; })); }
  showDrawer(`<div class="drawer-head" style="padding-bottom:18px"><div class="ph">${ava(s.name, 60, s.id)}<div style="flex:1"><h2>${esc(s.name)}</h2><div class="meta">${esc(s.job)} · ${esc(s.club || 'Tanpa klub')} · ${s.age || '?'} th · ${esc((s.nat || [])[0] || '')}</div>
    <div class="row-flex" style="margin-top:8px"><span class="badge good">Paling cocok: ${esc(s.fits[0].name)}</span></div></div>
    <div class="fm-abil"><div><small>Kemampuan</small><span class="stars">${starsAb(s.ca)}</span><b>${s.ca}</b></div><div><small>Potensi</small><span class="stars">${starsAb(s.pa)}</span><b>${s.pa}</b></div></div>
    <button class="btn ghost" onclick="hideDrawer()">${ic('x')}</button></div></div>
  <div class="drawer-body"><div class="fm-grid">
    <div class="fm-attrs">${s.groups.filter(g => g.items.length).map(g => `<div class="fm-col"><div class="fm-col-h">${esc(g.g)}</div>${g.items.map(a => `<div class="fm-attr"><span>${esc(a.label)}</span><b class="${aCls(a.v)} edit" data-sedit="${a.k}" title="Klik untuk ubah di FM27">${a.v}</b></div>`).join('')}</div>`).join('')}</div>
    <div class="fm-side"><div class="card"><h3>⚡ Cheat Staf</h3><div class="row-flex"><button class="btn sm" data-sq="push">CA → PA (instan)</button><button class="btn sm" data-sq="max">Semua atribut 20</button><button class="btn sm" data-sq="melatih">Melatih 20</button><button class="btn sm primary" data-sq="fm">Buka di FM</button></div><p class="muted" style="font-size:12px;margin:8px 0 0">Klik angka atribut untuk mengubahnya.</p></div><div class="card"><h3>Kontrak</h3><div class="fm-attr"><span>Gaji</span><b>${wage(s.wage)}</b></div><div class="fm-attr"><span>Berakhir</span><b>${esc(s.expires || '—')}</b></div></div>
    <div class="card"><h3>Kecocokan Peran</h3>${s.fits.map(f => `<div class="fm-attr"><span>${esc(f.name)}</span><span class="stars">${stars(f.stars)}</span></div>`).join('')}</div></div>
  </div></div>`);
  const me = { kind: 'S', type: 'person', value: s.id }; const reopen = () => setTimeout(() => openStaff(s.id), 300);
  $('#drawer').querySelectorAll('[data-sq]').forEach(b => b.onclick = async () => { const q = b.dataset.sq; if (q === 'fm') return openInFM(s.name, s.id, 'S'); const r = q === 'push' ? await runCheat('staffPush', me, { stage: 'instan' }, `${s.name}: CA → PA`) : await runCheat('staffMax', me, { groups: q === 'max' ? ['melatih', 'mental', 'pengetahuan', 'medis'] : ['melatih'], level: 20 }, `${s.name}: ${b.textContent}`); if (r) reopen(); });
  $('#drawer').querySelectorAll('[data-sedit]').forEach(b => b.onclick = async () => { const v = prompt('Nilai baru (1-20):', b.textContent); if (!v) return; try { await post('/api/cheat/run', { action: 'attr', scope: { kind: 'S', type: 'person', value: s.id }, params: { key: b.dataset.sedit, value: Number(v) } }); toast('✓ Diubah di FM27'); reopen(); } catch (e) { toast('Gagal: ' + e.message); } });
}

// ---------- Panduan Rekrutmen ----------
async function pPanduan(page) {
  const all = await api('/api/guide');
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  let pos = qs.get('pos') && all.find(g => g.pos === qs.get('pos')) ? qs.get('pos') : 'FB';
  let tier = 'elite';
  const draw = async () => {
    const g = all.find(x => x.pos === pos);
    page.innerHTML = `<div class="page-head"><div><h1>Panduan Rekrutmen</h1><p>Atribut kunci tiap posisi, alasannya, dan standar minimum dari level menengah sampai kelas dunia</p></div></div>
    <div class="chips" style="margin-bottom:16px">${all.map(x => `<button class="chip ${x.pos === pos ? 'on' : ''}" data-pos="${x.pos}">${esc(x.name)}</button>`).join('')}</div>
    <div class="card ladder"><h3>Tangga Rekrutmen — ${esc(g.name)} <small>klik satu tahap untuk mencari kandidatnya</small></h3>
      <div class="lad">${g.ladder.map((L, i) => `<button class="lad-step ${tier === L.id ? 'on' : ''}" data-tier="${L.id}" style="--i:${i}">
        <span class="lad-age">${L.age[0]}${L.age[1] >= 45 ? '+' : '–' + L.age[1]} th</span><b>${L.name}</b>
        <span class="lad-req">${L.pa ? `<i>PA ≥ ${L.pa}</i>` : ''}<i>CA ≥ ${L.ca}</i><i>Kunci ≥ ${L.keyMin}</i>${L.det ? `<i>Tekad ≥ ${L.det}</i>` : ''}${L.nf ? `<i>Kebugaran ≥ ${L.nf}</i>` : ''}</span>
        ${L.paTop ? `<span class="lad-top">★ kelas dunia: PA ≥ ${L.paTop}</span>` : ''}</button>`).join('')}</div>
      <p class="lad-tip" id="ladTip">${esc((g.ladder.find(L => L.id === tier) || g.ladder[0]).tip)}</p></div>
    <div class="grid g-main">
      <div class="card"><h3>Atribut Kunci — ${esc(g.name)}</h3>
        ${g.key.map((k, i) => `<div class="guide-key"><span class="gk-n">${i + 1}</span><div><b>${esc(k.label)}</b><p>${esc(k.why)}</p></div></div>`).join('')}
        <div style="margin-top:14px"><span class="muted">Atribut penting pendukung:</span><div class="row-flex" style="margin-top:6px">${g.imp.map(k => `<span class="badge">${esc(k.label)}</span>`).join('')}</div></div>
        <div class="advice" style="margin-top:14px">💡 ${esc(g.tips)}</div></div>
      <div class="grid" style="align-content:start">
        <div class="card"><h3>Standar Minimum</h3><table class="tbl std-tbl"><colgroup><col><col style="width:62px"><col style="width:66px"><col style="width:58px"></colgroup><thead><tr><th>Level</th><th class="num">Kunci</th><th class="num">Penting</th><th class="num">CA</th></tr></thead><tbody>
          ${g.tiers.map(t => `<tr><td><b>${esc(t.name)}</b><br><small class="muted">${esc(t.desc)}</small></td><td class="num"><span class="score ${t.key >= 16 ? 's5' : t.key >= 15 ? 's4' : t.key >= 13 ? 's3' : 's2'}">≥${t.key}</span></td><td class="num">≥${t.imp}</td><td class="num">≥${t.ca}</td></tr>`).join('')}</tbody></table>
          <p class="muted" style="font-size:12.5px;margin:10px 0 0">“Kunci ≥16” berarti <b>semua</b> atribut kunci di kiri minimal 16. Atribut penting cukup 60% yang memenuhi.</p></div>
        <div class="card"><h3>Potensi Kelas Dunia (Pemain Muda)</h3><p style="margin:0;line-height:1.6;font-size:13px">${esc(g.youth.note)}</p></div>
      </div></div>
    <div class="card" style="margin-top:16px"><h3>Cari ${esc(g.name)} sesuai standar <span class="chips" id="tiers">${[['dunia', 'Kelas Dunia'], ['elite', 'Elite'], ['atas', 'Papan Atas'], ['menengah', 'Menengah'], ['muda', '⭐ Potensi Kelas Dunia']].map(([k, v]) => `<button class="chip ${k === tier ? 'on' : ''}" data-tier="${k}">${v}</button>`).join('')}</span></h3>
      <div class="filters" style="margin-bottom:12px"><div class="field"><label>Usia maks</label><input id="g_age" type="number"></div><div class="field"><label>Nilai maks (${cur()})</label><input id="g_val" type="number"></div></div>
      <div id="gres">${loading()}</div></div>`;
    page.querySelectorAll('[data-pos]').forEach(b => b.onclick = () => { pos = b.dataset.pos; draw(); });
    page.querySelectorAll('[data-tier]').forEach(b => b.onclick = () => { tier = b.dataset.tier; page.querySelectorAll('[data-tier]').forEach(x => x.classList.toggle('on', x.dataset.tier === tier)); const L = g.ladder.find(x => x.id === tier); if (L) { $('#ladTip').textContent = L.tip; $('#gres').scrollIntoView({ behavior: 'smooth', block: 'start' }); } run(); });
    let t; ['#g_age', '#g_val'].forEach(s => $(s).oninput = () => { clearTimeout(t); t = setTimeout(run, 300); });
    run();
  };
  const run = async () => {
    const p = new URLSearchParams({ pos, tier }); if ($('#g_age').value) p.set('maxAge', $('#g_age').value); if ($('#g_val').value) p.set('maxValue', $('#g_val').value);
    const d = await api('/api/guide-search?' + p);
    $('#gres').innerHTML = `<p class="muted" style="margin:0 0 10px">${d.total.toLocaleString('id')} pemain memenuhi standar · kolom kunci: ${d.keys.map(esc).join(', ')}</p>` + (d.rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th><th class="num">Usia</th><th>CA / PA</th>${d.keys.map(k => `<th class="num" title="${esc(k)}">${esc(k.split(' ')[0].slice(0, 6))}</th>`).join('')}<th class="num">Rata²</th><th class="num">Nilai</th></tr></thead><tbody>
      ${d.rows.map(r => `<tr class="click" data-id="${r.id}"><td><div class="pname">${ava(r.name, 0, r.id)}<div><b>${esc(r.name)}</b><small>${logo(r.clubId)}${esc(r.club)}</small></div></div></td><td class="num">${r.age}</td><td>${capa(r.ca, r.pa)}</td>${r.keyVals.map(v => `<td class="num"><b class="${aCls(v)}" style="padding:1px 6px;border-radius:5px">${v}</b></td>`).join('')}<td class="num"><b>${r.keyAvg}</b></td><td class="num">${money(r.value)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty" style="padding:24px">Tidak ada pemain yang memenuhi standar ini. Coba level di bawahnya.</div>');
  };
  draw();
}

// ---------- Navigasi daftar dengan panah (ala Genie Scout) ----------
let SEL = null;
const rowsOf = kind => { const attr = kind === 'S' ? 'data-staff' : 'data-id'; const seen = new Set(); return [...document.querySelectorAll('#page [' + attr + ']')].filter(el => el.offsetParent !== null).map(el => ({ el, id: Number(el.getAttribute(attr)) })).filter(r => r.id && !seen.has(r.id) && seen.add(r.id)); };
function markRow() {
  document.querySelectorAll('.row-cur').forEach(el => el.classList.remove('row-cur'));
  if (!SEL) return; const r = rowsOf(SEL.kind).find(x => x.id === SEL.id);
  if (r) { r.el.classList.add('row-cur'); r.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}
const openRow = c => (c.kind === 'S' ? openStaff(c.id) : openPlayer(c.id));
function moveRow(step, open) {
  const kind = SEL ? SEL.kind : (rowsOf('P').length ? 'P' : 'S'); const rows = rowsOf(kind); if (!rows.length) return;
  let i = SEL ? rows.findIndex(r => r.id === SEL.id) : -1;
  i = i < 0 ? (step > 0 ? 0 : rows.length - 1) : Math.max(0, Math.min(rows.length - 1, i + step));
  if (SEL && rows[i].id === SEL.id) { toast(step > 0 ? 'Sudah pemain terakhir di daftar' : 'Sudah pemain pertama di daftar', 'info'); return; }
  SEL = { kind, id: rows[i].id }; markRow();
  if (open) openRow(SEL);
}
// Drawer ikut riwayat: tombol Back (mouse/keyboard/←) menutup profil dulu, baru kembali ke halaman sebelumnya
function showDrawer(html) {
  const wasOpen = $('#drawer').classList.contains('show');
  $('#drawer').innerHTML = html; $('#drawer').classList.add('show'); $('#scrim').classList.add('show');
  if (!wasOpen) history.pushState({ drawer: true }, '');
}
function hideDrawer(fromHistory) {
  if (!$('#drawer').classList.contains('show')) return;
  $('#drawer').classList.remove('show'); $('#scrim').classList.remove('show');
  if (!fromHistory && history.state && history.state.drawer) history.back();
}
window.addEventListener('popstate', () => { if ($('#drawer').classList.contains('show')) hideDrawer(true); });
const goBack = () => { if ($('#drawer').classList.contains('show')) hideDrawer(); else history.back(); };
window.hideDrawer = hideDrawer;
$('#scrim').onclick = () => hideDrawer();

// ---------- Pusat Cheat (langsung ke memori FM27) ----------
let LISTS = null;
// Terapkan fokus latihan ke FM. Bila plugin belum punya "contoh" event ganti-fokus di sesi FM ini, pengguna diminta
// mengganti fokus satu pemain di FM; Asisten menunggu sampai contoh itu tertangkap lalu melanjutkan otomatis.
async function applyProgramFM(starts) { return post('/api/latihan/terapkan-program', { starts }); }
const PR_CAT = { 0: 'pre', 1: 'tak', 2: 'lag', 3: 'mix', 4: 'dev' };
const PR_FX = [['Pemahaman Taktik', 'Taktik'], ['Risiko Cedera', 'Cedera'], ['Kelelahan', 'Lelah'], ['Ketajaman', 'Tajam'], ['Kebahagiaan', 'Senang']];
// ---------- Jadwal sesi harian → FM lewat Teknik Oda (minggu ini / N minggu / setengah musim / semusim) ----------
const ODA_WHY = { 'mac-gunu': 'hari laga', 'mac-ertesi': 'sehari setelah laga, dikunci FM untuk pemulihan', 'fm-degismis': 'jadwal FM berubah', 'gecti': 'hari sudah lewat', 'kilitli': 'dikunci FM', 'hafta-bulunamadi': 'minggu tidak ada' };
function odaLatihanHTML() {
  return '<div class="card" id="odaLat"><h3 style="margin:0 0 4px">📆 Terapkan jadwal harian ke FM <small>lewat Teknik Oda, seperti di Oda</small></h3>'
    + '<p class="muted" style="margin:0 0 10px;font-size:12.5px">Sesi harian rekomendasi Asisten (metode di halaman ini) dipasang ke jadwal FM per slot. Oda menolak sendiri hari laga, minggu yang dikunci FM, dan slot yang berubah sejak dibaca. Bisa dibatalkan.</p>'
    + '<div class="chips" id="olRange" style="margin-bottom:8px"><button class="chip on" data-r="minggu">Minggu ini</button><button class="chip" data-r="n">Beberapa minggu</button><button class="chip" data-r="setengah">Setengah musim</button><button class="chip" data-r="semusim">Semusim penuh</button>'
    + '<input class="inp" id="olN" type="number" min="1" max="38" value="4" style="width:70px;display:none" title="Jumlah minggu"></div>'
    + '<div class="row-flex" style="gap:8px"><button class="btn" id="olPrev">🔍 Pratinjau</button><button class="btn primary" id="olGo">Terapkan ke FM</button><button class="btn" id="olUndo" title="Kembalikan sesi yang terakhir diterapkan">↩️ Batalkan terakhir</button></div>'
    + '<div id="olOut" style="margin-top:10px;font-size:13px"></div></div>';
}
function bindOdaLatihan(page) {
  const box = page.querySelector('#odaLat'); if (!box) return;
  let range = 'minggu';
  box.querySelectorAll('#olRange [data-r]').forEach(b => b.onclick = () => { range = b.dataset.r; box.querySelectorAll('#olRange .chip').forEach(x => x.classList.toggle('on', x === b)); box.querySelector('#olN').style.display = range === 'n' ? '' : 'none'; });
  const out = box.querySelector('#olOut');
  const show = d => {
    if (!d.ok) { out.innerHTML = '<span class="badge bad">Gagal</span> ' + esc(d.error || '') + (d.changes ? '<div class="muted" style="margin-top:4px">' + d.changes + ' sesi menunggu diterapkan di ' + d.readable + ' minggu. Tidak ada yang dikirim ke FM.</div>' : ''); return; }
    const weeks = d.rows.filter(x => x.summary || x.status);
    const det = d.rows.filter(x => x.date);
    out.innerHTML = '<div><b>' + d.readable + '</b> dari ' + d.weeks + ' minggu terbaca di FM · <b>' + d.changes + '</b> sesi ' + (d.dry ? 'akan diubah' : 'dikirim') + (d.applied != null ? ' · <b>' + d.applied + '</b> diterapkan' + (d.failed && d.failed.length ? ', ' + d.failed.length + ' ditolak FM' : '') : '') + '</div>'
      + '<div style="margin:6px 0">' + weeks.map(w => '<span class="badge ' + (w.status === 'dikunci FM' ? 'warn' : /diubah/.test(w.status) ? 'ok' : '') + '" style="margin:2px" title="' + esc(w.program || '') + '">' + esc(w.week) + ': ' + esc(w.status) + '</span>').join('') + '</div>'
      + (d.note ? '<div class="muted">' + esc(d.note) + '</div>' : '')
      + (d.stop ? '<div class="bad">⚠️ Terhenti: ' + esc(d.stop) + '. Yang sudah masuk tetap bisa dibatalkan.</div>' : '')
      + (d.failed && d.failed.length ? '<div class="muted">Ditolak: ' + d.failed.map(f => esc(f.gun + ' slot ' + (f.sira + 1) + ' (' + (ODA_WHY[f.neden] || f.neden || '?') + ')')).join(', ') + '</div>' : '')
      + (det.length ? '<details' + (d.dry ? ' open' : '') + '><summary class="muted">Rincian sesi (' + det.length + ')</summary><div style="max-height:260px;overflow:auto">' + det.slice(0, 300).map(x => '<div>' + esc(x.date) + ' · sesi ' + (x.slot + 1) + ': ' + esc(x.from) + ' → <b>' + esc(x.to) + '</b></div>').join('') + '</div></details>' : '');
  };
  const call = async (dry) => {
    const n = Number(box.querySelector('#olN').value) || 4;
    out.innerHTML = loading(dry ? 'Membaca jadwal FM lewat Teknik Oda…' : 'Memasang jadwal ke FM… (semusim bisa beberapa menit)');
    try { show(await post('/api/latihan/oda', { range, n, dry })); } catch (e) { out.innerHTML = '<span class="badge bad">Gagal</span> ' + esc(e.message); }
  };
  box.querySelector('#olPrev').onclick = () => call(true);
  box.querySelector('#olGo').onclick = async () => { const lbl = { minggu: 'minggu ini', n: box.querySelector('#olN').value + ' minggu', setengah: 'setengah musim', semusim: 'semusim penuh' }[range]; if (!(await ask({ icon: '📆', title: 'Pasang jadwal harian ' + lbl + ' ke FM?', body: 'Sesi yang berbeda dari rekomendasi Asisten akan diganti lewat Teknik Oda. Simpan game dulu. Bisa dibatalkan dengan ↩️ Batalkan terakhir.', ok: 'Ya, pasang' }))) return; call(false); };
  box.querySelector('#olUndo').onclick = async () => { if (!(await ask({ icon: '↩️', title: 'Kembalikan sesi yang terakhir diterapkan?', ok: 'Kembalikan' }))) return; out.innerHTML = loading('Mengembalikan…'); try { const d = await post('/api/latihan/oda', { undo: true }); out.innerHTML = d.ok ? '✓ ' + d.applied + ' sesi dikembalikan' : '<span class="badge bad">Gagal</span> ' + esc(d.error || ''); } catch (e) { out.innerHTML = esc(e.message); } };
}
function programHTML(pr) {
  if (!pr || !pr.ok) return pr && pr.error ? '<div class="card"><p class="muted">Program mingguan: ' + esc(pr.error) + '</p></div>' : '';
  const te = pr.te;
  const todo = pr.weeks.filter(w => w.editable && !w.same).length;
  const card = w => {
    const done = pr.applied && pr.applied[w.start];
    const fx = PR_FX.filter(([k]) => w.pick.fx[k] != null).map(([k, l]) => { const v = w.pick.fx[k]; const cl = k === 'Risiko Cedera' || k === 'Kelelahan' || !v ? '' : v > 0 ? 'up' : 'dn'; return '<span class="' + cl + '" title="' + esc(k) + '">' + l + ' ' + (v > 0 ? '+' : '') + v + '</span>'; }).join('');
    return '<div class="pr-w ' + PR_CAT[w.pick.cat] + (w.same ? ' same' : '') + '">'
      + '<div class="pr-h"><b>' + esc(w.label) + '</b><span class="pr-n" title="Jumlah laga">' + (w.n ? '⚽'.repeat(Math.min(3, w.n)) : 'tanpa laga') + '</span></div>'
      + '<div class="pr-g">' + (w.games.length ? w.games.map(g => '<span>' + esc(g.tgl) + ' · ' + esc(g.rakip) + ' <small>' + esc(g.kisa || '') + '</small></span>').join('') : '<span class="muted">—</span>') + '</div>'
      + '<div class="pr-cat">' + esc(w.pick.catName) + '</div><div class="pr-p">' + esc(w.pick.name) + '</div>'
      + (fx ? '<div class="pr-fx">' + fx + '</div>' : '')
      + '<div class="pr-why">' + w.why.map(esc).join('<br>') + '</div>'
      + '<div class="pr-st">' + (w.same ? '✓ FM sudah memakai program ini' : w.current ? '<b>FM sekarang:</b> ' + esc(w.current.name) : 'Program FM belum terbaca')
      + (!w.editable ? ' <small class="muted">(minggu berjalan — dikunci FM)</small>' : !w.same ? ' <button class="btn sm" data-prone="' + w.start + '">Pasang minggu ini</button>' : '')
      + (done && !w.same ? '<br><small class="muted">Dipasang ' + esc(done.at.slice(11, 16)) + ' — tunggu Teknik Oda membaca ulang</small>' : '') + '</div></div>';
  };
  return '<div class="card pr-card"><div class="pr-top"><div><h3 style="margin:0">📅 Program Mingguan FM27 <small>satu program per minggu, cara Toby</small></h3>'
    + '<p class="muted" style="margin:4px 0 0;font-size:12.5px">Dipilih dari jumlah laga, fase pramusim, pemahaman taktik (TE) dan cedera. ' + (pr.source === 'oda' ? 'Kalender & katalog program dibaca dari FM lewat plugin Teknik Oda.' : '⚠️ Kalender FM belum terbaca — buka Teknik Oda → Latihan sekali agar bisa dipasang ke FM.') + '</p></div>'
    + '<div class="row-flex">' + (te ? '<span class="badge ' + (Math.min(te.ip, te.oop) < 50 ? 'bad' : 'ok') + '" title="Pemahaman taktik (Teknik Oda) per ' + esc(te.tarih) + '">TE ' + te.genel + ' · dengan bola ' + te.ip + ' · tanpa bola ' + te.oop + '</span>' : '') + (pr.inj ? '<span class="badge warn">' + pr.inj + ' cedera</span>' : '')
    + '</div></div>'
    + '<div class="pr-warn" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>Dipasang lewat Teknik Oda, jalur yang sama dengan Toby. Simpan game dulu; setiap pemasangan bisa dikembalikan.</span>'
    + (todo && pr.source === 'oda' ? '<button class="btn sm primary" id="prAll">Pasang ' + todo + ' minggu</button>' : '') + '<button class="btn sm" id="prUndo">↩️ Kembalikan terakhir</button></div>'
    + '<div class="pr-grid">' + pr.weeks.map(card).join('') + '</div></div>';
}
function bindProgram(page, reload) {
  const go = async (starts, btn) => {
    if (btn) { btn.disabled = true; btn.textContent = 'Memasang…'; }
    try {
      const r = await applyProgramFM(starts);
      const fl = r.failed && r.failed.length ? r.failed : null;
      const sk = r.skip && r.skip.length ? r.skip : null;
      if (!r.ok) toast('Gagal: ' + r.error, 'err');
      else if (fl || sk) await ask({ icon: r.applied ? '📅' : '⚠️', title: r.applied ? r.applied + ' minggu dipasang di FM' : 'Tidak ada minggu yang dipasang', ok: 'Tutup', cancel: null,
        body: '<div style="text-align:left;font-size:13px;line-height:1.6">' + (r.weeks || []).map(w => '<div>✓ <b>' + esc(w.week) + '</b>: ' + esc(w.name) + '</div>').join('') + [...(sk || []), ...(fl || [])].map(w => '<div>⚠️ <b>' + esc(w.week) + '</b>: ' + esc(w.why) + '</div>').join('') + '</div>' });
      else toast(r.applied ? '✓ Program ' + r.applied + ' minggu dipasang di FM' : (r.msg || 'Tidak ada perubahan'), r.applied ? 'ok' : 'info');
    } catch (e) { toast('Gagal: ' + e.message); }
    reload();
  };
  const okAsk = n => ask({ icon: '📅', title: 'Pasang program ' + n + ' ke FM?', ok: 'Pasang', body: '<p>Program dipasang lewat Teknik Oda. Simpan game di FM dulu. Bisa dikembalikan dengan <b>↩️ Kembalikan terakhir</b>.</p>' });
  page.querySelectorAll('[data-prone]').forEach(b => b.onclick = async () => { if (await okAsk('minggu ini')) go([b.dataset.prone], b); });
  const all = page.querySelector('#prAll'); if (all) all.onclick = async () => { if (await okAsk('semua minggu yang berbeda')) go([], all); };
  const un = page.querySelector('#prUndo'); if (un) un.onclick = async () => {
    if (!await ask({ icon: '↩️', title: 'Kembalikan program yang terakhir dipasang?', ok: 'Kembalikan' })) return;
    un.disabled = true; try { const r = await post('/api/latihan/terapkan-program', { undo: true }); toast(r.ok ? '✓ ' + r.applied + ' minggu dikembalikan' : 'Gagal: ' + r.error, r.ok ? 'ok' : 'err'); } catch (e) { toast('Gagal: ' + e.message, 'err'); } reload();
  };
}
async function applyFocusFM(payload) {
  let r = await post('/api/latihan/terapkan-individu', payload);
  if (r.ok || !r.needTemplate) return r;
  const ov = document.createElement('div'); ov.className = 'modal-bg'; ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9999';
  ov.innerHTML = '<div class="card" style="max-width:520px;padding:22px 24px"><h3 style="margin-top:0">🎯 Satu langkah di FM dulu</h3><p style="line-height:1.6">Setiap kali FM dibuka, Asisten perlu melihat <b>satu kali</b> cara FM mengganti fokus latihan.</p><ol style="line-height:1.8;margin:0 0 12px 18px"><li>Buka FM → profil <b>pemain mana saja</b> di klub Anda</li><li>Tab <b>Latihan</b> → ganti <b>Fokus Tambahan</b> (pilihan apa pun)</li></ol><p class="muted" id="afWait" style="margin:0 0 14px">⏳ Menunggu… Asisten akan melanjutkan sendiri.</p><button class="btn" id="afCancel">Batal</button></div>';
  document.body.appendChild(ov); let stop = false; ov.querySelector('#afCancel').onclick = () => { stop = true; };
  const t0 = Date.now();
  try {
    while (!stop && Date.now() - t0 < 300000) {
      await new Promise(z => setTimeout(z, 2500)); if (stop) break;
      let c; try { c = await api('/api/jembatan/punya?id=1280659764'); } catch { continue; }
      if (c.error && !c.ok) { ov.querySelector('#afWait').textContent = '⚠️ ' + c.error; continue; }
      if (c.punya) { ov.querySelector('#afWait').textContent = '✓ Tertangkap! Menerapkan ke semua pemain…'; r = await post('/api/latihan/terapkan-individu', payload); return r; }
    }
    return { ok: false, error: stop ? 'Dibatalkan' : 'Waktu habis (5 menit) — coba lagi setelah mengganti fokus satu pemain di FM.' };
  } finally { ov.remove(); }
}
// Push Latihan: latihan individu tercepat ke PA lewat Teknik Oda (bukan cheat, tersedia di semua mode)
async function pushLatihan(ids, who) {
  if (!ids || !ids.length) { toast('Tidak ada pemain klub Anda dalam cakupan', 'info'); return; }
  if (!(await ask({ icon: '🏋️', title: 'Push latihan ke PA: ' + who + '?', body: 'Asisten memasang <b>peran latihan</b> sesuai posisi & peran terbaik, <b>fokus tambahan</b> yang paling menutup kekurangan atribut kunci terhadap target PA, dan <b>intensitas</b> (ganda untuk pemain muda yang segar & tidak rawan cedera). Ditulis lewat plugin Teknik Oda, sama seperti mengatur di FM. Jangan saat laga berlangsung.', ok: 'Ya, pasang' }))) return;
  toast('Memasang latihan lewat Teknik Oda…', 'info');
  try {
    const r = await post('/api/latihan/push', { ids });
    if (!r.ok && r.error) { toast('Gagal: ' + r.error); return; }
    const done = (r.rows || []).filter(x => x.uygulandi), fail = (r.rows || []).filter(x => x.label && !x.uygulandi), same = (r.rows || []).filter(x => x.sudah);
    const li = done.slice(0, 12).map(x => `<div>✅ <b>${esc(x.name)}</b>: ${esc(x.label)}${x.once ? ` <small class="muted">(sebelumnya ${esc(x.once)})</small>` : ''}</div>`).join('')
      + fail.slice(0, 6).map(x => `<div>⚠️ <b>${esc(x.name)}</b>: ${esc(x.label)} <small class="muted">${esc(x.neden || 'ditolak FM')}</small></div>`).join('')
      + (same.length ? `<div class="muted">✔ ${same.length} pemain sudah sesuai rekomendasi</div>` : '') + ((r.skipped || []).length ? `<div class="muted">Dilewati: ${r.skipped.map(s => esc(s.name + ' (' + s.why + ')')).join(', ')}</div>` : '');
    await ask({ icon: '🏋️', title: `Push latihan: ${done.length} perubahan${fail.length ? ', ' + fail.length + ' gagal' : ''}`, body: `<div style="text-align:left;font-size:13px;line-height:1.6;max-height:50vh;overflow:auto">${li || 'Tidak ada yang diubah.'}</div>`, ok: 'Tutup', cancel: 'OK' });
  } catch (e) { toast('Gagal: ' + e.message); }
}
window.pushLatihan = pushLatihan;
// ---------- Posisi & Trait (ala FM Live Editor): pilih posisi → isi trait yang cocok dengan atributnya ----------
function traitCard(D, p, reopen) {
  const host = D.querySelector('.grid.g2'); if (!host || D.querySelector('#trCard') || !p.id) return;
  const el = document.createElement('div'); el.className = 'card'; el.id = 'trCard'; el.style.gridColumn = '1 / -1';
  el.innerHTML = '<h3>🎯 Posisi & Trait <small>pilih posisi, isi trait yang cocok dengan atributnya, lalu terapkan</small></h3><div id="trBody" class="muted">Membaca trait dari FM…</div>';
  host.appendChild(el);
  let sel = new Set(), d = null;
  const draw = () => {
    const sug = new Set(d.suggest.map(s => s.bit)), cur = new Set(d.cur || []);
    $('#trBody').className = '';
    $('#trBody').innerHTML = `<div class="row-flex" style="gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><label class="muted">Posisi</label><select id="trPos">${d.positions.map(([k, l]) => `<option value="${k}"${k === d.pos ? ' selected' : ''}>${esc(l)} (${k})</option>`).join('')}</select>
      <button class="btn primary" id="trFill">✨ Isi trait yang cocok</button><button class="btn" id="trCur">↺ Trait sekarang</button><button class="btn" id="trClr">Kosongkan</button>
      <span class="muted" id="trCnt"></span></div>
      ${d.live ? '' : '<p class="note warn">Trait sekarang tidak terbaca dari memori FM (FM tertutup?). Daftar di bawah belum mencerminkan trait aslinya.</p>'}
      <div class="tr-sug">${d.suggest.map(s => `<div><b>${esc(s.name)}</b> <small class="muted">${esc(s.en)} · ${esc(s.why)}</small></div>`).join('') || '<span class="muted">Tidak ada saran untuk posisi ini.</span>'}</div>
      <div class="tr-grid">${d.list.map(t => `<label class="tr-it${sug.has(t.bit) ? ' sug' : ''}${t.bad ? ' bad' : ''}${cur.has(t.bit) ? ' cur' : ''}" title="${esc(t.en)}"><input type="checkbox" data-tb="${t.bit}"${sel.has(t.bit) ? ' checked' : ''}><span>${esc(t.id)}</span></label>`).join('')}</div>
      <div class="row-flex" style="margin-top:10px;gap:10px;align-items:center"><button class="btn primary" id="trGo">Terapkan ke FM27</button><small class="muted">Hijau = disarankan · garis = trait sekarang · merah = trait buruk. FM biasanya maksimal 5–6 trait. Bisa dibatalkan di Riwayat.</small></div>`;
    const cnt = () => { const n = sel.size; $('#trCnt').textContent = n + ' trait dipilih' + (n > 6 ? ' — terlalu banyak' : ''); };
    cnt();
    el.querySelectorAll('[data-tb]').forEach(c => c.onchange = () => { const b = Number(c.dataset.tb); c.checked ? sel.add(b) : sel.delete(b); cnt(); });
    $('#trPos').onchange = e => load(e.target.value, false);
    $('#trFill').onclick = () => { sel = new Set(d.suggest.map(s => s.bit)); draw(); };
    $('#trCur').onclick = () => { sel = new Set(d.cur || []); draw(); };
    $('#trClr').onclick = () => { sel = new Set(); draw(); };
    $('#trGo').onclick = async () => {
      const names = d.list.filter(t => sel.has(t.bit)).map(t => t.id);
      if (!(await ask({ icon: '🎯', title: `Pasang ${names.length} trait ke ${esc(p.name)}?`, body: names.length ? names.map(esc).join('<br>') : 'Semua trait dihapus.', ok: 'Ya, terapkan' }))) return;
      try { const r = await post('/api/trait/' + p.id, { bits: [...sel] }); if (r.error) return toast('Gagal: ' + r.error); toast(r.msg && !r.ok ? r.msg : '🎯 Trait diterapkan', r.ok ? 'ok' : 'info'); load(d.pos, true); } catch (e) { toast('Gagal: ' + e.message); }
    };
  };
  const load = async (pos, resetSel) => { try { d = await api('/api/trait/' + p.id + (pos ? '?pos=' + pos : '')); if (resetSel || !sel.size) sel = new Set(d.cur || []); draw(); } catch (e) { $('#trBody').textContent = 'Gagal: ' + e.message; } };
  load(null, true);
}
// ---------- High CA weight (ala FM Live Editor): atribut kunci posisi ±, CA ikut rekomendasi (RCA) ----------
const CAW_POS = [['GK', 'Kiper'], ['DC', 'Bek Tengah'], ['FB', 'Bek Sayap'], ['WB', 'Wing Back'], ['DM', 'Gel. Bertahan'], ['MC', 'Gel. Tengah'], ['WM', 'Gel. Sayap'], ['AMC', 'Gel. Serang'], ['W', 'Penyerang Sayap'], ['ST', 'Penyerang']];
function caWeightCard(D, p, reopen) {
  const host = D.querySelector('.grid.g2'); if (!host || D.querySelector('#cawCard') || !p.id) return;
  const st = { pos: p.bp || 'ST', step: 1, withCA: true };
  const el = document.createElement('div'); el.className = 'card'; el.id = 'cawCard';
  el.innerHTML = '<h3>⚖️ High CA weight <small>atribut kunci posisi naik/turun, CA ikut rekomendasi</small></h3>'
    + '<div class="row-flex" style="gap:8px;flex-wrap:wrap;align-items:center"><select id="cawPos">' + CAW_POS.map(([k, v]) => '<option value="' + k + '"' + (k === st.pos ? ' selected' : '') + '>' + v + ' (' + k + ')</option>').join('') + '</select>'
    + '<button class="btn sm" data-cs="-1">−</button><b id="cawStep" style="min-width:34px;text-align:center">+1</b><button class="btn sm" data-cs="1">+</button>'
    + '<label class="chk"><input type="checkbox" id="cawCA" checked> CA ikut rekomendasi</label></div>'
    + '<div id="cawPrev" class="muted" style="margin:8px 0;font-size:13px">Menghitung…</div>'
    + '<div id="cawAll" style="font-size:12px;margin-bottom:8px"></div>'
    + '<button class="btn primary" id="cawGo">Terapkan ke FM27</button> <small class="muted">Bisa dibatalkan di Riwayat.</small>';
  host.appendChild(el);
  const prev = async () => {
    $('#cawStep').textContent = (st.step > 0 ? '+' : '') + st.step;
    try {
      const d = await api('/api/rca/' + p.id + '?pos=' + st.pos + '&step=' + st.step);
      const diff = Object.entries(d.diff).map(([k, [o, n]]) => esc(LBL[k] || k) + ' ' + o + '→<b>' + n + '</b>').join(', ');
      $('#cawPrev').innerHTML = 'CA sekarang <b>' + d.ca + '</b> · RCA ' + st.pos + ' sekarang <b>' + d.rcaNow + '</b> → setelah ' + (st.step > 0 ? '+' : '') + st.step + ': <b>' + d.rcaNew + '</b>' + (st.withCA ? ' (CA akan menjadi ' + d.rcaNew + (d.rcaNew > d.pa ? ', PA ikut naik' : '') + ')' : '') + '<br>' + (diff || 'Tidak ada atribut yang berubah');
      $('#cawAll').innerHTML = 'RCA per posisi: ' + Object.entries(d.all).map(([k, v]) => '<span class="badge ' + (k === st.pos ? 'good' : 'ok') + '" style="margin:2px">' + k + ' ' + v + '</span>').join('');
    } catch (e) { $('#cawPrev').textContent = 'Gagal: ' + e.message; }
  };
  el.querySelector('#cawPos').onchange = e => { st.pos = e.target.value; prev(); };
  el.querySelectorAll('[data-cs]').forEach(b => b.onclick = () => { st.step = Math.max(-5, Math.min(5, st.step + Number(b.dataset.cs))) || (Number(b.dataset.cs) > 0 ? 1 : -1); prev(); });
  el.querySelector('#cawCA').onchange = e => { st.withCA = e.target.checked; prev(); };
  el.querySelector('#cawGo').onclick = async () => {
    if (!(await ask({ icon: '⚖️', title: 'Terapkan High CA weight ' + st.pos + ' ' + (st.step > 0 ? '+' : '') + st.step + '?', body: p.name + ': atribut kunci posisi ' + st.pos + ' diubah' + (st.withCA ? ' dan CA disesuaikan ke rekomendasi' : '') + '. Bisa dibatalkan di Riwayat.', ok: 'Ya, terapkan' }))) return;
    try { const r2 = await post('/api/cheat/run', { action: 'caweight', scope: { kind: 'P', type: 'person', value: p.id }, params: { pos: st.pos, step: st.step, withCA: st.withCA } }); toast(r2.msg && !r2.ok ? r2.msg : '✓ ' + Object.keys(r2.changed || {}).length + ' atribut diubah' + (r2.ca ? ' · CA ' + r2.ca : ''), r2.ok ? 'ok' : 'info'); reopen(); }
    catch (e) { toast('Gagal: ' + e.message); }
  };
  prev();
}
// ---------- Template pemain (ala FM Live Editor) ----------
const TPL_OPTS = [['capa', 'CA/PA', true], ['attrs', 'Atribut', true], ['hidden', 'Tersembunyi', true], ['pers', 'Kepribadian', true], ['traits', 'Trait', true], ['pos', 'Posisi', false], ['feet', 'Kaki', false]];
function templateCard(D, p, reopen) {
  const host = D.querySelector('.grid.g2'); if (!host || D.querySelector('#tplCard') || !p.id) return;
  const el = document.createElement('div'); el.className = 'card'; el.id = 'tplCard';
  el.innerHTML = '<h3>📋 Template pemain <small>terapkan paket atribut/trait/kepribadian, atau simpan pemain ini</small></h3>'
    + '<div class="row-flex" style="gap:8px;flex-wrap:wrap"><select id="tplSel" style="min-width:220px"><option>Memuat…</option></select><button class="btn sm" id="tplSave" title="Ambil atribut, trait, kepribadian, posisi & CA/PA pemain ini dari FM lalu simpan sebagai template (hanya membaca)">💾 Simpan pemain ini</button></div>'
    + '<div class="row-flex" style="gap:10px;flex-wrap:wrap;margin:8px 0">' + TPL_OPTS.map(([k, l, on]) => '<label class="chk"><input type="checkbox" data-to="' + k + '"' + (on ? ' checked' : '') + '> ' + l + '</label>').join('')
    + '<label class="chk" title="Bila CA/PA tidak ikut diterapkan: atribut template diskalakan ke CA pemain ini"><input type="checkbox" id="tplScale" checked> Skala ke CA pemain ini</label></div>'
    + '<button class="btn primary" id="tplGo">Terapkan template</button> <small class="muted">Bisa dibatalkan di Riwayat. Kelola template di Pusat Cheat → Template Pemain.</small>';
  host.appendChild(el);
  const fill = list => { el.querySelector('#tplSel').innerHTML = list.map(t => '<option value="' + esc(t.id) + '">' + esc(t.name) + (t.builtin ? ' (bawaan)' : '') + (t.ca ? ' · CA ' + t.ca + '/' + t.pa : '') + '</option>').join(''); };
  api('/api/template').then(fill).catch(() => fill([]));
  el.querySelector('#tplSave').onclick = async () => {
    const name = prompt('Nama template:', p.name); if (name == null) return;
    try { const r2 = await post('/api/template', { action: 'save', id: p.id, name }); if (r2.error) return toast('Gagal: ' + r2.error); fill(r2.list); toast('💾 Template "' + name + '" disimpan', 'ok'); } catch (e) { toast('Gagal: ' + e.message); }
  };
  el.querySelector('#tplGo').onclick = async () => {
    const tpl = el.querySelector('#tplSel').value, nm = el.querySelector('#tplSel').selectedOptions[0]?.textContent || tpl;
    const opts = {}; el.querySelectorAll('[data-to]').forEach(c => { opts[c.dataset.to] = c.checked; }); opts.scale = el.querySelector('#tplScale').checked;
    const parts = TPL_OPTS.filter(([k]) => opts[k]).map(([, l]) => l).join(', ') || 'tidak ada bagian';
    if (!(await ask({ icon: '📋', title: 'Terapkan "' + nm + '" ke ' + p.name + '?', body: 'Bagian yang ditimpa: <b>' + esc(parts) + '</b>.' + (!opts.capa && opts.scale ? ' Atribut diskalakan ke CA ' + p.ca + '.' : '') + ' Bisa dibatalkan di Riwayat.', ok: 'Ya, terapkan' }))) return;
    try { const r2 = await post('/api/cheat/run', { action: 'template', scope: { kind: 'P', type: 'person', value: p.id }, params: { tpl, opts } }); toast('✓ Template ' + (r2.template || '') + ' diterapkan', 'ok'); reopen(); } catch (e) { toast('Gagal: ' + e.message); }
  };
}
async function pTemplate(page) {
  const G = { Teknik: ['Crossing', 'Dribbling', 'Finishing', 'FirstTouch', 'Heading', 'LongShots', 'Marking', 'Passing', 'Tackling', 'Technique'], Mental: ['Anticipation', 'Composure', 'Concentration', 'Decisions', 'Determination', 'Flair', 'OffTheBall', 'Positioning', 'Teamwork', 'Vision', 'WorkRate'], Fisik: ['Acceleration', 'Agility', 'Balance', 'JumpingReach', 'NaturalFitness', 'Pace', 'Stamina', 'Strength'] };
  const avg = (at, ks) => { const v = ks.map(k => at[k]).filter(x => Number.isFinite(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
  page.innerHTML = `<div class="page-head"><div><h1>Template Pemain</h1><p>Paket atribut, trait, kepribadian, posisi & CA/PA yang bisa dipasang ke pemain mana pun. Simpan template dari tab ✏️ Editor di profil pemain.</p></div></div>
    <div class="tpl-bar card"><label class="btn">📂 Impor template (.json)<input type="file" id="tplImp" accept=".json,application/json" style="display:none"></label>
      <input id="tplQ" class="inp" placeholder="Cari template…" style="min-width:200px">
      <span class="muted" style="font-size:12.5px">Cara membuat: buka profil pemain → ✏️ Editor → 📋 Template pemain → Simpan.</span></div>
    <div id="tplList" class="tpl-grid">${loading()}</div>`;
  const sq = await api('/api/squad').catch(() => ({ rows: [] }));
  let LIST = [];
  const card = (t, det) => {
    const at = (det && det.attrs) || {}, bars = Object.entries(G).map(([n, ks]) => { const v = avg(at, ks); return v == null ? '' : `<div class="tpl-b"><small>${n}</small><i><u style="width:${(v / 20) * 100}%"></u></i><b>${v.toFixed(1)}</b></div>`; }).join('');
    const top = Object.entries(at).filter(([k]) => ![].concat(...Object.values(G)).includes(k) ? false : true).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => `<span class="badge good">${esc(k)} ${v}</span>`).join(' ');
    return `<div class="card tpl-card" data-t="${esc(t.id)}"><div class="tpl-h"><div class="tpl-ic">${t.builtin ? '⭐' : '📋'}</div><div style="flex:1;min-width:0"><b>${esc(t.name)}</b>${t.builtin ? ' <span class="badge ok">bawaan</span>' : ''}<small class="muted">${t.info ? esc(t.info) : [t.pos ? 'Posisi ' + esc(t.pos) : '', t.from ? 'dari ' + esc(t.from) : '', t.at ? new Date(t.at).toLocaleDateString(LOC) : '', t.traits ? 'dengan trait' : ''].filter(Boolean).join(' · ')}</small></div>
      ${t.ca ? `<div class="tpl-ca"><b>${t.ca}</b><small>CA</small></div><div class="tpl-ca"><b>${t.pa}</b><small>PA</small></div>` : ''}</div>
      ${bars ? `<div class="tpl-bars">${bars}</div>` : ''}${top ? `<div class="tpl-top">${top}</div>` : ''}
      <div class="tpl-apply"><input class="inp" list="tplPl" placeholder="Pasang ke pemain klub Anda…" data-pl><button class="btn primary sm" data-go>Terapkan</button></div>
      <div class="tpl-opts">${TPL_OPTS.map(([k, l, on]) => `<label class="chk"><input type="checkbox" data-to="${k}"${on ? ' checked' : ''}> ${l}</label>`).join('')}<label class="chk"><input type="checkbox" data-scale checked> Skala ke CA pemain</label></div>
      <div class="tpl-act"><button class="btn sm" data-exp>⬇️ Ekspor</button>${t.builtin ? '' : '<button class="btn sm" data-del>🗑️ Hapus</button>'}</div></div>`;
  };
  const draw = async list => {
    LIST = list; const q = ($('#tplQ').value || '').toLowerCase();
    const show = list.filter(t => !q || (t.name || '').toLowerCase().includes(q));
    const dets = await Promise.all(show.map(t => api('/api/template/' + t.id).catch(() => null)));
    $('#tplList').innerHTML = `<datalist id="tplPl">${(sq.rows || []).map(x => `<option value="${esc(x.name)}">${esc(x.bpLabel || '')} · CA ${x.ca}</option>`).join('')}</datalist>` + (show.map((t, i) => card(t, dets[i])).join('') || '<div class="card muted">Belum ada template.</div>');
    page.querySelectorAll('.tpl-card').forEach(c => {
      const id = c.dataset.t, t = LIST.find(x => x.id === id);
      c.querySelector('[data-exp]').onclick = async () => { const d = await api('/api/template/' + id); const u = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' })); const l = document.createElement('a'); l.href = u; l.download = (d.name || 'template').replace(/[^a-z0-9]+/gi, '-') + '.asisten-template.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
      const del = c.querySelector('[data-del]'); if (del) del.onclick = async () => { if (!(await ask({ icon: '🗑️', title: 'Hapus template "' + esc(t.name) + '"?', body: 'Template dihapus dari Asisten (pemain di FM tidak berubah).', ok: 'Hapus' }))) return; const r2 = await post('/api/template', { action: 'delete', id }); draw(r2.list); };
      c.querySelector('[data-go]').onclick = async () => {
        const nm = c.querySelector('[data-pl]').value.trim(), pl = (sq.rows || []).find(x => x.name === nm);
        if (!pl) return toast('Pilih pemain dari daftar klub Anda', 'info');
        const opts = {}; c.querySelectorAll('[data-to]').forEach(x => { opts[x.dataset.to] = x.checked; }); opts.scale = c.querySelector('[data-scale]').checked;
        const parts = TPL_OPTS.filter(([k]) => opts[k]).map(([, l]) => l).join(', ') || 'tidak ada bagian';
        if (!(await ask({ icon: '📋', title: 'Terapkan "' + esc(t.name) + '" ke ' + esc(pl.name) + '?', body: 'Bagian yang ditimpa: <b>' + esc(parts) + '</b>. Bisa dibatalkan di Riwayat.', ok: 'Ya, terapkan' }))) return;
        try { const r2 = await post('/api/cheat/run', { action: 'template', scope: { kind: 'P', type: 'person', value: pl.id }, params: { tpl: id, opts } }); toast(r2.error ? 'Gagal: ' + r2.error : '✓ ' + (r2.template || t.name) + ' diterapkan ke ' + pl.name, r2.error ? 'info' : 'ok'); } catch (err) { toast('Gagal: ' + err.message); }
      };
    });
  };
  $('#tplQ').oninput = () => draw(LIST);
  $('#tplImp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const data = JSON.parse(await f.text()); const r2 = await post('/api/template', { action: 'import', data }); if (r2.error) return toast('Gagal: ' + r2.error); draw(r2.list); toast('📂 Template diimpor', 'ok'); } catch (err) { toast('Gagal: ' + err.message); } e.target.value = ''; };
  draw(await api('/api/template'));
}
async function runCheat(action, scope, params, confirmTxt) {
  const sc = await api('/api/cheat/scope?' + new URLSearchParams(Object.entries(scope).filter(([, v]) => v !== '' && v != null)));
  if (!sc.count) { toast('Cakupan kosong'); return null; }
  const many = sc.count > 50;
  if (!(await ask({ icon: many ? '⚠️' : '⚡', tone: many ? 'warn' : '', title: confirmTxt, ok: 'Ya, terapkan', body: `Akan diterapkan ke <b>${sc.count.toLocaleString('id')} ${scope.kind === 'S' ? 'staf' : 'pemain'}</b>${many ? ' — jumlahnya banyak, pastikan cakupannya sudah benar' : ''}.${sc.sample.length ? `<div class="sample">Contoh: ${sc.sample.slice(0, 4).map(esc).join(', ')}${sc.count > 4 ? ', …' : ''}</div>` : ''}<p style="margin:12px 0 0;font-size:13px" class="muted">Nilai asli disimpan otomatis. Anda bisa membatalkannya di Riwayat selama FM27 belum ditutup.</p>` }))) return null;
  // Pengaman: cakupan di luar klub sendiri yang besar / "semua sekaligus" → konfirmasi kedua, tidak bisa disetujui dengan Enter
  const wide = scope.type === 'all' || (!['person', 'myclub'].includes(scope.type) && sc.count > 300);
  if (wide && !(await ask({ icon: '🛑', tone: 'bad', noEnter: true, title: scope.type === 'all' ? 'Ubah SELURUH database FM?' : 'Ubah ' + sc.count.toLocaleString('id') + ' pemain di luar klub Anda?', ok: 'Ya, ubah ' + sc.count.toLocaleString('id') + ' ' + (scope.kind === 'S' ? 'staf' : 'pemain'), body: `<p>Cakupan saat ini: <b>${esc({ all: 'SEMUA pemain di semua klub & liga', club: 'klub lain', div: 'satu liga', nat: 'satu negara' }[scope.type] || scope.type)}</b> — <b>${sc.count.toLocaleString('id')}</b> orang akan berubah, bukan hanya skuad Anda.</p><p class="muted">Bila Anda hanya ingin skuad sendiri, tekan Batal lalu pilih cakupan <b>Klub saya</b>.</p>` }))) return null;
  toast('Menerapkan ke FM27…', 'info');
  try {
    const r = await post('/api/cheat/run', { action, scope, params });
    if (r.musiman) { toast(`📅 ${r.players} pemain masuk Push Musiman: +±10 CA per musim, diperbarui otomatis (Sandbox).`, 'ok'); try { pushList(); } catch { } return r; }
    toast(r.msg && !r.ok ? r.msg : `✓ Selesai: ${r.players ?? r.ok} diubah${r.avgGain ? ` · rata-rata CA +${r.avgGain}` : ''}${r.full ? ` · ${r.full} tidak muat (slot penuh)` : ''}${r.bad ? ` · ${r.bad} gagal` : ''}`, r.msg && !r.ok ? 'info' : 'ok');
    return r;
  } catch (e) { toast('Gagal: ' + e.message); return null; }
}
window.runCheat = runCheat;
// Push CA→PA pemain: maksimal 75% jarak CA→PA per klik (50% sejak 4 Des, opsi 75% ditambah 10 Des atas permintaan pengguna)
const PSTAGE_BTNS = [['halus', 'Halus', '10% · ±30 hari'], ['ringan', 'Ringan', '25% · ±60 hari'], ['sedang', 'Sedang', '50% · ±120 hari'], ['cepat', 'Maks', '75% · ±180 hari'], ['musiman', '📅 Musiman', '+10 CA/musim · otomatis']];
const STAGE_BTNS = [['halus', 'Halus', '10%'], ['ringan', 'Ringan', '25%'], ['sedang', 'Sedang', '50%'], ['cepat', 'Cepat', '75%'], ['instan', 'Instan', '100%']];

// Daftar push CA bertahap yang sedang berjalan (+ batal)
async function pushList() {
  const box = $('#pushList'); if (!box) return;
  let r; try { r = await api('/api/push'); } catch { box.innerHTML = ''; return; }
  const wait = r.waiting || [];
  if (!r.rows.length && !wait.length) { box.innerHTML = '<small class="muted">Belum ada push yang berjalan.</small>'; return; }
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13px">Sedang berjalan (${r.rows.length})</b><button class="btn sm" data-pbatal="semua">Batalkan semua</button></div>${r.mode !== 'sandbox' ? '<small class="muted">Berhenti sementara: push hanya berjalan di Mode Sandbox.</small>' : ''}
    <div style="max-height:260px;overflow:auto;margin-top:6px">${r.rows.map(x => `<div style="display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid rgba(127,127,127,.15)"><div><b>${esc(x.name)}</b>${x.musiman ? ' <span class="badge ok" title="Push Musiman: diperbarui otomatis tiap musim. Batal = berhenti dari Push Musiman.">📅 musiman</span>' : ''} <small class="muted">CA ${x.now} → target ${x.target} (awal ${x.start}) · selesai ${esc(x.end)}</small><div style="height:5px;border-radius:3px;background:rgba(127,127,127,.2);margin-top:4px"><div style="height:100%;width:${x.pct}%;background:#2bd47d;border-radius:3px"></div></div></div><small>${x.pct}%</small><button class="btn sm" data-pbatal="${x.uid}">Batal</button></div>`).join('')}
    ${wait.map(x => `<div style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid rgba(127,127,127,.15)"><div><b>${esc(x.name)}</b> <span class="badge ok">📅 musiman</span> <small class="muted">${x.ca != null && x.pa != null && x.pa - x.ca < 2 ? 'CA sudah di PA — berhenti sendiri' : 'menunggu rencana berikutnya'} (CA ${x.ca ?? '?'} / PA ${x.pa ?? '?'})</small></div><button class="btn sm" data-pbatal="${x.uid}">Batal</button></div>`).join('')}</div>`;
  box.querySelectorAll('[data-pbatal]').forEach(b => b.onclick = async () => { await post('/api/push', { batal: b.dataset.pbatal }); toast('Push dibatalkan (CA yang sudah naik tetap)'); pushList(); });
}
async function pCheat(page) {
  const [st, hist] = await Promise.all([api('/api/cheat/status'), api('/api/cheat/history')]);
  if (!LISTS) LISTS = await api('/api/lists').catch(() => ({ clubs: [], divs: [], nats: [] }));
  const S = { kind: 'P', type: 'myclub', value: '', minAge: '', maxAge: '' };
  page.innerHTML = `<div class="page-head"><div><h1>Pusat Cheat</h1><p>Diterapkan langsung ke memori Football Manager 27 · tanpa Cheat Engine</p></div>
    <div class="row-flex"><span class="pill ${st.ok ? 'ok' : 'bad'}"><i></i>${st.ok ? `FM27 terhubung (pid ${st.pid})` : esc(st.error || 'FM27 tidak berjalan')}</span><button class="btn" id="reidx">${ic('refresh', 16)} Pindai ulang</button></div></div>
  ${VERSI && VERSI.mode !== 'cocok' && VERSI.mode !== 'tanpa-fm' ? `<div class="note ${VERSI.mode === 'terkunci' ? 'bad-note' : 'warn'} cheat-note">${VERSI.mode === 'terkunci' ? '⛔' : '🆕'} <b>${esc(VERSI.msg)}</b> ${(VERSI.test && VERSI.test.checks || []).map(c => `<span class="vchk ${c.ok ? 'ok' : 'no'}">${c.ok ? '✓' : '✗'} ${esc(c.name)}</span>`).join('')}</div>` : ''}<div class="note warn cheat-note">⚠️ <b>Cadangkan save dulu.</b> Perubahan baru permanen saat Anda menyimpan game · bisa dibatalkan di tab Riwayat selama FM27 belum ditutup.</div>
  <div class="auto-tgt" id="autoTgt" style="display:none"></div>
  <div class="card" data-keep="1" style="margin-bottom:16px"><h3>1 · Pilih Cakupan <small id="scCount">…</small></h3>
    <div class="chips" style="margin-bottom:12px"><button class="chip on" data-kind="P">Pemain</button><button class="chip" data-kind="S">Staf</button></div>
    <div class="filters">
      <div class="field"><label>Cakupan</label><select id="scType"><option value="person">Satu orang</option><option value="myclub" selected>Klub saya</option><option value="club">Klub tertentu</option><option value="div">Liga / region</option><option value="nat">Negara</option><option value="all">Semua sekaligus</option></select></div>
      <div class="field" id="scValWrap" style="grid-column:span 2;display:none"><label id="scValLbl">Nama</label><input id="scVal" list="scList" placeholder="Ketik untuk mencari…"><datalist id="scList"></datalist></div>
      <div class="field"><label>Usia min</label><input id="scMin" type="number"></div>
      <div class="field"><label>Usia maks</label><input id="scMax" type="number" placeholder="mis. 21"></div>
    </div></div>
  <div id="actP"><h3 class="sec-h">2 · Aksi Pemain</h3><div class="grid g2">
    <div class="card"><h3>🚀 Push CA → PA <small>pilih kecepatan</small></h3><p class="muted" style="margin:0 0 12px;font-size:13px">Menaikkan kemampuan saat ini mendekati potensi. Persentase = target kenaikan dari jarak CA→PA (maksimal 75%). Tidak instan: CA naik sedikit demi sedikit tiap hari game. Klik ulang hanya menaikkan target, tidak pernah melewati 75%.</p>
      <div class="stage-row">${PSTAGE_BTNS.map(([k, n, pct], i) => `<button class="stage s${i}" data-stage="${k}"><b>${n}</b><small>${pct}</small></button>`).join('')}</div>
      <small class="muted"><b>Halus</b> = naik 10% jarak CA→PA dalam ±30 hari game · <b>Ringan</b> = 25% dalam ±60 hari · <b>Sedang</b> = 50% dalam ±120 hari (±4 bulan) · <b>Maks</b> = 75% dalam ±180 hari (±6 bulan) · <b>📅 Musiman</b> = tambahan ±10 CA per musim di atas perkembangan alami FM (alami 10–20 → jadi ±20–30), rencana baru dibuat otomatis tiap ±300 hari sampai mendekati PA; makin dekat PA makin kecil. Kenaikan dibagi rata per hari, tidak instan. Atribut berkembang lewat latihan FM.</small><div id="pushList" style="margin-top:12px"></div></div>
    <div class="card"><h3>💎 Potensi (PA)</h3><p class="muted" style="margin:0 0 12px;font-size:13px">Tetapkan potensi maksimal. 200 = batas tertinggi FM.</p>
      <div class="row-flex"><input id="paVal" type="number" value="200" min="1" max="200" class="inp" style="width:90px"><button class="btn primary" id="paBtn">Terapkan PA</button></div>
      <h3 style="margin-top:18px">🧠 Mental & Tersembunyi</h3><div class="row-flex"><button class="btn" id="hidBtn">Atribut tersembunyi terbaik</button><button class="btn" id="persBtn">Kepribadian teladan</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Konsistensi, Laga Penting, Fleksibilitas & Tekad → 20 · Rawan Cedera & Bermain Kotor → 1 · Profesionalisme, Ambisi, dll → 20, Kontroversi → 1.</p></div>
    <div class="card"><h3>📄 Kontrak</h3><div class="row-flex"><button class="btn" data-con="gaji" data-n="50">Gaji −50%</button><button class="btn" data-con="gaji" data-n="75">Gaji −75%</button><button class="btn" data-con="perpanjang" data-n="1">Kontrak +1 th</button><button class="btn" data-con="perpanjang" data-n="5">Kontrak +5 th</button><button class="btn" data-con="bisadijual">Hapus “tidak dijual”</button><button class="btn" data-con="daftarjual">Masukkan daftar transfer</button></div></div>
    
    <div class="card"><h3>👑 Pemain Legenda</h3><div id="legBox" class="muted">Memuat…</div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Buka profil pemain (mis. regen) → tombol <b>👑 Legenda</b> → pilih dari 417 legenda (Messi, Maldini, Pirlo, …). Atribut, kepribadian, posisi, kaki & trait disalin sesuai usianya; CA naik tiap hari game hingga penuh di usia puncak. PA = PA legenda.</p></div>
    <div class="card"><h3>🔭 Atribut Tanpa Filter di FM</h3><label class="row-flex" style="gap:10px;padding:4px 0 10px;cursor:pointer"><span class="sw"><input type="checkbox" data-ul="masking" data-inv="1" disabled><span></span></span><b>Atribut tanpa filter (matikan attribute masking FM)</b></label><div class="row-flex"><button class="btn primary" id="knowBtn">Pengetahuan scouting 100%</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Pengetahuan scouting semua staf klub Anda (dan Anda sendiri) dibuat 100% di setiap negara yang mereka kenal, sehingga FM menampilkan angka atribut asli, bukan rentang. Untuk negara yang belum dikenal staf mana pun, kirim scout ke sana dulu.</p></div>
    <div class="card"><h3>🏟️ Tim: Aksi Cepat <small>seluruh skuad klub Anda</small></h3>
      <div class="cq-grid">
        <button class="btn sm" data-tq="kompak">Kekompakan maksimal</button>
        <button class="btn sm" data-tq="ban">Hapus larangan</button>
        <button class="btn sm" data-tq="cedera" title="+ kondisi & ketajaman 100%">Hapus cedera</button>
        <button class="btn sm" data-tq="bahagia" title="+ moral maksimum">Hapus ketidakpuasan</button>
        <button class="btn sm" data-tq="latih">Kebahagiaan latihan</button>
        <button class="btn sm" data-tq="bugar">Kondisi & ketajaman 100%</button>
      </div>
      <div class="cq-moral"><span class="muted">Moral semua pemain</span><select id="tqMoral" class="inp"><option value="20">Sangat Baik</option><option value="16">Baik</option><option value="12">Cukup</option><option value="8">Buruk</option><option value="4">Sangat Buruk</option></select><button class="btn sm" id="tqMoralGo">Ubah</button></div>
      <p class="muted cq-soon"><b>Segera:</b> pemahaman taktis maksimal · hapus target dewan & suporter · kit berlisensi · pendaftaran & nomor skuad kapan saja · tampilkan semua pemain/staf di pencarian. Daftar pemain di luar masa registrasi: tab <b>Registrasi</b>. Semua aksi bisa dibatalkan di Riwayat.</p></div>
    <div class="card"><h3>🏛️ Board</h3>
      <div class="bp-box"><div><b>Board selalu setuju</b> <span class="badge" id="bpSt">belum tersedia</span><p class="muted" style="margin:4px 0 0;font-size:12.5px">Sedang dikembangkan. Kode keputusan board di FM 27.1 belum ditemukan, jadi tombol ini dikunci sampai Asisten diperbarui. Fitur fasilitas di bawah tetap bisa dipakai.</p></div>
        <label class="sw" style="opacity:.4;pointer-events:none" title="Belum tersedia"><input type="checkbox" id="bpOn" disabled><span></span></label></div>
      <hr style="border:0;border-top:1px solid var(--line);margin:12px 0">
      <div class="row-flex"><button class="btn" id="boardBtn">Selesaikan permintaan fasilitas sekarang</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Bonus: permintaan fasilitas yang sudah disetujui (lapangan latihan, akademi, dll.) langsung rampung hari ini, tanpa menunggu berbulan-bulan. Ajukan dulu permintaannya ke board di FM.</p></div>
    
    <div class="card"><h3>🛂 Izin Kerja, Klausul & Trait</h3><div class="row-flex"><button class="btn primary" id="citBtn" title="Tambah kewarganegaraan kedua = negara liga klub Anda (Inggris untuk Premier League, Italia untuk Serie A)">🛂 Lolos izin kerja & non-UE</button><button class="btn" data-cond="klausul">Hapus klausul rilis</button><button class="btn" data-cond="trait" title="Buang trait buruk dan pasang trait yang cocok dengan posisi terbaik & kaki pemain (maks 6). Bisa dibatalkan di Riwayat.">🎯 Push trait sesuai posisi</button><button class="btn" id="platBtn" title="Pasang latihan individu tercepat ke PA untuk pemain klub Anda dalam cakupan (peran latihan, fokus tambahan, intensitas) lewat Teknik Oda. Bukan cheat: sama seperti mengatur latihan di FM.">🏋️ Push latihan ke PA</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px"><b>🛂 Lolos izin kerja & non-UE</b> = pemain diberi kewarganegaraan kedua negara liga klub Anda (Inggris untuk Premier League, Italia untuk Serie A), jadi <b>tidak perlu izin kerja</b> dan tidak memakai slot non-UE / asing. Untuk pemain yang izin kerjanya sudah ditolak: terapkan dulu, lalu ajukan banding di FM. Bisa dibatalkan di Riwayat. Klausul rilis: semua jenis klausul harga pelepasan dihapus dari kontrak.</p></div>
    
    
    <div class="card"><h3>🌟 Minat Bergabung <small class="muted" id="ulInfo"></small></h3>
      <p class="muted" style="margin:0 0 10px;font-size:13px">Saklar bawaan FM di data manajer Anda. <b>Semua pemain tertarik</b> membuat pemain mau bernegosiasi walau klub Anda kecil. "Manajer disukai" saja tidak cukup, karena FM menilai minat terutama dari reputasi klub, peran, dan gaji.</p>
      ${[['minat', 'Semua pemain tertarik bergabung'], ['pecat', 'Manajer tidak bisa dipecat']].map(([k, t]) => `<label class="row-flex" style="gap:10px;padding:7px 0;cursor:pointer"><span class="sw"><input type="checkbox" data-ul="${k}" disabled><span></span></span><b>${t}</b></label>`).join('')}
      <p class="muted" style="margin:8px 0 0;font-size:12px">Belum teruji di FM27 untuk minat & pemecatan (letak saklarnya sama dengan atribut masking yang sudah terbukti). Setelah menyalakan, buka ulang profil pemain. Masih ditolak? Naikkan ⭐ Klub Superstar.</p></div>
    
    <div class="card"><h3>📝 Registrasi Kompetisi <small>tetap bisa walau masa daftar sudah tutup</small></h3><div class="row-flex"><button class="btn" data-reg="8">Liga domestik</button><button class="btn" data-reg="19">Piala domestik</button><button class="btn" data-reg="0">Kompetisi Eropa</button><button class="btn primary" data-reg="8,19,0">Semua kompetisi</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Mendaftarkan pemain dalam cakupan ke skuad kompetisi tim mereka sendiri. Pemain yang sudah terdaftar dilewati. Cek di layar Registrasi Skuad FM setelahnya.</p></div>
    <div class="card" id="youthCard"><h3>🌱 Youth Intake Emas <small id="yStat">memuat…</small></h3>
      <p class="muted" style="margin:0 0 10px;font-size:13px">Pemain hasil youth intake otomatis mendapat PA di rentang pilihan, <b>tepat di hari intake sesuai jadwal FM</b>. Aktifkan sebelum tanggal intake, lalu lanjutkan game seperti biasa.</p>
      <div class="ybox"><div class="field"><label>1 · Berlaku untuk</label><select id="yType"><option value="myclub">Klub saya</option><option value="club">Klub tertentu</option><option value="div">Liga</option><option value="nat">Negara / wilayah</option><option value="all">Semua klub di dunia</option></select></div>
        <div class="field" id="yValWrap" style="display:none"><label id="yValLbl">Nama klub</label><input id="yVal" list="yList" placeholder="Ketik untuk mencari…"><datalist id="yList"></datalist></div></div>
      <div class="field" style="margin:12px 0 6px"><label>2 · Rentang potensi (PA)</label></div>
      <div class="stage-row yrange">${[[150, 165, 'Bagus'], [166, 180, 'Bintang'], [181, 200, 'Kelas dunia']].map(([a, b, n], i) => `<button class="stage s${i + 1}" data-yr="${a},${b}"><b>${a}–${b}</b><small>${n}</small></button>`).join('')}</div>
      <div class="row-flex" style="margin-top:12px"><button class="btn primary" id="yToggle">Aktifkan</button><span class="muted" id="yClub" style="font-size:12.5px"></span></div>
      <div id="ySched" class="ysched"></div>
      <div id="yLog" style="margin-top:10px"></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Setiap klub di-boost <b>tepat saat youth intake-nya sendiri tiba</b> (jadwal per negara). Pemain intake yang sudah datang sebelum booster diaktifkan tidak disentuh. Asisten harus tetap terbuka saat hari intake lewat. Mengganti pilihan saat aktif langsung tersimpan. Kemampuan saat ini (CA) dibiarkan, jadi mereka berkembang lewat latihan. Bisa dibatalkan di Riwayat.</p></div>
    
    
    
  </div>
  <div data-panel-off style="display:none"><div class="card"><h3>❤️ Manajer Disukai Semua</h3><div class="row-flex"><button class="btn primary" id="loveBtn">Buat semua menyukai saya</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Hubungan setiap orang dalam cakupan dengan Anda (sebagai manajer) dinaikkan ke tingkat tertinggi; yang belum punya hubungan ditambahkan. Berlaku untuk pemain <b>dan</b> staf — pilih "Staf" di Cakupan untuk staf.</p></div>
<div class="card"><h3>🤝 Klub Menerima Tawaran Saya</h3><div class="row-flex"><span class="muted">Klausul rilis →</span><select id="relFee" class="inp"><option value="1">£1</option><option value="1000">£1 rb</option><option value="10000">£10 rb</option><option value="100000">£100 rb</option><option value="1000000">£1 jt</option><option value="5000000">£5 jt</option><option value="10000000">£10 jt</option></select><button class="btn primary" id="relBtn">Pasang klausul rilis murah</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Klausul rilis di kontrak pemain dalam cakupan diubah menjadi <b>biaya minimum</b> senilai pilihan. Aturan FM: tawaran yang memenuhi klausul ini <b>wajib diterima klub</b> (keputusan akhir tetap di tangan pemain). Bila kontrak tidak punya klausul rilis, satu klausul bonus (bayaran tampil/cadangan) diubah menjadi klausul rilis. Tidak berlaku bila kontrak tak punya keduanya.</p></div>
<div class="card"><h3>⭐ Klub Superstar <small>pemain top mau bergabung</small></h3><div class="row-flex"><span class="muted">Reputasi klub →</span><select id="repVal" class="inp"><option value="9999" selected>9999 · terbesar di dunia</option><option value="9000">9000 · elite Eropa</option><option value="8000">8000 · papan atas</option></select><button class="btn primary" id="repBtn">Terapkan ke klub saya</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Pemain FM memutuskan mau/tidak berunding terutama dari <b>reputasi klub tujuan</b> dibanding klubnya sekarang. Reputasi tim utama Anda dinaikkan, jadi bintang seperti Yamal mau datang walau Anda di League One. Gabungkan dengan <b>Klub Menerima Tawaran</b> (klub penjual) dan <b>Manajer Disukai</b>. Efek samping: ekspektasi board & media ikut naik — kembalikan lewat <b>Riwayat → Batalkan</b> setelah transfer selesai.</p></div>
<div class="card" id="cbCard"><h3>⚡ Mode Comeback <small class="muted" id="cbInfo"></small></h3>
      <p class="muted" style="margin:0 0 10px;font-size:13px">Untuk membalikkan laga: <b>tim Anda</b> dibuat super (atribut ×power sampai maks 20, mental & tersembunyi terbaik, kondisi & ketajaman 100%, moral maksimum), dan <b>lawan</b> bisa sekalian dilemahkan (CA, atribut, mental). Aktifkan saat jeda/sebelum laga atau ketika tertinggal. <b>Hanya untuk laga ini:</b> semua perubahan (termasuk CA/PA sementara) <b>dikembalikan otomatis</b> begitu tanggal game berganti — atau tekan <b>Kembalikan</b> sendiri. ⚠️ Jangan simpan game saat mode aktif.</p>
      <div class="note warn" id="cbWarn" style="margin-bottom:10px"></div>
      <div class="field" style="margin:4px 0 6px"><label>Power tim saya</label></div>
      <div class="stage-row">${[[1.5, 'Kuat', '×150%'], [2, 'Super', '×200%'], ['max', 'Dewa', 'semua 20']].map(([v, n, s], i) => `<button class="stage s${i + 2}${i === 1 ? ' on' : ''}" data-cb="${v}"><b>${n}</b><small>${s}</small></button>`).join('')}</div>
      <div class="ybox" style="margin-top:12px"><div class="field"><label>Lawan (opsional)</label><input id="cbOpp" list="cbList" placeholder="Ketik nama klub lawan…"><datalist id="cbList"></datalist></div>
        <div class="field"><label>Lemahkan lawan</label><select id="cbOf"><option value="0.6">Sedikit (×0,6)</option><option value="0.4" selected>Banyak (×0,4)</option><option value="0.2">Lumpuh (×0,2)</option></select></div></div>
      <div class="row-flex" style="margin-top:12px;gap:10px"><button class="btn primary" id="cbGo">⚡ Aktifkan Mode Comeback</button><button class="btn" id="cbBack">↩️ Kembalikan (setelah laga)</button></div></div>
<div class="card" id="dsCard"><h3>💥 Hancurkan Tim <small class="muted" id="dsInfo"></small></h3>
      <p class="muted" style="margin:0 0 10px;font-size:13px">Merusak <b>mental</b> pemain lawan supaya mudah dikalahkan: keputusan, ketenangan, konsentrasi, kerja sama, tekad, kepemimpinan, dll. diturunkan; mereka jadi tidak konsisten, ciut di laga besar, rawan cedera & kartu, dan kepribadiannya rapuh di bawah tekanan. <b>CA, teknik & fisik tidak disentuh.</b> Pilih satu klub, atau satu liga untuk menghancurkan semua klub di dalamnya. <b>Klub Anda selalu dilewati.</b></p>
      <div class="ybox"><div class="field"><label>Target</label><select id="dsType"><option value="club">Klub tertentu</option><option value="div">Satu liga (semua klub)</option></select></div>
        <div class="field"><label id="dsLbl">Nama klub</label><input id="dsVal" list="dsList" placeholder="Ketik untuk mencari…"><datalist id="dsList"></datalist></div></div>
      <div class="field" style="margin:12px 0 6px"><label>Tingkat kehancuran</label></div>
      <div class="stage-row">${[[0.8, 'Goyah', 'mental ×0,8'], [0.6, 'Rapuh', 'mental ×0,6'], [0.4, 'Hancur', 'mental ×0,4'], [0.2, 'Lebur', 'mental ×0,2']].map(([v, n, s], i) => `<button class="stage s${i + 1}${i === 1 ? ' on' : ''}" data-ds="${v}"><b>${n}</b><small>${s}</small></button>`).join('')}</div>
      <div class="row-flex" style="margin-top:10px;gap:16px;flex-wrap:wrap"><label class="chk"><input type="checkbox" id="dsSenior" checked> Tim senior saja</label><label class="chk"><input type="checkbox" id="dsHid" checked> Tersembunyi terburuk (tidak konsisten, ciut di laga besar, rawan cedera, kasar)</label><label class="chk"><input type="checkbox" id="dsPers" checked> Kepribadian rapuh (tekanan, profesionalisme, temperamen rendah)</label><label class="chk"><input type="checkbox" id="dsFull"> Juga turunkan CA, teknik & fisik</label></div>
      <div class="row-flex" style="margin-top:12px"><button class="btn danger" id="dsGo">💥 Hancurkan</button></div>
      <div id="dsBack" style="margin-top:18px"></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Nilai asli disimpan; batalkan di Riwayat selama FM27 belum ditutup.</p></div>
<div class="card"><h3>✏️ Edit per atribut</h3><p class="muted" style="margin:0;font-size:13px">Buka profil pemain mana pun, lalu klik angka atribut untuk mengubahnya langsung di FM27.</p></div>
<div class="card"><h3>🩹 Kondisi & Kebahagiaan</h3><div class="row-flex"><button class="btn" data-cond="cedera">Pulihkan semua cedera</button><button class="btn" data-cond="ban">Hapus larangan bertanding</button><button class="btn" data-cond="bahagia">Hapus ketidakbahagiaan</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Cedera: daftar cedera dikosongkan, kondisi & ketajaman laga 100%. Ketidakbahagiaan: keluhan yang masih berjalan diakhiri hari ini + moral maksimum.</p></div>
<div class="card"><h3>🏟️ Tim: Latihan & Kekompakan</h3><div class="row-flex"><button class="btn" data-cond-old="latih">Kebahagiaan latihan maksimal</button><button class="btn" data-cond-old="kompak">Kekompakan tim maksimal</button><button class="btn" data-cond-old="bugar">Kondisi & ketajaman 100%</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Berlaku untuk pemain dalam cakupan (biasanya "Klub saya"). Kekompakan = keakraban pemain satu sama lain di skuad.</p></div></div>
  <h3 class="sec-h">💰 Keuangan Klub <small id="finClub" class="muted"></small></h3>
  <div class="card" id="finCard"><div id="finRead" class="muted">Membaca keuangan…</div>
    <div style="margin-top:12px"><div class="fin-row" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line,rgba(255,255,255,.06))"><b style="min-width:210px">Saldo</b><input class="inp" id="fin_saldo" placeholder="mis. 280jt" style="width:130px" autocomplete="off"><button class="btn primary sm" data-fset="saldo">Tetapkan</button><button class="btn sm" data-fadd="saldo" data-sign="1">+ Tambah</button><button class="btn sm" data-fadd="saldo" data-sign="-1">− Kurangi</button><span class="muted" style="font-size:12px">(−£1 M) s/d £1 M</span><span style="display:flex;gap:4px;flex-wrap:wrap"><button class="btn ghost sm" data-fpre="saldo" data-v="-100jt">(£100jt)</button><button class="btn ghost sm" data-fpre="saldo" data-v="0">£0</button><button class="btn ghost sm" data-fpre="saldo" data-v="100jt">£100jt</button><button class="btn ghost sm" data-fpre="saldo" data-v="280jt">£280jt</button><button class="btn ghost sm" data-fpre="saldo" data-v="500jt">£500jt</button><button class="btn ghost sm" data-fpre="saldo" data-v="1M">£1M</button></span></div><div class="fin-row" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line,rgba(255,255,255,.06))"><b style="min-width:210px">Anggaran transfer tersedia</b><input class="inp" id="fin_transfer" placeholder="mis. 250jt" style="width:130px" autocomplete="off"><button class="btn primary sm" data-fset="transfer">Tetapkan</button><button class="btn sm" data-fadd="transfer" data-sign="1">+ Tambah</button><button class="btn sm" data-fadd="transfer" data-sign="-1">− Kurangi</button><span class="muted" style="font-size:12px">(−£1 M) s/d £1 M</span><span style="display:flex;gap:4px;flex-wrap:wrap"><button class="btn ghost sm" data-fpre="transfer" data-v="0">£0</button><button class="btn ghost sm" data-fpre="transfer" data-v="50jt">£50jt</button><button class="btn ghost sm" data-fpre="transfer" data-v="100jt">£100jt</button><button class="btn ghost sm" data-fpre="transfer" data-v="250jt">£250jt</button><button class="btn ghost sm" data-fpre="transfer" data-v="500jt">£500jt</button><button class="btn ghost sm" data-fpre="transfer" data-v="1M">£1M</button></span></div><div class="fin-row" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line,rgba(255,255,255,.06))"><b style="min-width:210px">Anggaran gaji / minggu</b><input class="inp" id="fin_gaji" placeholder="mis. 3jt" style="width:130px" autocomplete="off"><button class="btn primary sm" data-fset="gaji">Tetapkan</button><button class="btn sm" data-fadd="gaji" data-sign="1">+ Tambah</button><button class="btn sm" data-fadd="gaji" data-sign="-1">− Kurangi</button><span class="muted" style="font-size:12px">£0 s/d £5 jt</span><span style="display:flex;gap:4px;flex-wrap:wrap"><button class="btn ghost sm" data-fpre="gaji" data-v="500rb">£500rb</button><button class="btn ghost sm" data-fpre="gaji" data-v="1jt">£1jt</button><button class="btn ghost sm" data-fpre="gaji" data-v="2jt">£2jt</button><button class="btn ghost sm" data-fpre="gaji" data-v="3jt">£3jt</button><button class="btn ghost sm" data-fpre="gaji" data-v="5jt">£5jt</button></span></div></div>
    <div class="row-flex" style="margin-top:10px"><button class="btn" data-fin="lunasi" title="Saldo klub yang minus (hutang) dijadikan £0">Hapus hutang (saldo minus → 0)</button><button class="btn" data-fin="gajiCukup" title="Anggaran gaji = pengeluaran gaji + 10%">Cukupkan anggaran gaji</button><button class="btn" data-fin="saldoPersen" data-v="50">Saldo +50%</button></div>
    <p class="muted" style="margin:8px 0 0;font-size:12px">Ketik angka bebas (<b>280jt</b>, <b>1M</b> = £1 miliar, <b>500rb</b>, <b>-50jt</b>) atau klik pilihan cepat, lalu <b>Tetapkan</b> (angka persis) / <b>Tambah</b> / <b>Kurangi</b>. Rentang mengikuti editor dalam-game FM. Setelah itu <b>buka ulang layar Keuangan di FM</b> (pindah tab lalu kembali) supaya angkanya diperbarui. Berlaku untuk klub saya, atau klub di Cakupan bila cakupan = “Klub tertentu”.</p></div>
  </div>
  <div id="actS" style="display:none"><h3 class="sec-h">2 · Aksi Staf</h3><div class="grid g2">
    <div class="card"><h3>❤️ Manajer Disukai Staf</h3><div class="row-flex"><button class="btn primary" id="loveBtnS">Buat semua staf menyukai saya</button></div><p class="muted" style="margin:8px 0 0;font-size:12px">Hubungan staf dalam cakupan dengan Anda dinaikkan ke tingkat tertinggi.</p></div>
    <div class="card"><h3>🚀 Push CA → PA Staf</h3><div class="stage-row">${STAGE_BTNS.map(([k, n, pct], i) => `<button class="stage s${i}" data-sstage="${k}"><b>${n}</b><small>${pct}</small></button>`).join('')}</div></div>
    <div class="card"><h3>⭐ Maksimalkan Atribut Staf</h3><div class="row-flex" style="margin-bottom:10px"><span class="muted">Nilai:</span><input id="sLvl" type="number" value="20" min="1" max="20" class="inp" style="width:70px"></div>
      <div class="row-flex"><button class="btn" data-sg="melatih">Melatih</button><button class="btn" data-sg="mental">Mental</button><button class="btn" data-sg="pengetahuan">Pengetahuan</button><button class="btn" data-sg="medis">Medis</button><button class="btn primary" data-sg="melatih,mental,pengetahuan,medis">Semua</button></div>
      <p class="muted" style="margin:8px 0 0;font-size:12px">Melatih: menyerang, bertahan, kebugaran, kiper, mental, taktik, teknik, bola mati, pemain muda · Pengetahuan: menilai kemampuan/potensi/staf, negosiasi, taktik, analisis data.</p></div>
  </div></div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3>↩️ Riwayat & Batalkan</h3><div id="hist">${histHtml(hist)}</div></div>
    <div class="card"><h3>🗺️ Sedang Dipetakan untuk FM27</h3><p class="muted" style="margin:0 0 10px;font-size:13px">Fitur ini butuh lokasi memori/kode FM27 yang belum terverifikasi. Supaya save Anda aman, fitur ini belum diaktifkan sampai lokasinya terbukti benar.</p>
      ${['Board selalu menyetujui permintaan baru (bukan hanya mempercepat yang disetujui)', 'Hapus pinjaman bank klub (hutang saldo minus sudah bisa di Keuangan)', 'Maksimalkan pemahaman taktis', 'Hapus target dewan & suporter', 'Kit berlisensi, nomor skuad kapan saja, tampilkan semua pemain/staf di pencarian'].map(t => `<div class="cheat-item">${ic('bolt', 13)}<span>${t}</span><span class="g">segera</span></div>`).join('')}
      <p class="muted" style="margin:10px 0 0;font-size:12px">Catatan: di Asisten ini semua atribut pemain (termasuk tersembunyi) sudah tampil penuh tanpa filter scouting.</p></div>
  </div>`;
  const scope = () => ({ kind: S.kind, type: S.type, value: S.value, minAge: S.minAge, maxAge: S.maxAge });
  const fillList = () => {
    const wrap = $('#scValWrap'), dl = $('#scList');
    const need = ['person', 'club', 'div', 'nat'].includes(S.type); wrap.style.display = need ? '' : 'none';
    $('#scValLbl').textContent = { person: S.kind === 'S' ? 'Nama staf' : 'Nama pemain', club: 'Klub', div: 'Liga / divisi', nat: 'Negara' }[S.type] || '';
    const src = S.type === 'club' ? LISTS.clubs : S.type === 'div' ? LISTS.divs : S.type === 'nat' ? LISTS.nats : [];
    dl.innerHTML = src.slice(0, 600).map(x => `<option value="${esc(x.k)}">${x.n} pemain</option>`).join('');
  };
  let pt;
  const refreshCount = async () => {
    if (S.type === 'person') {
      const v = $('#scVal').value.trim();
      if (v.length >= 2) { const d = await api((S.kind === 'S' ? '/api/staff?q=' : '/api/search?limit=8&q=') + encodeURIComponent(v)); $('#scList').innerHTML = d.rows.slice(0, 12).map(x => `<option value="${esc(x.name)} #${x.id}">${esc(x.club)}</option>`).join(''); }
      const m = v.match(/#(\d+)$/); S.value = m ? m[1] : '';
    } else S.value = $('#scVal').value.trim();
    const sc = await api('/api/cheat/scope?' + new URLSearchParams(Object.entries(scope()).filter(([, v]) => v !== '')));
    if (!$('#scCount')) return; $('#scCount').textContent = `${sc.count.toLocaleString('id')} ${S.kind === 'S' ? 'staf' : 'pemain'} dalam cakupan${sc.sample.length ? ' · ' + sc.sample.slice(0, 3).join(', ') : ''}`;
  };
  page.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { S.kind = b.dataset.kind; page.querySelectorAll('[data-kind]').forEach(x => x.classList.toggle('on', x === b)); $('#actP').style.display = S.kind === 'P' ? '' : 'none'; $('#actS').style.display = S.kind === 'S' ? '' : 'none'; markPanels(); buildTabs(page); refreshCount(); });
  $('#scType').onchange = e => { S.type = e.target.value; $('#scVal').value = ''; fillList(); refreshCount(); };
  $('#scVal').oninput = () => { clearTimeout(pt); pt = setTimeout(refreshCount, 250); };
  $('#scMin').oninput = e => { S.minAge = e.target.value; clearTimeout(pt); pt = setTimeout(refreshCount, 250); };
  $('#scMax').oninput = e => { S.maxAge = e.target.value; clearTimeout(pt); pt = setTimeout(refreshCount, 250); };
  // ---- Deteksi otomatis: pemain yang sedang dibuka di FM (via Teknik Oda) atau di Asisten → jadi cakupan ----
  let AUTO_ON = true; try { AUTO_ON = localStorage.getItem('cheatAuto') !== '0'; } catch { }
  let autoSeen = null, autoCur = null;
  const autoBox = $('#autoTgt');
  const usePerson = (t) => {
    const kindBtn = page.querySelector(`[data-kind="${t.staff ? 'S' : 'P'}"]`); if (S.kind !== (t.staff ? 'S' : 'P') && kindBtn) kindBtn.click();
    S.type = 'person'; $('#scType').value = 'person'; fillList(); $('#scVal').value = `${t.name} #${t.id}`; S.value = String(t.id); refreshCount();
    autoCur = t; drawAuto();
  };
  const backToClub = () => { S.type = 'myclub'; $('#scType').value = 'myclub'; $('#scVal').value = ''; S.value = ''; fillList(); refreshCount(); autoCur = null; drawAuto(); };
  const drawAuto = () => {
    const t = autoSeen; if (!t) { autoBox.style.display = 'none'; return; }
    const active = autoCur && autoCur.id === t.id && S.type === 'person' && S.value === String(t.id);
    autoBox.style.display = ''; autoBox.classList.toggle('on', !!active);
    autoBox.innerHTML = `<div class="at-ic">${active ? '🎯' : '👀'}</div><div class="at-tx"><small>${active ? 'Cheat diterapkan ke pemain yang dibuka' : 'Terdeteksi dibuka'} ${t.src === 'fm' ? 'di FM' : 'di Asisten'}</small><b>${esc(t.name)}</b><span>${esc(t.club || '')}${t.ca != null ? ` · CA <b>${t.ca}</b> · PA <b>${t.pa}</b>` : ''}${t.age ? ` · ${t.age} th` : ''}</span></div>
      <div class="at-act">${active ? '<button class="btn sm" data-at="club">Kembali ke Klub saya</button>' : '<button class="btn primary sm" data-at="use">🎯 Pakai pemain ini</button>'}<label class="chk" title="Setiap kali Anda membuka profil pemain lain, cakupan ikut berganti"><input type="checkbox" id="atAuto"${AUTO_ON ? ' checked' : ''}> Otomatis</label></div>`;
    const u = autoBox.querySelector('[data-at="use"]'); if (u) u.onclick = () => usePerson(t);
    const c = autoBox.querySelector('[data-at="club"]'); if (c) c.onclick = backToClub;
    autoBox.querySelector('#atAuto').onchange = e => { AUTO_ON = e.target.checked; try { localStorage.setItem('cheatAuto', AUTO_ON ? '1' : '0'); } catch { } };
  };
  const pollAuto = async () => {
    if (!document.body.contains(autoBox)) return; // halaman sudah berganti
    let t = null;
    try {
      const o = await api('/api/fmopen');
      if (o && o.found) t = { src: 'fm', key: 'fm' + o.zaman, at: o.zaman, id: o.id, name: o.name, club: o.club, ca: o.ca, pa: o.pa, age: o.age, staff: !!o.staff };
    } catch { }
    if (ASIS_OPEN && (!t || ASIS_OPEN.at > t.at)) { const p = await api('/api/player/' + ASIS_OPEN.id).catch(() => null); if (p && p.name) t = { src: 'asisten', key: 'as' + ASIS_OPEN.at, at: ASIS_OPEN.at, id: ASIS_OPEN.id, name: p.name, club: p.club, ca: p.ca, pa: p.pa, age: p.age, staff: false }; }
    if (t && Date.now() - t.at > 30 * 60000 && !autoSeen) t = null; // abaikan profil yang dibuka lama sekali sebelum halaman ini
    if (t && (!autoSeen || autoSeen.key !== t.key)) {
      const isNew = !!autoSeen || Date.now() - t.at < 5 * 60000; autoSeen = t;
      if (AUTO_ON && isNew) { usePerson(t); toast(`🎯 Cakupan: ${t.name}`, 'info'); } else drawAuto();
    } else if (t && autoSeen && (t.ca !== autoSeen.ca || t.pa !== autoSeen.pa)) { autoSeen = t; drawAuto(); }
    setTimeout(pollAuto, 2000);
  };
  pollAuto();
  const after = async () => { $('#hist').innerHTML = histHtml(await api('/api/cheat/history')); bindHist(); };
  pushList();
  page.querySelectorAll('[data-stage]').forEach(b => b.onclick = async () => { await runCheat('push', scope(), { stage: b.dataset.stage }, `Push CA→PA ${b.querySelector('b').textContent}: ${b.querySelector('small').textContent} (bertahap)`); after(); pushList(); });
  $('#paBtn').onclick = async () => { await runCheat('pa', scope(), { value: Number($('#paVal').value) }, `Tetapkan PA = ${$('#paVal').value}`); after(); };
  $('#hidBtn').onclick = async () => { await runCheat('hidden', scope(), {}, 'Atribut tersembunyi terbaik'); after(); };
  $('#persBtn').onclick = async () => { await runCheat('pers', scope(), {}, 'Kepribadian teladan'); after(); };
  page.querySelectorAll('[data-con]').forEach(b => b.onclick = async () => { await runCheat('contract', scope(), { op: b.dataset.con, n: Number(b.dataset.n || 0) }, b.textContent); after(); });
  page.querySelectorAll('[data-sstage]').forEach(b => b.onclick = async () => { await runCheat('staffPush', scope(), { stage: b.dataset.sstage }, `Staf: push CA→PA tahap ${b.querySelector('b').textContent}`); after(); });
  page.querySelectorAll('[data-sg]').forEach(b => b.onclick = async () => { await runCheat('staffMax', scope(), { groups: b.dataset.sg.split(','), level: Number($('#sLvl').value) }, `Staf: atribut ${b.textContent} → ${$('#sLvl').value}`); after(); });
  let Y = null;
  const yDraw = () => {
    if (!Y) return; const on = Y.active;
    page.querySelectorAll('[data-yr]').forEach(b => b.classList.toggle('on', b.dataset.yr === `${Y.min},${Y.max}`));
    $('#yToggle').textContent = on ? 'Matikan' : 'Aktifkan'; $('#yToggle').classList.toggle('primary', !on);
    $('#yStat').innerHTML = on ? `<span class="good">● aktif · PA ${Y.min}–${Y.max}</span>` : 'nonaktif';
    $('#yClub').textContent = 'Cakupan: ' + (Y.label || '—') + (on && Y.last && Y.last.error ? ' · ' + Y.last.error : on ? ' · menunggu hari intake' : '');
    const S = Y.schedule || [], dm = s => { const [, m, d] = s.split('-'); return `${+d} ${new Date(2000, m - 1, 1).toLocaleDateString(LOC, { month: 'short' })}`; };
    $('#ySched').innerHTML = S.length ? `<div class="ysch-h">Jadwal intake dalam cakupan</div>` + S.slice(0, 8).map(s => `<div class="ysch"><b>${esc(s.nat)}</b><span class="muted">${s.clubs} klub${s.clubs <= 3 ? ' · ' + s.sample.map(esc).join(', ') : ''}</span><span>${s.unknown ? '<span class="muted">jadwal tidak diketahui</span>' : `${dm(s.start)} – ${dm(s.end)}`}</span><span class="ych ${s.phase || ''}">${s.unknown ? '—' : s.phase === 'berlangsung' ? 'berlangsung' : 'H-' + s.daysToStart}</span></div>`).join('') + (S.length > 8 ? `<div class="muted" style="font-size:12px">+${S.length - 8} negara lain</div>` : '') : '';
    $('#yLog').innerHTML = (Y.log || []).slice(0, 4).map(l => { const by = {}; l.players.forEach(x => (by[x.club || 'Klub'] = by[x.club || 'Klub'] || []).push(x)); return `<div class="advice">✓ ${new Date(l.at).toLocaleString('id')} — ${l.players.length} pemain intake${Object.entries(by).slice(0, 6).map(([k, v]) => `<br><b>${esc(k)}</b>: ${v.map(x => (x.name ? esc(x.name.split(' ').pop()) + ' ' : '') + 'PA ' + (x.from != null ? x.from + '→' : '') + x.pa).join(', ')}`).join('')}${Object.keys(by).length > 6 ? `<br><span class="muted">+${Object.keys(by).length - 6} klub lain</span>` : ''}</div>`; }).join('');
  };
  // Cakupan youth intake sendiri (tidak bergantung kartu Cakupan di atas)
  const yScope = () => ({ type: $('#yType').value, value: $('#yVal').value.trim() });
  const yFill = () => {
    const t = $('#yType').value; $('#yValWrap').style.display = ['club', 'div', 'nat'].includes(t) ? '' : 'none';
    $('#yValLbl').textContent = t === 'div' ? 'Nama liga' : t === 'nat' ? 'Negara / wilayah liga' : 'Nama klub';
    if (t === 'nat') { $('#yList').innerHTML = ((Y && Y.nats) || []).map(x => `<option value="${esc(x)}">`).join(''); return; }
    const src = t === 'club' ? LISTS.clubs : t === 'div' ? LISTS.divs : [];
    $('#yList').innerHTML = src.slice(0, 800).map(x => `<option value="${esc(x.k)}">${x.n} pemain</option>`).join('');
  };
  const yLoad = async () => {
    Y = await api('/api/youth').catch(() => null); if (!Y || !page.isConnected) return;
    const sc = Y.scope || { type: 'myclub' }; $('#yType').value = sc.type || 'myclub'; $('#yVal').value = sc.value || ''; yFill(); yDraw();
  };
  const ySet = async o => {
    // Pengaman: youth intake otomatis untuk klub lain / liga / negara / semua klub mengubah pemain muda di banyak klub
    if (o.active && o.scope && o.scope.type !== 'myclub' && !(Y && Y.active && Y.scope && Y.scope.type === o.scope.type && Y.scope.value === o.scope.value)) {
      const what = { all: 'SEMUA klub di database', div: 'satu liga penuh', nat: 'semua klub satu negara', club: 'klub lain' }[o.scope.type] || o.scope.type;
      if (!(await ask({ icon: '🛑', tone: 'bad', noEnter: true, title: 'Youth intake otomatis untuk ' + what + '?', ok: 'Ya, aktifkan', body: '<p>Selama aktif, Asisten <b>terus-menerus</b> (±30 dtk sekali) menaikkan PA setiap pemain muda baru di <b>' + esc(what) + '</b>, bukan hanya klub Anda. Perubahannya ikut tersimpan saat game disimpan.</p><p class="muted">Bila hanya untuk akademi sendiri, tekan Batal lalu pilih <b>Klub saya</b>.</p>' }))) { yDraw(); return; }
    }
    Y = { ...Y, ...(await post('/api/youth', o)) }; yDraw(); refreshStatus();
  };
  const yValid = () => { const s = yScope(); if (['club', 'div', 'nat'].includes(s.type) && !s.value) { toast(s.type === 'div' ? 'Ketik nama liga dulu' : s.type === 'nat' ? 'Ketik nama negara dulu' : 'Ketik nama klub dulu', 'info'); return null; } return s; };
  $('#yType').onchange = async () => { yFill(); $('#yVal').value = ''; if (Y && Y.active && !['club', 'div', 'nat'].includes($('#yType').value)) { await ySet({ active: true, scope: yScope() }); toast('Cakupan youth intake: ' + Y.label); } };
  $('#yVal').onchange = async () => { if (Y && Y.active && yValid()) { try { await ySet({ active: true, scope: yScope() }); toast('Cakupan youth intake: ' + Y.label); } catch (e) { toast(e.message, 'err'); } } };
  page.querySelectorAll('[data-yr]').forEach(b => b.onclick = async () => { const [a, c] = b.dataset.yr.split(',').map(Number); await ySet({ min: a, max: c }); toast(`Rentang PA youth intake: ${a}–${c}`); });
  $('#yToggle').onclick = async () => { const on = !Y.active; const s = on ? yValid() : null; if (on && !s) return; try { await ySet(on ? { active: true, scope: s } : { active: false }); } catch (e) { return toast(e.message, 'err'); } toast(Y.active ? `🌱 Youth intake emas aktif untuk ${Y.label} — lanjutkan game sampai hari intake` : 'Youth intake emas dimatikan', Y.active ? 'ok' : 'info'); };
  yLoad();
  // ---- Hancurkan Tim ----
  let cbP = 2;
  $('#cbList').innerHTML = LISTS.clubs.slice(0, 1500).map(x => `<option value="${esc(x.k)}">`).join('');
  const cbStat = async () => { const s = await api('/api/comeback').catch(() => null); if (!page.isConnected || !$('#cbOpp')) return; if (s && s.next && !$('#cbOpp').value && !$('#cbOpp').dataset.t) { $('#cbOpp').value = s.next.club; $('#cbOpp').dataset.t = '1'; } const cw = $('#cbWarn'); if (cw) { cw.className = 'note ' + (s && s.live ? 'bad-note' : 'warn'); cw.innerHTML = s && s.live ? '⛔ <b>Laga sudah kick-off.</b> FM mengunci kemampuan pemain saat kick-off, jadi boost sekarang tidak berpengaruh.' : `✅ Aktifkan <b>sebelum kick-off</b>${s && s.next ? ` · laga berikutnya: <b>${esc(s.next.name)}</b> (${fmtDate(s.next.date)})` : ''}. Otomatis kembali setelah tanggal game berganti.`; $('#cbGo').disabled = !!(s && (s.live || s.active)); } $('#cbInfo').textContent = s && s.active ? `AKTIF${s.opp ? ' · lawan ' + s.opp : ''}` : ''; $('#cbBack').disabled = !(s && s.active); };
  cbStat();
  page.querySelectorAll('[data-cb]').forEach(b => b.onclick = () => { cbP = b.dataset.cb === 'max' ? 'max' : Number(b.dataset.cb); page.querySelectorAll('[data-cb]').forEach(x => x.classList.toggle('on', x === b)); });
  $('#cbGo').onclick = async () => {
    const opp = $('#cbOpp').value.trim();
    if (!(await ask({ icon: '⚡', tone: 'warn', title: 'Aktifkan Mode Comeback?', ok: 'Ya, aktifkan', body: `Tim Anda: power <b>${cbP === 'max' ? 'Dewa (semua 20)' : cbP * 100 + '%'}</b>, kondisi 100%, moral maksimum.${opp ? `<br>Lawan <b>${esc(opp)}</b> dilemahkan ×${$('#cbOf').value.replace('.', ',')}.` : ''}<p class="muted" style="margin:10px 0 0;font-size:13px">Tekan <b>Kembalikan</b> setelah laga untuk memulihkan semuanya.</p>` }))) return;
    toast('Mengaktifkan…', 'info');
    try { const r = await post('/api/comeback', { power: cbP, opp, oppFactor: Number($('#cbOf').value) }); toast(`⚡ ${r.mine.players} pemain: atribut rata-rata ${r.mine.avgBefore} → ${r.mine.avgAfter}${r.opp ? ` · lawan CA ${r.opp.caBefore} → ${r.opp.caAfter}` : ''}`, 'ok'); cbStat(); after(); }
    catch (e) { toast('Gagal: ' + e.message); }
  };
  $('#cbBack').onclick = async () => { try { const r = await post('/api/comeback/restore', {}); toast(`↩️ Dikembalikan (${r.ok} penulisan)`, 'ok'); cbStat(); after(); } catch (e) { toast('Gagal: ' + e.message); } };
  let dsF = 0.6;
  const dsFill = () => { const t = $('#dsType').value; $('#dsLbl').textContent = t === 'div' ? 'Nama liga' : 'Nama klub'; $('#dsList').innerHTML = (t === 'div' ? LISTS.divs : LISTS.clubs).slice(0, 800).map(x => `<option value="${esc(x.k)}">${x.n} pemain</option>`).join(''); };
  const dsQ = () => ({ type: $('#dsType').value, value: $('#dsVal').value.trim(), senior: $('#dsSenior').checked ? '1' : '0' });
  const dsList = async () => {
    const box = $('#dsBack'); if (!box) return; const d = await api('/api/destroy/restore').catch(e => ({ rows: [], err: e.message })), R = d.rows || [];
    box.innerHTML = `<div class="row-flex" style="justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:14px"><h3 style="margin:0">↩️ Kembalikan tim</h3>${R.length > 1 ? '<button class="btn sm" data-dsr="all">Kembalikan semua (' + R.length + ')</button>' : ''}</div>
      <p class="muted" style="font-size:12.5px;margin:6px 0 10px">Mental, atribut tersembunyi & kepribadian pulih ke sebelum dihancurkan (CA & atribut juga bila ikut diturunkan). Tetap bisa setelah save dimuat ulang. Perkembangan pemain sejak itu tidak hilang.</p>
      ${R.length ? R.map(x => `<div class="cheat-item" style="align-items:center"><span style="flex:1"><b>${esc(x.name)}</b><br><small class="muted">${x.players} pemain · ${esc(x.detail)} · ${new Date(x.at).toLocaleString(LOC)}</small></span><button class="btn primary sm" data-dsr="${x.id}">↩️ Kembalikan</button></div>`).join('') : `<p class="muted">${d.err ? 'Daftar tidak terbaca: ' + esc(d.err) : 'Tidak ada tim yang perlu dikembalikan di karier ini.'}</p>`}`;
    box.querySelectorAll('[data-dsr]').forEach(b => b.onclick = async () => {
      const ids = b.dataset.dsr === 'all' ? R.map(x => x.id) : [Number(b.dataset.dsr)], nm = b.dataset.dsr === 'all' ? R.length + ' tim' : (R.find(x => x.id === ids[0]) || {}).name;
      try {
        const pv = await post('/api/destroy/restore', { ids, dry: true });
        if (!(await ask({ icon: '↩️', title: `Kembalikan ${nm}?`, ok: 'Ya, kembalikan', body: pv.players ? `<b>${pv.players} pemain</b> akan dipulihkan${pv.found < pv.total ? ` (${pv.total - pv.found} tidak ditemukan lagi di save)` : ''}. Simpan game di FM setelahnya supaya permanen.` : 'Semua nilainya sudah pulih. Daftar ini hanya akan dibersihkan.' }))) return;
        const r = await post('/api/destroy/restore', { ids }); toast(r.players ? `↩️ ${nm}: ${r.players} pemain dipulihkan` : 'Sudah pulih', 'ok'); dsList(); after();
      } catch (e) { toast('Gagal: ' + e.message); }
    });
  };
  dsList();
  const dsPrev = async () => { const q = dsQ(); if (!q.value) { $('#dsInfo').textContent = ''; return null; } const r = await api('/api/destroy?' + new URLSearchParams(q)).catch(() => null); $('#dsInfo').textContent = r ? `${r.count} pemain · ${r.clubs} klub · rata-rata CA ${r.avgCa}` : ''; return r; };
  $('#dsType').onchange = () => { $('#dsVal').value = ''; dsFill(); dsPrev(); }; $('#dsVal').onchange = dsPrev; $('#dsSenior').onchange = dsPrev; dsFill();
  page.querySelectorAll('[data-ds]').forEach(b => b.onclick = () => { dsF = Number(b.dataset.ds); page.querySelectorAll('[data-ds]').forEach(x => x.classList.toggle('on', x === b)); });
  $('#dsGo').onclick = async () => {
    const q = dsQ(); if (!q.value) return toast('Pilih klub / liga dulu', 'info');
    const pv = await dsPrev(); if (!pv || !pv.count) return toast('Tidak ada pemain di target ini', 'info');
    if (!(await ask({ icon: '💥', tone: 'warn', title: `Hancurkan ${q.type === 'div' ? 'liga ' : ''}${q.value}?`, ok: 'Ya, hancurkan', body: `<b>${pv.count.toLocaleString('id')} pemain</b> di ${pv.clubs} klub (${pv.sample.map(esc).join(', ')}${pv.clubs > 6 ? ', …' : ''}). Atribut mental ×${String(dsF).replace('.', ',')}${$('#dsHid').checked ? ', tersembunyi terburuk' : ''}${$('#dsPers').checked ? ', kepribadian rapuh' : ''}. ${$('#dsFull').checked ? `CA juga turun: rata-rata ${pv.avgCa} → ${Math.round(pv.avgCa * dsF)}.` : `CA tetap (${pv.avgCa}).`}${pv.skippedMine ? '<br>Klub Anda di liga ini dilewati.' : ''}<p class="muted" style="margin:10px 0 0;font-size:13px">Bisa dibatalkan di Riwayat selama FM27 belum ditutup.</p>` }))) return;
    toast('Menghancurkan…', 'info');
    try { const r = await post('/api/destroy', { ...q, factor: dsF, hidden: $('#dsHid').checked, pers: $('#dsPers').checked, full: $('#dsFull').checked, lockPA: $('#dsFull').checked }); toast(`💥 ${r.players} pemain di ${r.clubs} klub: mental rata-rata ${r.mentalBefore} → ${r.mentalAfter}${r.caAfter !== r.caBefore ? ` · CA ${r.caBefore} → ${r.caAfter}` : ''}`, 'ok'); dsPrev(); dsList(); after(); }
    catch (e) { toast('Gagal: ' + e.message); }
  };
  page.querySelectorAll('[data-tq]').forEach(b => b.onclick = async () => { const r = await runCheat('cond', { kind: 'P', type: 'myclub' }, { op: b.dataset.tq }, b.textContent + ' (skuad klub saya)'); if (r && r.msg) toast(r.msg, 'info'); after(); });
  { const mg = $('#tqMoralGo'); if (mg) mg.onclick = async () => { const s = $('#tqMoral'); const r = await runCheat('cond', { kind: 'P', type: 'myclub' }, { op: 'moral', value: Number(s.value) }, 'Moral semua pemain → ' + s.options[s.selectedIndex].text); if (r && r.msg) toast(r.msg, 'info'); after(); }; }
  $('#loveBtnS').onclick = async () => { await runCheat('love', scope(), {}, 'Staf dalam cakupan menyukai manajer'); after(); };
  { const rf = $('#relFee'); rf.value = String(relFeeGet()); if (!rf.value) rf.value = '1000000'; rf.onchange = () => relFeeSet(Number(rf.value)); }
  $('#relBtn').onclick = async () => { const v = Number($('#relFee').value); relFeeSet(v); await runCheat('cond', scope(), { op: 'rilisMurah', value: v }, `Klausul rilis murah ${money(v)} (klub wajib menerima)`); after(); };
  const legBox = async () => { const el = $('#legBox'); if (!el) return; const c = await api('/api/legenda').catch(() => ({ players: {} })); const l = Object.entries(c.players || {});
    el.innerHTML = l.length ? `<div class="leg-act">${l.map(([u, x]) => `<div><span>👑 <b>${esc(x.name)}</b> → ${esc(x.legName)}</span><span class="muted">CA ${x.ca}/${x.pa} · penuh di usia ${x.peak}</span><button class="btn sm ghost" data-legoff="${u}" title="Hentikan pertumbuhan otomatis">✕</button></div>`).join('')}</div>${c.last ? `<p class="muted" style="font-size:12px;margin:6px 0 0">Terakhir tumbuh: ${c.last.grown.map(g => esc(g.name) + ' CA ' + g.ca).join(', ')}</p>` : ''}` : 'Belum ada pemain legenda yang sedang tumbuh.';
    el.querySelectorAll('[data-legoff]').forEach(b => b.onclick = async () => { await post('/api/legenda', { uid: b.dataset.legoff }); legBox(); }); };
  legBox();
  $('#knowBtn').onclick = async () => { const r = await runCheat('know', { kind: 'S', type: 'myclub' }, {}, 'Pengetahuan scouting 100% (staf klub saya + manajer)'); if (r && r.msg) toast(r.msg, 'info'); after(); };
  const bpShow = r => { const s = $('#bpSt'); if (!s) return; $('#bpOn').checked = !!r.active; s.textContent = r.active ? 'AKTIF (matikan)' : r.disabled ? 'belum tersedia' : r.error ? 'tidak tersedia' : 'mati'; $('#bpOn').disabled = !!r.disabled && !r.active; { const L = $('#bpOn').closest('label'); L.style.opacity = $('#bpOn').disabled ? '.4' : ''; L.style.pointerEvents = $('#bpOn').disabled ? 'none' : ''; } s.title = r.disabled || ''; s.className = 'badge ' + (r.active ? 'ok' : ''); if (r.error) s.title = r.error; };
  api('/api/board').then(bpShow).catch(() => bpShow({ error: 'server' }));
  $('#bpOn').onchange = async e => { const on = e.target.checked; $('#bpSt').textContent = 'memasang…'; try { const r = await post('/api/board', { on }); bpShow(r); if (r.error) toast(r.error); else toast(r.active ? '🏛️ Board selalu setuju: AKTIF' : 'Board kembali normal', 'ok'); } catch (er) { toast('Gagal: ' + er.message); bpShow({ error: er.message }); } };
  $('#boardBtn').onclick = async () => { const r = await runCheat('board', { kind: 'P', type: 'myclub' }, {}, 'Selesaikan permintaan fasilitas board klub saya'); if (r && r.msg) toast(r.msg, 'info'); after(); };
  { const rb = $('#repBtn'); if (rb) rb.onclick = async () => { const v = Number($('#repVal').value); const r = await runCheat('rep', { kind: 'P', type: 'myclub', value: '' }, { value: v }, `Reputasi klub saya → ${v} (hanya klub Anda)`); if (r && r.before) toast(`⭐ Reputasi klub ${r.before} → ${r.after}. Batalkan di Riwayat setelah transfer selesai.`, 'ok'); after(); }; }
  const ulShow = r => { const i = $('#ulInfo'); if (!i) return; i.textContent = r.error ? r.error : ''; page.querySelectorAll('[data-ul]').forEach(c => { c.disabled = !!r.error; c.checked = c.dataset.inv ? !r[c.dataset.ul] : !!r[c.dataset.ul]; }); };
  api('/api/unlock').then(ulShow).catch(e => ulShow({ error: e.message }));
  page.querySelectorAll('[data-ul]').forEach(c => c.onchange = async () => { try { const r = await post('/api/unlock', { key: c.dataset.ul, on: c.dataset.inv ? !c.checked : c.checked }); ulShow(r); toast(r.error ? r.error : (c.checked ? '🌟 Dinyalakan' : 'Dimatikan'), r.error ? 'info' : 'ok'); after(); } catch (e) { toast('Gagal: ' + e.message); ulShow({ error: e.message }); } });
  $('#loveBtn').onclick = async () => { await runCheat('love', scope(), {}, 'Manajer disukai semua orang dalam cakupan'); after(); };
  page.querySelectorAll('[data-reg]').forEach(b => b.onclick = async () => { await runCheat('register', scope(), { codes: b.dataset.reg.split(',').map(Number) }, 'Daftarkan ke ' + b.textContent.toLowerCase()); after(); });
  const COND_LBL = { latih: 'Kebahagiaan latihan maksimal', kompak: 'Kekompakan tim maksimal', bugar: 'Kondisi & ketajaman 100%', cedera: 'Pulihkan semua cedera', ban: 'Hapus larangan bertanding', bahagia: 'Hapus ketidakbahagiaan + moral maksimum', izinkerja: 'Work permit ON', tanpaizin: 'Work permit OFF', klausul: 'Hapus klausul rilis', trait: 'Push trait sesuai posisi' };
  { const pb = $('#platBtn'); if (pb) pb.onclick = async () => { const sc = scope(); const q = new URLSearchParams(Object.entries(sc).filter(([, v]) => v !== '' && v != null)); const sq = await api('/api/squad'); const mine = new Set(sq.rows.map(x => x.id)); let ids = sq.rows.map(x => x.id); if (sc.type === 'person') ids = ids.filter(i => i === Number(sc.value)); else if (sc.type !== 'myclub') { toast('Push latihan hanya untuk pemain klub Anda: pilih cakupan Klub saya atau Satu orang', 'info'); return; } if (sc.minAge) ids = ids.filter(i => (sq.rows.find(x => x.id === i) || {}).age >= Number(sc.minAge)); if (sc.maxAge) ids = ids.filter(i => (sq.rows.find(x => x.id === i) || {}).age <= Number(sc.maxAge)); void q; void mine; pushLatihan(ids, ids.length === 1 ? (sq.rows.find(x => x.id === ids[0]) || {}).name : ids.length + ' pemain'); }; }
  { const cb = $('#citBtn'); if (cb) cb.onclick = async () => { const r = await runCheat('citizen', scope(), {}, 'Tambah kewarganegaraan kedua (lolos aturan non-UE / pemain asing)'); if (r && r.nat && r.players) toast(`🇪🇺 ${r.players} pemain kini juga warga ${r.nat}`, 'ok'); after(); }; }
  page.querySelectorAll('[data-cond]').forEach(b => b.onclick = async () => { await runCheat('cond', scope(), { op: b.dataset.cond }, COND_LBL[b.dataset.cond]); after(); });
  const gbp = v => (v < 0 ? '−' : '') + '£' + Math.abs(v).toLocaleString('en-GB');
  const finClub = () => (S.type === 'club' && S.value ? S.value : '');
  const loadFin = async () => {
    const f = await api('/api/cheat/finance' + (finClub() ? '?club=' + encodeURIComponent(finClub()) : ''));
    if (!page.isConnected || !$('#finClub')) return;
    $('#finClub').textContent = '· ' + (f.club || '');
    $('#finRead').innerHTML = f.error ? `<span class="bad">${esc(f.error)}</span>` : `<div class="grid g4"><div><small class="muted">Saldo bank</small><div class="big">${gbp(f.balance)}</div></div><div><small class="muted">Anggaran transfer</small><div class="big">${gbp(f.transfer)}</div></div><div><small class="muted">Anggaran gaji / minggu</small><div class="big">${gbp(f.wageBudget)}</div></div><div><small class="muted">Pengeluaran gaji / minggu</small><div class="big">${gbp(f.wageBill)}</div><small class="${f.wageBudget - f.wageBill < 0 ? 'bad' : 'muted'}">Tersedia ${gbp(f.wageBudget - f.wageBill)}</small></div></div>`;
    return f;
  };
  // angka bebas: "280jt", "1M"/"1 miliar", "500rb", "-50jt", "(50jt)", "1.250.000"
  const parseMoney = t => { t = String(t || '').trim().toLowerCase().replace(/£/g, ''); if (!t) return NaN; let neg = /^-|^\(.*\)$/.test(t); t = t.replace(/[()\-\s]/g, '');
    const m = /^([\d.,]+)(rb|k|ribu|jt|juta|m|miliar|b|bn)?$/.exec(t); if (!m) return NaN;
    let n = m[2] ? parseFloat(m[1].replace(',', '.')) : parseFloat(m[1].replace(/[.,]/g, '')); const mul = { rb: 1e3, k: 1e3, ribu: 1e3, jt: 1e6, juta: 1e6, m: 1e9, miliar: 1e9, b: 1e9, bn: 1e9 }[m[2]] || 1;
    n = Math.round(n * mul); return neg ? -n : n; };
  const FIN_NAME = { saldo: 'Saldo', transfer: 'Anggaran transfer', gaji: 'Anggaran gaji / mgg' };
  const finRun = async (op, v, txt) => { const club = finClub(); const r = await runCheat('finance', club ? { kind: 'P', type: 'club', value: club } : { kind: 'P', type: 'myclub' }, { op, value: v }, `Keuangan ${club || 'klub saya'}: ${txt}`); if (r && r.ok) toast('✓ Diterapkan — buka ulang layar Keuangan di FM untuk melihatnya', 'ok'); loadFin(); after(); };
  page.querySelectorAll('[data-fpre]').forEach(b => b.onclick = () => { const i = $('#fin_' + b.dataset.fpre); i.value = b.dataset.v; i.focus(); });
  page.querySelectorAll('[data-fset]').forEach(b => b.onclick = () => { const k = b.dataset.fset, v = parseMoney($('#fin_' + k).value); if (isNaN(v)) return toast('Isi angkanya dulu, mis. 280jt'); finRun(k + 'Set', v, `${FIN_NAME[k]} → ${gbp(v)}`); });
  page.querySelectorAll('[data-fadd]').forEach(b => b.onclick = () => { const k = b.dataset.fadd, v = parseMoney($('#fin_' + k).value) * Number(b.dataset.sign); if (isNaN(v)) return toast('Isi angkanya dulu, mis. 50jt'); finRun(k + 'Tambah', v, `${FIN_NAME[k]} ${v >= 0 ? '+' : '−'}${gbp(Math.abs(v))}`); });
  page.querySelectorAll('[data-fin]').forEach(b => b.onclick = async () => {
    const club = finClub();
    await runCheat('finance', club ? { kind: 'P', type: 'club', value: club } : { kind: 'P', type: 'myclub' }, { op: b.dataset.fin, value: Number(b.dataset.v || 0) }, `Keuangan ${club || 'klub saya'}: ${b.textContent}`);
    loadFin(); after();
  });
  $('#scVal').addEventListener('change', () => { if (S.type === 'club') loadFin(); });
  if (st.ok) loadFin(); else $('#finRead').textContent = 'FM27 tidak berjalan';
  $('#reidx').onclick = async () => { toast('Memindai FM27…'); await api('/api/cheat/status'); route(); };
  const bindHist = () => page.querySelectorAll('[data-undo]').forEach(b => b.onclick = async () => { if (!(await ask({ icon: '↩️', title: 'Batalkan perubahan ini?', body: 'Nilai di FM27 akan dikembalikan seperti sebelum perubahan.', ok: 'Ya, kembalikan' }))) return; try { const r = await post('/api/cheat/undo', { id: Number(b.dataset.undo) }); toast(`↩️ ${r.ok} nilai dikembalikan`); } catch (e) { toast(e.message); } after(); });
  bindHist(); fillList(); refreshCount();
  // Tab: setiap kartu aksi = satu tab
  page.querySelectorAll('#actP .card, #actS .card, .grid.g2 > .card').forEach(c => { const h = c.querySelector(':scope > h3'); if (h && !c.dataset.keep) { const full = (h.childNodes[0] ? h.childNodes[0].textContent : h.textContent).replace(/^[^A-Za-z0-9À-ÿ]+/, '').trim(); c.dataset.tab = TAB_SHORT.find(([re]) => re.test(full))?.[1] || secLabel(h); } });
  const fc = $('#finCard'); if (fc) fc.dataset.tab = 'Keuangan Klub';
  if (modeId() === 'legit') { const ok = new Set((MODE.policy || {}).allTabs || []); page.querySelectorAll('[data-tab]').forEach(c => { if (!ok.has(c.dataset.tab)) c.remove(); }); const hp = page.querySelector('.page-head p'); if (hp) hp.innerHTML = '<b>🏆 Mode Legit</b>: cheat dimatikan. Yang tetap ada hanya pengaman pemain kesayangan (izin kerja, klausul rilis, trait) dan Riwayat.'; }
  if (modeId() === 'hybrid') { const ok = new Set((MODE.policy || {}).hybridTabs || []); page.querySelectorAll('[data-tab]').forEach(c => { if (!ok.has(c.dataset.tab)) c.remove(); }); const hp = page.querySelector('.page-head p'); if (hp) hp.insertAdjacentHTML('beforeend', ' · <b>⚖️ Mode Hybrid</b>: hanya cheat manajemen yang tidak mengubah performa tim'); }
  const fh = fc && fc.previousElementSibling; if (fh && fh.classList.contains('sec-h')) fh.classList.add('fin-h');
  function markPanels() { $('#actP').toggleAttribute('data-panel-off', S.kind !== 'P'); $('#actS').toggleAttribute('data-panel-off', S.kind !== 'S'); if (fc) fc.toggleAttribute('data-panel-off', S.kind !== 'P'); }
  markPanels();
}
function histHtml(h) {
  if (!h.length) return '<p class="muted" style="margin:0">Belum ada perubahan.</p>';
  return h.map(x => `<div class="li" style="cursor:default"><div class="grow"><b>${esc(x.label)}</b><small>${new Date(x.at).toLocaleString(LOC)} · ${x.n} nilai</small></div>${x.samePid !== false ? `<button class="btn sm" data-undo="${x.id}">Batalkan</button>` : '<span class="badge">sesi lama</span>'}</div>`).join('');
}

// Buka di FM27: fokuskan jendela FM + salin nama ke clipboard untuk kotak pencarian FM
async function openInFM(name, id, kind) {
  const r = await post('/api/openfm', { id, kind });
  if (r.ok && r.direct) return toast('🎮 Profil ' + name + ' dibuka langsung di FM27');
  try { await navigator.clipboard.writeText(name); } catch {}
  toast(r.ok ? `FM27 dibuka · "${name}" disalin — klik kotak cari di FM lalu Ctrl+V${r.why ? ' (buka langsung belum bisa: ' + r.why + ')' : ''}` : 'FM27 tidak berjalan');
}
window.openInFM = openInFM;
// Notifikasi update aplikasi (seperti FM Live Editor): muncul sekali per versi baru, bisa ditunda
async function cekUpdate(manual) {
  let u; try { u = await api('/api/app-update' + (manual ? '?force=1' : '')); } catch { if (manual) toast('Tidak bisa memeriksa update (offline?)', 'info'); return; }
  if (u.error) { if (manual) toast('Tidak bisa memeriksa update: ' + u.error, 'info'); return; }
  if (!u.newer) { if (manual) toast('Asisten sudah versi terbaru (' + u.current + ')', 'ok'); return; }
  // Salinan terpasang (seperti Teknik Oda): "harus diperbarui" → OK → unduh & pasang senyap di latar. Asisten tertutup
  // sebentar, installer menampilkan "Update selesai" yang hilang sendiri, lalu Asisten terbuka lagi.
  if (u.auto) {
    if (u.auto.state === 'downloading' || u.auto.state === 'installing' || cekUpdate.asking) return;
    if (u.auto.state === 'error' && manual) toast('Update gagal: ' + u.auto.error, 'err');
    cekUpdate.asking = true;
    // Tanpa klik: pop-up pemberitahuan, unduh & pasang senyap langsung berjalan. Asisten tertutup sebentar lalu terbuka lagi,
    // kemudian pop-up "Apa yang baru" muncul sendiri (lihat cekApaBaru).
    ask({ icon: '⬆️', title: 'Update tersedia: versi ' + u.latest, ok: 'Tutup', cancel: null,
      body: `<div style="text-align:center"><div class="muted" style="margin:0 0 10px">Versi Anda sekarang ${esc(u.current)}</div><div class="loading" style="justify-content:center"><div class="spinner"></div>Mengunduh & memasang otomatis…</div><div class="muted" style="margin-top:10px;font-size:12.5px">Asisten akan tertutup sebentar lalu terbuka lagi sendiri. Data Anda tidak disentuh.</div></div>` });
    try { await post('/api/app-update', { install: 1 }); } catch (e) { return toast('Update gagal dimulai: ' + e.message, 'err'); }
    const watch = async () => { // hanya untuk melaporkan kegagalan; bila berhasil, installer menutup Asisten
      let s; try { s = (await api('/api/app-update')).auto; } catch { return; }
      if (s && s.state === 'error') return toast('Update gagal: ' + s.error + ' — coba lagi nanti.', 'err');
      if (s && (s.state === 'downloading' || s.state === 'installing')) setTimeout(watch, 3000);
    };
    setTimeout(watch, 3000);
    return;
  }
  if (!manual && localStorage.getItem('asisten.updSkip') === u.latest) return;
  const notes = (u.notes || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 14).map(x => '<div>' + esc(x.replace(/^[-*#]+\s*/, '• ')) + '</div>').join('');
  const ok = await ask({ icon: '⬆️', title: 'Update tersedia!', ok: 'Unduh Update', cancel: 'Nanti',
    body: `<div style="text-align:center"><b style="font-size:16px;color:var(--accent,#2bd47d)">Versi ${esc(u.latest)}</b><div class="muted" style="margin:4px 0 10px">Versi Anda sekarang ${esc(u.current)}</div></div><div style="text-align:left;font-size:13px;line-height:1.55;max-height:40vh;overflow:auto">${notes || 'Perbaikan & fitur baru.'}</div>${u.asset ? `<p class="muted" style="font-size:12px;margin-top:10px">Berkas: ${esc(u.asset.name)} (${(u.asset.size / 1048576).toFixed(1)} MB). Tutup Asisten sebelum memasang.</p>` : ''}` });
  if (ok) { try { await post('/api/app-update', { open: 1 }); toast('Halaman unduhan dibuka di browser', 'ok'); } catch (e) { toast('Gagal membuka: ' + e.message); } }
  else localStorage.setItem('asisten.updSkip', u.latest);
}
window.cekUpdate = cekUpdate;
// Setelah update: pop-up "Apa yang baru" untuk versi ini muncul sekali, otomatis
async function cekApaBaru() {
  let v = ''; try { v = (await api('/api/versi')).app.version; } catch { return; } if (!v) return;
  const last = localStorage.getItem('asisten.verTerakhir'); localStorage.setItem('asisten.verTerakhir', v);
  let baru = false; try { baru = (await api('/api/apa-baru')).baru; } catch { }
  if (!baru && (!last || last === v)) return;
  let md = ''; try { md = (await api('/api/changelog')).md || ''; } catch { return; }
  const i = md.indexOf('## ' + v); if (i < 0) return; const j = md.indexOf('\n## ', i + 3); const sec = md.slice(i, j < 0 ? undefined : j);
  const fmt = t => esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
  const html = sec.split(/\r?\n/).slice(1).filter(l => l.trim()).map(l => l.startsWith('- ') ? `<div style="margin:4px 0">• ${fmt(l.slice(2))}</div>` : `<div style="margin:2px 0 2px 18px">◦ ${fmt(l.replace(/^\s*-\s*/, ''))}</div>`).join('');
  await ask({ icon: '🎉', title: 'Update selesai — apa yang baru di v' + v, ok: 'Mantap', cancel: null, body: `<div style="max-height:60vh;overflow:auto;text-align:left;font-size:13px;line-height:1.5">${html}</div>` });
}
setTimeout(cekApaBaru, 2500);
setTimeout(() => cekUpdate(false), 6000); setInterval(() => cekUpdate(false), 6 * 3600e3);

// ---------- Pengaturan ----------
// ---------- Latihan: jadwal mingguan otomatis ----------
async function pLatihan(page) {
  const ltTab = (() => { try { return localStorage.getItem('ltTab') || 'tim'; } catch { return 'tim'; } })();
  if (ltTab !== 'tim') return pLatihanIndividu(page, ltTab);
  let w = Number(localStorage.getItem('ltWeek') || 0) || 0, cmp = localStorage.getItem('ltCmp') !== '0', open = {};
  const LOADTXT = ['istirahat', 'ringan', 'sedang', 'tinggi'];
  const cls = c => 'c-' + String(c).replace(/\s+/g, '-');
  const SLOT = ['Sesi 1', 'Sesi 2', 'Ekstra'];
  const draw = d => {
    if (!d.ok) { page.innerHTML = `<div class="empty"><div style="font-size:46px">🏋️</div><h2>Data latihan belum tersedia</h2><p>${esc(d.error)}</p><button class="btn primary" id="ltRe">${ic('refresh', 16)} Coba lagi</button></div>`; $('#ltRe').onclick = load; return; }
    const total = d.checklist.reduce((t, g) => t + g.items.length, 0);
    const done = d.checklist.reduce((t, g) => t + g.items.filter(x => d.cek[g.id + ':' + x.id]).length, 0);
    const day = x => `<div class="lt-day${x.date === d.today ? ' today' : x.date < d.today ? ' past' : ''}">
      <div class="dh"><b>${x.gun}</b><small>${x.tgl}${x.date === d.today ? ' · hari ini' : x.date < d.today ? ' · lewat' : ''}</small></div>
      <div class="lt-type ${x.type}" title="${esc(x.label)}">${esc(x.label)}</div>
      ${x.sessions.map((s, i) => `<div class="lt-s ${cls(s.cat)}"><div class="sl"><span>${SLOT[i]}</span>${s.cat === 'Laga' || s.cat === 'Pemulihan' ? '' : `<span class="dots" title="Intensitas ${LOADTXT[s.load]}">${'●'.repeat(s.load)}${'○'.repeat(3 - s.load)}</span>`}</div><div class="sn">${esc(s.name)}</div><div class="sc">${esc(s.cat)}</div>${s.weakCoach ? `<span class="weak" title="Pelatih terbaik di area ini hanya bernilai ${s.weakCoach} (< 60): efek sesi lebih kecil">⚠</span>` : ''}</div>`).join('')}
      <div class="note">${esc(x.note)}</div>
      <div class="lt-load" title="Beban latihan hari ini"><span>Beban</span><span class="bar"><i class="${x.load >= 7 ? 'h' : x.load >= 5 ? 'm' : ''}" style="width:${Math.min(100, x.load / 9 * 100)}%"></i></span><b>${x.load}</b></div>
      ${cmp && x.fm ? `<div class="lt-fm${x.same ? ' same' : ''}">${x.same ? '✓ Sama dengan jadwal FM' : `<b>FM sekarang:</b> ${x.fm.map(s => esc(s.name)).join(' · ')} <span title="beban">(${x.fmLoad})</span>`}</div>` : ''}
    </div>`;
    const grp = g => {
      const lim = open[g.id] ? g.items.length : 5;
      return `<div class="lt-grp"><div class="gt ${g.tone}"><span>${esc(g.title)} · ${g.items.length}</span><small>${esc(g.hint)}</small></div>
      ${g.items.slice(0, lim).map(x => { const k = g.id + ':' + x.id; return `<label class="lt-ck${d.cek[k] ? ' done' : ''}"><input type="checkbox" data-k="${k}"${d.cek[k] ? ' checked' : ''}><span class="t"><b>${esc(x.name)}</b> <span class="muted" style="font-size:12px">${esc(x.pos || '')}</span><small>${esc(x.reason)}</small></span>${fmBtn(x.id, 'P', x.name)}</label>`; }).join('')}
      ${g.items.length > 5 ? `<button class="lt-more" data-more="${g.id}">${open[g.id] ? 'Tampilkan lebih sedikit' : `Tampilkan semua (${g.items.length})`}</button>` : ''}</div>`;
    };
    page.innerHTML = `${ltTabs('tim')}
    <div class="page-head"><div><h1>Latihan Mingguan</h1><p>FM27 memakai satu program latihan per minggu. Asisten memilihkan programnya seperti Toby (Teknik Oda), lalu memasangnya ke FM.</p>
      <div class="lt-head-meta"><span class="badge ok">📅 ${esc(d.week.label)}</span>${d.tactic ? `<span class="badge ok" title="Taktik aktif di FM">♟ ${esc(d.tactic.name)} · ${esc(d.tactic.mentality || '')}</span>` : ''}${d.congested ? '<span class="badge bad">Jadwal padat</span>' : ''}${d.needs && d.needs.mode && d.needs.mode !== 'normal' ? `<span class="badge ${d.needs.mode === 'bagus' ? 'good' : 'bad'}" title="Disesuaikan otomatis dari 5 laga resmi terakhir">${{ perbaikan: '🚨 Mode perbaikan', waspada: '⚠️ Tren menurun', bagus: '🔥 Tim sedang bagus' }[d.needs.mode]} · ${d.needs.form.w}M ${d.needs.form.d}S ${d.needs.form.l}K</span>` : ''}<span class="badge ok" title="Waktu Teknik Oda terakhir membaca FM">Data Teknik Oda ${esc(String(d.updated || '').slice(11, 16))}</span></div></div>
      <div class="row-flex lt-noprint"><select id="ltMet" class="inp" title="Metode penyusunan jadwal"><option value="optimal"${d.metode === 'optimal' ? ' selected' : ''}>🧪 Metode Optimal</option><option value="klasik"${d.metode !== 'optimal' ? ' selected' : ''}>Klasik Asisten</option></select><div class="lt-weeks">${['Minggu ini', 'Minggu depan', '+2 minggu'].map((t, i) => `<button data-w="${i}" class="${i === w ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${d.fm ? `<button class="btn" id="ltCmp">${cmp ? 'Sembunyikan' : 'Bandingkan'} jadwal FM</button>` : ''}<button class="btn" id="ltApplyTim" title="Pasang Fokus Tambahan individu skuad senior lewat plugin Jembatan">🎯 Fokus individu ke FM</button><button class="btn" id="ltCopy">📋 Salin jadwal</button><button class="btn" id="ltRe">${ic('refresh', 16)} Muat ulang</button></div></div>
    ${d.fixtures.length ? `<div class="lt-fx">${d.fixtures.map(f => `<div class="f" title="${esc(f.turnuva)}"><span class="ha ${f.evde ? '' : 'a'}">${f.evde ? 'K' : 'T'}</span><div><b>${esc(f.rakip)}</b> <small>${esc(f.kisa || '')}</small><br><small>${f.gun} ${f.tgl}</small></div>${f.gap != null ? `<span class="gap ${f.gap <= 3 ? 'tight' : f.gap <= 4 ? 'mid' : ''}" title="Jarak dari laga sebelumnya">+${f.gap} hr</span>` : ''}</div>`).join('')}</div>` : ''}
    ${odaLatihanHTML()}
    ${programHTML(d.program)}
    <details class="card lt-old"><summary><b>Detail sesi harian</b> <span class="muted">(rencana sesi 7 hari × 3 — referensi, tidak dipasang ke FM)</span></summary>
    <div class="lt-grid">${d.days.map(day).join('')}</div>
    <div class="lt-legend">${[['Menyerang', 'var(--red)'], ['Penguasaan', 'var(--blue)'], ['Bertahan', 'var(--lt-purple)'], ['Bola Mati', 'var(--gold)'], ['Kebugaran', 'var(--lt-teal)'], ['Pengembangan', 'var(--brand)'], ['Pemulihan', 'var(--lt-grey)']].map(([n, c]) => `<span><i style="--c:${c}"></i>${n}</span>`).join('')}<span>● intensitas sesi</span><span>⚠ pelatih area &lt; 60</span><span>Total beban minggu: <b>${d.load}</b>${d.fm ? ` · FM sekarang: <b>${d.fmLoad}</b>` : ''}</span></div>
    ${d.steps ? `<details class="card lt-steps"><summary><b>🧪 Cara memakai Metode Optimal di FM</b> <span class="muted">(${d.steps.length} langkah, cukup sekali)</span></summary><ol>${d.steps.map(x => `<li><b>${esc(x[0])}</b> — ${esc(x[1])}</li>`).join('')}</ol><p class="muted" style="font-size:12px">Sumber: Zergos (sortitoutsi 78226) & Fm-Match-Lab studi 24b. Nama "Olah Bola Menyerang" = Attacking Ball Work, "Pengondisian Fisik" = Conditioning; nama di FM bahasa Indonesia bisa sedikit berbeda.</p></details>` : ''}
    </details>
    <div class="lt-cols">
      <div class="card"><h3>Daftar Tindakan <span class="lt-prog">${done} / ${total} selesai</span></h3><p class="muted" style="margin:2px 0 0;font-size:12.5px">Pemain senior · centang setelah Anda atur di FM (tersimpan per minggu).</p>${d.checklist.length ? d.checklist.map(grp).join('') : '<p class="muted">Tidak ada pemain yang perlu perhatian khusus. 👍</p>'}</div>
      <div class="grid" style="align-content:start">
        ${d.fm ? `<div class="card"><h3>Audit Jadwal FM Anda <small>vs jadwal laga minggu ini</small></h3><div class="lt-audit">${d.fm.notes.map(n => `<div class="a ${n.tone}"><span>${n.tone === 'bad' ? '⛔' : n.tone === 'warn' ? '⚠️' : n.tone === 'ok' ? '✅' : 'ℹ️'}</span><span>${esc(n.text)}</span></div>`).join('')}</div></div>` : ''}
        <div class="card"><h3>Briefing Asisten</h3><div class="lt-brief">${d.briefing.map(b => `<div class="lt-b ${b.tone || ''}"><h4><span>${b.icon}</span><span>${esc(b.title)}</span></h4><p>${esc(b.text)}</p></div>`).join('')}</div></div>
        <div class="card"><h3>Pelatih Terbaik per Area <small>perkiraan 0–100 · &lt; 60 = efek sesi berkurang</small></h3>${d.coaches.map(c => `<div class="lt-coach"><div><b>${esc(c.area)}</b><small>${esc(c.coach || '—')}</small></div><span class="bar"><i class="${c.score < 60 ? 'w' : ''}" style="width:${c.score}%"></i></span><span class="num">${c.score || '—'}</span></div>`).join('')}</div>
      </div>
    </div>`;
    bindLtTabs(page);
    bindProgram(page, load);
    bindOdaLatihan(page);
    page.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { w = Number(b.dataset.w); try { localStorage.setItem('ltWeek', w); } catch { } load(); });
    $('#ltRe').onclick = load;
    $('#ltMet').onchange = async e => { await post('/api/latihan/metode', { metode: e.target.value }); load(); };
    if ($('#ltCmp')) $('#ltCmp').onclick = () => { cmp = !cmp; try { localStorage.setItem('ltCmp', cmp ? '1' : '0'); } catch { } draw(d); };
    page.querySelectorAll('[data-more]').forEach(b => b.onclick = () => { open[b.dataset.more] = !open[b.dataset.more]; draw(d); });
    page.querySelectorAll('.lt-ck input').forEach(i => i.onchange = async () => { const k = i.dataset.k; if (i.checked) d.cek[k] = true; else delete d.cek[k]; draw(d); try { await post('/api/latihan/cek', { week: d.week.start, key: k, on: i.checked }); } catch (e) { toast('Gagal menyimpan: ' + e.message); } });
    page.querySelectorAll('.lt-ck .fmq').forEach(b => b.addEventListener('click', e => e.preventDefault()));
    $('#ltApplyTim').onclick = async () => {
      if (!await ask({ icon: '✅', title: 'Pasang fokus individu skuad senior ke FM?', ok: 'Terapkan', body: '<p><b>Sekarang:</b> Fokus Tambahan individu seluruh <b>skuad senior</b> dipasang di FM sesuai rekomendasi (kiper & regen dilewati).</p><p><b>Program mingguan tim</b> dipasang lewat tombol ✅ Pasang di kartu Program Mingguan.</p><p class="muted">Simpan game di FM agar permanen.</p>' })) return;
      const btn = $('#ltApplyTim'); btn.disabled = true; btn.textContent = 'Menerapkan…';
      try {
        const r = await applyFocusFM({ team: 'senior' });
        if (!r.ok) toast('Gagal: ' + r.error); else toast(`✓ Fokus ${r.applied} pemain senior diterapkan ke FM${r.failed ? ` · ${r.failed} gagal` : ''} `);
      } catch (e) { toast('Gagal: ' + e.message); }
      btn.disabled = false; btn.textContent = '🎯 Fokus individu ke FM';
    };
    $('#ltCopy').onclick = async () => {
      const txt = `Jadwal latihan ${d.week.label} — Asisten FM27\n` + d.days.map(x => `${x.gun} ${x.tgl} [${x.label}]: ${x.sessions.map(s => s.name).join(' | ')}`).join('\n');
      try { await navigator.clipboard.writeText(txt); toast('✓ Jadwal disalin. Atur sesinya di FM: Latihan → Jadwal.'); } catch { toast('Gagal menyalin ke clipboard'); }
    };
  };
  async function load() { page.innerHTML = loading('Menyusun jadwal latihan…'); try { draw(await api('/api/latihan?w=' + w)); } catch (e) { draw({ ok: false, error: e.message }); } }
  await load();
}

// ---------- Latihan: tab Tim Junior & Individu ----------
const ltTabs = act => `<div class="lt-tabs lt-noprint">${[['tim', '👥 Tim Utama'], ['junior', '🌱 Tim Junior'], ['individu', '🎯 Individu']].map(([k, v]) => `<button data-ltt="${k}" class="${k === act ? 'on' : ''}">${v}</button>`).join('')}</div>`;
function bindLtTabs(page) { page.querySelectorAll('[data-ltt]').forEach(b => b.onclick = () => { try { localStorage.setItem('ltTab', b.dataset.ltt); } catch { } route(); }); }
const INT_CLS = { Ganda: 'good', Normal: 'ok', Setengah: 'warn', Istirahat: 'bad' };
async function pLatihanIndividu(page, tab) {
  const d = await apiT('/api/latihan/individu', 45000);
  let team = (() => { try { return localStorage.getItem('ltTeam') || 'all'; } catch { return 'all'; } })();
  const cls = c => 'c-' + String(c).replace(/\s+/g, '-');
  const prioBar = r => `<span class="lt-prio" title="Prioritas pengembangan = ruang tumbuh × usia × (profesionalisme+tekad)"><i style="width:${Math.min(100, r.prio * 2)}%"></i></span>`;
  const row = r => `<tr class="click" data-id="${r.id}">
      <td><div class="pname">${ava(r.name, 0, r.id)}<div><b${r.noName ? ' class="muted"' : ''}>${esc(r.name)}</b><small>${esc(r.teamName)} · ${r.age} th · ${esc(r.pos || '')}</small></div>${fmBtn(r.id, 'P', r.name)}</div></td>
      <td>${capa(r.ca, r.pa)}</td><td class="num"><b style="color:var(--brand)">+${r.gap}</b>${prioBar(r)}</td>
      <td>${r.role ? esc(r.role.name) : '—'}</td>
      <td>${r.fmFocus ? `<span class="badge good" title="Fokus Tambahan FM yang paling menutup kekurangan atribut peran ini">${esc(r.fmFocus.name)}</span>${d.applied && d.applied[r.id] && d.applied[r.id].id === r.fmFocus.id ? ' <span title="Sudah diterapkan ke FM" style="color:var(--brand)">✓</span>' : ''}` : `<span class="muted" title="${r.role && r.role.pos === 'GK' ? 'Katalog fokus kiper belum direkam' : !r.pers ? 'Regen: nomor internal belum diketahui' : ''}">—</span>`}<div class="muted" style="font-size:11px;margin-top:3px">Terlemah: ${r.focus.map(f => `${esc(f.label)} ${f.v}`).join(', ')} · target ${r.cap}</div></td>
      <td><span class="badge ${INT_CLS[r.intensity]}" title="${esc(r.intWhy)}">${r.intensity}</span></td>
      <td class="lt-notes">${r.notes.length ? r.notes.map(n => `<div>• ${esc(n.t)}</div>`).join('') : '<span class="muted">—</span>'}</td></tr>`;
  const draw = () => {
    const rows = d.rows.filter(r => team === 'all' || r.team === team || (team === 'muda' && r.age <= 21));
    const yp = d.youth;
    const youthHtml = `<div class="card" style="margin-bottom:14px"><h3>Faktor Perkembangan Pemain Muda <small>yang menentukan seberapa cepat mendekati PA</small></h3>
        <div class="lt-factors">${d.factors.map(f => `<div class="${f.ok ? 'ok' : 'warn'}"><b>${esc(f.k)}</b><span>${esc(f.v)}</span></div>`).join('')}</div>
        <p class="muted" style="font-size:12.5px;margin:10px 0 0">Kunci di FM: (1) fokus individu ke atribut kunci terlemah, (2) intensitas ganda untuk pemain muda yang segar, (3) menit bermain rutin (tim junior/pinjaman), (4) mentor profesional, (5) pelatih & fasilitas junior bagus.</p></div>
      <div class="lt-cols" style="margin-top:0">${['u21', 'u18'].map(k => `<div class="card"><h3>Jadwal ${esc(yp[k].title)} <small>${yp[k].devSlots ? yp[k].devSlots + ' slot pengembangan individu' : '🧪 Metode Optimal'}</small></h3><p class="muted" style="font-size:12.5px;margin:0 0 10px">${esc(yp[k].why)}</p>
        <div class="lt-mini-week">${yp[k].days.map(x => `<div><b>${x.gun.slice(0, 3)}</b>${x.sessions.map(s => `<span class="lt-s ${cls(s.cat)}"><span class="sn">${esc(s.name)}</span></span>`).join('')}</div>`).join('')}</div>
        <p class="muted" style="font-size:12px;margin:8px 0 0">Laga junior diasumsikan Sabtu — geser bila jadwal tim junior berbeda.</p></div>`).join('')}</div>
      <div class="card" style="margin-top:14px"><h3>Prioritas Pengembangan <small>pemain ≤21 th yang paling cepat bisa naik</small></h3>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th><th>CA / PA</th><th class="num">Ruang</th><th>Peran latihan</th><th>Fokus tambahan (FM)</th><th>Intensitas</th><th>Saran</th></tr></thead><tbody>${d.youthTop.map(row).join('') || '<tr><td colspan="7" class="muted">Belum ada pemain ≤21 tahun.</td></tr>'}</tbody></table></div></div>`;
    const indivHtml = `<div class="sk-bar"><label>Tim <select id="ltTeam" class="inp">${[['all', 'Semua tim'], ['senior', 'Senior'], ['u21', 'U-21'], ['u18', 'U-18'], ['muda', 'Usia ≤ 21']].map(([k, v]) => `<option value="${k}"${k === team ? ' selected' : ''}>${v}${d.counts[k] != null ? ` (${d.counts[k]})` : ''}</option>`).join('')}</select></label><span class="muted">${rows.length} pemain · arahkan kursor ke fokus/intensitas untuk alasannya</span></div>
      <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th><th>CA / PA</th><th class="num">Ruang</th><th>Peran latihan</th><th>Fokus tambahan (FM)</th><th>Intensitas</th><th>Saran</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div></div>`;
    page.innerHTML = `${ltTabs(tab)}<div class="page-head"><div><h1>${tab === 'junior' ? 'Pengembangan Junior' : 'Latihan Individu'}</h1><p>${tab === 'junior' ? 'Jadwal tim U-21 & U-18 yang memaksimalkan perkembangan, plus pemain muda prioritas.' : 'Peran latihan, fokus tambahan & intensitas tiap pemain — atur di FM: profil pemain → Latihan.'}</p></div>
      <div class="row-flex lt-noprint"><button class="btn" id="ltCopyI">📋 Salin rencana</button><button class="btn primary" id="ltApply" title="Pasang Fokus Tambahan ke semua pemain di daftar ini langsung di FM (lewat plugin Jembatan)">✅ Terapkan fokus ke FM</button></div></div>
      ${tab === 'junior' ? youthHtml : indivHtml}`;
    bindLtTabs(page);
    const sel = $('#ltTeam'); if (sel) sel.onchange = e => { team = e.target.value; try { localStorage.setItem('ltTeam', team); } catch { } draw(); };
    $('#ltApply').onclick = async () => {
      const list = (tab === 'junior' ? d.youthTop : rows).filter(r => r.fmFocus && r.pers);
      if (!list.length) return toast('Tidak ada pemain yang bisa diterapkan di daftar ini');
      if (!await ask({ icon: '🎯', title: 'Terapkan fokus latihan ke FM?', body: `<p>Fokus Tambahan <b>${list.length} pemain</b> akan diganti langsung di FM sesuai rekomendasi Asisten.</p><p class="muted">Intensitas & peran belum diubah. Simpan game di FM agar permanen. Kiper & regen dilewati.</p>`, ok: 'Terapkan' })) return;
      const btn = $('#ltApply'); btn.disabled = true; btn.textContent = 'Menerapkan…';
      try {
        const r = await applyFocusFM({ ids: list.map(x => x.id) });
        if (!r.ok) toast('Gagal: ' + r.error); else toast(`✓ Fokus ${r.applied} pemain diterapkan ke FM${r.failed ? ` · ${r.failed} gagal` : ''}${r.skipped && r.skipped.length ? ` · ${r.skipped.length} dilewati` : ''}`);
      } catch (e) { toast('Gagal: ' + e.message); }
      route();
    };
    $('#ltCopyI').onclick = async () => {
      const list = tab === 'junior' ? d.youthTop : rows;
      const txt = `Rencana latihan ${tab === 'junior' ? 'junior' : 'individu'} — Asisten FM27\n` + list.map(r => `${r.name} (${r.teamName}, ${r.age}): peran ${r.role ? r.role.name : '-'} · fokus ${r.focus.map(f => f.label).join(' + ')} · intensitas ${r.intensity}`).join('\n')
        + (tab === 'junior' ? '\n\n' + ['u21', 'u18'].map(k => d.youth[k].title + ':\n' + d.youth[k].days.map(x => `${x.gun}: ${x.sessions.map(s => s.name).join(' | ')}`).join('\n')).join('\n\n') : '');
      try { await navigator.clipboard.writeText(txt); toast('✓ Rencana disalin'); } catch { toast('Gagal menyalin'); }
    };
  };
  draw();
}

async function pAtur(page) {
  const s = await api('/api/settings');
  const st = STATUS?.paths || {};
  const F = [['dumpPath', 'File data pembaca (dump.json)', 'Ditulis oleh Teknik Oda / FMSuperScout saat FM terbuka'], ['readerExe', 'Program pembaca data', 'TeknikOda.exe'], ['genieDir', 'Folder Genie Scout (opsional)', 'Hanya untuk logo klub. Tanpa Genie Scout, semua fitur tetap jalan.']];
  page.innerHTML = `<div class="page-head"><div><h1>Pengaturan</h1><p>Lokasi file & sumber data</p></div></div>
  <div class="grid g-main"><div class="card">${F.map(([k, l, h]) => `<div class="field" style="margin-bottom:14px"><label>${l} ${st[k] ? (st[k].exists ? '<span class="badge good">ditemukan</span>' : '<span class="badge bad">tidak ada</span>') : ''}</label><input id="c_${k}" value="${esc(s[k])}"><small class="muted">${h}</small></div>`).join('')}
    <div class="field" style="margin-bottom:14px" data-noi18n><label>${window.LANG === 'en' ? 'Language / Bahasa' : 'Bahasa / Language'}</label><select id="c_lang"><option value="id" ${window.LANG !== 'en' ? 'selected' : ''}>Bahasa Indonesia</option><option value="en" ${window.LANG === 'en' ? 'selected' : ''}>English</option></select><small class="muted">${window.LANG === 'en' ? 'Interface language. Player & club names are unchanged.' : 'Bahasa tampilan. Nama pemain & klub tidak berubah.'}</small></div>
    <div class="field" style="margin-bottom:14px"><label>Klub yang dianalisis</label><select id="c_club"><option value="">Otomatis (klub manajer)</option>${(STATUS?.clubs || []).map(c => `<option ${c === s.club ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><small class="muted">Berguna untuk menganalisis klub lawan</small></div>
    <button class="btn primary" id="saveCfg">Simpan</button></div>
  <div class="card" style="align-self:start"><h3>Tentang Sumber Data</h3><p style="line-height:1.6;margin:0">Asisten FM27 memakai:</p>
    <div class="step"><b class="n">1</b><div><b>Teknik Oda</b> (wajib) — membaca semua pemain, staf, jadwal laga & latihan dari save yang sedang terbuka.</div></div>
    <div class="step"><b class="n">2</b><div><b>Pembaca memori Asisten</b> (folder native) — untuk cheat & angka live. Tidak butuh Cheat Engine maupun cheat table.</div></div>
    <div class="step"><b class="n">3</b><div><b>Genie Scout</b> (opsional) — hanya logo klub.</div></div>
    <p class="muted" style="margin-top:12px">Data dimuat ulang otomatis setiap kali file dump berubah.</p>
    <button class="btn" onclick="launch('reader')">${ic('play', 16)} Jalankan pembaca data</button></div></div>`;
  $('#c_lang').onchange = e => window.setLang && window.setLang(e.target.value);
  $('#saveCfg').onclick = async () => { const b = {}; F.forEach(([k]) => b[k] = $('#c_' + k).value); b.club = $('#c_club').value; await post('/api/settings', b); await refreshStatus(); toast('Pengaturan disimpan'); pAtur(page); };
}

// ---------- Pencarian global ----------
let gt;
$('#gq').oninput = e => {
  clearTimeout(gt); const v = e.target.value.trim();
  if (v.length < 2) { $('#gres').classList.remove('show'); return; }
  gt = setTimeout(async () => {
    const d = await api('/api/search?limit=8&sort=ca&q=' + encodeURIComponent(v)).catch(() => ({ rows: [] }));
    $('#gres').innerHTML = d.rows.map(p => `<div class="row" data-id="${p.id}">${ava(p.name, 0, p.id)}<div style="flex:1;min-width:0"><b>${esc(p.name)}</b><div class="muted" style="font-size:12px">${esc(p.pos)} · ${esc(p.club)} · ${p.age} th</div></div>${capa(p.ca, p.pa)}${fmBtn(p.id, 'P', p.name)}</div>`).join('') || '<div class="row muted">Tidak ditemukan</div>';
    $('#gres').classList.add('show');
  }, 200);
};
document.addEventListener('click', e => { if (!e.target.closest('.gsearch')) $('#gres').classList.remove('show'); else if (e.target.closest('[data-id]')) $('#gres').classList.remove('show'); });
document.addEventListener('keydown', e => {
  if (e.key === '/' && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) { e.preventDefault(); $('#gq').focus(); }
  if (e.key === 'Escape') { hideDrawer(); $('#gres').classList.remove('show'); }
  if (!['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName) && !document.querySelector('.modal-bg') && !e.altKey && !e.ctrlKey) {
    const open = $('#drawer').classList.contains('show');
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step && (open || e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); moveRow(step, open); }
    if (e.key === 'Enter' && !open && !['BUTTON', 'A'].includes(document.activeElement.tagName) && SEL && document.querySelector('.row-cur')) { e.preventDefault(); openRow(SEL); }
  }
  const typing = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName) || document.querySelector('.modal-bg');
  if (!typing && (e.key === 'Backspace' || e.key === 'BrowserBack')) { e.preventDefault(); goBack(); }
});

// ---------- Mulai ----------
window.addEventListener('hashchange', () => { hideDrawer(true); route(); });
{ const b = document.getElementById('backBtn'); if (b) b.onclick = goBack; }
(async () => {
  await refreshStatus();
  route();
  loadShort().catch(() => {});
  let lastLoaded = STATUS.loadedAt;
  setInterval(async () => { await refreshStatus(); if (STATUS.loadedAt && STATUS.loadedAt !== lastLoaded) { lastLoaded = STATUS.loadedAt; toast('Data save terbaru dimuat'); if (!$('#drawer').classList.contains('show')) route(); } }, 20000);
})();

// ---------- Tema: mode terang/gelap + pilihan warna ----------
const PALETS = [['hijau', 'Hijau Lapangan', '#08955c', '#b8f230'], ['biru', 'Biru Stadion', '#1d5fe0', '#5ee1ff'], ['merah', 'Merah Derby', '#cf1f3a', '#ffd23f'], ['emas', 'Emas Juara', '#a8780a', '#ffe27a'], ['ungu', 'Ungu Malam', '#7a3ae6', '#f5a8ff'], ['oranye', 'Oranye Senja', '#e2560c', '#fde047']];
(() => {
  const btn = document.getElementById('themeTg'); if (!btn) return;
  const R = document.documentElement; let menu = null;
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const outside = e => { if (menu && !menu.contains(e.target) && !btn.contains(e.target)) close(); };
  const close = () => { if (menu) { menu.remove(); menu = null; document.removeEventListener('mousedown', outside, true); } };
  const draw = () => {
    const mode = R.dataset.theme, pal = R.dataset.palet || 'hijau';
    menu.innerHTML = '<h5>Mode</h5><div class="tm-mode">'
      + '<button data-mode="light" class="' + (mode !== 'dark' ? 'on' : '') + '">☀️ Terang</button>'
      + '<button data-mode="dark" class="' + (mode === 'dark' ? 'on' : '') + '">🌙 Gelap</button></div>'
      + '<h5>Warna</h5><div class="tm-pal">'
      + PALETS.map(([k, n, c1, c2]) => '<button data-pal="' + k + '" class="' + (k === pal ? 'on' : '') + '"><span class="sw" style="background:linear-gradient(135deg,' + c1 + ' 55%,' + c2 + ' 55%)"></span>' + n + (k === pal ? '<span class="ck">✓</span>' : '') + '</button>').join('')
      + '</div>';
    menu.querySelectorAll('[data-mode]').forEach(x => x.onclick = () => { R.dataset.theme = x.dataset.mode; save('tema', x.dataset.mode); draw(); });
    menu.querySelectorAll('[data-pal]').forEach(x => x.onclick = () => { R.dataset.palet = x.dataset.pal; save('palet', x.dataset.pal); draw(); });
  };
  btn.onclick = () => {
    if (menu) return close();
    menu = document.createElement('div'); menu.className = 'theme-menu'; document.body.appendChild(menu); draw();
    const r = btn.getBoundingClientRect(); menu.style.top = (r.bottom + 8) + 'px'; menu.style.left = Math.max(8, r.right - menu.offsetWidth) + 'px';
    document.addEventListener('mousedown', outside, true);
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();

// ---------- Editor CA / PA di profil ----------
// ---------- Legenda 👑: salin profil pemain legenda ke pemain ini, disesuaikan usia ----------
const LEG_GRP = { '': 'Semua', GK: 'Kiper', DC: 'Bek tengah', DW: 'Bek sayap', MC: 'Gelandang', MW: 'Sayap', ST: 'Penyerang' };
function legendPick(p, reopen) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal leg-modal" role="dialog"><div class="mi">👑</div><h2>Jadikan Legenda</h2>
    <div class="mb"><b>${esc(p.name)}</b> · usia ${p.age} · CA ${p.ca} / PA ${p.pa}
      <div class="leg-bar"><input id="lgQ" placeholder="Cari legenda… (Messi, Maldini, Pirlo)"><div class="leg-grp">${Object.entries(LEG_GRP).map(([k, v]) => `<button class="chip${k === '' ? ' on' : ''}" data-g="${k}">${v}</button>`).join('')}</div></div>
      <div class="leg-list" id="lgList"><div class="muted">Memuat…</div></div>
      <div class="leg-opt" id="lgOpt" hidden></div></div>
    <div class="ma"><button class="btn" data-a="0">Batal</button><button class="btn primary" data-a="1" disabled>Terapkan di FM27</button></div></div>`;
  document.body.appendChild(bg);
  let grp = '', sel = null, timer;
  const list = bg.querySelector('#lgList'), opt = bg.querySelector('#lgOpt'), go = bg.querySelector('[data-a="1"]');
  const preview = () => {
    if (!sel) return;
    const peak = Number(bg.querySelector('#lgPeak').value);
    const a0 = sel.age, c0 = sel.ca, pk = Math.max(peak, a0 + 0.5), age = p.age;
    const ca = Math.round(age >= pk ? sel.pa : age >= a0 ? c0 + (sel.pa - c0) * (age - a0) / (pk - a0) : c0 * Math.max(0.45, 1 - 0.07 * (a0 - age)));
    bg.querySelector('#lgPrev').innerHTML = `Sekarang (usia ${age}): <b>CA ${Math.min(200, ca)}</b> / PA <b>${sel.pa}</b> → CA penuh <b>${sel.pa}</b> di usia <b>${peak}</b>`;
  };
  const pick = l => {
    sel = l; list.querySelectorAll('.leg-it').forEach(x => x.classList.toggle('on', Number(x.dataset.id) === l.id)); go.disabled = false; opt.hidden = false;
    opt.innerHTML = `<div class="leg-sel">👑 <b>${esc(l.name)}</b> <span class="muted">· data usia ${l.age} (CA ${l.ca}) · PA ${l.pa} · ${(l.best || []).join(', ')}</span></div>
      <label>Usia CA penuh <select id="lgPeak">${[20, 21, 22, 23, 24, 25, 26, 27].map(a => `<option${a === 24 ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
      <div class="leg-prev" id="lgPrev"></div>
      <div class="leg-chk"><label class="chk"><input type="checkbox" id="lgGrow" checked> Tumbuh otomatis tiap hari game sampai usia puncak</label>
      <label class="chk"><input type="checkbox" id="lgPers" checked> Kepribadian</label><label class="chk"><input type="checkbox" id="lgPos" checked> Posisi & kaki</label><label class="chk"><input type="checkbox" id="lgTr" checked> Trait / kebiasaan</label></div>`;
    bg.querySelector('#lgPeak').onchange = preview; preview();
  };
  const load = async () => {
    const q = bg.querySelector('#lgQ').value.trim();
    const l = await api('/api/legends?grp=' + grp + '&q=' + encodeURIComponent(q));
    list.innerHTML = l.length ? l.sort((a, b) => b.pa - a.pa).map(x => `<button class="leg-it${sel && sel.id === x.id ? ' on' : ''}" data-id="${x.id}"><b>${esc(x.name)}</b><span>${x.nat || ''} · ${(x.best || []).join('/')}</span><em class="${sCls(Math.round(x.pa / 2))}">${x.pa}</em></button>`).join('') : '<div class="muted">Tidak ada legenda cocok.</div>';
    list.querySelectorAll('.leg-it').forEach(b => b.onclick = () => pick(l.find(x => x.id === Number(b.dataset.id))));
  };
  bg.querySelector('#lgQ').oninput = () => { clearTimeout(timer); timer = setTimeout(load, 200); };
  bg.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { grp = b.dataset.g; bg.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); load(); });
  const close = () => { bg.remove(); document.removeEventListener('keydown', key, true); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', key, true);
  bg.onclick = e => { if (e.target === bg) close(); };
  bg.querySelector('[data-a="0"]').onclick = close;
  go.onclick = async () => {
    if (!sel) return; const v = id => bg.querySelector(id).checked;
    const params = { legend: sel.id, peak: Number(bg.querySelector('#lgPeak').value), grow: v('#lgGrow'), pers: v('#lgPers'), pos: v('#lgPos'), feet: v('#lgPos'), traits: v('#lgTr') };
    close();
    try {
      const r = await post('/api/cheat/run', { action: 'legend', scope: { kind: 'P', type: 'person', value: p.id }, params });
      toast(`👑 ${p.name} kini mengikuti ${r.legend}: CA ${r.ca}/${r.pa}${r.grow ? ' · tumbuh otomatis' : ''}`, 'ok'); reopen();
    } catch (e) { toast('Gagal: ' + e.message, 'err'); }
  };
  load(); bg.querySelector('#lgQ').focus();
}
function editAbility(p, which, reopen) {
  const isCA = which === 'ca'; const cur = isCA ? p.ca : p.pa;
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  const quick = isCA ? [['+5', cur + 5], ['+10', cur + 10], ['+20', cur + 20], ['= PA', p.pa], ['Maks 200', 200]] : [['+10', cur + 10], ['+20', cur + 20], ['170', 170], ['185', 185], ['Maks 200', 200]];
  bg.innerHTML = `<div class="modal abil-modal" role="dialog"><div class="mi">${isCA ? '💪' : '💎'}</div><h2>Ubah ${isCA ? 'Kemampuan (CA)' : 'Potensi (PA)'}</h2>
    <div class="mb"><b>${esc(p.name)}</b> · sekarang CA ${p.ca} / PA ${p.pa}
      <div class="abil-quick">${quick.map(([l, v]) => `<button class="chip" data-v="${Math.min(200, v)}">${l}</button>`).join('')}</div>
      <div class="abil-in"><input id="abVal" type="number" min="1" max="200" value="${cur}"><span class="muted">1–200</span></div>
      ${isCA ? `<label class="chk"><input type="checkbox" id="abAttr" checked> Atribut ikut naik/turun sebanding (langsung terlihat)</label><p class="muted" style="font-size:12.5px;margin:6px 0 0">Bila CA melebihi PA, PA ikut dinaikkan agar FM tidak membuat ulang pemain.</p>` : `<p class="muted" style="font-size:12.5px;margin:6px 0 0">PA = batas perkembangan. Pemain naik ke sana lewat latihan & menit bermain.</p>`}</div>
    <div class="ma"><button class="btn" data-a="0">Batal</button><button class="btn primary" data-a="1">Terapkan di FM27</button></div></div>`;
  document.body.appendChild(bg);
  const inp = bg.querySelector('#abVal'); inp.focus(); inp.select();
  bg.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { inp.value = b.dataset.v; bg.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x === b)); });
  const close = () => { bg.remove(); document.removeEventListener('keydown', key, true); };
  const apply = async () => {
    const v = Math.max(1, Math.min(200, Math.round(Number(inp.value)))); if (!v) return;
    const withAttrs = isCA ? bg.querySelector('#abAttr').checked : false; close();
    try {
      await post('/api/cheat/run', { action: isCA ? 'ca' : 'pa', scope: { kind: 'P', type: 'person', value: p.id }, params: { value: v, withAttrs } });
      toast(`✓ ${p.name}: ${isCA ? 'CA' : 'PA'} → ${v}`, 'ok'); reopen();
    } catch (e) { toast('Gagal: ' + e.message, 'err'); }
  };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } if (e.key === 'Enter') { e.preventDefault(); apply(); } };
  document.addEventListener('keydown', key, true);
  bg.onclick = e => { if (e.target === bg) close(); };
  bg.querySelector('[data-a="0"]').onclick = close; bg.querySelector('[data-a="1"]').onclick = apply;
}

// Menu samping bisa diperkecil (mode mini: hanya ikon), diingat di localStorage
(function () {
  const set = on => { document.body.classList.toggle('side-mini', on); try { localStorage.setItem('sideMini', on ? '1' : ''); } catch { } };
  let on = false; try { on = localStorage.getItem('sideMini') === '1'; } catch { }
  set(on);
  const b = document.getElementById('sideTg'); if (b) b.onclick = () => set(!document.body.classList.contains('side-mini'));
})();
