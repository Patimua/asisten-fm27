// Bahasa tampilan Asisten: 'id' (asli) atau 'en'. Antarmuka ditulis dalam bahasa Indonesia; untuk 'en' setiap teks yang
// tampil diterjemahkan dengan kamus (public/i18n/en.json) lewat MutationObserver — nama pemain/klub tidak tersentuh.
(function () {
  const KEY = 'asisten.lang';
  let lang = 'id'; try { lang = localStorage.getItem(KEY) || 'id'; } catch (e) { }
  document.documentElement.lang = lang;
  window.LANG = lang;
  window.setLang = l => { try { localStorage.setItem(KEY, l); } catch (e) { } location.reload(); };
  // tombol ID/EN di bilah atas
  function addToggle() {
    const th = document.getElementById('themeTg'); if (!th || document.getElementById('langTg')) return;
    const b = document.createElement('button'); b.id = 'langTg'; b.className = 'lang-tg'; b.setAttribute('data-noi18n', '');
    b.title = lang === 'en' ? 'Language: English — click for Bahasa Indonesia' : 'Bahasa: Indonesia — klik untuk English';
    b.innerHTML = `<span class="${lang === 'id' ? 'on' : ''}">ID</span><span class="${lang === 'en' ? 'on' : ''}">EN</span>`;
    b.onclick = () => window.setLang(lang === 'en' ? 'id' : 'en');
    th.parentNode.insertBefore(b, th);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addToggle); else addToggle();
  window.t = s => s; // dipakai kode yang ingin menerjemahkan teks sebelum ditampilkan
  if (lang !== 'en') return;
  const H = document.documentElement, unwait = () => H.classList.remove('i18n-wait');
  H.classList.add('i18n-wait'); setTimeout(unwait, 2500); // sembunyikan halaman sebentar sampai kamus termuat

  let EXACT = new Map(), RE = null, ready = false; const pending = new Set();
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const L = '\\p{L}\\p{N}';
  function build(dict) {
    const only = new Set(dict.__exact || []), keep = new Set(dict.__keep || []); delete dict.__exact; delete dict.__keep;
    // keep = nama diri (mis. "Teknik Oda") yang dicocokkan lebih dulu agar kata di dalamnya tidak ikut diterjemahkan
    EXACT = new Map(Object.entries(dict).filter(([k, v]) => v && (v !== k || keep.has(k))));
    // frasa yang boleh diganti di tengah teks: multi-kata, atau satu kata ≥ 4 huruf (kecuali kata yang mirip nama)
    const keys = [...EXACT.keys()].filter(k => !only.has(k) && (k.length >= 4 || /\s/.test(k))).sort((a, b) => b.length - a.length);
    RE = keys.length ? new RegExp(`(?<![${L}])(?:${keys.map(esc).join('|')})(?![${L}])`, 'gu') : null;
    window.t = tr;
  }
  function tr(s) {
    if (!s || !/[A-Za-z]/.test(s)) return s;
    const tt = s.trim(); if (!tt) return s;
    const ex = EXACT.get(tt) || EXACT.get(tt.replace(/\s+/g, ' '));
    if (ex) return s.replace(tt, ex);
    // angka/tanda di depan atau belakang ("12 pemain", "· usia", "Saldo:")
    const m = tt.match(/^([\d.,+\-−–—·•:%()£€$\s]*)(.*?)([\s\d.,:%()·•!?…]*)$/);
    if (m && m[2] && (m[1] || m[3])) { const e2 = EXACT.get(m[2]); if (e2) return s.replace(tt, m[1] + e2 + m[3]); }
    if (!RE) return s;
    return s.replace(RE, m => EXACT.get(m) || m);
  }
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);
  const done = new WeakMap(); // node → teks hasil terjemahan terakhir
  function skipEl(el) { for (let e = el; e && e !== document.body; e = e.parentElement) { if (SKIP.has(e.tagName) || (e.hasAttribute && e.hasAttribute('data-noi18n')) || e.isContentEditable) return true; } return false; }
  function txt(n) {
    const v = n.nodeValue; if (done.get(n) === v) return;
    if (skipEl(n.parentElement)) return;
    const o = tr(v); done.set(n, o); if (o !== v) n.nodeValue = o;
  }
  const ATTR = ['title', 'placeholder', 'aria-label', 'data-tip'];
  function attrs(el) {
    if (skipEl(el)) return;
    for (const a of ATTR) { const v = el.getAttribute && el.getAttribute(a); if (v && /[A-Za-z]/.test(v)) { const o = tr(v); if (o !== v) el.setAttribute(a, o); } }
    if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) el.value = tr(el.value);
  }
  function walk(root) {
    if (root.nodeType === 3) return txt(root);
    if (root.nodeType !== 1 || SKIP.has(root.tagName)) return;
    attrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) txt(n); else attrs(n); }
  }
  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') { if (ready) txt(m.target); else pending.add(m.target); }
      else if (m.type === 'attributes') { if (ready) attrs(m.target); else pending.add(m.target); }
      else for (const n of m.addedNodes) { if (ready) walk(n); else pending.add(n); }
    }
  });
  const start = () => { mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  fetch('/i18n/en.json?v=' + (document.currentScript && document.currentScript.src.split('v=')[1] || '1')).then(r => r.json()).then(d => {
    build(d); ready = true;
    walk(document.body); for (const n of pending) walk(n); pending.clear();
    const tt = () => { const o = tr(document.title); if (o !== document.title) document.title = o; };
    tt(); new MutationObserver(tt).observe(document.querySelector('title'), { childList: true });
    unwait();
  }).catch(() => { ready = true; unwait(); });
  // dialog bawaan browser
  const _a = window.alert, _c = window.confirm;
  window.alert = m => _a(tr(String(m))); window.confirm = m => _c(tr(String(m)));
})();
