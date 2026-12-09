/* ============================================================================
 * app.js — state, router berbasis hash, dan event global
 * Rute: #/  ·  #/katalog?q=&kat=&status=&periode=&sort=  ·  #/produk/:id
 *       #/juknis?q=&av=&kat=  ·  #/panduan
 * ========================================================================== */
(function () {
  'use strict';
  var B = window.Booklet, esc = B.esc, icon = B.icon;
  var app, debounceT;

  function parseHash() {
    var h = window.location.hash.replace(/^#/, '') || '/';
    if (h.charAt(0) !== '/') return null; // anchor dalam halaman
    var qi = h.indexOf('?'), path = qi >= 0 ? h.slice(0, qi) : h, qs = qi >= 0 ? h.slice(qi + 1) : '';
    var q = {};
    qs.split('&').forEach(function (kv) {
      if (!kv) return; var i = kv.indexOf('=');
      var k = decodeURIComponent(i >= 0 ? kv.slice(0, i) : kv), v = i >= 0 ? decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')) : '';
      if (v !== '') q[k] = v;
    });
    var parts = path.split('/').filter(Boolean);
    return { route: parts[0] || 'home', param: parts[1] ? decodeURIComponent(parts.slice(1).join('/')) : null, q: q };
  }
  function buildHash(route, q) {
    var qs = Object.keys(q).filter(function (k) { return q[k]; })
      .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&');
    return '#/' + route + (qs ? '?' + qs : '');
  }

  /* ---------- State ---------- */
  function initState() {
    var loaded = B.loadData();
    if (!loaded.data) return false;
    var d = loaded.data, s = B.state = { data: d, meta: d.meta, source: loaded.source, katMap: {} };
    d.kategori.forEach(function (k) { s.katMap[k.id] = k; });
    s.all = d.produk.map(function (p) { p._st = B.computeStatus(p, d.meta); return p; });
    s.years = B.availableYears(d);
    var raw = B.storage.get('booklet_year'), saved = +raw;
    s.year = raw === '0' ? 0 : s.years.indexOf(saved) >= 0 ? saved : (+d.meta.tahunKatalog || s.years[0]);
    s.validation = B.validate(d);
    applyYear();
    return true;
  }
  function applyYear() {
    var s = B.state;
    s.items = s.all.filter(function (p) { return B.inYear(p, s.year); });
  }

  /* ---------- Shell: header atas + sub-navigasi (gaya PLN for Business) ---------- */
  function renderShell() {
    var s = B.state, m = s.meta;
    document.title = (m.judul || 'Booklet Digital Produk Niaga PLN') + ' ' + B.yearLabel(s.year);
    var hasLogo = B.filled(m.logoUrl) && B.isSafeUrl(m.logoUrl);
    var logo = hasLogo
      ? '<img src="' + esc(m.logoUrl) + '" alt="Logo PLN" class="logo-img">'
      : '<span class="bz-logo" aria-hidden="true">' + icon('bolt', 22) + '</span>';
    var years = s.years.slice().sort().filter(function (y) { return s.years.length <= 5 || Math.abs(y - (s.year || +m.tahunKatalog || y)) <= 2; });
    document.getElementById('topbar').innerHTML =
      '<div class="bz-wrap bz-top-in">' +
        '<a class="bz-brand" href="#/" aria-label="Beranda">' + logo + '<span class="bz-brand-t">' + (hasLogo ? '' : '<b>PLN</b>') + '<small>Booklet <em>Produk Niaga</em></small></span></a>' +
        '<label class="bz-search">' + icon('search', 17) + '<input id="g-q" type="search" placeholder="Cari produk…" aria-label="Cari produk"><kbd>/</kbd></label>' +
        '<div class="bz-actions">' +
          '<div class="bz-years" role="group" aria-label="Tahun katalog">' + '<button data-year="0"' + (!s.year ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>Semua</button><i aria-hidden="true">|</i>' + years.map(function (y, i) {
            return (i ? '<i aria-hidden="true">|</i>' : '') + '<button data-year="' + y + '"' + (y === s.year ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + y + '</button>'; }).join('') + '</div>' +
          (s.years.length > 5 ? '<select id="year" aria-label="Tahun lain"><option value="0"' + (!s.year ? ' selected' : '') + '>Semua tahun</option>' + s.years.map(function (y) { return '<option value="' + y + '"' + (y === s.year ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select>' : '') +
          '<a class="bz-btn bz-btn-gold" href="admin.html" data-admin>' + icon('settings', 16) + '<span>Kelola Data</span></a>' +
        '</div>' +
      '</div>';
    document.getElementById('subnav').innerHTML =
      '<div class="bz-wrap bz-sub-in">' +
        '<a href="#/" data-nav="home">Dashboard</a>' +
        '<a href="#/katalog" data-nav="katalog">Katalog Produk</a>' +
        s.data.kategori.map(function (k) {
          return '<a href="#/katalog?kat=' + encodeURIComponent(k.id) + '" data-nav-kat="' + esc(k.id) + '">' + esc(k.nama) + '</a>';
        }).join('') +
        '<a href="#/juknis" data-nav="juknis">Repositori Juknis</a>' +
        '<a href="#/panduan" data-nav="panduan">Panduan</a>' +
      '</div>';

    var banners = '';
    if (s.source === 'draft') banners += '<div class="sys-banner draft">' + icon('eye', 16) + '<span><b>Mode pratinjau draft.</b> Data berasal dari draft di halaman admin (belum disimpan ke file).</span><a href="index.html">Keluar pratinjau</a></div>';
    if (s.validation.errors.length) banners += '<div class="sys-banner err">' + icon('alert', 16) + '<span><b>' + s.validation.errors.length + ' kesalahan pada data master.</b> ' + esc(s.validation.errors[0]) + (s.validation.errors.length > 1 ? ' …' : '') + '</span><a href="admin.html">Periksa di admin</a></div>';
    document.getElementById('banners').innerHTML = banners;

    document.getElementById('footer').innerHTML =
      '<div class="bz-wrap bz-foot">' +
        '<div><a class="bz-brand" href="#/">' + logo + '<span class="bz-brand-t">' + (hasLogo ? '' : '<b>PLN</b>') + '<small>Booklet <em>Produk Niaga</em></small></span></a>' +
          '<p>' + esc(m.deskripsi || '') + '</p></div>' +
        '<div><h4>Menu</h4><a href="#/katalog">Katalog Produk</a><a href="#/juknis">Repositori Juknis</a><a href="#/panduan">Panduan</a></div>' +
        '<div><h4>Data master</h4><p>Versi ' + esc(m.versiData || '-') + ' · diperbarui ' + esc(B.fmtDate(m.diperbaruiPada, true) || '-') + '</p><p>' + esc(m.sumberDokumen || '') + '</p></div>' +
      '</div>' +
      '<div class="bz-copy">© ' + new Date().getFullYear() + ' PT PLN (Persero) · ' + esc(m.unitPengelola || '') + (B.filled(m.catatanPublikasi) ? ' · ' + esc(m.catatanPublikasi) : '') + '</div>';
    document.body.classList.toggle('standalone', !!window.BOOKLET_STANDALONE);
  }

  /* ---------- Router ---------- */
  function render() {
    var r = parseHash();
    if (!r) return;
    var s = B.state;
    B.ui.closeModal();
    closeNav();
    var html;
    switch (r.route) {
      case 'home': html = B.views.home(); break;
      case 'katalog': html = B.views.catalog(r.q); s.lastCatalog = window.location.hash; break;
      case 'produk': html = B.views.detail(r.param); break;
      case 'juknis': html = B.views.juknis(r.q); break;
      case 'panduan': html = B.views.guide(); break;
      case 'capaian': html = B.views.event(r.param); break;
      case 'capaian-produk': html = B.views.pcap(r.param); break;
      default: html = B.views.notFound();
    }
    app.innerHTML = html;
    document.querySelectorAll('[data-nav-kat]').forEach(function (a) {
      a.classList.toggle('on', r.route === 'katalog' && r.q.kat === a.getAttribute('data-nav-kat'));
    });
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      var on = a.getAttribute('data-nav') === (r.route === 'produk' ? 'katalog' : (r.route === 'capaian' || r.route === 'capaian-produk') ? 'home' : r.route) && !(r.route === 'katalog' && r.q.kat);
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var act = document.querySelector('#subnav a.on'); if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (r.route === 'katalog') bindCatalog(r.q);
    if (r.route === 'juknis') bindJuknis(r.q);
    if (r.route === 'capaian') bindEvent();
    if (r.route === 'capaian-produk') bindPcap();
    window.scrollTo(0, 0);
    if (r.route === 'home' && r.q.to) { var tg = document.getElementById(r.q.to); if (tg) setTimeout(function () { tg.scrollIntoView({ block: 'start' }); }, 0); }
    app.focus({ preventScroll: true });
  }

  function bindPcap() {
    var fb = document.querySelector('[data-ptab].on'); var st = { m: fb ? fb.getAttribute('data-ptab') : 'kwh', y: null };
    var yb = document.querySelector('[data-pyr].on'); if (yb) st.y = yb.getAttribute('data-pyr');
    function upd() {
      [].forEach.call(document.querySelectorAll('[data-ptab]'), function (b) { b.classList.toggle('on', b.getAttribute('data-ptab') === st.m); });
      [].forEach.call(document.querySelectorAll('[data-pyr]'), function (b) { b.classList.toggle('on', b.getAttribute('data-pyr') === st.y); });
      [].forEach.call(document.querySelectorAll('[data-ppane]'), function (p) { p.hidden = p.getAttribute('data-ppane') !== st.m; });
      [].forEach.call(document.querySelectorAll('.pc-y'), function (p) { p.hidden = p.getAttribute('data-yr') !== st.y; });
    }
    [].forEach.call(document.querySelectorAll('[data-ptab]'), function (b) { b.addEventListener('click', function () { st.m = b.getAttribute('data-ptab'); upd(); }); });
    [].forEach.call(document.querySelectorAll('[data-pyr]'), function (b) { b.addEventListener('click', function () { st.y = b.getAttribute('data-pyr'); upd(); }); });
  }

  function bindEvent() {
    var dd = document.getElementById('evdd'); if (!dd) return;
    var btn = dd.querySelector('.ev-ddb'), menu = dd.querySelector('.ev-ddm'), q = dd.querySelector('.ev-ddq');
    var items = [].slice.call(dd.querySelectorAll('.ev-it')), none = dd.querySelector('.ev-none');
    function open(v) {
      menu.hidden = !v; btn.setAttribute('aria-expanded', v ? 'true' : 'false'); dd.classList.toggle('open', v);
      if (v) { q.value = ''; filter(); q.focus(); var c = dd.querySelector('.ev-it.cur'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); }
    }
    function filter() {
      var t = q.value.trim().toLowerCase(), n = 0;
      items.forEach(function (a) { var ok = !t || a.getAttribute('data-q').indexOf(t) >= 0; a.hidden = !ok; if (ok) n++; });
      none.hidden = n > 0;
    }
    function vis() { return items.filter(function (a) { return !a.hidden; }); }
    btn.addEventListener('click', function () { open(menu.hidden); });
    q.addEventListener('input', filter);
    dd.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); open(false); btn.focus(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); var v = vis(); if (!v.length) return;
        var i = v.indexOf(document.activeElement);
        i = e.key === 'ArrowDown' ? (i < 0 ? 0 : Math.min(v.length - 1, i + 1)) : (i <= 0 ? -1 : i - 1);
        if (i < 0) q.focus(); else v[i].focus();
      }
      if (e.key === 'Enter' && document.activeElement === q) { var f = vis()[0]; if (f) { e.preventDefault(); window.location.hash = f.getAttribute('href'); } }
    });
    document.addEventListener('click', function out(e) {
      if (!document.body.contains(dd)) { document.removeEventListener('click', out); return; }
      if (!dd.contains(e.target)) open(false);
    });
    [].forEach.call(document.querySelectorAll('.ev-tabs [data-tab]'), function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-tab');
        [].forEach.call(document.querySelectorAll('.ev-tabs [data-tab]'), function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
        [].forEach.call(document.querySelectorAll('.ev-pane'), function (p) { p.hidden = p.getAttribute('data-pane') !== t; });
      });
    });
  }

  function bindCatalog(q) {
    var res = document.getElementById('results');
    function update() {
      res.innerHTML = B.views.catalogResults(q);
      var h = buildHash('katalog', q);
      history.replaceState(null, '', h);
      B.state.lastCatalog = h;
      document.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', (c.getAttribute('data-kat') || '') === (q.kat || '')); });
      document.querySelectorAll('[data-nav-kat]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav-kat') === q.kat); });
      var kn = document.querySelector('[data-nav="katalog"]'); if (kn) kn.classList.toggle('on', !q.kat);
      var r1 = document.getElementById('f-reset'), r2 = document.getElementById('f-reset2');
      [r1, r2].forEach(function (b) { if (b) b.onclick = reset; });
    }
    function reset() {
      ['q', 'kat', 'status', 'periode'].forEach(function (k) { delete q[k]; });
      document.getElementById('f-q').value = '';
      document.getElementById('f-status').value = '';
      document.getElementById('f-periode').value = '';
      update();
    }
    document.getElementById('f-q').addEventListener('input', function (e) {
      clearTimeout(debounceT); var v = e.target.value; debounceT = setTimeout(function () { q.q = v; update(); }, 160);
    });
    [['f-status', 'status'], ['f-periode', 'periode'], ['f-sort', 'sort']].forEach(function (x) {
      document.getElementById(x[0]).addEventListener('change', function (e) { q[x[1]] = e.target.value; update(); });
    });
    document.querySelectorAll('.chip').forEach(function (c) {
      c.addEventListener('click', function () { q.kat = c.getAttribute('data-kat'); update(); });
    });
    update();
  }

  function bindJuknis(q) {
    var res = document.getElementById('j-results');
    function update() { res.innerHTML = B.views.juknisResults(q); history.replaceState(null, '', buildHash('juknis', q)); }
    document.getElementById('j-q').addEventListener('input', function (e) {
      clearTimeout(debounceT); var v = e.target.value; debounceT = setTimeout(function () { q.q = v; update(); }, 160);
    });
    [['j-av', 'av'], ['j-st', 'st'], ['j-jenis', 'jenis']].forEach(function (x) {
      document.getElementById(x[0]).addEventListener('change', function (e) { q[x[1]] = e.target.value; update(); });
    });
    update();
  }

  function closeNav() { /* navigasi atas tidak memakai panel geser */ }
  function setYear(y) {
    B.state.year = y; B.storage.set('booklet_year', String(y));
    applyYear(); renderShell(); render();
    B.ui.toast(y ? 'Menampilkan katalog tahun ' + y : 'Menampilkan katalog semua tahun');
  }

  /* ---------- Event global (delegasi) ---------- */
  function bindGlobal() {
    document.addEventListener('click', function (e) {
      var adm = window.BOOKLET_STANDALONE && e.target.closest('a[href^="admin.html"]');
      if (adm) { e.preventDefault(); B.ui.toast('Kelola Data tersedia pada versi folder (buka admin.html di folder aplikasi).'); return; }
      var t = e.target.closest('[data-act="preview"]');
      if (t) { e.preventDefault(); B.ui.openPreview(t.getAttribute('data-url'), t.getAttribute('data-title'), t.getAttribute('data-meta')); return; }
      var sc = e.target.closest('[data-scroll]');
      if (sc) {
        e.preventDefault();
        var el = document.getElementById(sc.getAttribute('data-scroll'));
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1200); }
        return;
      }
      if (e.target.closest('[data-close]') || e.target.id === 'modal') { B.ui.closeModal(); return; }
      var yb = e.target.closest('[data-year]');
      if (yb) { setYear(+yb.getAttribute('data-year')); return; }
      var dl = e.target.closest('[data-act="download"]');
      if (dl) B.ui.toast('Membuka dokumen juknis…');
    });
    document.addEventListener('change', function (e) {
      if (e.target.id === 'year') setYear(+e.target.value);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { B.ui.closeModal(); closeNav(); return; }
      if (e.target.id === 'g-q' && e.key === 'Enter') {
        var v = e.target.value.trim(); window.location.hash = buildHash('katalog', v ? { q: v } : {}); e.target.value = ''; e.target.blur(); return;
      }
      if (/INPUT|SELECT|TEXTAREA/.test((e.target.tagName || '')) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/') { e.preventDefault(); document.getElementById('g-q').focus(); return; }
      if (!document.getElementById('modal').hidden) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        var a = document.querySelector(e.key === 'ArrowLeft' ? '.pn-prev' : '.pn-next');
        if (a) window.location.hash = a.getAttribute('href');
      }
    });
    window.addEventListener('hashchange', render);
  }

  /* ---------- Start ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    /* Versi situs berlogin: tunggu data terbuka (window.BOOKLET_GATE dari auth.js). */
    (window.BOOKLET_GATE || Promise.resolve()).then(start);
  });
  function start() {
    app = document.getElementById('app');
    if (!initState()) {
      app.innerHTML = '<section class="wrap section"><div class="notice notice-err">' + icon('alert', 20) +
        '<div><b>Data master tidak dapat dimuat.</b> Pastikan file <code>data/products.js</code> ada dan formatnya valid (cek konsol browser: F12).</div></div></section>';
      return;
    }
    if (B.state.validation.errors.length) console.warn('[Booklet] Kesalahan data master:', B.state.validation.errors);
    if (B.state.validation.warnings.length) console.info('[Booklet] Peringatan data master:', B.state.validation.warnings);
    renderShell();
    bindGlobal();
    document.body.classList.remove('present'); B.storage.set('booklet_present', '');
    render();
  }
})();
