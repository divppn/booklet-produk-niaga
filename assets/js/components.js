/* ============================================================================
 * components.js — komponen UI yang dipakai ulang (kartu, badge, media, modal)
 * ========================================================================== */
(function () {
  'use strict';
  var B = window.Booklet, esc = B.esc, icon = B.icon;

  B.ui = {};

  B.ui.badge = function (st) {
    return '<span class="badge ' + st.cls + '"><i class="dot"></i>' + esc(st.label) + '</span>';
  };

  B.ui.ilusBadge = function (p) {
    if (p.sumberData === 'resmi') return '';
    if (p.sumberData === 'verifikasi') return '';
    return '<span class="ilus" title="Bukan data resmi. Ganti dengan data master resmi.">Data ilustrasi</span>';
  };

  /** Area media: foto resmi bila ada, jika tidak ilustrasi berbasis ikon + label penanda. */
  B.ui.media = function (p, kat, size) {
    var color = (kat && kat.warna) || '#0A72BA';
    var f = p.foto || {};
    if (B.filled(f.url) && B.isSafeUrl(f.url)) {
      return '<div class="media media-' + (size || 'card') + '" style="--kc:' + esc(color) + '">' +
        '<img src="' + esc(f.url) + '" alt="' + esc(f.alt || p.nama) + '" loading="lazy" ' +
        'onerror="this.parentNode.classList.add(\'img-err\');this.remove()">' +
        (B.filled(f.kredit) ? '<span class="credit">' + esc(f.kredit) + '</span>' : '') + '</div>';
    }
    return '<div class="media media-' + (size || 'card') + ' media-ph" style="--kc:' + esc(color) + '" role="img" aria-label="Ilustrasi ' + esc(p.nama) + '">' +
      '<span class="rings"></span><span class="ph-icon">' + icon(p.ikon || (kat && kat.ikon) || 'bolt', size === 'hero' ? 72 : 46) + '</span>' +
      '<span class="ph-label">' + icon('info', 12) + 'Area foto — ganti foto resmi</span></div>';
  };

  B.ui.juknisButton = function (p, compact) {
    var j = p.juknis || {};
    if (B.filled(j.url) && B.isSafeUrl(j.url)) {
      return '<a class="btn btn-ghost" href="' + esc(j.url) + '" download="' + esc(B.dlName(j.url)) + '" target="_blank" rel="noopener" data-act="download" data-id="' + esc(p.id) + '">' +
        icon('download', 16) + (compact ? 'Juknis' : 'Download Juknis') + (j.isContoh ? '<em class="mini-tag">contoh</em>' : '') + '</a>';
    }
    return '<span class="btn btn-disabled" role="note" title="URL juknis belum diisi pada data master">' +
      icon('file', 16) + 'Juknis belum tersedia</span>';
  };

  B.ui.card = function (p, ctx) {
    var kat = ctx.katMap[p.kategoriId] || {};
    var st = p._st;
    var manfaat = (p.manfaat || []).filter(B.filled).slice(0, 2);
    return '<article class="card" data-id="' + esc(p.id) + '">' +
      '<a class="card-media" href="#/produk/' + encodeURIComponent(p.id) + '" tabindex="-1" aria-hidden="true">' +
        B.ui.media(p, kat, 'card') +
        '<div class="card-badges">' + B.ui.badge(st) + B.ui.ilusBadge(p) + '</div>' +
      '</a>' +
      '<div class="card-body">' +
        '<div class="card-kat" style="--kc:' + esc(kat.warna || '#0A72BA') + '">' + esc(kat.nama || p.kategoriId) + '</div>' +
        '<h3 class="card-title"><a href="#/produk/' + encodeURIComponent(p.id) + '">' + esc(p.nama) + '</a></h3>' +
        '<p class="card-desc">' + (B.filled(p.ringkasan) ? esc(p.ringkasan) : B.tbd('Deskripsi singkat perlu dilengkapi')) + '</p>' +
        '<dl class="card-facts">' +
          '<div><dt>' + icon('check', 14) + 'Manfaat utama</dt><dd>' +
            (manfaat.length ? '<ul>' + manfaat.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>' : B.tbd()) + '</dd></div>' +
          '<div><dt>' + icon('target', 14) + 'Target pelanggan</dt><dd>' +
            (B.filled(p.targetPelanggan) ? esc(p.targetPelanggan) : B.tbd()) + '</dd></div>' +
        '</dl>' +
        '<div class="card-period ' + st.cls + '">' +
          '<div>' + icon('calendar', 15) + '<span><small>Masa berlaku</small>' +
            (B.fmtPeriod(p.periode) ? esc(B.fmtPeriod(p.periode)) : '<em>Belum ditetapkan</em>') + '</span></div>' +
          '<b>' + esc(B.remainingText(st)) + '</b>' +
        '</div>' +
      '</div>' +
      '<div class="card-actions">' +
        '<a class="btn btn-primary" href="#/produk/' + encodeURIComponent(p.id) + '">Detail Produk' + icon('right', 16) + '</a>' +
        B.ui.juknisButton(p, true) +
      '</div>' +
    '</article>';
  };

  B.ui.empty = function (title, text, actionHtml) {
    return '<div class="empty">' + icon('search', 40) + '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + (actionHtml || '') + '</div>';
  };

  /* ---------- Modal pratinjau dokumen ---------- */
  B.ui.openPreview = function (url, title, meta) {
    if (!B.isSafeUrl(url)) return;
    var m = document.getElementById('modal');
    m.innerHTML =
      '<div class="modal-box" role="dialog" aria-modal="true" aria-label="Pratinjau ' + esc(title) + '">' +
        '<header class="modal-head"><div><small>Pratinjau dokumen</small><h3>' + esc(title) + '</h3>' +
          (meta ? '<p>' + esc(meta) + '</p>' : '') + '</div>' +
          '<div class="modal-tools">' +
            '<a class="btn btn-ghost btn-sm" href="' + esc(url) + '" target="_blank" rel="noopener">' + icon('external', 15) + 'Tab baru</a>' +
            '<a class="btn btn-primary btn-sm" href="' + esc(url) + '" download="' + esc(B.dlName(url)) + '" target="_blank" rel="noopener">' + icon('download', 15) + 'Unduh</a>' +
            '<button class="icon-btn" data-close aria-label="Tutup">' + icon('x', 20) + '</button>' +
          '</div></header>' +
        '<div class="modal-body"><iframe src="' + esc(url) + '" title="' + esc(title) + '"></iframe>' +
          '<p class="modal-note">' + icon('info', 14) + 'Jika pratinjau tidak tampil (beberapa server dokumen memblokir tampilan tersemat), gunakan tombol <b>Tab baru</b> atau <b>Unduh</b>.</p></div>' +
      '</div>';
    m.hidden = false;
    document.body.classList.add('no-scroll');
    var close = m.querySelector('[data-close]'); close.focus();
  };
  B.ui.closeModal = function () {
    var m = document.getElementById('modal');
    if (m.hidden) return;
    m.hidden = true; m.innerHTML = '';
    document.body.classList.remove('no-scroll');
  };

  B.ui.toast = function (msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(B.ui._tt);
    B.ui._tt = setTimeout(function () { t.hidden = true; }, 3200);
  };
})();
