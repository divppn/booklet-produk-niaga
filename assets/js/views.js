/* ============================================================================
 * views.js — halaman: Beranda, Katalog, Detail Produk, Repositori Juknis, Panduan
 * ========================================================================== */
(function () {
  'use strict';
  var B = window.Booklet, esc = B.esc, icon = B.icon;
  B.views = {};

  function S() { return B.state; }
  function countBy(items) {
    var c = { total: items.length, aktif: 0, segera: 0, akan: 0, berakhir: 0, pengembangan: 0, perlu: 0, juknisAda: 0 };
    items.forEach(function (p) { c[p._st.key]++; if (B.filled(p.juknis.url)) c.juknisAda++; });
    return c;
  }
  function katCount(items, id) { return items.filter(function (p) { return p.kategoriId === id; }).length; }

  /* ======================================================================
   * BERANDA
   * ==================================================================== */
  B.views.home = function () {
    var s = S(), m = s.meta, items = s.items, c = countBy(items), kats = s.data.kategori;
    var thr = +m.ambangSegeraBerakhirHari || 30, tot = c.total || 1;
    var ilus = items.filter(function (p) { return p.sumberData !== 'resmi' && p.sumberData !== 'verifikasi'; }).length;
    var vrf = items.filter(function (p) { return p.sumberData === 'verifikasi'; }).length;
    var berlaku = c.aktif + c.segera;
    var segera = items.filter(function (p) { return p._st.key === 'segera'; }).sort(function (a, b) { return a._st.daysLeft - b._st.daysLeft; });
    var noJuknis = items.filter(function (p) { return !B.filled(p.juknis.url) && p._st.key !== 'berakhir'; });
    var contoh = items.filter(function (p) { return B.filled(p.juknis.url) && p.juknis.isContoh; });
    var comp = items.map(function (p) { return { p: p, c: B.completeness(p) }; });
    var avgComp = comp.length ? Math.round(comp.reduce(function (a, x) { return a + x.c.pct; }, 0) / comp.length) : 0;
    var ORDER = ['aktif', 'segera', 'akan', 'pengembangan', 'berakhir', 'perlu'];

    /* --- Hero (gaya PLN for Business) --- */
    var html = '<section class="bz-hero"><div class="bz-hero-bg" aria-hidden="true"><span class="g1"></span><span class="g2"></span><span class="grid"></span></div>' +
      '<div class="bz-wrap bz-hero-in"><div class="bz-hero-text">' +
        '<span class="bz-pill">Booklet Produk Niaga, <em>Katalog ' + esc(B.yearLabel(s.year)) + '</em></span>' +
        '<h1>Informasi Produk Niaga PLN <span>Lebih Mudah</span> dalam Satu Portal</h1>' +
        '<p>' + esc(m.deskripsi || '') + '</p>' +
        '<div class="bz-hero-cta"><a class="bz-btn bz-btn-gold bz-btn-lg" href="#/katalog">Jelajahi Katalog</a>' +
          '<a class="bz-btn bz-btn-line bz-btn-lg" href="#/juknis">' + icon('folder', 17) + 'Repositori Juknis</a></div>' +
        (B.filled(m.sumberDokumen) ? '<p class="bz-src">' + icon('file', 14) + esc(m.sumberDokumen) + '</p>' : '') +
      '</div><div class="bz-hero-kpi">' +
        hk(c.total, 'Total produk', 'Katalog ' + B.yearLabel(s.year), 'grid', '#/katalog', '') +
        hk(berlaku, 'Sedang berlaku', Math.round(berlaku / tot * 100) + '% dari total', 'check', '#/katalog?status=berlaku', 'ok') +
        hk(c.segera, 'Segera berakhir', segera.length ? 'Terdekat ' + segera[0]._st.daysLeft + ' hari lagi' : 'Ambang ' + thr + ' hari', 'clock', '#/katalog?status=segera', c.segera ? 'warn' : '') +
        hk(s.data.kategori.length, 'Kategori produk', 'Kelompok layanan', 'layers', '#/katalog', '') +
      '</div></div></section><div class="pg">';
    if (ilus) {
      html += '<div class="notice notice-warn slim">' + icon('alert', 18) + '<div><b>' + ilus + ' dari ' + c.total + ' produk masih data ilustrasi</b> dari prototype, bukan data resmi PLN. ' +
        'Ganti melalui <a href="admin.html">Kelola Data</a>.</div></div>';
    }
    if (false) {
      html += '<div class="notice notice-info slim">' + icon('info', 18) + '<div><b>' + vrf + ' dari ' + c.total + ' produk diringkas dari Petunjuk Teknis</b> (sebagian dokumen pindaian dibaca dengan OCR) dan menunggu verifikasi PIC. ' +
        'Ketentuan yang mengikat tetap dokumen juknis asli.</div></div>';
    }

    /* --- Baris 2: distribusi per kategori + juknis & aksi --- */
    var maxK = Math.max.apply(null, kats.map(function (k) { return katCount(items, k.id); }).concat([1]));
    html += '<div class="dgrid g-2-1">' +
      '<section class="box"><div class="box-head"><h3>' + icon('layers', 17) + 'Status produk per kategori</h3><span class="muted">' + c.total + ' produk</span></div>' +
        '<div class="kbars">' + kats.map(function (k) {
          var g = items.filter(function (p) { return p.kategoriId === k.id; }), n = g.length;
          return '<a class="kbar" href="#/katalog?kat=' + encodeURIComponent(k.id) + '">' +
            '<div class="kbar-col"><div class="kbar-fill" style="height:' + Math.max(6, n / maxK * 100) + '%">' +
              ORDER.map(function (key) { var x = g.filter(function (p) { return p._st.key === key; }).length;
                return x ? '<i class="' + B.STATUS[key].cls + '" style="flex:' + x + '" title="' + B.STATUS[key].label + ': ' + x + '"></i>' : ''; }).join('') +
            '</div><b>' + n + '</b></div>' +
            '<span class="kbar-l" style="--kc:' + esc(k.warna || '#0A72BA') + '"><i></i>' + esc(k.nama) + '</span></a>';
        }).join('') + '</div>' +
        '<div class="legend">' + ORDER.filter(function (k) { return c[k]; }).map(function (k) {
          return '<span><i class="lg ' + B.STATUS[k].cls + '"></i>' + B.STATUS[k].label + ' (' + c[k] + ')</span>'; }).join('') + '</div>' +
        '<div class="kat-tiles">' + kats.map(function (k) {
          var n = katCount(items, k.id);
          return '<a class="kat-tile" href="#/katalog?kat=' + encodeURIComponent(k.id) + '" style="--kc:' + esc(k.warna || '#0A72BA') + '">' +
            '<span class="kat-ic sm">' + icon(k.ikon || 'layers', 18) + '</span><span><small>' + esc(k.nama) + '</small><b>' + esc(k.subjudul || k.nama) + '</b></span>' +
            '<em>' + n + '</em></a>';
        }).join('') + '</div>' +
      '</section>' +
      '<div class="stack">' +
        '<section class="box"><div class="box-head"><h3>' + icon('bolt', 17) + 'Aksi cepat</h3></div><div class="qa">' +
          qa('#/katalog', 'search', 'Cari produk') + qa('#/juknis', 'folder', 'Repositori juknis') +
          qa('#/katalog?status=segera', 'clock', 'Produk segera berakhir') + qa('admin.html', 'plus', 'Tambah produk') +
          qa('admin.html', 'check', 'Validasi data') + qa('#/panduan', 'book', 'Panduan') +
        '</div></section>' +
        '<section class="box"><div class="box-head"><h3>' + icon('alert', 17) + 'Perlu perhatian</h3><span class="muted">per ' + esc(B.fmtDate(B.today(m))) + (m.tanggalAcuan ? ' (simulasi)' : '') + '</span></div>' +
        '<div class="watch">' +
          watch(c.segera, 'Segera berakhir', '≤ ' + thr + ' hari ke depan', 'warn', '#/katalog?status=segera') +
          watch(noJuknis.length, 'Juknis belum tersedia', 'Produk yang belum berakhir', 'err', '#/juknis') +
          watch(c.akan + c.pengembangan, 'Akan berlaku', 'Periode belum dimulai / dalam pengembangan', 'dev', '#/katalog?status=pengembangan') +
        '</div>' +
        (segera.length ? '<h4 class="sub-h">Berakhir paling dekat</h4><ul class="att-list">' + segera.slice(0, 4).map(function (p) {
          return '<li><a href="#/produk/' + encodeURIComponent(p.id) + '"><span>' + esc(p.nama) + '<small>' + esc(B.fmtPeriod(p.periode)) + '</small></span><b class="pill st-segera">' + p._st.daysLeft + ' hari</b></a></li>';
        }).join('') + '</ul>' : '') +
      '</section>' +
      '</div>' +
    '</div>';

    var hasK = function (p) { return p.capaian && p.capaian.kpi && p.capaian.kpi.length; };
    var hl = items.filter(hasK).concat(items.filter(function (p) { return !hasK(p) && p.sorotan; }));
    if (hl.length) html += '<section class="box" id="sorotan"><div class="box-head"><h3>' + icon('star', 17) + 'Sorotan capaian produk</h3><span class="muted">Rincian di halaman masing-masing produk</span></div><div class="rz-hl">' +
      hl.map(function (p) {
        if (!(p.capaian && p.capaian.kpi && p.capaian.kpi.length)) { var z = p.sorotan;
          return '<a class="rz-hl-c rz-hl-new" href="#/produk/' + encodeURIComponent(p.id) + '"><small>' + esc(p.nama) + ' <em class="rz-new">Produk baru</em></small><b>' + esc(z.nilai) + ' <em>' + esc(z.satuan || '') + '</em></b><span>' + esc(z.label) + (z.sub ? ' · ' + esc(z.sub) : '') + '</span><span class="rz-hl-2">Realisasi: <strong>data menyusul</strong></span><i>Lihat detail →</i></a>'; }
        var k = p.capaian.kpi[0], k2 = p.capaian.kpi[1];
        return '<a class="rz-hl-c" href="' + (p.capaian.halaman ? '#/capaian-produk/' : '#/produk/') + encodeURIComponent(p.id) + '"><small>' + esc(p.nama) + '</small><b>' + esc(k.nilai) + ' <em>' + esc(k.satuan || '') + '</em></b><span>' + esc(k.label) + (k.sub ? ' · ' + esc(k.sub) : '') + '</span>' +
          (k2 ? '<span class="rz-hl-2">' + esc(k2.label) + ': <strong>' + esc(k2.nilai) + (k2.satuan ? ' ' + esc(k2.satuan) : '') + '</strong></span>' : '') + '<i>Lihat detail →</i></a>'; }).join('') + '</div></section>';
    html += geBlock(m, s.year);
    /* --- Baris 4: linimasa --- */
    var LU = B.lookerUrls((m.looker || {}).urlLaporan);
    if (LU) html += '<section class="box"><div class="panel-head"><h3>' + icon('trending', 18) + esc((m.looker || {}).judul || 'Pencapaian produk niaga') + '</h3><a class="muted" href="' + esc(LU.view) + '" target="_blank" rel="noopener">Buka di Looker Studio ↗</a></div>' + lookerFrame(LU, 'Pencapaian produk niaga', 640) + '</section>';
    html += '<section class="box">' + timeline(items, s.year, m) + '</section></div>';
    return html;

    function hk(val, label, sub, ic, href, mod) {
      return '<a class="bz-kpi ' + mod + '" href="' + href + '"><span class="bz-kpi-ic">' + icon(ic, 18) + '</span><b>' + esc(val) + '</b><span>' + esc(label) + '</span><small>' + esc(sub) + '</small></a>';
    }
    function kpi(label, val, sub, ic, href, vis, mod, isAnchor) {
      return '<a class="kpi ' + (mod || '') + '" href="' + href + '"' + (isAnchor ? ' data-scroll="kelengkapan"' : '') + '><div class="kpi-top"><span>' + esc(label) + '</span><span class="kpi-ic">' + icon(ic, 17) + '</span></div>' +
        '<div class="kpi-body"><div><b>' + esc(val) + '</b><small>' + esc(sub) + '</small></div><div class="kpi-vis">' + vis + '</div></div></a>';
    }
    function ring(frac, color) {
      var r = 22, cc = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac || 0));
      return '<svg class="ring" viewBox="0 0 56 56" width="56" height="56" aria-hidden="true"><circle cx="28" cy="28" r="' + r + '" fill="none" stroke="#E7EDF4" stroke-width="7"/>' +
        '<circle cx="28" cy="28" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (cc * f).toFixed(1) + ' ' + cc.toFixed(1) + '" transform="rotate(-90 28 28)"/></svg>';
    }
    function qa(href, ic, label) { return '<a class="qa-item" href="' + href + '"><span>' + icon(ic, 18) + '</span>' + esc(label) + '</a>'; }
    function watch(n, label, sub, mod, href) {
      return '<a class="watch-item w-' + mod + '" href="' + href + '"><b>' + n + '</b><span>' + esc(label) + '<small>' + esc(sub) + '</small></span>' + icon('right', 16) + '</a>';
    }
  };

  function winList(s) {
    if (s.year) return B.periodWindows(s.year);
    return s.years.slice().sort().map(function (y) { return { id: 'Y' + y, label: 'Tahun ' + y, from: new Date(y, 0, 1), to: new Date(y, 11, 31) }; });
  }
  /* ---------- Realisasi produk tematik (pelanggan & GWh) ---------- */
  function capaianBlock(m, year) {
    var C = m.capaian;
    if (!C || !C.item || !C.item.length || (year && C.tahun && +C.tahun !== +year)) return '';
    var nf = function (v, d) { return v == null || v === '' ? '—' : Number(v).toLocaleString('id-ID', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
    var pc = function (r, t) { return (r == null || !t) ? null : Math.round(r / t * 100); };
    var T = C.total || {}, maxP = 0;
    C.item.forEach(function (x) { maxP = Math.max(maxP, x.targetPelanggan || 0, x.realisasiPelanggan || 0); });
    function tile(lbl, r, t, unit, d, ic, extra) {
      var p = pc(r, t);
      return '<div class="cp-tile">' + '<span class="cp-ic">' + icon(ic, 18) + '</span><small>' + esc(lbl) + '</small><b>' + nf(r, d) + ' <em>' + esc(unit) + '</em></b>' +
        '<span class="cp-sub">Target ' + nf(t, d) + ' ' + esc(unit) + (p !== null ? ' · <strong class="' + (p >= 100 ? 'ok' : 'lo') + '">' + p + '%</strong>' : '') + '</span>' +
        (p !== null ? '<div class="cp-bar"><i style="width:' + Math.min(100, p) + '%"></i></div>' : '') + (extra ? '<span class="cp-sub cp-x">' + esc(extra) + '</span>' : '') + '</div>';
    }
    var rows = C.item.map(function (x, i) {
      var pp = pc(x.realisasiPelanggan, x.targetPelanggan), pg = pc(x.realisasiGWh, x.targetGWh);
      var w1 = maxP ? (x.targetPelanggan || 0) / maxP * 100 : 0, w2 = maxP ? (x.realisasiPelanggan || 0) / maxP * 100 : 0;
      return '<tr><td class="num">' + (i + 1) + '</td><td><b>' + esc(x.nama) + '</b><small>' + esc([x.periode, x.status].filter(B.filled).join(' · ')) + '</small>' + (x.rincian ? '<ul class="cp-rin">' + x.rincian.map(function (r) { return '<li>' + esc(r.nama) + ' <span>' + esc(r.periode) + ' · ' + nf(r.pelanggan) + ' plg · ≈' + nf(r.gwh, 2) + ' GWh</span></li>'; }).join('') + '</ul>' : '') + '</td>' +
        '<td class="num">' + nf(x.targetPelanggan) + '</td>' +
        '<td class="num">' + nf(x.realisasiPelanggan) + (pp !== null ? ' <span class="cp-pct ' + (pp >= 100 ? 'ok' : 'lo') + '">' + pp + '%</span>' : '') + '</td>' +
        '<td class="cp-viz"><span class="cp-t" style="width:' + w1.toFixed(1) + '%"></span><span class="cp-r ' + (pp !== null && pp < 100 ? 'lo' : '') + '" style="width:' + w2.toFixed(1) + '%"></span></td>' +
        '<td class="num">' + nf(x.targetGWh, 1) + '</td>' +
        '<td class="num">' + (x.estimasiGWh && x.realisasiGWh != null ? '≈' : '') + nf(x.realisasiGWh, 1) + (x.estimasiGWh ? ' <span class="cp-est">estimasi</span>' : '') + (pg !== null && !x.estimasiGWh ? ' <span class="cp-pct ' + (pg >= 100 ? 'ok' : 'lo') + '">' + pg + '%</span>' : '') +
        (x.catatan ? '<small>' + esc(x.catatan) + '</small>' : '') + '</td></tr>';
    }).join('');
    return '<section class="box cp" id="capaian"><div class="box-head"><h3>' + icon('trending', 17) + esc(C.judul || 'Realisasi produk') + '</h3><span class="muted">' + esc(C.posisi || '') + '</span></div>' +
      (C.ringkasan ? '<p class="muted cp-lead">' + esc(C.ringkasan) + '</p>' : '') +
      '<div class="cp-tiles">' + tile('Pelanggan', T.realisasiPelanggan, T.targetPelanggan, 'plg', 0, 'users') + tile('Penjualan tenaga listrik', T.realisasiGWh, T.targetGWh, 'GWh', 1, 'bolt', T.estimasiGWh ? '+ estimasi program lokal ≈' + nf(T.estimasiGWh, 1) + ' GWh' : '') + '</div>' +
      '<div class="table-wrap"><table class="tbl cp-tbl"><thead><tr><th>No</th><th>Produk</th><th class="num">Target pelanggan</th><th class="num">Realisasi pelanggan</th><th>Target vs realisasi</th><th class="num">Target GWh</th><th class="num">Realisasi GWh</th></tr></thead>' +
      '<tbody>' + rows + '</tbody><tfoot><tr><td></td><td><b>Total</b></td><td class="num">' + nf(T.targetPelanggan) + '</td><td class="num">' + nf(T.realisasiPelanggan) + '</td><td></td><td class="num">' + nf(T.targetGWh, 1) + '</td><td class="num">' + nf(T.realisasiGWh, 1) + (T.estimasiGWh ? '<small>+ ≈' + nf(T.estimasiGWh, 1) + ' estimasi</small>' : '') + '</td></tr></tfoot></table></div>' +
      (C.catatanTotal ? '<ul class="rz-notes">' + C.catatanTotal.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') + '<div class="legend"><span><i class="lg cp-lg-t"></i>Target pelanggan</span><span><i class="lg cp-lg-r"></i>Realisasi pelanggan</span>' + (C.sumber ? '<span class="muted">Sumber: ' + esc(C.sumber) + '</span>' : '') + '</div></section>';
  }
  /* ---------- Generik Event: ringkasan + daftar event (dashboard) ---------- */
  var EV_BAND = ['#0A72BA', '#7C3AED', '#0E8A7E', '#C2410C', '#2563EB', '#0F766E', '#0891B2', '#B91C1C', '#A16207', '#475569', '#334155'];
  function evNa(x) { return x.realisasiPelanggan == null ? (x.dataBelumAda ? 'data menyusul' : 'belum mulai') : ''; }
  function gnf(v, d) { return v == null || v === '' ? '—' : Number(v).toLocaleString('id-ID', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function gpc(r, t) { return (r == null || !t) ? null : r / t * 100; }
  function gcls(p) { return p == null ? 'mu' : p >= 140 ? 'x2' : p >= 100 ? 'x1' : p >= 50 ? 'lo' : 'bad'; }
  function evDone(x) { return x.realisasiPelanggan != null; }
  function evStatus(x) { var st = x.status || (evDone(x) ? 'Selesai' : 'Belum mulai'); return { label: st, cls: /belum/i.test(st) ? 'no' : /berjalan/i.test(st) ? 'run' : 'ok' }; }
  function evHref(x, i) { return '#/capaian/' + encodeURIComponent(x.id || String(i + 1)); }
  function geBlock(m, year) {
    var C = m.capaian;
    if (!C || !C.item || !C.item.length || (year && C.tahun && +C.tahun !== +year)) return '';
    var T = C.total || {}, pT = gpc(T.realisasiPelanggan, T.targetPelanggan), gT = gpc(T.realisasiGWh, T.targetGWh);
    function kp(l, v, u, t, p, sub) {
      return '<div class="ge-kp"><small>' + esc(l) + '</small><b>' + v + ' <span>' + esc(u) + (t ? ' / ' + t : '') + '</span></b>' +
        (p != null ? '<div class="ge-bar"><i style="width:' + Math.min(100, p).toFixed(1) + '%"></i></div><em>' + Math.round(p) + '% target' + (sub ? ' · ' + esc(sub) : '') + '</em>' : '') + '</div>';
    }
    var strip = C.item.map(function (x, i) {
      var p = gpc(x.realisasiPelanggan, x.targetPelanggan);
      return '<a class="ge-sc g-' + gcls(p) + '" href="' + evHref(x, i) + '" title="' + esc(x.nama) + (p != null ? ': ' + Math.round(p) + '% target pelanggan' : ': ' + evNa(x)) + '">' + (p != null ? Math.round(p) + '%' : (x.dataBelumAda ? '?' : '–')) + '</a>';
    }).join('');
    var rows = C.item.map(function (x, i) {
      var st = evStatus(x), pp = gpc(x.realisasiPelanggan, x.targetPelanggan), pg = gpc(x.realisasiGWh, x.targetGWh);
      var mt = function (lbl, val, p, pre, note) {
        return '<div class="ge-mt"><small>' + lbl + '</small><p>' + (val == null ? '<span class="mu">' + esc(note || '—') + '</span>' : (pre || '') + val + (p != null ? ' <em class="g-' + gcls(p) + '">' + (pre ? '≈' : '') + Math.round(p) + '%</em>' : '')) + '</p></div>';
      };
      return '<a class="ge-row" href="' + evHref(x, i) + '"><div class="ge-band" style="background:' + EV_BAND[i % EV_BAND.length] + '"><b>' + (i + 1) + '</b></div>' +
        '<div class="ge-nm"><div class="ge-t"><b>' + esc(x.nama) + '</b><span class="ge-st s-' + st.cls + '">● ' + esc(st.label) + '</span></div>' + (x.deskripsi ? '<p>' + esc(x.deskripsi) + '</p>' : '') + '</div>' +
        '<div class="ge-per"><small>Periode</small><p>' + esc(x.periode || 'Belum ditetapkan') + '</p></div>' +
        mt('Pelanggan', x.realisasiPelanggan != null ? gnf(x.realisasiPelanggan) : null, pp, '', evNa(x)) +
        mt('GWh', x.realisasiGWh != null ? gnf(x.realisasiGWh, 1) : null, pg, x.estimasiGWh ? '≈' : '', evDone(x) ? 'dihitung kemudian' : '—') +
        '<span class="ge-btn">Detail →</span></a>';
    }).join('');
    return '<section class="ge" id="capaian"><div class="ge-hd"><div class="ge-h"><h3>' + icon('star', 18) + esc(C.produkNama || 'Generik Event 2.0') + ' · ' + esc(C.judul || '') + '</h3><span class="muted">' + esc(C.posisi || '') + '</span></div>' +
      '<div class="ge-k">' + kp('Pelanggan', gnf(T.realisasiPelanggan), '', gnf(T.targetPelanggan), pT) + kp('Penjualan', gnf(T.realisasiGWh, 1) + ' GWh', '', gnf(T.targetGWh, 1), gT, T.estimasiGWh ? '+ ≈' + gnf(T.estimasiGWh, 1) + ' GWh estimasi lokal' : '') + '</div>' +
      '<div class="ge-lbl">' + C.item.length + ' event sepanjang ' + esc(C.tahun || '') + ' (capaian pelanggan terhadap target)</div><div class="ge-strip" style="grid-template-columns:repeat(' + C.item.length + ',1fr)">' + strip + '</div>' +
      '<div class="ge-lg"><span><i class="g-x2"></i>≥140%</span><span><i class="g-x1"></i>100–139%</span><span><i class="g-lo"></i>50–99%</span><span><i class="g-bad"></i>&lt;50%</span><span><i class="g-mu"></i>belum mulai</span></div></div>' +
      '<div class="ge-sec"><b>Daftar event</b><small>Klik event untuk melihat capaian lengkap</small></div><div class="ge-list">' + rows + '</div>' +
      (C.sumber ? '<p class="ge-src">Sumber: ' + esc(C.sumber) + '</p>' : '') + '</section>';
  }

  /* ---------- Halaman pencapaian per event ---------- */
  B.views.event = function (param) {
    var s = S(), m = s.meta, C = m.capaian;
    if (!C || !C.item) return B.views.notFound();
    var idx = -1;
    C.item.forEach(function (x, i) { if (x.id === param || String(i + 1) === param) idx = i; });
    if (idx < 0) return B.views.notFound();
    var x = C.item[idx], T = C.total || {}, st = evStatus(x), done = evDone(x);
    var prod = s.items.filter(function (p) { return p.id === C.produkId; })[0];
    var pp = gpc(x.realisasiPelanggan, x.targetPelanggan), pg = gpc(x.realisasiGWh, x.targetGWh);
    var dur = '', d1 = B.parseDate(x.mulai), d2 = B.parseDate(x.berakhir);
    if (d1 && d2) dur = Math.round((d2 - d1) / 864e5) + 1 + ' hari';
    var per = d1 && d2 ? x.periode + ' ' + d2.getFullYear() : (x.periode ? x.periode + ' ' + (C.tahun || '') : 'Periode belum ditetapkan');
    if (x.rincian) per += ' · ' + x.rincian.length + ' program'; else if (dur) per += ' · ' + dur;
    var meta = [C.posisi ? 'Data ' + C.posisi : '', 'dimuat ' + B.fmtDate(m.diperbaruiPada), C.sumber ? 'Sumber: ' + C.sumber : ''].filter(B.filled).join(' · ');

    /* dropdown event */
    var dd = '<div class="ev-dd" id="evdd"><button type="button" class="ev-ddb" aria-haspopup="listbox" aria-expanded="false" aria-controls="evddm"><span><small>Event ' + (idx + 1) + ' dari ' + C.item.length + '</small><b>' + esc(x.nama) + '</b></span><i aria-hidden="true">▾</i></button>' +
      '<div class="ev-ddm" id="evddm" hidden><input type="search" class="ev-ddq" placeholder="Cari event…" aria-label="Cari event"><div class="ev-ddl" role="listbox" aria-label="Daftar event">' +
      C.item.map(function (y, i) {
        var p = gpc(y.realisasiPelanggan, y.targetPelanggan);
        return '<a role="option" class="ev-it' + (i === idx ? ' cur' : '') + '"' + (i === idx ? ' aria-selected="true"' : '') + ' href="' + evHref(y, i) + '" data-q="' + esc((y.nama + ' ' + (y.periode || '')).toLowerCase()) + '"><i>' + (i + 1) + '</i><b class="ev-it-n">' + esc(y.nama) + '</b></a>';
      }).join('') + '<p class="ev-none" hidden>Tidak ada event yang cocok.</p></div></div></div>';

    var P = {}, html = '';

    /* kartu capaian vs target */
    var counted = C.item.filter(function (y) { return y.realisasiGWh != null && !y.estimasiGWh; });
    var rank = counted.slice().sort(function (a, b) { return b.realisasiGWh - a.realisasiGWh; }).indexOf(x) + 1;
    var natMVA = C.item.filter(function (y) { return y.realisasiMVA != null; });
    var avgKva = natMVA.length ? natMVA.reduce(function (a, y) { return a + y.realisasiMVA; }, 0) * 1000 / natMVA.reduce(function (a, y) { return a + (y.realisasiPelanggan || 0); }, 0) : null;
    function card(lbl, val, unit, p, tgtTxt, sub, est, warn) {
      var mid;
      if (warn) mid = '<div class="ev-warn">' + icon('alert', 14) + esc(warn) + '</div>';
      else { var sc = Math.max(p || 0, 100); mid = '<div class="ev-bar"><i class="' + (p >= 100 ? 'ok' : 'lo') + (est ? ' es' : '') + '" style="width:' + ((p || 0) / sc * 100).toFixed(1) + '%"></i><u style="left:' + (100 / sc * 100).toFixed(1) + '%"><b>target</b></u></div>'; }
      return '<div class="ev-k"><small>' + esc(lbl) + '</small><b>' + val + ' <span>' + esc(unit) + '</span></b>' + mid +
        (tgtTxt ? '<em class="' + (p == null ? 'mu' : p >= 100 ? 'ok' : 'lo') + '">' + tgtTxt + '</em>' : '') + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>';
    }
    var cards;
    if (x.dataBelumAda && !done) {
      var nk = function (l, u) { return '<div class="ev-k"><small>' + esc(l) + '</small><b>— <span>' + esc(u) + '</span></b><div class="ev-warn">' + icon('alert', 14) + 'Data belum tersedia</div><p>Target dan realisasi belum tercantum di sumber data</p></div>'; };
      cards = nk('Pelanggan', 'plg') + nk('Penjualan energi', 'GWh') + nk('Daya tersambung', 'MVA') + nk('Kontribusi revenue', '');
    } else if (!done) {
      var tk = function (l, v, u, sub) { return '<div class="ev-k"><small>' + esc(l) + '</small><b>' + v + ' <span>' + esc(u) + '</span></b><div class="ev-warn mu">Belum berjalan</div><em class="mu">Realisasi —</em><p>' + esc(sub) + '</p></div>'; };
      cards = tk('Target pelanggan', gnf(x.targetPelanggan), 'plg', Math.round(x.targetPelanggan / T.targetPelanggan * 100) + '% dari target pelanggan tahunan ' + gnf(T.targetPelanggan)) +
        tk('Target penjualan', gnf(x.targetGWh, 1), 'GWh', gnf(x.targetGWh / T.targetGWh * 100, 1) + '% dari target GWh tahunan ' + gnf(T.targetGWh, 1)) +
        tk('Target daya', '—', 'MVA', 'Belum ditetapkan') + tk('Target pendapatan', '—', '', 'Belum ditetapkan');
    } else {
      cards = card('Pelanggan', gnf(x.realisasiPelanggan), 'plg', pp, Math.round(pp) + '% dari target ' + gnf(x.targetPelanggan),
          (x.rincian ? x.rincian.length + ' program unit; ' : '') + gnf(x.realisasiPelanggan / T.realisasiPelanggan * 100, 1) + '% dari ' + gnf(T.realisasiPelanggan) + ' plg seluruh event') +
        (x.realisasiGWh != null ? card('Penjualan energi', (x.estimasiGWh ? '≈' : '') + gnf(x.realisasiGWh, 1), 'GWh', pg, (x.estimasiGWh ? '≈' : '') + Math.round(pg) + '% dari target ' + gnf(x.targetGWh, 1) + ' GWh',
            x.estimasiGWh ? 'Estimasi proporsional, belum data penjualan' : (rank ? 'Peringkat ' + rank + ' dari ' + counted.length + ' event yang GWh-nya sudah dihitung' : ''), x.estimasiGWh)
          : card('Penjualan energi', '—', 'GWh', null, '', 'Target ' + gnf(x.targetGWh, 1) + ' GWh', false, x.catatan || 'Belum dihitung')) +
        (x.realisasiMVA != null ? card('Daya tersambung', gnf(x.realisasiMVA, 1), 'MVA', null, '', '≈' + gnf(x.realisasiMVA * 1000 / x.realisasiPelanggan, 2) + ' kVA/plg' + (avgKva ? ' (rata-rata event: ' + gnf(avgKva, 2) + ')' : ''), false, 'Target MVA belum ditetapkan')
          : card('Daya tersambung', '—', 'MVA', null, '', 'Tidak tercantum di sumber data', false, 'Data MVA belum tersedia')) +
        (x.pendapatanRp != null ? card('Kontribusi revenue', 'Rp' + gnf(x.pendapatanRp, 1), 'miliar', null, '', (C.bppTR ? 'kWh × BPP TR Rp' + gnf(C.bppTR) + '/kWh' : 'Penjualan listrik') + (x.bpRp != null ? '; BP Rp' + gnf(x.bpRp, 1) + ' miliar' : ''), false, 'Target Rp belum ditetapkan')
          : card('Kontribusi revenue', '—', '', null, '', x.bpRp != null ? 'BP Rp' + gnf(x.bpRp, 1) + ' miliar; pendapatan listrik belum dihitung' : 'Tidak tercantum di sumber data', false, x.bpRp != null ? 'Belum dihitung' : 'Data Rp belum tersedia'));
    }
    P.kp = '<div class="ev-kp">' + cards + '</div>';

    /* kesimpulan (faktual) */
    var kc, kt;
    if (x.dataBelumAda && !done) {
      kc = 'n'; kt = '<strong>Event telah selesai' + (d1 && d2 ? ' (' + esc(x.periode) + ' ' + d2.getFullYear() + ')' : '') + '.</strong> Data capaian pelanggan dan penjualan belum tersedia di sumber data, sehingga belum dihitung dalam total Generik Event 2.0.';
    } else if (!done) {
      var gap = (T.targetPelanggan || 0) - (T.realisasiPelanggan || 0);
      kc = 'n'; kt = '<strong>Event belum berjalan.</strong> Target ' + gnf(x.targetPelanggan) + ' pelanggan dan ' + gnf(x.targetGWh, 1) + ' GWh.' +
        (gap > 0 ? ' Untuk menutup target pelanggan tahunan, event ini cukup menghasilkan ' + gnf(gap) + ' pelanggan.' : ' Target pelanggan tahunan sudah tercapai.');
    } else {
      var gtxt = x.realisasiGWh == null ? 'penjualan energi belum dihitung' : 'penjualan energi ' + (x.estimasiGWh ? '≈' : '') + Math.round(pg) + '% dari target' + (x.estimasiGWh ? ' (estimasi)' : '');
      if (pp >= 100 && (pg == null || pg >= 100)) { kc = 'ok'; kt = '<strong>Melampaui target pelanggan (' + Math.round(pp) + '%)</strong>; ' + gtxt + '.'; }
      else if (pp >= 100) { kc = 'mix'; kt = '<strong>Target pelanggan tercapai (' + Math.round(pp) + '%)</strong>, tetapi ' + gtxt + '.'; }
      else if (pp >= 50) { kc = 'mix'; kt = '<strong>Pelanggan ' + Math.round(pp) + '% dari target</strong>; ' + gtxt + '.'; }
      else { kc = 'w'; kt = '<strong>Capaian rendah: ' + Math.round(pp) + '% dari target pelanggan</strong>' + (x.rincian ? ' dari ' + x.rincian.length + ' program unit' : '') + '; ' + gtxt + '.'; }
    }
    P.kes = '<div class="ev-kes k-' + kc + '"><b>KESIMPULAN</b><span>' + kt + '</span></div>';

    /* penjualan bulanan event ini (realisasi + proyeksi) */
    function bl(y) {
      if (!y.bulanan) return null; var B2 = y.bulanan, r = [], p = [];
      B2.gwh.forEach(function (v, i) { ((B2.proyeksi && B2.proyeksi[i]) ? p : r).push({ b: B2.bulan[i], v: v }); });
      return { r: r, p: p, rs: r.reduce(function (a, o) { return a + o.v; }, 0), ps: p.reduce(function (a, o) { return a + o.v; }, 0) };
    }
    function kpb(y) { var o = bl(y); if (!o || !y.realisasiPelanggan) return null; if (o.r.length) return { v: o.rs * 1e6 / y.realisasiPelanggan / o.r.length, p: false }; if (o.p.length) return { v: o.ps * 1e6 / y.realisasiPelanggan / o.p.length, p: true }; return null; }
    var BO = bl(x);
    if (BO && (BO.r.length || BO.p.length)) {
      var BG = x.bulanan, gm = Math.max.apply(null, BG.gwh) || 1, kp1 = kpb(x), st2 = [];
      if (BO.r.length) {
        st2.push(['Realisasi s.d. ' + BO.r[BO.r.length - 1].b, gnf(BO.rs, 1), 'GWh']);
        st2.push(['Rata-rata per bulan', gnf(BO.rs / BO.r.length, 1), 'GWh · ' + BO.r.length + ' bulan']);
      }
      if (BO.p.length) st2.push(['Proyeksi ' + BO.p.map(function (o) { return o.b; }).join(', '), gnf(BO.ps, 1), 'GWh']);
      if (kp1) st2.push(['Rata-rata per pelanggan' + (kp1.p ? ' (proyeksi)' : ''), gnf(kp1.v), 'kWh/bulan']);
      P.bln = '<section class="box ev-bln"><div class="box-head"><h3>' + icon('bolt', 17) + 'Penjualan bulanan event ini</h3><span class="muted">' + (BO.r.length ? 'Realisasi ' + esc(BO.r[0].b + '–' + BO.r[BO.r.length - 1].b) : 'Belum ada realisasi') + (BO.p.length ? ' · proyeksi ' + esc(BO.p.map(function (o) { return o.b; }).join(', ')) : '') + '</span></div>' +
        '<div class="ev-bs">' + st2.map(function (z) { return '<div><small>' + esc(z[0]) + '</small><b>' + z[1] + ' <span>' + esc(z[2]) + '</span></b></div>'; }).join('') + '</div>' +
        '<div class="ev-vb">' + ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'].map(function (b) {
          var j = BG.bulan.indexOf(b), v = j >= 0 ? BG.gwh[j] : null, pr = j >= 0 && BG.proyeksi && BG.proyeksi[j];
          return '<div' + (v == null ? ' class="nil"' : pr ? ' class="pro"' : '') + '>' + (v != null ? '<em>' + gnf(v, 1) + '</em><i style="height:' + (v / gm * 100).toFixed(1) + '%"></i>' : '<i></i>') + '<span>' + b + '</span></div>';
        }).join('') + '</div>' +
        '<div class="ev-lg"><span><i class="b"></i>Realisasi</span>' + (BO.p.length ? '<span><i class="pro"></i>Proyeksi</span>' : '') + '<span class="mu">GWh per bulan</span></div>' +
        '<p class="ev-note">Sumber: ' + esc(C.sumberBulanan || '') + '. Penjualan dihitung mulai bulan setelah event.' + (BO.p.length && C.metodeProyeksi ? ' ' + esc(C.metodeProyeksi) : '') + ' Kartu di atas memakai posisi ' + esc(C.posisi || '') + ' dari paparan.</p></section>';
    }

    /* tren antar-event */
    var MX = 160, ticks = [0, 50, 100, 150];
    var tr1 = C.item.map(function (y, i) {
      var a = gpc(y.realisasiPelanggan, y.targetPelanggan), g = gpc(y.realisasiGWh, y.targetGWh);
      var bars = (a != null ? '<i class="a" style="width:' + (Math.min(a, MX) / MX * 100).toFixed(1) + '%"></i>' : '') + (g != null ? '<i class="b' + (y.estimasiGWh ? ' es' : '') + '" style="width:' + (Math.min(g, MX) / MX * 100).toFixed(1) + '%"></i>' : '') + '<u style="left:' + (100 / MX * 100).toFixed(2) + '%"></u>';
      var lab = a == null ? evNa(y) : '<b>' + Math.round(a) + '%</b> · ' + (g == null ? '<span class="mu">GWh menyusul</span>' : (y.estimasiGWh ? '≈' : '') + Math.round(g) + '%');
      return '<a class="ev-rw' + (i === idx ? ' me' : '') + '" href="' + evHref(y, i) + '"><span>' + esc(y.nama) + '</span><div class="ev-tr">' + bars + '</div><em>' + lab + '</em></a>';
    }).join('');
    var gmax = 0; C.item.forEach(function (y) { gmax = Math.max(gmax, y.realisasiGWh || 0, y.targetGWh || 0); }); gmax = Math.ceil(gmax / 20) * 20 || 1;
    var tr2 = C.item.map(function (y, i) {
      var bars = (y.realisasiGWh != null ? '<i class="b' + (y.estimasiGWh ? ' es' : '') + '" style="top:5px;width:' + (y.realisasiGWh / gmax * 100).toFixed(1) + '%"></i>' : '') + (y.targetGWh ? '<u style="left:' + (y.targetGWh / gmax * 100).toFixed(1) + '%"></u>' : '');
      return '<a class="ev-rw' + (i === idx ? ' me' : '') + '" href="' + evHref(y, i) + '"><span>' + esc(y.nama) + '</span><div class="ev-tr">' + bars + '</div><em>' + (y.realisasiGWh != null ? '<b>' + (y.estimasiGWh ? '≈' : '') + gnf(y.realisasiGWh, 1) + '</b> / ' + gnf(y.targetGWh, 1) : '<span class="mu">— / ' + gnf(y.targetGWh, 1) + '</span>') + '</em></a>';
    }).join('');
    var kv = C.item.map(kpb), kmax = Math.ceil(Math.max.apply(null, kv.map(function (v) { return v ? v.v : 0; }).concat([1])) / 50) * 50;
    var tr3 = C.item.map(function (y, i) {
      var v = kv[i];
      return '<a class="ev-rw' + (i === idx ? ' me' : '') + '" href="' + evHref(y, i) + '"><span>' + esc(y.nama) + '</span><div class="ev-tr">' + (v ? '<i class="b' + (v.p ? ' pro' : '') + '" style="top:5px;width:' + (v.v / kmax * 100).toFixed(1) + '%"></i>' : '') + '</div><em>' + (v ? '<b>' + gnf(v.v) + '</b> kWh' + (v.p ? ' <span class="mu">proyeksi</span>' : '') : '<span class="mu">data bulanan belum ada</span>') + '</em></a>';
    }).join('');
    var axis = function (vals, max, suf) { return '<div class="ev-ax"><span></span><div>' + vals.map(function (v) { return '<span style="left:' + (v / max * 100).toFixed(2) + '%">' + v + suf + '</span>'; }).join('') + '</div><span></span></div>'; };
    P.tren = '<section class="box ev-tren"><div class="box-head"><h3>' + icon('trending', 17) + 'Tren: capaian per event</h3><span class="muted">Event ini disorot</span></div>' +
      '<div class="ev-tabs" role="tablist"><button type="button" role="tab" class="on" aria-selected="true" data-tab="pct">% capaian target</button><button type="button" role="tab" aria-selected="false" data-tab="gwh">GWh total</button><button type="button" role="tab" aria-selected="false" data-tab="kpb">kWh/plg/bulan</button></div>' +
      '<div class="ev-pane" data-pane="pct">' + tr1 + axis(ticks, MX, '%') + '<div class="ev-lg"><span><i class="a"></i>Pelanggan</span><span><i class="b"></i>GWh</span><span><i class="b es"></i>GWh estimasi</span><span><i class="t"></i>Target 100%</span></div></div>' +
      '<div class="ev-pane" data-pane="gwh" hidden>' + tr2 + axis([0, Math.round(gmax / 2), gmax], gmax, '') + '<div class="ev-lg"><span><i class="b"></i>Realisasi GWh</span><span><i class="b es"></i>Estimasi</span><span><i class="t"></i>Target GWh event</span></div></div>' +
      '<div class="ev-pane" data-pane="kpb" hidden>' + tr3 + axis([0, Math.round(kmax / 2), kmax], kmax, '') + '<div class="ev-lg"><span><i class="b"></i>kWh per pelanggan per bulan (rata-rata bulan realisasi)</span><span><i class="pro"></i>Proyeksi (belum ada realisasi)</span></div></div></section>';

    /* rincian, hanya bila ada */
    if (x.rincian && x.rincian.length) {
      var tp = x.rincian.reduce(function (a, r) { return a + (r.pelanggan || 0); }, 0), mxp = Math.max.apply(null, x.rincian.map(function (r) { return r.pelanggan || 0; }));
      var tg = x.rincian.reduce(function (a, r) { return a + (r.gwh || 0); }, 0);
      P.rin = '<section class="box ev-rin"><div class="box-head"><h3>' + icon('layers', 17) + 'Rincian per program unit</h3><span class="muted">' + x.rincian.length + ' program' + (x.estimasiGWh ? ' · GWh estimasi' : '') + '</span></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Program</th><th>Periode</th><th class="num">Pelanggan</th><th>Kontribusi</th><th class="num">GWh' + (x.estimasiGWh ? ' (estimasi)' : '') + '</th></tr></thead><tbody>' +
        x.rincian.map(function (r) { return '<tr><td>' + esc(r.nama) + '</td><td>' + esc(r.periode) + '</td><td class="num">' + gnf(r.pelanggan) + '</td><td><span class="ev-sh" style="width:' + (r.pelanggan / mxp * 110).toFixed(0) + 'px"></span>' + gnf(r.pelanggan / tp * 100, 1) + '%</td><td class="num">' + (x.estimasiGWh ? '≈' : '') + gnf(r.gwh, 2) + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td><b>Total</b></td><td>' + x.rincian.length + ' program</td><td class="num">' + gnf(tp) + '</td><td>100%</td><td class="num">' + (x.estimasiGWh ? '≈' : '') + gnf(tg, 2) + '</td></tr></tfoot></table></div>' +
        (x.estimasiGWh && x.catatan ? '<p class="ev-note">' + esc(x.catatan) + '. Bukan data penjualan.</p>' : '') + '</section>';
    }

    if (x.uid && x.uid.length) {
      var nb = BO ? BO.r.length : 0, hasR = x.uid.some(function (u) { return u.kwh > 0; }), hasPr = x.uid.some(function (u) { return u.kwhProyeksi; });
      var key = hasR ? 'kwh' : 'kwhProyeksi';
      var U = x.uid.slice().sort(function (a, b) { return (b[key] || 0) - (a[key] || 0); }), tk = U.reduce(function (a, u) { return a + (u[key] || 0); }, 0), mk = (U[0] && U[0][key]) || 1;
      var tr = U.reduce(function (a, u) { return a + (u.kwh || 0); }, 0), tpr = U.reduce(function (a, u) { return a + (u.kwhProyeksi || 0); }, 0);
      var hasP = U.some(function (u) { return u.pelanggan != null; }), tpl = U.reduce(function (a, u) { return a + (u.pelanggan || 0); }, 0);
      var showK = hasP && (nb || hasPr);
      var kOf = function (u) { if (!u.pelanggan) return null; return nb ? u.kwh / u.pelanggan / nb : (u.kwhProyeksi ? u.kwhProyeksi / u.pelanggan : null); };
      P.uid = '<section class="box ev-rin"><div class="box-head"><h3>' + icon('layers', 17) + 'Rincian per UID/UIW</h3><span class="muted">' + U.length + ' unit</span></div><div class="table-wrap"><table class="tbl"><thead><tr><th>UID/UIW</th>' +
        (hasP ? '<th class="num">Pelanggan</th>' : '') + (hasR ? '<th class="num">Realisasi s.d. ' + esc(BO && BO.r.length ? BO.r[BO.r.length - 1].b : '') + ' (GWh)</th>' : '') + (hasPr ? '<th class="num">Proyeksi ' + esc(BO && BO.p.length ? BO.p[0].b : '') + ' (GWh)</th>' : '') +
        '<th>Kontribusi' + (hasR ? '' : ' (proyeksi)') + '</th>' + (showK ? '<th class="num">kWh/plg/bulan' + (nb ? '' : ' (proyeksi)') + '</th>' : '') + '</tr></thead><tbody>' +
        U.map(function (u) { var k2 = kOf(u); return '<tr><td>' + esc(u.unit) + '</td>' + (hasP ? '<td class="num">' + gnf(u.pelanggan) + '</td>' : '') + (hasR ? '<td class="num">' + gnf(u.kwh / 1e6, 2) + '</td>' : '') + (hasPr ? '<td class="num">' + (u.kwhProyeksi ? gnf(u.kwhProyeksi / 1e6, 2) : '—') + '</td>' : '') +
          '<td><span class="ev-sh' + (hasR ? '' : ' pro') + '" style="width:' + ((u[key] || 0) / mk * 110).toFixed(0) + 'px"></span>' + gnf((u[key] || 0) / tk * 100, 1) + '%</td>' + (showK ? '<td class="num">' + (k2 != null ? gnf(k2) : '—') + '</td>' : '') + '</tr>'; }).join('') +
        '</tbody><tfoot><tr><td><b>Total</b></td>' + (hasP ? '<td class="num">' + gnf(tpl) + '</td>' : '') + (hasR ? '<td class="num">' + gnf(tr / 1e6, 2) + '</td>' : '') + (hasPr ? '<td class="num">' + gnf(tpr / 1e6, 2) + '</td>' : '') + '<td>100%</td>' +
        (showK ? '<td class="num">' + gnf(nb ? tr / tpl / nb : tpr / tpl) + '</td>' : '') + '</tr></tfoot></table></div>' +
        '<p class="ev-note">Sumber: ' + esc(C.sumberBulanan || '') + '.' + (hasP && tpl !== x.realisasiPelanggan ? ' Jumlah pelanggan per unit (' + gnf(tpl) + ') berbeda ' + gnf(Math.abs(tpl - x.realisasiPelanggan)) + ' dari angka paparan (' + gnf(x.realisasiPelanggan) + ').' : '') + (!hasP ? ' Data pelanggan per unit belum tersedia untuk event ini.' : '') + '</p></section>';
    }

    /* dokumen terkait, hanya yang aktif */
    var links = [];
    if (prod) links.push('<a class="ev-ln" href="#/produk/' + encodeURIComponent(prod.id) + '"><b>Detail produk ' + esc(prod.nama) + ' ›</b><span>Ketentuan, segmen pelanggan, besaran insentif, mekanisme</span></a>');
    if (prod && B.filled(prod.juknis.url)) links.push('<a class="ev-ln" href="' + esc(prod.juknis.url) + '" target="_blank" rel="noopener"><b>Juknis ' + esc(prod.juknis.nomor || '') + ' ↗</b><span>' + esc(prod.juknis.judul || 'Petunjuk teknis') + ' (PDF)</span></a>');

    /* ---- susunan gaya katalog: hero + menu samping + seksi bernomor ---- */
    var kpv = (function () { if (!x.bulanan || !x.realisasiPelanggan) return null; var r = 0, n = 0; x.bulanan.gwh.forEach(function (v, i) { if (!(x.bulanan.proyeksi && x.bulanan.proyeksi[i])) { r += v; n++; } }); return n ? r * 1e6 / x.realisasiPelanggan / n : null; })();
    function ring(p, c) {
      var r = 22, cc = 2 * Math.PI * r, f = Math.max(0, Math.min(1, (p || 0) / 100));
      return '<svg width="58" height="58" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="' + r + '" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="7"/>' +
        (p != null ? '<circle cx="28" cy="28" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (cc * f).toFixed(1) + ' ' + cc.toFixed(1) + '" transform="rotate(-90 28 28)"/>' : '') + '</svg>';
    }
    var band = EV_BAND[idx % EV_BAND.length];
    var capCard = '<div class="evh-cap" style="--bd:' + band + '"><span class="t">' + (done ? 'CAPAIAN EVENT' : 'TARGET EVENT') + '</span><div class="rings">' +
      '<div class="rg">' + ring(pp, pp >= 100 ? '#34D399' : '#F87171') + '<div><b>' + (pp != null ? Math.round(pp) + '%' : '—') + '</b><small>Pelanggan<br>' + (done ? gnf(x.realisasiPelanggan) + ' / ' : 'target ') + gnf(x.targetPelanggan) + '</small></div></div>' +
      '<div class="rg">' + ring(pg, pg >= 100 ? '#FFDE82' : '#F87171') + '<div><b>' + (pg != null ? (x.estimasiGWh ? '≈' : '') + Math.round(pg) + '%' : '—') + '</b><small>Penjualan<br>' + (x.realisasiGWh != null ? (x.estimasiGWh ? '≈' : '') + gnf(x.realisasiGWh, 1) + ' / ' : 'target ') + gnf(x.targetGWh, 1) + ' GWh</small></div></div></div>' +
      '<div class="mini"><div><small>Daya</small><b>' + (x.realisasiMVA != null ? gnf(x.realisasiMVA, 1) + ' MVA' : '—') + '</b></div><div><small>Kontribusi revenue</small><b>' + (x.pendapatanRp != null ? 'Rp' + gnf(x.pendapatanRp, 1) + ' M' : '—') + '</b></div><div><small>kWh/plg/bulan</small><b>' + (kpv != null ? gnf(kpv) : '—') + '</b></div></div>' +
      '<span class="no">' + (idx + 1 < 10 ? '0' : '') + (idx + 1) + '</span></div>';
    function banner(u, o, n) { return '<a class="evh-ban ' + (o === 'potret' ? 'pt' : 'ls') + '" href="' + esc(u) + '" target="_blank" rel="noopener" title="Buka banner ukuran penuh" style="--bg:url(\'' + esc(/^(data|blob):/.test(u) ? u : new URL(u, document.baseURI).href) + '\')"><img src="' + esc(u) + '" alt="Banner ' + esc(n) + '" loading="lazy"><span class="credit">Banner event</span></a>'; }
    var stCls = st.cls === 'ok' ? 'st-aktif' : st.cls === 'run' ? 'st-segera' : 'st-akan';
    var hero = '<section class="detail-hero evh" style="--kc:' + band + '"><div class="wrap"><nav class="crumb"><a href="#/">Beranda</a><span>/</span><a href="#/?to=capaian">' + esc(C.produkNama || 'Generik Event 2.0') + '</a><span>/</span>' + esc(x.nama) + '</nav>' +
      '<div class="dh-grid"><div class="dh-text"><a class="back" href="#/?to=capaian">' + icon('left', 16) + 'Kembali ke dashboard</a>' +
      '<div class="dh-badges"><span class="badge ' + stCls + '"><i class="dot"></i>' + esc(st.label) + '</span><span class="kat-tag">' + esc(C.produkNama || 'Generik Event 2.0') + ' · Event ' + (idx + 1) + ' dari ' + C.item.length + '</span></div>' +
      '<h1>' + esc(x.nama) + '</h1>' + (x.deskripsiLengkap || x.deskripsi ? '<p class="lead">' + esc(x.deskripsiLengkap || x.deskripsi) + '</p>' : '') +
      '<div class="dh-facts"><div>' + icon('calendar', 18) + '<span><small>Periode event</small>' + esc(d1 && d2 ? x.periode + ' ' + d2.getFullYear() : (x.periode || 'Belum ditetapkan')) + (x.catatanPeriode ? '<em class="evh-ext">diperpanjang</em>' : '') + '</span></div>' +
        '<div>' + icon('clock', 18) + '<span><small>' + (x.rincian ? 'Cakupan' : 'Durasi') + '</small>' + esc(x.rincian ? x.rincian.length + ' program unit' : (dur || '—')) + '</span></div>' +
        '<div>' + icon('trending', 18) + '<span><small>Posisi data</small>' + esc(C.posisi || '—') + '</span></div></div>' +
      '<div class="dh-actions">' + (prod ? '<a class="btn btn-accent" href="#/produk/' + encodeURIComponent(prod.id) + '">' + icon('book', 16) + 'Lihat ketentuan produk</a>' : '') +
        (prod && B.filled(prod.juknis.url) ? '<button class="btn btn-ghost" data-act="preview" data-url="' + esc(prod.juknis.url) + '" data-title="' + esc('Juknis ' + prod.nama) + '" data-meta="' + esc(prod.juknis.nomor || '') + '">' + icon('eye', 16) + 'Pratinjau Juknis</button>' : '') + '</div>' +
      '</div><div class="dh-media">' + (x.banner ? banner(x.banner, x.bannerOrientasi, x.nama) : capCard) + '</div></div></div></section>';

    /* ketentuan event */
    function skList(arr) { return '<ol class="ev-sk">' + arr.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>'; }
    var ket = '';
    if (x.sk && x.sk.length) {
      ket += skList(x.sk) + '<p class="ev-note">Sumber: ' + esc(C.sumberSK || 'dokumen syarat & ketentuan event') + '.</p>';
    } else if (x.rincian && x.rincian.some(function (r) { return r.sk; })) {
      ket += '<div class="ev-prg">' + x.rincian.map(function (r) {
        return '<div class="ev-prg-c">' + (r.banner ? '<a class="ev-prg-b ' + (r.bannerOrientasi === 'potret' ? 'pt' : 'ls') + '" href="' + esc(r.banner) + '" target="_blank" rel="noopener"><img src="' + esc(r.banner) + '" alt="Banner ' + esc(r.judul || r.nama) + '" loading="lazy"></a>' : '') +
          '<div class="ev-prg-t"><b>' + esc(r.judul || r.nama) + '</b><small>' + esc(r.nama) + ' · ' + esc(r.periode) + '</small>' + (r.deskripsi ? '<p>' + esc(r.deskripsi) + '</p>' : '') +
          (r.sk ? '<details><summary>Syarat & ketentuan (' + r.sk.length + ' poin)</summary>' + skList(r.sk) + '</details>' : '') + '</div></div>';
      }).join('') + '</div><p class="ev-note">Sumber: ' + esc(C.sumberSK || '') + '.</p>';
    } else {
      ket += '<p class="ev-kt-lead"><b>Bentuk program event:</b> ' + esc(x.deskripsi || '—') + '</p>';
      if (prod && prod.persyaratan && prod.persyaratan.length) ket += '<h4 class="sub-h">Ketentuan umum produk (Juknis ' + esc(prod.juknis.nomor || '') + ')</h4><ul class="bullets">' + prod.persyaratan.slice(0, 5).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
      ket += '<div class="ev-miss">' + icon('alert', 16) + '<span>Syarat & ketentuan spesifik event belum tersedia. Yang ditampilkan adalah ketentuan umum produk.</span></div>';
    }
    if (prod) ket += '<a class="ev-more" href="#/produk/' + encodeURIComponent(prod.id) + '">Ketentuan umum produk ' + esc(prod.nama) + ' (Juknis ' + esc(prod.juknis.nomor || '') + ') ›</a>';

    /* periode & kontribusi */
    var kb = x.bulanan && x.bulanan.bulan.length ? x.bulanan.bulan[0] + '–Des ' + (C.tahun || '') : '—';
    var perB = '<div class="ev-pgrid"><div><small>Mulai</small><b>' + (d1 ? esc(B.fmtDate(x.mulai)) : esc(x.periode || '—')) + '</b></div><div><small>Berakhir</small><b>' + (d2 ? esc(B.fmtDate(x.berakhir)) : '—') + '</b></div>' +
      '<div><small>Kontribusi penjualan</small><b>' + esc(kb) + '</b></div><div><small>Status</small><b class="s-' + st.cls + '">' + esc(st.label) + '</b></div></div>' +
      (x.rincian ? '<p class="ev-note">Periode per program: ' + x.rincian.map(function (r) { return esc(r.nama) + ' (' + esc(r.periode) + ')'; }).join('; ') + '.</p>' : '') +
      (x.catatan && !x.estimasiGWh ? '<p class="ev-note">' + esc(x.catatan) + '.</p>' : '')+
      (x.catatanPeriode ? '<p class="ev-note">' + esc(x.catatanPeriode) + '</p>' : '');

    /* dokumen */
    var dokB = '<div class="ev-lns">' + links.join('') + '</div>';

    /* kelengkapan data event */
    var CK = [['Pelanggan & GWh', done && x.realisasiGWh != null && !x.estimasiGWh], ['MVA & revenue', x.realisasiMVA != null && x.pendapatanRp != null], ['Penjualan bulanan', !!(x.bulanan && x.bulanan.gwh.length)],
      ['Rincian per unit', !!((x.uid && x.uid.length) || (x.rincian && x.rincian.length))], ['Syarat & ketentuan event', !!((x.sk && x.sk.length) || (x.rincian && x.rincian.some(function (r) { return r.sk; })))], ['Banner event', !!(x.banner || (x.rincian && x.rincian.some(function (r) { return r.banner; })))]];
    var ckN = CK.filter(function (c) { return c[1]; }).length, ckP = Math.round(ckN / CK.length * 100);

    var SEC = [['ringkasan', 'Ringkasan capaian vs target', 'target', P.kp + P.kes]];
    if (P.bln) SEC.push(['bulanan', 'Penjualan bulanan', 'bolt', P.bln]);
    SEC.push(['posisi', 'Posisi terhadap event lain', 'trending', P.tren]);
    if (P.uid || P.rin) SEC.push(['rincian', P.rin ? 'Rincian per program unit' : 'Rincian per UID/UIW', 'layers', (P.rin || '') + (P.uid || '')]);
    SEC.push(['ketentuan', 'Syarat & ketentuan event', 'check', ket], ['periode', 'Periode & kontribusi', 'calendar', perB], ['dokumen', 'Dokumen', 'file', dokB]);
    var prevE = C.item[idx - 1], nextE = C.item[idx + 1];
    html = hero + '<section class="wrap detail-body evd"><aside class="dnav"><div class="dnav-in"><div class="evsel"><small>Pindah event</small>' + dd + '</div><small>Isi halaman</small>' +
      SEC.map(function (z, i) { return '<a href="#s-' + z[0] + '" data-scroll="s-' + z[0] + '"><span>' + (i + 1) + '</span>' + esc(z[1]) + '</a>'; }).join('') +
      '<div class="compl"><small>Kelengkapan data event</small><div class="progress sm"><i style="width:' + ckP + '%"></i></div><b>' + ckP + '%</b><em>' + ckN + ' dari ' + CK.length + ' data tersedia</em>' +
      '<ul class="ev-ck">' + CK.map(function (c) { return '<li class="' + (c[1] ? 'y' : 'n') + '">' + (c[1] ? '✓ ' : '✗ ') + esc(c[0]) + '</li>'; }).join('') + '</ul></div></div></aside>' +
      '<div class="dcontent">' + SEC.map(function (z, i) { return sec(z[0], i + 1, z[1], z[2], z[3]); }).join('') +
      '<nav class="pn">' + (prevE ? '<a href="' + evHref(prevE, idx - 1) + '" class="pn-prev">' + icon('left', 18) + '<span><small>Sebelumnya</small>' + esc(prevE.nama) + '</span></a>' : '<span></span>') +
        (nextE ? '<a href="' + evHref(nextE, idx + 1) + '" class="pn-next"><span><small>Berikutnya</small>' + esc(nextE.nama) + '</span>' + icon('right', 18) + '</a>' : '<span></span>') + '</nav>' +
      '</div></section>';
    return html;
  };

  /* ---------- Halaman capaian HCS ---------- */
  function hcsPage(p, C, H, kat) {
    var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'], T = H.total, M = H.bulanan, n = M.bulan.length - 1;
    var bA = BLN[+M.bulan[n].slice(4) - 1], ytd = 'Jan–' + bA, nb26 = M.bulan.filter(function (m) { return m.slice(0, 4) === '2026'; }).length;
    var tot = function (j) { return M.kwhPB[j] + M.kwhPD[j]; }, pk = 12; for (var q = 12; q <= n; q++) if (tot(q) > tot(pk)) pk = q;
    var pct = function (a, b, d) { return gnf(a / b * 100, d || 0) + '%'; };
    var cap = '<div class="evh-cap pcap-card" style="--bd:' + esc(kat.warna || '#0A72BA') + '"><span class="t">CAPAIAN PRODUK</span><div class="pc-grid">' +
      [['Pelanggan tersambung', gnf(T.tersambung), 'plg'], ['Daya', gnf(T.mva, 1), 'MVA'], ['kWh ' + ytd + ' 2026', gnf(T.kwh26 / 1e6, 1), 'GWh'], ['Pendapatan ' + ytd + ' 2026', 'Rp' + gnf(T.rp26 / 1e9, 1), 'miliar']].map(function (z) {
        return '<div><small>' + z[0] + '</small><b>' + z[1] + ' <span>' + z[2] + '</span></b></div>'; }).join('') + '</div>' +
      '<div class="pc-foot">' + gnf(T.mohon) + ' permohonan · pasang baru ' + gnf(T.pb) + ' · perubahan daya ' + gnf(T.pd) + '</div></div>';
    var facts = '<div>' + icon('trending', 18) + '<span><small>Posisi data</small>Pemakaian s.d. ' + esc(H.akhirData) + '</span></div>';
    function kc(l, v, u, sub, sub2) { return '<div class="ev-k"><small>' + esc(l) + '</small><b>' + v + ' <span>' + esc(u) + '</span></b><p class="ev-k-s">' + sub + '</p>' + (sub2 ? '<p>' + sub2 + '</p>' : '') + '</div>'; }
    var d77 = H.daya.filter(function (d) { return d.jenis === 'PASANG BARU' && d.va === 7700; })[0] || { plg: 0 };
    var kS = M.kwhPB[n] + M.kwhPD[n];
    var k1 = '<div class="ev-kp">' +
      kc('Pelanggan tersambung', gnf(T.tersambung), 'plg', 'PB ' + gnf(T.pb) + ' · PD ' + gnf(T.pd), pct(T.tersambung, T.mohon) + ' dari ' + gnf(T.mohon) + ' permohonan') +
      kc('Daya tersambung', gnf(T.mva, 1), 'MVA', 'PB 7.700 VA: ' + pct(d77.plg, T.pb) + ' pelanggan PB', 'BP terbayar Rp' + gnf(T.bp / 1e9, 1) + ' miliar') +
      kc('Penjualan ' + ytd + ' 2026', gnf(T.kwh26 / 1e6, 1), 'GWh', bA + ' 2026: ' + gnf(kS / 1e6, 2) + ' GWh/bulan', '2025 (Jul–Des): ' + gnf(T.kwh25 / 1e6, 1) + ' GWh') +
      kc('Pendapatan ' + ytd + ' 2026', 'Rp' + gnf(T.rp26 / 1e9, 1), 'miliar', 'Rata-rata Rp' + gnf(T.rp26 / T.kwh26) + '/kWh', '2025: Rp' + gnf(T.rp25 / 1e9, 1) + ' miliar') + '</div>' +
      '<div class="ev-kes k-n"><b>KESIMPULAN</b><span><strong>Penjualan naik dari ' + gnf(tot(12) / 1e6, 1) + ' GWh (Jan 2026) menjadi puncak ' + gnf(tot(pk) / 1e6, 1) + ' GWh (' + BLN[+M.bulan[pk].slice(4) - 1] + ' 2026)' + (pk < n ? ', lalu mendatar di kisaran ' + gnf(tot(n) / 1e6, 1) + ' GWh (' + bA + ' 2026).' : '.') + '</strong> Permohonan program ini berhenti Juli 2026 karena digantikan HCS 3.0, sehingga tidak ada lagi tambahan pelanggan. Pada ' + ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][+M.bulan[n].slice(4) - 1] + ' 2026, ' + pct(M.aktif[n], T.tersambung) + ' pelanggan tersambung tercatat memakai listrik (kWh &gt; 0).</span></div>' +
      '<p class="ev-note">Data: ' + esc(H.program) + ', pendahulu HCS 3.0. Pendapatan = RPPTL seluruh pemakaian pelanggan, belum dikurangi insentif tarif.</p>';
    /* bulanan */
    function chart(get, fmt, stack) {
      var V = M.bulan.map(function (b, j) { return get(j); }), mx = Math.max.apply(null, V);
      return ['2025', '2026'].map(function (y) {
        return '<div class="pc-y" data-yr="' + y + '"' + (y === '2026' ? '' : ' hidden') + '><div class="ev-vb">' + BLN.map(function (b, i) {
          var j = M.bulan.indexOf(y + ('0' + (i + 1)).slice(-2)), v = j < 0 ? null : V[j];
          if (v == null) return '<div class="nil"><i></i><span>' + b + '</span></div>';
          var bar = stack ? '<i class="pc-st" style="height:' + (v / mx * 100).toFixed(1) + '%"><u class="pc-kc" style="height:' + (v ? M.kwhPD[j] / v * 100 : 0).toFixed(1) + '%"></u><u class="pc-ka" style="height:' + (v ? M.kwhPB[j] / v * 100 : 0).toFixed(1) + '%"></u></i>' : '<i style="height:' + (v / mx * 100).toFixed(1) + '%"></i>';
          return '<div><em>' + fmt(v) + '</em>' + bar + '<span>' + b + '</span></div>'; }).join('') + '</div></div>'; }).join('');
    }
    var bln = '<div class="pc-ctl"><div class="ev-tabs"><button type="button" class="on" data-ptab="kwh">Penjualan (GWh)</button><button type="button" data-ptab="rp">Pendapatan (Rp miliar)</button><button type="button" data-ptab="akt">Pelanggan aktif</button><button type="button" data-ptab="sbg">Pelanggan tersambung</button></div><div class="ev-tabs pc-yrs"><button type="button" data-pyr="2025">2025</button><button type="button" class="on" data-pyr="2026">2026</button></div></div>' +
      '<div class="pc-pane" data-ppane="kwh">' + chart(function (j) { return M.kwhPB[j] + M.kwhPD[j]; }, function (v) { return gnf(v / 1e6, v < 1e6 ? 2 : 1); }, true) + '<div class="ev-lg"><span><i class="pc-ka"></i>Pasang baru</span><span><i class="pc-kc"></i>Perubahan daya</span></div></div>' +
      '<div class="pc-pane" data-ppane="rp" hidden>' + chart(function (j) { return M.rp[j]; }, function (v) { return gnf(v / 1e9, 1); }) + '</div>' +
      '<div class="pc-pane" data-ppane="akt" hidden>' + chart(function (j) { return M.aktif[j]; }, function (v) { return v >= 1e4 ? gnf(v / 1e3, 1) + 'rb' : gnf(v); }) + '<p class="ev-note">Pelanggan dengan pemakaian kWh &gt; 0 pada bulan tersebut. Januari–Juni 2025 hanya pelanggan perubahan daya program HCS 2025.</p></div>' +
      '<div class="pc-pane" data-ppane="sbg" hidden>' + chart(function (j) { return M.tersambung[j]; }, function (v) { return gnf(v); }) + '<p class="ev-note">Pelanggan berstatus sudah peremajaan menurut bulan peremajaan.</p></div>' +
      (H.catatanBulanan ? '<p class="ev-note">' + esc(H.catatanBulanan) + '</p>' : '');
    /* permohonan */
    var fun = '<div class="ev-bs"><div><small>Permohonan</small><b>' + gnf(T.mohon) + ' <span>plg</span></b></div><div><small>Sudah bayar</small><b>' + gnf(T.bayar) + ' <span>' + pct(T.bayar, T.mohon) + '</span></b></div><div><small>Tersambung (peremajaan)</small><b>' + gnf(T.tersambung) + ' <span>' + pct(T.tersambung, T.mohon) + '</span></b></div><div><small>Batal / restitusi</small><b>' + gnf(T.batal + T.restitusi) + ' <span>' + pct(T.batal + T.restitusi, T.mohon, 1) + '</span></b></div></div>';
    var dt = '<div class="table-wrap"><table class="tbl"><thead><tr><th>Jenis</th><th class="num">Daya akhir</th><th class="num">Pelanggan</th><th class="num">Pangsa</th><th class="num">MVA</th></tr></thead><tbody>' +
      H.daya.map(function (d) { return '<tr><td>' + (d.jenis === 'PASANG BARU' ? 'Pasang baru' : 'Perubahan daya') + '</td><td class="num">' + gnf(d.va) + ' VA</td><td class="num">' + gnf(d.plg) + '</td><td class="num">' + pct(d.plg, T.tersambung, 1) + '</td><td class="num">' + gnf(d.plg * d.va / 1e6, 1) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td><b>Total</b></td><td></td><td class="num">' + gnf(T.tersambung) + '</td><td class="num">100%</td><td class="num">' + gnf(T.mva, 1) + '</td></tr></tfoot></table></div>';
    var du = '<div class="table-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Durasi penyambungan (hari kerja)</th>' + H.durasi.map(function (d) { return '<th class="num">' + d.k + '</th>'; }).join('') + '</tr></thead><tbody><tr><td>Pelanggan</td>' +
      H.durasi.map(function (d) { return '<td class="num">' + gnf(d.n) + '<br><small class="mu">' + pct(d.n, T.durN) + '</small></td>'; }).join('') + '</tr></tbody></table></div>' +
      '<p class="ev-note">Median ' + gnf(T.durMed) + ' hari kerja. ' + gnf(T.plnMobile) + ' permohonan (' + pct(T.plnMobile, T.mohon, 1) + ') dari PLN Mobile, selebihnya dari IWOODS. ' + gnf(T.angsur) + ' pelanggan memilih angsuran BP. Tambahan daya bersih pelanggan perubahan daya ' + gnf(T.pdMvaNet, 2) + ' MVA.</p>';
    var mh = fun + dt + du;
    /* UID */
    var ut = '<div class="table-wrap"><table class="tbl"><thead><tr><th>UID/UIW</th><th class="num">Permohonan</th><th class="num">Tersambung</th><th class="num">Batal / restitusi</th><th class="num">Daya (MVA)</th><th class="num">kWh ' + ytd + ' 2026 (GWh)</th><th class="num">kWh/plg/bulan</th></tr></thead><tbody>' +
      H.uid.map(function (u) { return '<tr><td>' + esc(u.nama) + '</td><td class="num">' + gnf(u.mohon) + '</td><td class="num">' + gnf(u.plg) + '</td><td class="num">' + pct(u.batal, u.mohon, 1) + '</td><td class="num">' + gnf(u.mva, 1) + '</td><td class="num">' + gnf(u.kwh26 / 1e6, 2) + '</td><td class="num">' + (u.plg ? gnf(u.kwh26 / u.plg / nb26) : '—') + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td><b>Total</b></td><td class="num">' + gnf(T.mohon) + '</td><td class="num">' + gnf(T.tersambung) + '</td><td class="num">' + pct(T.batal + T.restitusi, T.mohon, 1) + '</td><td class="num">' + gnf(T.mva, 1) + '</td><td class="num">' + gnf(T.kwh26 / 1e6, 2) + '</td><td class="num">' + gnf(T.kwh26 / T.tersambung / nb26) + '</td></tr></tfoot></table></div>' +
      '<p class="ev-note">kWh/plg/bulan = kWh ' + ytd + ' 2026 ÷ pelanggan tersambung ÷ ' + nb26 + ' bulan; pelanggan yang tersambung di tengah periode membuat angka ini lebih rendah dari pemakaian sebenarnya.</p>';
    var cm = pcCommon(p, H);
    var CK = [['Pelanggan & daya', true], ['Penjualan & pendapatan bulanan', true], ['Permohonan & durasi', true], ['Rincian per UID/UIW', true]].concat(H.catatanBulanan ? [['Data bulan terakhir lengkap', false]] : []);
    var SEC = [['ringkasan', 'Ringkasan capaian', 'target', k1], ['bulanan', 'Penjualan bulanan', 'bolt', bln], ['permohonan', 'Permohonan & penyambungan', 'list', mh],
      ['uid', 'Per UID/UIW', 'layers', ut], ['ketentuan', 'Syarat & ketentuan', 'check', cm.sk], ['periode', 'Periode & data', 'calendar', cm.per], ['dokumen', 'Dokumen', 'file', cm.dok]];
    return pcShell(p, kat, cap, facts, SEC, CK);
  }

  /* ---------- Halaman capaian Insentif BP SPKLU/SPBKLU/Privat ---------- */
  function bpSpkluPage(p, C, H, kat) {
    var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'], T = H.total, K = H.kategori, M = H.bulanan;
    var n = M.bulan.length - 1, n0 = n - 12, bA = BLN[+M.bulan[n].slice(4) - 1], ytd = 'Jan–' + bA;
    var akt = function (id, j) { return id === 'T' ? K.reduce(function (s, x) { return s + M.aktif[x.id][j]; }, 0) : M.aktif[id][j]; };
    var KC = { SPKLU: 'a', SPBKLU: 'b', PRIVAT: 'c' }, nmK = function (k) { return k.nama; };
    var gr = function (a, b) { var v = (a / b - 1) * 100; return (v >= 0 ? '+' : '') + gnf(v, 0) + '%'; };
    var cap = '<div class="evh-cap pcap-card" style="--bd:' + esc(kat.warna || '#0A72BA') + '"><span class="t">CAPAIAN PRODUK</span><div class="pc-grid">' +
      [['Pelanggan', gnf(T.plg), 'plg'], ['Daya', gnf(T.mva, 1), 'MVA'], ['kWh ' + ytd + ' 2026', gnf(T.kwhYtd26 / 1e6, 1), 'GWh'], ['Pendapatan ' + ytd + ' 2026', 'Rp' + gnf(T.rpYtd26 / 1e9, 1), 'miliar']].map(function (z) {
        return '<div><small>' + z[0] + '</small><b>' + z[1] + ' <span>' + z[2] + '</span></b></div>'; }).join('') + '</div>' +
      '<div class="pc-foot">Pasang baru ' + gnf(T.pb) + ' · perubahan daya ' + gnf(T.pd) + ' · data ' + esc(H.mulaiData + '–' + H.akhirData) + '</div></div>';
    var facts = '<div>' + icon('trending', 18) + '<span><small>Posisi data</small>Pemakaian s.d. ' + esc(H.akhirData) + '</span></div>';
    function kc(l, v, u, sub, sub2) { return '<div class="ev-k"><small>' + esc(l) + '</small><b>' + v + ' <span>' + esc(u) + '</span></b><p class="ev-k-s">' + sub + '</p>' + (sub2 ? '<p>' + sub2 + '</p>' : '') + '</div>'; }
    var k1 = '<div class="ev-kp">' +
      kc('Pelanggan penerima', gnf(T.plg), 'plg', 'PB ' + gnf(T.pb) + ' · PD ' + gnf(T.pd) + (T.kosong ? ' · ' + T.kosong + ' tanpa jenis transaksi' : ''), 'Aktif ' + bA + ' 2026: ' + gnf(akt('T', n)) + ' plg') +
      kc('Daya tersambung', gnf(T.mva, 1), 'MVA', 'PB ' + gnf(T.mvaPB, 1) + ' MVA · PD ' + gnf(T.mvaPD, 1) + ' MVA*', 'BP terbayar Rp' + gnf(T.bp / 1e9, 1) + ' miliar') +
      kc('Penjualan ' + ytd + ' 2026', gnf(T.kwhYtd26 / 1e6, 1), 'GWh', gr(T.kwhYtd26, T.kwhYtd25) + ' dari ' + gnf(T.kwhYtd25 / 1e6, 1) + ' GWh (' + ytd + ' 2025)', bA + ' 2026: ' + gnf(M.kwh.SPKLU[n] / 1e6 + M.kwh.SPBKLU[n] / 1e6 + M.kwh.PRIVAT[n] / 1e6, 1) + ' GWh/bulan') +
      kc('Pendapatan ' + ytd + ' 2026', 'Rp' + gnf(T.rpYtd26 / 1e9, 1), 'miliar', gr(T.rpYtd26, T.rpYtd25) + ' dari Rp' + gnf(T.rpYtd25 / 1e9, 1) + ' miliar', 'Rata-rata Rp' + gnf(T.rpYtd26 / T.kwhYtd26) + '/kWh') + '</div>';
    var sp = K[0];
    k1 += '<div class="ev-kes k-n"><b>KESIMPULAN</b><span><strong>Penjualan ' + ytd + ' 2026 naik ' + gr(T.kwhYtd26, T.kwhYtd25) + ', terutama dari BU SPKLU</strong> (' + gnf(sp.kwhYtd26 / 1e6, 1) + ' GWh, ' + gr(sp.kwhYtd26, sp.kwhYtd25) + '; ' + gnf(sp.kwhYtd26 / T.kwhYtd26 * 100, 0) + '% dari total). Pertumbuhan berasal dari pelanggan baru dan dari pemakaian per SPKLU yang terus naik.</span></div>' +
      '<p class="ev-note">*MVA perubahan daya memakai daya setelah perubahan (bruto) karena daya lama tidak ada di data. Pendapatan = RPPTL seluruh pemakaian pelanggan penerima, bukan hanya tambahan dari insentif.</p>';
    /* bulanan */
    var LG = '<div class="ev-lg">' + K.map(function (k) { return '<span><i class="pc-k' + KC[k.id] + '"></i>' + esc(nmK(k)) + '</span>'; }).join('') + '</div>';
    function chart(key, div, fmt, unit) {
      var tot = M.bulan.map(function (b, j) { return K.reduce(function (a, k) { return a + M[key][k.id][j]; }, 0); }), mx = Math.max.apply(null, tot);
      return ['2025', '2026'].map(function (y) {
        return '<div class="pc-y" data-yr="' + y + '"' + (y === '2026' ? '' : ' hidden') + '><div class="ev-vb">' + BLN.map(function (b, i) {
          var j = M.bulan.indexOf(y + ('0' + (i + 1)).slice(-2)), v = j < 0 ? null : tot[j];
          if (v == null) return '<div class="nil"><i></i><span>' + b + '</span></div>';
          return '<div><em>' + fmt(v / div) + '</em><i class="pc-st" style="height:' + (v / mx * 100).toFixed(1) + '%">' + K.slice().reverse().map(function (k) { return '<u class="pc-k' + KC[k.id] + '" style="height:' + (M[key][k.id][j] / v * 100).toFixed(1) + '%"></u>'; }).join('') + '</i><span>' + b + '</span></div>';
        }).join('') + '</div></div>'; }).join('') + LG + '<p class="ev-note">' + esc(unit) + '</p>';
    }
    var bln = '<div class="pc-ctl"><div class="ev-tabs"><button type="button" class="on" data-ptab="kwh">Penjualan (GWh)</button><button type="button" data-ptab="rp">Pendapatan (Rp miliar)</button><button type="button" data-ptab="akt">Pelanggan aktif</button></div><div class="ev-tabs pc-yrs"><button type="button" data-pyr="2025">2025</button><button type="button" class="on" data-pyr="2026">2026</button></div></div>' +
      '<div class="pc-pane" data-ppane="kwh">' + chart('kwh', 1e6, function (v) { return gnf(v, 1); }, 'GWh per bulan. Data tersedia Jan 2025–' + bA + ' 2026.') + '</div>' +
      '<div class="pc-pane" data-ppane="rp" hidden>' + chart('rp', 1e9, function (v) { return gnf(v, 1); }, 'Rp miliar per bulan (RPPTL).') + '</div>' +
      '<div class="pc-pane" data-ppane="akt" hidden>' + chart('aktif', 1, function (v) { return gnf(v); }, 'Pelanggan dengan pemakaian kWh > 0 pada bulan tersebut.') + '</div>';
    /* per kategori */
    var rows = [['Pelanggan', function (k) { return gnf(k.plg); }], ['Pasang baru / perubahan daya', function (k) { return gnf(k.pb) + ' / ' + gnf(k.pd); }],
      ['Daya (MVA)', function (k) { return gnf(k.mva, 1); }], ['BP terbayar (Rp miliar)', function (k) { return gnf(k.bp / 1e9, 1); }],
      ['kWh 2025 (GWh)', function (k) { return gnf(k.kwh25 / 1e6, 1); }], ['kWh ' + ytd + ' 2025 (GWh)', function (k) { return gnf(k.kwhYtd25 / 1e6, 1); }],
      ['kWh ' + ytd + ' 2026 (GWh)', function (k) { return '<b>' + gnf(k.kwhYtd26 / 1e6, 1) + '</b>'; }], ['Pertumbuhan kWh', function (k) { return '<span class="ok">' + gr(k.kwhYtd26, k.kwhYtd25) + '</span>'; }],
      ['Pendapatan ' + ytd + ' 2026 (Rp miliar)', function (k) { return gnf(k.rpYtd26 / 1e9, 1); }], ['Rata-rata Rp/kWh 2026', function (k) { return gnf(k.rpYtd26 / k.kwhYtd26); }],
      ['Pelanggan aktif ' + bA + ' 2025 → ' + bA + ' 2026', function (k) { return gnf(akt(k.id, n0)) + ' → ' + gnf(akt(k.id, n)); }],
      ['kWh per pelanggan aktif, ' + bA + ' 2026', function (k) { var i = M.aktif[k.id][n]; return gnf(M.kwh[k.id][n] / i) + ' <small class="mu">(' + bA + ' 2025: ' + gnf(M.kwh[k.id][n0] / M.aktif[k.id][n0]) + ')</small>'; }]];
    var KT = K.concat([T]); T.nama = 'Total'; T.id = 'T';
    var kt = '<div class="table-wrap"><table class="tbl"><thead><tr><th>Indikator</th>' + K.map(function (k) { return '<th class="num">' + esc(k.nama) + '</th>'; }).join('') + '<th class="num">Total</th></tr></thead><tbody>' +
      rows.map(function (r, i) { return '<tr><td>' + r[0] + '</td>' + KT.map(function (k) { return '<td class="num">' + (k.id === 'T' && i === 11 ? (function () { var a = akt('T', n), v = K.reduce(function (s, x) { return s + M.kwh[x.id][n]; }, 0); return gnf(v / a); })() : r[1](k)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="ev-note">Penjualan BU SPKLU per pelanggan aktif naik dari ' + gnf(M.kwh.SPKLU[n0] / M.aktif.SPKLU[n0]) + ' menjadi ' + gnf(M.kwh.SPKLU[n] / M.aktif.SPKLU[n]) + ' kWh per bulan (' + bA + ' 2025 → ' + bA + ' 2026), sehingga kenaikan tidak hanya berasal dari bertambahnya pelanggan.</p>';
    /* tahun nyala */
    var YR = ['s.d. 2024', '2025', '2026', 'Tidak tercatat'], NY = {}; H.nyala.forEach(function (x) { NY[x.kat + '|' + x.tahun] = x; });
    var ny = '<div class="table-wrap"><table class="tbl"><thead><tr><th>Tahun nyala</th>' + K.map(function (k) { return '<th class="num">' + esc(k.nama) + '</th>'; }).join('') + '<th class="num">Total</th></tr></thead><tbody>' +
      YR.map(function (y) { var tp = 0, tm = 0; return '<tr><td>' + y + '</td>' + K.map(function (k) { var x = NY[k.id + '|' + y] || { plg: 0, mva: 0 }; tp += x.plg; tm += x.mva; return '<td class="num">' + gnf(x.plg) + ' plg · ' + gnf(x.mva, 1) + ' MVA</td>'; }).join('') + '<td class="num"><b>' + gnf(tp) + ' plg · ' + gnf(tm, 1) + ' MVA</b></td></tr>'; }).join('') +
      '</tbody></table></div><p class="ev-note">Sejak juknis berlaku (29 Juli 2026): ' + gnf(T.juknisBaru) + ' pelanggan, ' + gnf(T.mvaJuknisBaru, 1) + ' MVA (BU SPKLU ' + gnf(K[0].juknisBaru) + ' plg · ' + gnf(K[0].mvaJuknisBaru, 1) + ' MVA; BU SPBKLU ' + gnf(K[1].juknisBaru) + ' plg · ' + gnf(K[1].mvaJuknisBaru, 1) + ' MVA; instalasi privat ' + gnf(K[2].juknisBaru) + ' plg · ' + gnf(K[2].mvaJuknisBaru, 1) + ' MVA). Pelanggan yang nyala sebelumnya menerima diskon dari ketentuan program versi sebelumnya.</p>';
    /* per UID */
    var ut = '<div class="table-wrap"><table class="tbl"><thead><tr><th>UID/UIW</th><th class="num">Pelanggan</th><th class="num">SPKLU / SPBKLU / Privat</th><th class="num">Daya (MVA)</th><th class="num">Pangsa MVA</th><th class="num">kWh ' + ytd + ' 2026 (GWh)</th></tr></thead><tbody>' +
      H.uid.map(function (u) { return '<tr><td>' + esc(u.nama) + '</td><td class="num">' + gnf(u.plg) + '</td><td class="num">' + gnf(u.spklu) + ' / ' + gnf(u.spbklu) + ' / ' + gnf(u.privat) + '</td><td class="num">' + gnf(u.mva, 1) + '</td><td class="num">' + gnf(u.mva / T.mva * 100, 1) + '%</td><td class="num">' + gnf(u.kwh26 / 1e6, 2) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td><b>Total</b></td><td class="num">' + gnf(T.plg) + '</td><td class="num">' + gnf(K[0].plg) + ' / ' + gnf(K[1].plg) + ' / ' + gnf(K[2].plg) + '</td><td class="num">' + gnf(T.mva, 1) + '</td><td class="num">100%</td><td class="num">' + gnf(T.kwhYtd26 / 1e6, 2) + '</td></tr></tfoot></table></div>' +
      '<p class="ev-note">' + esc(H.catatanUid) + '</p>';
    var cm = pcCommon(p, H);
    var CK = [['Pelanggan & daya', true], ['Penjualan & pendapatan bulanan', true], ['Rincian per kategori', true], ['Rincian per UID/UIW', true], ['Daya lama perubahan daya', false]];
    var SEC = [['ringkasan', 'Ringkasan capaian', 'target', k1], ['bulanan', 'Penjualan bulanan', 'bolt', bln], ['kategori', 'Per kategori pelanggan', 'list', kt],
      ['nyala', 'Pelanggan per tahun nyala', 'calendar', ny], ['uid', 'Per UID/UIW', 'layers', ut],
      ['ketentuan', 'Syarat & ketentuan', 'check', cm.sk], ['periode', 'Periode & data', 'calendar', cm.per], ['dokumen', 'Dokumen', 'file', cm.dok]];
    return pcShell(p, kat, cap, facts, SEC, CK);
  }

  /* ---------- Halaman capaian My eStove ---------- */
  function estovePage(p, C, H, kat) {
    var R = H.ringkasan, tot = R.pb + R.td;
    var cap = '<div class="evh-cap pcap-card" style="--bd:' + esc(kat.warna || '#0A72BA') + '"><span class="t">CAPAIAN PRODUK</span><div class="pc-grid">' +
      [['Pasang baru', gnf(R.pb), 'plg'], ['Tambah daya', gnf(R.td), 'plg'], ['Total PB + TD', gnf(tot), 'plg'], ['Daya', '—', 'VA']].map(function (z) {
        return '<div><small>' + z[0] + '</small><b>' + z[1] + ' <span>' + z[2] + '</span></b></div>'; }).join('') + '</div>' +
      '<div class="pc-foot">Pesanan ' + esc(H.mulaiData + '–' + H.akhirData) + ' · ' + (R.pbSelesai + R.tdSelesai) + ' selesai</div></div>';
    var facts = '<div>' + icon('trending', 18) + '<span><small>Posisi data</small>Pesanan s.d. ' + esc(H.akhirData) + '</span></div>';
    function kc(l, v, u, sub, sub2, na) { return '<div class="ev-k' + (na ? ' na' : '') + '"><small>' + esc(l) + '</small><b>' + v + ' <span>' + esc(u) + '</span></b><p class="ev-k-s">' + sub + '</p>' + (sub2 ? '<p>' + sub2 + '</p>' : '') + '</div>'; }
    var k1 = '<div class="ev-kp">' + kc('Pasang baru (PB)', gnf(R.pb), 'plg', R.pbSelesai + ' selesai · ' + (R.pb - R.pbSelesai) + ' dalam proses', 'Paket PB + kompor listrik') +
      kc('Tambah daya (TD)', gnf(R.td), 'plg', R.tdSelesai + ' selesai · ' + (R.td - R.tdSelesai) + ' dalam proses', 'Paket TD + kompor listrik') +
      kc('Total PB + TD', gnf(tot), 'plg', 'PB ' + gnf(R.pb / tot * 100, 0) + '% · TD ' + gnf(R.td / tot * 100, 0) + '%', 'Pesanan ' + esc(H.mulaiData + '–' + H.akhirData)) +
      kc('Daya tersambung', '—', 'VA', 'Data daya per pesanan belum tersedia', 'Segmen PB 3.500–7.700 VA', true) + '</div>' +
      '<p class="ev-note">' + esc(H.catatanDaya) + ' ' + esc(H.catatan) + '</p>';
    function tb(head, rows, foot) {
      return '<div class="table-wrap"><table class="tbl"><thead><tr><th>' + head + '</th><th class="num">PB (plg)</th><th class="num">TD (plg)</th><th class="num">Total</th><th class="num">Daya (VA)</th></tr></thead><tbody>' +
        rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="num">' + gnf(r[1]) + '</td><td class="num">' + gnf(r[2]) + '</td><td class="num"><b>' + gnf(r[1] + r[2]) + '</b></td><td class="num">—</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td><b>Total</b></td><td class="num">' + gnf(R.pb) + '</td><td class="num">' + gnf(R.td) + '</td><td class="num">' + gnf(tot) + '</td><td class="num">—</td></tr></tfoot></table></div>';
    }
    var rin = '<div class="pc-ctl"><div class="ev-tabs"><button type="button" class="on" data-ptab="s">Per status</button><button type="button" data-ptab="w">Per provinsi</button><button type="button" data-ptab="b">Per bulan</button></div></div>' +
      '<div class="pc-pane" data-ppane="s">' + tb('Status', H.status.map(function (x) { return [x.status, x.pb, x.td]; })) + '</div>' +
      '<div class="pc-pane" data-ppane="w" hidden>' + tb('Provinsi', H.provinsi.map(function (x) { return [x.nama, x.pb, x.td]; })) + '</div>' +
      '<div class="pc-pane" data-ppane="b" hidden>' + tb('Bulan pesanan', H.bulanan.map(function (x) { return [x.bulan, x.pb, x.td]; })) + '</div>' +
      '<p class="ev-note">Kolom daya akan terisi setelah data daya (VA) per pesanan tersedia.</p>';
    var cm = pcCommon(p, H);
    var CK = [['Jumlah PB/TD', true], ['Status penyelesaian', true], ['Sebaran wilayah', true], ['Daya tersambung (VA)', false], ['Syarat & ketentuan', !!(p.persyaratan && p.persyaratan.length)]];
    var SEC = [['ringkasan', 'Ringkasan capaian', 'target', k1], ['rincian', 'Rincian PB/TD', 'list', rin],
      ['ketentuan', 'Syarat & ketentuan', 'check', cm.sk], ['periode', 'Periode & data', 'calendar', cm.per], ['dokumen', 'Dokumen', 'file', cm.dok]];
    return pcShell(p, kat, cap, facts, SEC, CK);
  }

  /* ---------- Halaman capaian REC ---------- */
  function recPage(p, C, H, kat) {
    var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'], R = H.ringkasan2026, L = H.sejakLuncur, K = H.kumulatif;
    var cap = '<div class="evh-cap pcap-card" style="--bd:' + esc(kat.warna || '#0A72BA') + '"><span class="t">CAPAIAN PRODUK 2026</span><div class="pc-grid">' +
      [['REC terjual', gnf(R.rec / 1e6, 2), 'TWh'], ['Nilai penjualan', 'Rp' + gnf(R.rp / 1e9, 1), 'miliar'], ['Pelanggan pembeli', gnf(R.pelanggan), 'plg'], ['Harga rata-rata', 'Rp' + gnf(R.harga), '/REC']].map(function (z) {
        return '<div><small>' + z[0] + '</small><b>' + z[1] + ' <span>' + z[2] + '</span></b></div>'; }).join('') + '</div>' +
      '<div class="pc-foot">Sejak 2021: ' + gnf(L.twh, 2) + ' TWh · Rp' + gnf(L.rp, 1) + ' miliar (' + esc(L.posisi) + ')</div></div>';
    var facts = '<div>' + icon('trending', 18) + '<span><small>Posisi data</small>2026 s.d. Oktober</span></div>';
    var y25 = K.y2025, y26 = K.y2026, n = y26.mwh.length - 1, yoyV = (y26.mwh[n] / y25.mwh[n] - 1) * 100, yoyR = (y26.rp[n] / y25.rp[n] - 1) * 100;
    function kc(l, v, u, sub, sub2) { return '<div class="ev-k"><small>' + esc(l) + '</small><b>' + v + ' <span>' + esc(u) + '</span></b><p class="ev-k-s">' + sub + '</p>' + (sub2 ? '<p>' + sub2 + '</p>' : '') + '</div>'; }
    var k1 = '<div class="ev-kp">' + kc('REC terjual 2026', gnf(R.rec), 'REC', '≈' + gnf(R.rec / 1e6, 2) + ' TWh energi terbarukan (1 REC = 1 MWh)', 'Jan–Okt 2026') +
      kc('Nilai penjualan 2026', 'Rp' + gnf(R.rp / 1e9, 1), 'miliar', 'Harga rata-rata Rp' + gnf(R.harga) + '/REC', 'Jan–Okt 2026') +
      kc('Pelanggan pembeli', gnf(R.pelanggan), 'plg', 'Rata-rata ' + gnf(R.rec / R.pelanggan) + ' REC per pelanggan', 'Pelanggan unik s.d. Okt 2026') +
      kc('Kumulatif sejak 2021', gnf(L.twh, 2), 'TWh', 'Senilai Rp' + gnf(L.rp, 2) + ' miliar', esc(L.posisi)) + '</div>';
    k1 += '<div class="ev-kes k-n"><b>KESIMPULAN</b><span><strong>Volume REC s.d. September 2026 ' + (yoyV >= 0 ? 'naik ' : 'turun ') + gnf(Math.abs(yoyV), 1) + '%</strong> dibanding periode yang sama 2025, tetapi nilai penjualan ' + (yoyR >= 0 ? 'naik ' : 'turun ') + gnf(Math.abs(yoyR), 1) + '% karena harga rata-rata per REC lebih rendah.</span></div>';
    /* bulanan 2026 */
    var ser = {}; H.bulanan2026.forEach(function (b) { ser[b.thbl] = b; });
    function vc(key, fn, fmt) { var mx = Math.max.apply(null, H.bulanan2026.map(function (b) { return fn(b[key]); }));
      return '<div class="ev-vb">' + BLN.map(function (b, i) { var o = ser[202601 + i], v = o ? fn(o[key]) : null;
        return '<div' + (v == null ? ' class="nil"' : '') + '>' + (v != null ? '<em>' + fmt(v) + '</em><i style="height:' + (v / mx * 100).toFixed(1) + '%"></i>' : '<i></i>') + '<span>' + b + '</span></div>'; }).join('') + '</div>'; }
    var kt = '<div class="table-wrap"><table class="tbl"><thead><tr><th>Bulan</th><th class="num">2024 (TWh)</th><th class="num">2025 (TWh)</th><th class="num">2026 (TWh)</th><th class="num">2026 vs 2025</th><th class="num">2025 (Rp M)</th><th class="num">2026 (Rp M)</th><th class="num">2026 vs 2025</th></tr></thead><tbody>' +
      BLN.map(function (b, i) { var a = K.y2024.mwh[i], c = y25.mwh[i], d = y26.mwh[i], rc = y25.rp[i], rd = y26.rp[i];
        var g = function (x, y) { if (x == null || y == null) return '—'; var v = (x / y - 1) * 100; return '<span class="' + (v >= 0 ? 'ok' : 'lo') + '">' + (v >= 0 ? '+' : '') + gnf(v, 1) + '%</span>'; };
        return '<tr><td>' + b + '</td><td class="num">' + gnf(a, 2) + '</td><td class="num">' + gnf(c, 2) + '</td><td class="num">' + (d != null ? gnf(d, 2) : '—') + '</td><td class="num">' + g(d, c) + '</td><td class="num">' + gnf(rc, 1) + '</td><td class="num">' + (rd != null ? gnf(rd, 1) : '—') + '</td><td class="num">' + g(rd, rc) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var bln = '<div class="ev-bs"><div><small>REC terjual Jan–Okt 2026</small><b>' + gnf(R.rec / 1e3, 0) + ' <span>GWh</span></b></div><div><small>Rata-rata per bulan</small><b>' + gnf(R.rec / 10 / 1e3, 0) + ' <span>GWh</span></b></div><div><small>Nilai Jan–Okt 2026</small><b>Rp' + gnf(R.rp / 1e9, 1) + ' <span>miliar</span></b></div></div>' +
      '<div class="pc-ctl"><div class="ev-tabs"><button type="button" class="on" data-ptab="v">Volume (GWh)</button><button type="button" data-ptab="r">Nilai (Rp miliar)</button><button type="button" data-ptab="k">Kumulatif vs tahun lalu</button></div></div>' +
      '<div class="pc-pane" data-ppane="v">' + vc('mwh', function (v) { return v / 1e3; }, function (v) { return gnf(v, 0); }) + '<div class="ev-lg"><span class="mu">GWh (ribu REC) per bulan 2026</span></div></div>' +
      '<div class="pc-pane" data-ppane="r" hidden>' + vc('rp', function (v) { return v; }, function (v) { return gnf(v, 1); }) + '<div class="ev-lg"><span class="mu">Rp miliar per bulan 2026</span></div></div>' +
      '<div class="pc-pane" data-ppane="k" hidden>' + kt + '</div><p class="ev-note">' + esc(H.catatanBulanan) + '</p>';
    /* tahunan */
    var T = H.tahunan, mx = Math.max.apply(null, T.map(function (t) { return t.mwh; }));
    var thn = '<div class="ev-vb pc-yr6">' + T.map(function (t) { return '<div><em>' + gnf(t.mwh / 1e6, 2) + '</em><i style="height:' + (t.mwh / mx * 100).toFixed(1) + '%"></i><span>' + t.tahun + (t.ytd ? '*' : '') + '</span></div>'; }).join('') + '</div><div class="ev-lg"><span class="mu">TWh per tahun · *2026 s.d. Oktober</span></div>' +
      '<div class="table-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Tahun</th><th class="num">REC terjual (MWh)</th><th class="num">Pertumbuhan</th><th class="num">Nilai (Rp miliar)</th><th class="num">Harga rata-rata (Rp/REC)</th></tr></thead><tbody>' +
      T.map(function (t, i) { var pv = T[i - 1], g = pv && !t.ytd ? (t.mwh / pv.mwh - 1) * 100 : null;
        return '<tr><td>' + t.tahun + (t.ytd ? ' (' + esc(t.ytd) + ')' : '') + '</td><td class="num">' + gnf(t.mwh) + '</td><td class="num">' + (g != null ? '+' + gnf(g, 0) + '%' : '—') + '</td><td class="num">' + gnf(t.rp, 2) + '</td><td class="num">' + gnf(t.rp * 1e9 / t.mwh) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td><b>Total</b></td><td class="num">' + gnf(T.reduce(function (a, t) { return a + t.mwh; }, 0)) + '</td><td></td><td class="num">' + gnf(T.reduce(function (a, t) { return a + t.rp; }, 0), 2) + '</td><td></td></tr></tfoot></table></div>' +
      '<p class="ev-note">Total tabel memakai 2026 s.d. Oktober; paparan mencatat kumulatif ' + gnf(L.twh, 2) + ' TWh (Rp' + gnf(L.rp, 2) + ' miliar) ' + esc(L.posisi) + '.</p>';
    var cm = pcCommon(p, H);
    var CK = [['Volume & nilai penjualan', true], ['Penjualan bulanan', true], ['Tren tahunan', true], ['Pelanggan pembeli', true], ['Syarat & ketentuan', !!(p.persyaratan && p.persyaratan.length)]];
    var SEC = [['ringkasan', 'Ringkasan capaian', 'target', k1], ['bulanan', 'Penjualan bulanan 2026', 'bolt', bln], ['tahunan', 'Penjualan per tahun 2021–2026', 'trending', thn],
      ['ketentuan', 'Syarat & ketentuan', 'check', cm.sk], ['periode', 'Periode & data', 'calendar', cm.per], ['dokumen', 'Dokumen', 'file', cm.dok]];
    return pcShell(p, kat, cap, facts, SEC, CK);
  }

  /* ---------- Halaman capaian LMUM ---------- */
  function lmumPage(p, C, H, kat) {
    var R = H.ringkasan, BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    var kw = (R.kwhPB + R.kwhTD) / 1e6, rp = (R.rpPB + R.rpTD) / 1e9, pct = function (a, b) { return gnf(a / b * 100, 0) + '%'; };
    var cap = '<div class="evh-cap pcap-card" style="--bd:' + esc(kat.warna || '#0A72BA') + '"><span class="t">CAPAIAN PRODUK</span><div class="pc-grid">' +
      [['Pelanggan', gnf(R.pelanggan), 'plg'], ['Penjualan', gnf(kw, 2), 'GWh'], ['Pendapatan', 'Rp' + gnf(rp, 2), 'miliar'], ['Daya', gnf(R.mva, 2), 'MVA']].map(function (z) {
        return '<div><small>' + z[0] + '</small><b>' + z[1] + ' <span>' + z[2] + '</span></b></div>'; }).join('') + '</div>' +
      '<div class="pc-foot">Pasang baru ' + R.pasangBaru + ' · tambah daya ' + R.tambahDaya + ' · ' + R.uid + ' UID/UIW · data ' + esc(H.mulaiData + '–' + H.akhirData) + '</div></div>';
    var facts = '<div>' + icon('trending', 18) + '<span><small>Posisi data</small>Pemakaian s.d. ' + esc(H.akhirData) + '</span></div>';
    function kc(l, v, u, sub, sub2) { return '<div class="ev-k"><small>' + esc(l) + '</small><b>' + v + ' <span>' + esc(u) + '</span></b><p class="ev-k-s">' + sub + '</p>' + (sub2 ? '<p>' + sub2 + '</p>' : '') + '</div>'; }
    var k1 = '<div class="ev-kp">' +
      kc('Pelanggan', gnf(R.pelanggan), 'plg', 'Pasang baru ' + R.pasangBaru + ' · tambah daya ' + R.tambahDaya, R.belumPeremajaan + ' lainnya belum peremajaan') +
      kc('Penjualan tenaga listrik', gnf(kw, 2), 'GWh', 'PB ' + gnf(R.kwhPB / 1e6, 2) + ' GWh · tambahan TD ' + gnf(R.kwhTD / 1e6, 2) + ' GWh', 'Pemakaian ' + esc(H.mulaiData + '–' + H.akhirData)) +
      kc('Pendapatan', 'Rp' + gnf(rp, 2), 'miliar', 'PB Rp' + gnf(R.rpPB / 1e9, 2) + ' M · TD Rp' + gnf(R.rpTD / 1e9, 2) + ' M', 'Rekening riil') +
      kc('Daya tersambung', gnf(R.mva, 2), 'MVA', 'PB ' + gnf(R.mvaPB, 2) + ' MVA · tambahan TD ' + gnf(R.mvaTD, 2) + ' MVA', 'BP Rp' + gnf(R.bp / 1e9, 2) + ' M diangsur oleh ' + R.angsur + ' pelanggan') + '</div>';
    var lastB = H.bulanan[H.bulanan.length - 1];
    k1 += '<div class="ev-kes k-n"><b>KESIMPULAN</b><span><strong>' + gnf(R.pelanggan) + ' pelanggan memakai skema angsuran BP</strong> dengan BP Rp' + gnf(R.bp / 1e9, 2) + ' miliar. Penjualan ' + BLN[lastB.thbl % 100 - 1] + ' ' + Math.floor(lastB.thbl / 100) + ' mencapai ' + gnf((lastB.kwhPB + lastB.kwhTD) / 1e3, 0) + ' MWh per bulan dan terus naik seiring bertambahnya pelanggan.</span></div>';
    /* bulanan */
    var serK = {}, serR = {}, serA = {}, serPB = {}, serTD = {};
    H.bulanan.forEach(function (b) { serK[b.thbl] = (b.kwhPB + b.kwhTD) / 1e3; serR[b.thbl] = (b.rpPB + b.rpTD) / 1e6; serPB[b.thbl] = b.kwhPB / 1e3; serTD[b.thbl] = b.kwhTD / 1e3; });
    H.akuisisi.forEach(function (a) { serA[a.thbl] = a.pasangBaru + a.tambahDaya; });
    var years = [2025, 2026];
    function vc(ser, fmt, stack) {
      var mx = Math.max.apply(null, Object.keys(ser).map(function (k) { return ser[k]; }).concat([1]));
      return years.map(function (y) { return '<div class="ev-vb pc-y" data-yr="' + y + '"' + (y === 2026 ? '' : ' hidden') + '>' + BLN.map(function (b, i) { var t = y * 100 + i + 1, v = ser[t];
        var bar = v == null ? '<i></i>' : stack ? '<i class="pc-st" style="height:' + (v / mx * 100).toFixed(1) + '%"><u style="height:' + (serTD[t] / v * 100).toFixed(1) + '%"></u></i>' : '<i style="height:' + (v / mx * 100).toFixed(1) + '%"></i>';
        return '<div' + (v == null ? ' class="nil"' : '') + '>' + (v != null ? '<em>' + fmt(v) + '</em>' : '') + bar + '<span>' + b + '</span></div>'; }).join('') + '</div>'; }).join('');
    }
    var bln = '<div class="ev-bs"><div><small>Penjualan ' + esc(H.mulaiData + '–' + H.akhirData) + '</small><b>' + gnf(kw * 1000, 0) + ' <span>MWh</span></b></div><div><small>Pendapatan</small><b>Rp' + gnf(rp, 2) + ' <span>miliar</span></b></div><div><small>Penjualan ' + BLN[lastB.thbl % 100 - 1] + '</small><b>' + gnf((lastB.kwhPB + lastB.kwhTD) / 1e3, 0) + ' <span>MWh/bulan</span></b></div></div>' +
      '<div class="pc-ctl"><div class="ev-tabs"><button type="button" class="on" data-ptab="kwh">kWh terjual</button><button type="button" data-ptab="rp">Pendapatan</button><button type="button" data-ptab="plg">Pelanggan baru</button></div><div class="ev-tabs pc-yrs"><button type="button" data-pyr="2025">2025</button><button type="button" class="on" data-pyr="2026">2026</button></div></div>' +
      '<div class="pc-pane" data-ppane="kwh">' + vc(serK, function (v) { return gnf(v, 0); }, true) + '<div class="ev-lg"><span><i class="b"></i>Pasang baru</span><span><i class="pc-td"></i>Tambahan dari tambah daya</span><span class="mu">MWh per bulan</span></div></div>' +
      '<div class="pc-pane" data-ppane="rp" hidden>' + vc(serR, function (v) { return gnf(v, 0); }) + '<div class="ev-lg"><span class="mu">Rp juta per bulan</span></div></div>' +
      '<div class="pc-pane" data-ppane="plg" hidden>' + vc(serA, function (v) { return gnf(v); }) + '<div class="ev-lg"><span class="mu">Pelanggan baru per bulan peremajaan (PB + TD)</span></div></div>' +
      '<p class="ev-note">' + esc(H.metode) + '</p>';
    /* per UID */
    var U = H.uid, tk = R.kwhPB + R.kwhTD, mk = U[0] ? U[0].kwhPB + U[0].kwhTD : 1;
    var rin = '<div class="table-wrap"><table class="tbl"><thead><tr><th>UID/UIW</th><th class="num">Pelanggan</th><th class="num">PB / TD</th><th class="num">MVA</th><th class="num">kWh PB</th><th class="num">kWh tambahan TD</th><th>Kontribusi kWh</th><th class="num">Pendapatan (Rp juta)</th></tr></thead><tbody>' +
      U.map(function (u) { var k = u.kwhPB + u.kwhTD; return '<tr><td>' + esc(u.unit) + '</td><td class="num">' + u.pelanggan + '</td><td class="num">' + u.pasangBaru + ' / ' + u.tambahDaya + '</td><td class="num">' + gnf(u.mva, 2) + '</td><td class="num">' + gnf(u.kwhPB) + '</td><td class="num">' + gnf(u.kwhTD) + '</td><td><span class="ev-sh" style="width:' + (k / mk * 110).toFixed(0) + 'px"></span>' + gnf(k / tk * 100, 1) + '%</td><td class="num">' + gnf(u.rp / 1e6) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td><b>Total</b></td><td class="num">' + R.pelanggan + '</td><td class="num">' + R.pasangBaru + ' / ' + R.tambahDaya + '</td><td class="num">' + gnf(R.mva, 2) + '</td><td class="num">' + gnf(R.kwhPB) + '</td><td class="num">' + gnf(R.kwhTD) + '</td><td>100%</td><td class="num">' + gnf((R.rpPB + R.rpTD) / 1e6) + '</td></tr></tfoot></table></div>';
    /* segmen */
    function mini(title, head, rows, foot) { return '<div class="pc-mini"><h4 class="sub-h">' + esc(title) + '</h4><table class="tbl"><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>' + (foot ? '<tfoot><tr>' + foot.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr></tfoot>' : '') + '</table></div>'; }
    var seg = '<div class="pc-segs">' +
      mini('Per jenis transaksi', ['Jenis', 'Pelanggan', 'MVA', 'GWh', 'Rp M'], [['Pasang baru', R.pasangBaru, gnf(R.mvaPB, 2), gnf(R.kwhPB / 1e6, 2), gnf(R.rpPB / 1e9, 2)], ['Tambah daya', R.tambahDaya, gnf(R.mvaTD, 2), gnf(R.kwhTD / 1e6, 2), gnf(R.rpTD / 1e9, 2)]], ['Total', R.pelanggan, gnf(R.mva, 2), gnf(kw, 2), gnf(rp, 2)]) +
      mini('Per golongan tarif/daya', ['Kelompok', 'Pelanggan', '%'], H.tarif.map(function (t) { return [esc(t.kelompok), t.pelanggan, pct(t.pelanggan, R.pelanggan)]; })) +
      mini('Kanal permohonan', ['Kanal', 'Pelanggan', '%'], [['Loket PLN', R.loket, pct(R.loket, R.pelanggan)], ['AP2T (PLN Mobile/web)', R.ap2t, pct(R.ap2t, R.pelanggan)]]) +
      mini('Pembayaran & peremajaan', ['Indikator', 'Nilai', ''], [['BP diangsur', 'Rp' + gnf(R.bp / 1e9, 2) + ' M', R.angsur + ' plg'], ['UJL', 'Rp' + gnf(R.ujl / 1e9, 2) + ' M', ''], ['Belum peremajaan', R.belumPeremajaan + ' plg', 'PB ' + R.belumPB + ' · TD ' + R.belumTD]]) + '</div>';
    var cm = pcCommon(p, H);
    var CK = [['Pelanggan & GWh', true], ['MVA & pendapatan', true], ['Penjualan bulanan', true], ['Rincian per unit', true], ['Syarat & ketentuan', !!(p.persyaratan && p.persyaratan.length)]];
    var SEC = [['ringkasan', 'Ringkasan capaian', 'target', k1], ['bulanan', 'Penjualan & pelanggan bulanan', 'bolt', bln], ['rincian', 'Rincian per UID/UIW', 'layers', rin],
      ['segmen', 'Jenis transaksi & segmen', 'users', seg], ['ketentuan', 'Syarat & ketentuan', 'check', cm.sk], ['periode', 'Periode & data', 'calendar', cm.per], ['dokumen', 'Dokumen', 'file', cm.dok]];
    return pcShell(p, kat, cap, facts, SEC, CK);
  }

  /* ---------- Halaman capaian Dedicated Source (DS) ---------- */
  function pcShell(p, kat, capHtml, factsHtml, SEC, CK) {
    var j = p.juknis || {}, st = p._st || {};
    var ckN = CK.filter(function (c) { return c[1]; }).length, ckP = Math.round(ckN / CK.length * 100);
    return '<section class="detail-hero evh" style="--kc:' + esc(kat.warna || '#0A72BA') + '"><div class="wrap"><nav class="crumb"><a href="#/">Beranda</a><span>/</span><a href="#/?to=sorotan">Sorotan capaian</a><span>/</span>' + esc(p.nama) + '</nav>' +
      '<div class="dh-grid"><div class="dh-text"><a class="back" href="#/?to=sorotan">' + icon('left', 16) + 'Kembali ke dashboard</a>' +
      '<div class="dh-badges">' + B.ui.badge(st) + '<span class="kat-tag">' + esc(kat.nama || '') + ' · Capaian produk</span></div>' +
      '<h1>' + esc(p.nama) + '</h1><p class="lead">' + esc(p.ringkasan || '') + '</p>' +
      '<div class="dh-facts"><div>' + icon('calendar', 18) + '<span><small>Masa berlaku</small>' + esc(B.fmtPeriod(p.periode)) + '</span></div>' + factsHtml + '</div>' +
      '<div class="dh-actions"><a class="btn btn-accent" href="#/produk/' + encodeURIComponent(p.id) + '">' + icon('book', 16) + 'Lihat detail produk</a>' +
        (B.filled(j.url) ? '<button class="btn btn-ghost" data-act="preview" data-url="' + esc(j.url) + '" data-title="' + esc('Juknis ' + p.nama) + '" data-meta="' + esc(j.nomor || '') + '">' + icon('eye', 16) + 'Pratinjau Juknis</button>' : '') + '</div>' +
      '</div><div class="dh-media">' + capHtml + '</div></div></div></section>' +
      '<section class="wrap detail-body evd"><aside class="dnav"><div class="dnav-in"><small>Isi halaman</small>' +
      SEC.map(function (z, i) { return '<a href="#s-' + z[0] + '" data-scroll="s-' + z[0] + '"><span>' + (i + 1) + '</span>' + esc(z[1]) + '</a>'; }).join('') +
      '<div class="compl"><small>Kelengkapan data</small><div class="progress sm"><i style="width:' + ckP + '%"></i></div><b>' + ckP + '%</b><em>' + ckN + ' dari ' + CK.length + ' data tersedia</em>' +
      '<ul class="ev-ck">' + CK.map(function (c) { return '<li class="' + (c[1] ? 'y' : 'n') + '">' + (c[1] ? '✓ ' : '✗ ') + esc(c[0]) + '</li>'; }).join('') + '</ul></div></div></aside>' +
      '<div class="dcontent">' + SEC.map(function (z, i) { return sec(z[0], i + 1, z[1], z[2], z[3]); }).join('') + '</div></section>';
  }
  function pcCommon(p, H) {
    var j = p.juknis || {}, st = p._st || {};
    return {
      sk: (p.persyaratan && p.persyaratan.length ? '<ol class="ev-sk">' + p.persyaratan.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' : '') +
        '<p class="ev-note">Diringkas dari Juknis ' + esc(j.nomor || '') + '. Ketentuan yang mengikat adalah dokumen juknis asli.</p><a class="ev-more" href="#/produk/' + encodeURIComponent(p.id) + '">Lihat seluruh ketentuan, segmen, dan mekanisme ›</a>',
      per: '<div class="ev-pgrid"><div><small>Mulai</small><b>' + esc(B.fmtDate(p.periode.mulai)) + '</b></div><div><small>Berakhir</small><b>' + esc(p.periode.berakhir ? B.fmtDate(p.periode.berakhir) : 'Tidak ditentukan') + '</b></div>' +
        '<div><small>Data realisasi</small><b>' + esc(H.mulaiData + '–' + H.akhirData) + '</b></div><div><small>Status</small><b>' + esc((B.STATUS[st.key] || {}).label || '') + '</b></div></div><p class="ev-note">Sumber: ' + esc(H.sumber) + '.</p>',
      dok: '<div class="ev-lns"><a class="ev-ln" href="#/produk/' + encodeURIComponent(p.id) + '"><b>Detail produk ' + esc(p.nama) + ' ›</b><span>Halaman katalog: ketentuan, segmen, mekanisme</span></a>' +
        (B.filled(j.url) ? '<a class="ev-ln" href="' + esc(j.url) + '" target="_blank" rel="noopener"><b>Juknis ' + esc(j.nomor || '') + ' ↗</b><span>' + esc(j.judul || '') + ' (PDF)</span></a>' : '') + '</div>'
    };
  }
  function dsPage(p, C, H, kat) {
    var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'], hg = H.harga;
    var PL = H.pelanggan, ths = Object.keys(PL[0].mwh).map(Number).sort();
    var tot = {}; ths.forEach(function (t) { tot[t] = PL.reduce(function (a, x) { return a + (x.mwh[t] || 0); }, 0); });
    var pro = {}; Object.keys(H.proyeksi || {}).forEach(function (t) { var o = H.proyeksi[t]; pro[t] = Object.keys(o).reduce(function (a, k) { return a + o[k]; }, 0); });
    var sumY = function (y) { return ths.filter(function (t) { return Math.floor(t / 100) === y; }).reduce(function (a, t) { return a + tot[t]; }, 0); };
    var T = ths.reduce(function (a, t) { return a + tot[t]; }, 0), last = tot[ths[ths.length - 1]], kontrak = PL.reduce(function (a, x) { return a + x.kontrakBulanan; }, 0);
    var y25 = sumY(2025), y26 = sumY(2026), p26 = Object.keys(pro).reduce(function (a, t) { return a + pro[t]; }, 0);
    var rp = function (mwh) { return mwh * hg; };
    var pk = Object.keys(pro).sort(), pLbl = pk.length ? BLN[+pk[0].slice(4) - 1] + (pk.length > 1 ? '–' + BLN[+pk[pk.length - 1].slice(4) - 1] : '') + ' ' + pk[0].slice(0, 4) : '';
    var cap = '<div class="evh-cap pcap-card" style="--bd:' + esc(kat.warna || '#0A72BA') + '"><span class="t">CAPAIAN PRODUK</span><div class="pc-grid">' +
      [['Block sale kumulatif', gnf(T), 'MWh'], ['Nilai penjualan', 'Rp' + gnf(rp(T) / 1e9, 2), 'miliar'], ['Pelanggan', gnf(PL.length), 'pelanggan'], ['Volume berjalan', gnf(last), 'MWh/bulan']].map(function (z) {
        return '<div><small>' + z[0] + '</small><b>' + z[1] + ' <span>' + z[2] + '</span></b></div>'; }).join('') + '</div>' +
      '<div class="pc-foot">Harga Rp' + gnf(hg) + '/MWh · data ' + esc(H.mulaiData + '–' + H.akhirData) + '</div></div>';
    var facts = '<div>' + icon('trending', 18) + '<span><small>Posisi data</small>s.d. ' + esc(H.akhirData) + '</span></div>';
    function kc(l, v, u, sub, sub2) { return '<div class="ev-k"><small>' + esc(l) + '</small><b>' + v + ' <span>' + esc(u) + '</span></b><p class="ev-k-s">' + sub + '</p>' + (sub2 ? '<p>' + sub2 + '</p>' : '') + '</div>'; }
    var k1 = '<div class="ev-kp">' + kc('Block sale kumulatif', gnf(T), 'MWh', '≈' + gnf(T / 1000, 1) + ' GWh energi terbarukan', '2025: ' + gnf(y25) + ' MWh · 2026: ' + gnf(y26) + ' MWh') +
      kc('Nilai penjualan', 'Rp' + gnf(rp(T) / 1e9, 2), 'miliar', '2025: Rp' + gnf(rp(y25) / 1e9, 2) + ' M · 2026: Rp' + gnf(rp(y26) / 1e9, 2) + ' M', 'Harga Rp' + gnf(hg) + '/MWh (Rp' + gnf(hg / 1000) + '/kWh)') +
      kc('Pelanggan', gnf(PL.length), 'pelanggan', PL.map(function (x) { return esc(x.nama); }).join(' · '), 'Seluruh volume dari ' + PL.length + ' pelanggan') +
      kc('Volume berjalan', gnf(last), 'MWh/bulan', 'Setara ' + gnf(kontrak * 12) + ' MWh per tahun', 'Proyeksi 2026 penuh: ' + gnf(y26 + p26) + ' MWh (Rp' + gnf(rp(y26 + p26) / 1e9, 2) + ' M)') + '</div>';
    k1 += '<div class="ev-kes k-n"><b>KESIMPULAN</b><span><strong>' + gnf(T) + ' MWh terjual senilai Rp' + gnf(rp(T) / 1e9, 2) + ' miliar</strong> sejak ' + esc(H.mulaiData) + ' dari ' + PL.length + ' pelanggan. Setelah pembelian awal, volume stabil ' + gnf(last) + ' MWh per bulan.</span></div>';
    function vc(y, fn, fmt, unit) {
      var vals = ths.map(function (t) { return fn(tot[t]); }).concat(Object.keys(pro).map(function (t) { return fn(pro[t]); })), mx = Math.max.apply(null, vals.concat([1]));
      return '<div class="ev-vb pc-y" data-yr="' + y + '"' + (y === 2026 ? '' : ' hidden') + '>' + BLN.map(function (b, i) { var t = y * 100 + i + 1, v = tot[t] != null ? fn(tot[t]) : (pro[t] != null ? fn(pro[t]) : null), isP = tot[t] == null && pro[t] != null;
        return '<div' + (v == null ? ' class="nil"' : isP ? ' class="pro"' : '') + '>' + (v != null ? '<em>' + fmt(v) + '</em><i style="height:' + (v / mx * 100).toFixed(1) + '%"></i>' : '<i></i>') + '<span>' + b + '</span></div>'; }).join('') + '</div>';
    }
    var pane = function (key, fn, fmt, unit) { return '<div class="pc-pane" data-ppane="' + key + '"' + (key === 'mwh' ? '' : ' hidden') + '>' + vc(2025, fn, fmt) + vc(2026, fn, fmt) + '<div class="ev-lg"><span><i class="b"></i>Realisasi</span><span><i class="pro"></i>Proyeksi (volume berjalan)</span><span class="mu">' + esc(unit) + '</span></div></div>'; };
    var bln = '<div class="ev-bs"><div><small>Terjual 2025</small><b>' + gnf(y25) + ' <span>MWh</span></b></div><div><small>Terjual 2026 s.d. ' + esc(H.akhirData.split(' ')[0]) + '</small><b>' + gnf(y26) + ' <span>MWh</span></b></div>' + (p26 ? '<div><small>Proyeksi ' + pLbl + '</small><b>' + gnf(p26) + ' <span>MWh</span></b></div>' : '') + '</div>' +
      '<div class="pc-ctl"><div class="ev-tabs"><button type="button" class="on" data-ptab="mwh">Volume (MWh)</button><button type="button" data-ptab="rp">Nilai (Rp juta)</button></div><div class="ev-tabs pc-yrs"><button type="button" data-pyr="2025">2025</button><button type="button" class="on" data-pyr="2026">2026</button></div></div>' +
      pane('mwh', function (v) { return v; }, function (v) { return gnf(v); }, 'MWh per bulan') + pane('rp', function (v) { return rp(v) / 1e6; }, function (v) { return gnf(v, 0); }, 'Rp juta per bulan') +
      '<p class="ev-note">' + esc(H.metode) + '</p>';
    var rin = '<div class="table-wrap"><table class="tbl"><thead><tr><th>Pelanggan</th><th class="num">2025 (MWh)</th><th class="num">2026 s.d. ' + esc(H.akhirData.split(' ')[0]) + ' (MWh)</th><th class="num">Kumulatif (MWh)</th><th>Porsi</th><th class="num">Nilai (Rp juta)</th><th class="num">Pembelian awal</th><th class="num">Volume berjalan</th></tr></thead><tbody>' +
      PL.map(function (x) { var a = 0, b = 0; ths.forEach(function (t) { if (Math.floor(t / 100) === 2025) a += x.mwh[t] || 0; else b += x.mwh[t] || 0; }); var k = a + b;
        return '<tr><td>' + esc(x.nama) + '</td><td class="num">' + gnf(a) + '</td><td class="num">' + gnf(b) + '</td><td class="num">' + gnf(k) + '</td><td><span class="ev-sh" style="width:' + (k / T * 110).toFixed(0) + 'px"></span>' + gnf(k / T * 100, 1) + '%</td><td class="num">' + gnf(rp(k) / 1e6) + '</td><td class="num">' + gnf(x.mwh[ths[0]]) + ' MWh</td><td class="num">' + gnf(x.kontrakBulanan) + ' MWh/bln</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td><b>Total</b></td><td class="num">' + gnf(y25) + '</td><td class="num">' + gnf(y26) + '</td><td class="num">' + gnf(T) + '</td><td>100%</td><td class="num">' + gnf(rp(T) / 1e6) + '</td><td class="num">' + gnf(tot[ths[0]]) + ' MWh</td><td class="num">' + gnf(kontrak) + ' MWh/bln</td></tr></tfoot></table></div>' +
      '<p class="ev-note">Pelanggan B menurunkan volume bulanan dari 1.125 MWh (Okt–Nov 2025) ke 750 MWh (Des 2025) lalu 375 MWh sejak Jan 2026.</p>';
    var cm = pcCommon(p, H);
    var CK = [['Volume & nilai penjualan', true], ['Penjualan bulanan', true], ['Rincian per pelanggan', true], ['Syarat & ketentuan', !!(p.persyaratan && p.persyaratan.length)]];
    var SEC = [['ringkasan', 'Ringkasan capaian', 'target', k1], ['bulanan', 'Penjualan bulanan', 'bolt', bln], ['rincian', 'Rincian per pelanggan', 'users', rin],
      ['ketentuan', 'Syarat & ketentuan', 'check', cm.sk], ['periode', 'Periode & data', 'calendar', cm.per], ['dokumen', 'Dokumen', 'file', cm.dok]];
    return pcShell(p, kat, cap, facts, SEC, CK);
  }

  /* ---------- Halaman capaian LSD ---------- */
  function lsdPage(p, C, H, kat) {
    var R = H.ringkasan, j = p.juknis || {}, st = p._st || {}, BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    var pct = function (a, b) { return gnf(a / b * 100, 0) + '%'; };
    var cap = '<div class="evh-cap pcap-card" style="--bd:' + esc(kat.warna || '#0A72BA') + '"><span class="t">CAPAIAN PRODUK</span><div class="pc-grid">' +
      [['Permohonan', gnf(R.permohonan), 'permohonan'], ['Tambahan daya', gnf(R.mva, 1), 'MVA'], ['kWh tercatat', gnf(R.kwhTercatat, 1), 'GWh'], ['Lanjut TD permanen', pct(R.tdPermanen, R.permohonan), 'permohonan']].map(function (z) {
        return '<div><small>' + z[0] + '</small><b>' + z[1] + ' <span>' + z[2] + '</span></b></div>'; }).join('') + '</div>' +
      '<div class="pc-foot">' + gnf(R.pelanggan) + ' pelanggan unik · ' + gnf(R.uid) + ' UID/UIW · ' + esc(H.periode) + '</div></div>';
    var hero = '<section class="detail-hero evh" style="--kc:' + esc(kat.warna || '#0A72BA') + '"><div class="wrap"><nav class="crumb"><a href="#/">Beranda</a><span>/</span><a href="#/?to=sorotan">Sorotan capaian</a><span>/</span>' + esc(p.nama) + '</nav>' +
      '<div class="dh-grid"><div class="dh-text"><a class="back" href="#/?to=sorotan">' + icon('left', 16) + 'Kembali ke dashboard</a>' +
      '<div class="dh-badges">' + B.ui.badge(st) + '<span class="kat-tag">' + esc(kat.nama || '') + ' · Capaian produk</span></div>' +
      '<h1>' + esc(p.nama) + '</h1><p class="lead">' + esc(p.ringkasan || '') + '</p>' +
      '<div class="dh-facts"><div>' + icon('calendar', 18) + '<span><small>Masa berlaku</small>' + esc(B.fmtPeriod(p.periode)) + '</span></div>' +
        '<div>' + icon('trending', 18) + '<span><small>Posisi data</small>' + esc(H.periode) + '</span></div></div>' +
      '<div class="dh-actions"><a class="btn btn-accent" href="#/produk/' + encodeURIComponent(p.id) + '">' + icon('book', 16) + 'Lihat detail produk</a>' +
        (B.filled(j.url) ? '<button class="btn btn-ghost" data-act="preview" data-url="' + esc(j.url) + '" data-title="' + esc('Juknis ' + p.nama) + '" data-meta="' + esc(j.nomor || '') + '">' + icon('eye', 16) + 'Pratinjau Juknis</button>' : '') + '</div>' +
      '</div><div class="dh-media">' + cap + '</div></div></div></section>';

    /* 1 ringkasan */
    function kc(l, v, u, sub, sub2) { return '<div class="ev-k"><small>' + esc(l) + '</small><b>' + v + ' <span>' + esc(u) + '</span></b><p class="ev-k-s">' + sub + '</p>' + (sub2 ? '<p>' + sub2 + '</p>' : '') + '</div>'; }
    var k1 = '<div class="ev-kp">' +
      kc('Permohonan', gnf(R.permohonan), 'permohonan', gnf(R.pelanggan) + ' pelanggan unik di ' + gnf(R.uid) + ' UID/UIW', 'Baru ' + R.baru + ' · perpanjangan ' + R.perpanjangan + ' · batal ' + R.batal) +
      kc('Tambahan daya', gnf(R.mva, 1), 'MVA', 'Daya ' + gnf(R.dayaAwal, 1) + ' → ' + gnf(R.dayaAkhir, 1) + ' MVA', 'TT ' + gnf(R.mvaTT, 1) + ' MVA (' + pct(R.mvaTT, R.mva) + ') · TM ' + gnf(R.mvaTM, 1) + ' MVA') +
      kc('kWh tercatat', gnf(R.kwhTercatat, 1), 'GWh', gnf(R.kwhInkremental, 1) + ' GWh di atas baseline', 'Estimasi awal tambahan kWh ' + gnf(R.estimasiKwh, 1) + ' GWh') +
      kc('Lanjut TD permanen', gnf(R.tdPermanen), 'permohonan', pct(R.tdPermanen, R.permohonan) + ' dari ' + gnf(R.permohonan) + ' permohonan', 'Selesai diproses ' + R.selesai + ' · belum ' + R.belum) + '</div>';
    k1 += '<div class="ev-kes k-n"><b>KESIMPULAN</b><span><strong>' + gnf(R.permohonan) + ' permohonan menambah ' + gnf(R.mva, 1) + ' MVA</strong> dalam ' + esc(H.periode) + '; ' + pct(R.tdPermanen, R.permohonan) + ' berlanjut ke tambah daya permanen dan ' + pct(R.memenuhiEmin, R.adaRealisasi) + ' permohonan yang sudah berealisasi memenuhi energi minimum.</span></div>';

    /* 2 bulanan */
    var ser = {}; H.bulanan.forEach(function (b) { ser[b.thbl] = b; });
    function vc(key, fmt, unit) {
      var mx = Math.max.apply(null, H.bulanan.map(function (b) { return b[key]; }).concat([1]));
      return '<div class="ev-vb">' + BLN.map(function (b, i) { var o = ser[202601 + i], v = o ? o[key] : null;
        return '<div' + (v == null ? ' class="nil"' : '') + '>' + (v != null ? '<em>' + fmt(v) + '</em><i style="height:' + (v / mx * 100).toFixed(1) + '%"></i>' : '<i></i>') + '<span>' + b + '</span></div>'; }).join('') + '</div><div class="ev-lg"><span class="mu">' + esc(unit) + '</span></div>';
    }
    var top = H.bulanan.slice().sort(function (a, b) { return b.permohonan - a.permohonan; })[0];
    var bln = '<div class="ev-bs"><div><small>Total permohonan</small><b>' + gnf(R.permohonan) + ' <span>permohonan</span></b></div><div><small>Total tambahan daya</small><b>' + gnf(R.mva, 1) + ' <span>MVA</span></b></div>' +
      '<div><small>Bulan tersibuk</small><b>' + BLN[top.thbl % 100 - 1] + ' <span>' + top.permohonan + ' permohonan</span></b></div></div>' +
      '<div class="pc-ctl"><div class="ev-tabs"><button type="button" class="on" data-ptab="n">Jumlah permohonan</button><button type="button" data-ptab="mva">Tambahan daya (MVA)</button></div></div>' +
      '<div class="pc-pane" data-ppane="n">' + vc('permohonan', function (v) { return gnf(v); }, 'Permohonan per BLTH 2026') + '</div>' +
      '<div class="pc-pane" data-ppane="mva" hidden>' + vc('mva', function (v) { return gnf(v, 1); }, 'Tambahan daya (MVA) per BLTH 2026') + '</div>' +
      '<p class="ev-note">Lonjakan Januari (141,2 MVA) dan Agustus (33,9 MVA) berasal dari permohonan pelanggan TT di Banten.</p>';

    /* 3 per UID */
    var U = H.uid, mx = U[0] ? U[0].mva : 1;
    var rin = '<div class="table-wrap"><table class="tbl"><thead><tr><th>UID/UIW</th><th class="num">Permohonan</th><th class="num">TM / TT</th><th class="num">Tambahan daya (MVA)</th><th>Porsi MVA</th><th class="num">Lanjut TD permanen</th><th class="num">kWh tercatat (GWh)</th><th class="num">Memenuhi Emin</th></tr></thead><tbody>' +
      U.map(function (u) { return '<tr><td>' + esc(u.unit) + '</td><td class="num">' + u.permohonan + '</td><td class="num">' + u.tm + ' / ' + u.tt + '</td><td class="num">' + gnf(u.mva, 2) + '</td><td><span class="ev-sh" style="width:' + (u.mva / mx * 110).toFixed(0) + 'px"></span>' + gnf(u.mva / R.mva * 100, 1) + '%</td><td class="num">' + u.tdPermanen + '</td><td class="num">' + gnf(u.kwh / 1e6, 2) + '</td><td class="num">' + (u.adaRealisasi ? u.memenuhiEmin + ' / ' + u.adaRealisasi : '—') + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td><b>Total</b></td><td class="num">' + R.permohonan + '</td><td class="num">' + R.tm + ' / ' + R.tt + '</td><td class="num">' + gnf(R.mva, 2) + '</td><td>100%</td><td class="num">' + R.tdPermanen + '</td><td class="num">' + gnf(R.kwhTercatat, 2) + '</td><td class="num">' + R.memenuhiEmin + ' / ' + R.adaRealisasi + '</td></tr></tfoot></table></div>' +
      '<p class="ev-note">Memenuhi Emin = permohonan dengan rata-rata kWh bulanan ≥ energi minimum LSD, dari permohonan yang sudah memiliki realisasi kWh.</p>';

    /* 4 status, segmen, top 5 */
    function mini(title, head, rows, foot) { return '<div class="pc-mini"><h4 class="sub-h">' + esc(title) + '</h4><table class="tbl"><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>' + (foot ? '<tfoot><tr>' + foot.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr></tfoot>' : '') + '</table></div>'; }
    var seg = '<div class="pc-segs">' +
      mini('Per segmen', ['Segmen', 'Permohonan', 'MVA', 'Porsi MVA'], [['TM', R.tm, gnf(R.mvaTM, 1), pct(R.mvaTM, R.mva)], ['TT', R.tt, gnf(R.mvaTT, 1), pct(R.mvaTT, R.mva)]], ['Total', R.permohonan, gnf(R.mva, 1), '100%']) +
      mini('Jenis permohonan', ['Jenis', 'Jumlah', '%'], [['Mohon baru', R.baru, pct(R.baru, R.permohonan)], ['Perpanjangan', R.perpanjangan, pct(R.perpanjangan, R.permohonan)], ['Batal mohon', R.batal, pct(R.batal, R.permohonan)]]) +
      mini('Status & tindak lanjut', ['Indikator', 'Jumlah', '%'], [['Selesai diproses', R.selesai, pct(R.selesai, R.permohonan)], ['Lanjut TD permanen', R.tdPermanen, pct(R.tdPermanen, R.permohonan)], ['Tetap LSD (existing)', R.permohonan - R.tdPermanen, pct(R.permohonan - R.tdPermanen, R.permohonan)]]) +
      mini('Kepatuhan energi minimum (Emin)', ['Indikator', 'Jumlah', '%'], [['Sudah ada realisasi kWh', R.adaRealisasi, pct(R.adaRealisasi, R.permohonan)], ['Memenuhi Emin', R.memenuhiEmin, pct(R.memenuhiEmin, R.adaRealisasi)], ['Belum memenuhi (perlu dipantau)', R.adaRealisasi - R.memenuhiEmin, pct(R.adaRealisasi - R.memenuhiEmin, R.adaRealisasi)]]) +
      '</div><h4 class="sub-h" style="margin-top:16px">Lima tambahan daya terbesar</h4><div class="table-wrap"><table class="tbl"><thead><tr><th>Pelanggan</th><th>UID</th><th>Segmen</th><th class="num">Tambahan daya (MVA)</th><th>Keterangan</th></tr></thead><tbody>' +
      H.top.map(function (t) { return '<tr><td>' + esc(t.nama) + '</td><td>' + esc(t.uid) + '</td><td>' + esc(t.segmen) + '</td><td class="num">' + gnf(t.mva, 1) + '</td><td>' + esc(t.ket) + '</td></tr>'; }).join('') + '</tbody></table></div>';

    /* 6–8 */
    var skB = (p.persyaratan && p.persyaratan.length ? '<ol class="ev-sk">' + p.persyaratan.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' : '') +
      '<p class="ev-note">Diringkas dari Juknis ' + esc(j.nomor || '') + '. Ketentuan yang mengikat adalah dokumen juknis asli.</p><a class="ev-more" href="#/produk/' + encodeURIComponent(p.id) + '">Lihat seluruh ketentuan, segmen, dan mekanisme ›</a>';
    var perB = '<div class="ev-pgrid"><div><small>Mulai</small><b>' + esc(B.fmtDate(p.periode.mulai)) + '</b></div><div><small>Berakhir</small><b>' + esc(B.fmtDate(p.periode.berakhir)) + '</b></div>' +
      '<div><small>Data permohonan</small><b>' + esc(H.mulaiData + '–' + H.akhirData) + '</b></div><div><small>Status</small><b>' + esc((B.STATUS[st.key] || {}).label || '') + '</b></div></div><p class="ev-note">Sumber: ' + esc(H.sumber) + '.</p>';
    var dokB = '<div class="ev-lns"><a class="ev-ln" href="#/produk/' + encodeURIComponent(p.id) + '"><b>Detail produk ' + esc(p.nama) + ' ›</b><span>Halaman katalog: ketentuan, segmen, mekanisme</span></a>' +
      (B.filled(j.url) ? '<a class="ev-ln" href="' + esc(j.url) + '" target="_blank" rel="noopener"><b>Juknis ' + esc(j.nomor || '') + ' ↗</b><span>' + esc(j.judul || '') + ' (PDF)</span></a>' : '') + '</div>';

    var CK = [['Permohonan & MVA', true], ['kWh & kepatuhan Emin', true], ['Tren bulanan', true], ['Rincian per unit', true], ['Syarat & ketentuan', !!(p.persyaratan && p.persyaratan.length)]];
    var ckN = CK.filter(function (c) { return c[1]; }).length, ckP = Math.round(ckN / CK.length * 100);
    var SEC = [['ringkasan', 'Ringkasan capaian', 'target', k1], ['bulanan', 'Permohonan & tambahan daya bulanan', 'bolt', bln], ['rincian', 'Rincian per UID/UIW', 'layers', rin],
      ['segmen', 'Status, segmen & kepatuhan', 'users', seg], ['ketentuan', 'Syarat & ketentuan', 'check', skB], ['periode', 'Periode & data', 'calendar', perB], ['dokumen', 'Dokumen', 'file', dokB]];
    return hero + '<section class="wrap detail-body evd"><aside class="dnav"><div class="dnav-in"><small>Isi halaman</small>' +
      SEC.map(function (z, i) { return '<a href="#s-' + z[0] + '" data-scroll="s-' + z[0] + '"><span>' + (i + 1) + '</span>' + esc(z[1]) + '</a>'; }).join('') +
      '<div class="compl"><small>Kelengkapan data</small><div class="progress sm"><i style="width:' + ckP + '%"></i></div><b>' + ckP + '%</b><em>' + ckN + ' dari ' + CK.length + ' data tersedia</em>' +
      '<ul class="ev-ck">' + CK.map(function (c) { return '<li class="' + (c[1] ? 'y' : 'n') + '">' + (c[1] ? '✓ ' : '✗ ') + esc(c[0]) + '</li>'; }).join('') + '</ul></div></div></aside>' +
      '<div class="dcontent">' + SEC.map(function (z, i) { return sec(z[0], i + 1, z[1], z[2], z[3]); }).join('') + '</div></section>';
  }

  /* ---------- Halaman capaian produk (template Generik Event, mis. MTMN) ---------- */
  B.views.pcap = function (id) {
    var s = S(), p = s.all.filter(function (x) { return x.id === id; })[0];
    if (!p || !p.capaian || !p.capaian.halaman) return B.views.notFound();
    var C = p.capaian, H = C.halaman, kat = s.data.kategori.filter(function (k) { return k.id === p.kategoriId; })[0] || {};
    if (H.tipe === 'lsd') return lsdPage(p, C, H, kat);
    if (H.tipe === 'ds') return dsPage(p, C, H, kat);
    if (H.tipe === 'lmum') return lmumPage(p, C, H, kat);
    if (H.tipe === 'rec') return recPage(p, C, H, kat);
    if (H.tipe === 'estove') return estovePage(p, C, H, kat);
    if (H.tipe === 'bpspklu') return bpSpkluPage(p, C, H, kat);
    if (H.tipe === 'hcs') return hcsPage(p, C, H, kat);
    var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    var tp = H.tahun.reduce(function (a, t) { return a + t.pelanggan; }, 0), tk = H.tahun.reduce(function (a, t) { return a + t.kwh; }, 0),
      tr = H.tahun.reduce(function (a, t) { return a + t.rp; }, 0), tm = H.tahun.reduce(function (a, t) { return a + t.mva; }, 0);
    var bpbl = (H.kanal.filter(function (k) { return k.kanal === 'BPBL'; })[0] || {}).pelanggan || 0;
    var j = p.juknis || {}, st = p._st || {};
    /* hero */
    var cap = '<div class="evh-cap pcap-card" style="--bd:' + esc(kat.warna || '#0A72BA') + '"><span class="t">CAPAIAN PRODUK</span><div class="pc-grid">' +
      [['Pelanggan', gnf(tp), 'plg'], ['Penjualan', gnf(tk / 1e6, 1), 'GWh'], ['Pendapatan', 'Rp' + gnf(tr / 1e9, 1), 'miliar'], ['Daya', gnf(tm, 1), 'MVA']].map(function (z) {
        return '<div><small>' + z[0] + '</small><b>' + z[1] + ' <span>' + z[2] + '</span></b></div>'; }).join('') + '</div>' +
      '<div class="pc-foot">' + gnf(bpbl / tp * 100, 0) + '% pelanggan dari jalur BPBL · data ' + esc(H.mulaiData + '–' + H.akhirData) + '</div></div>';
    var hero = '<section class="detail-hero evh" style="--kc:' + esc(kat.warna || '#0A72BA') + '"><div class="wrap"><nav class="crumb"><a href="#/">Beranda</a><span>/</span><a href="#/?to=sorotan">Sorotan capaian</a><span>/</span>' + esc(p.nama) + '</nav>' +
      '<div class="dh-grid"><div class="dh-text"><a class="back" href="#/?to=sorotan">' + icon('left', 16) + 'Kembali ke dashboard</a>' +
      '<div class="dh-badges">' + B.ui.badge(st) + '<span class="kat-tag">' + esc(kat.nama || '') + ' · Capaian produk</span></div>' +
      '<h1>' + esc(p.nama) + '</h1><p class="lead">' + esc(p.ringkasan || '') + '</p>' +
      '<div class="dh-facts"><div>' + icon('calendar', 18) + '<span><small>Masa berlaku</small>' + esc(B.fmtPeriod(p.periode)) + '</span></div>' +
        '<div>' + icon('trending', 18) + '<span><small>Posisi data</small>Pelanggan s.d. ' + esc(H.posisiPelanggan) + ' · kWh s.d. ' + esc(H.akhirData) + '</span></div></div>' +
      '<div class="dh-actions"><a class="btn btn-accent" href="#/produk/' + encodeURIComponent(p.id) + '">' + icon('book', 16) + 'Lihat detail produk</a>' +
        (B.filled(j.url) ? '<button class="btn btn-ghost" data-act="preview" data-url="' + esc(j.url) + '" data-title="' + esc('Juknis ' + p.nama) + '" data-meta="' + esc(j.nomor || '') + '">' + icon('eye', 16) + 'Pratinjau Juknis</button>' : '') + '</div>' +
      '</div><div class="dh-media">' + cap + '</div></div></div></section>';

    /* 1. ringkasan */
    function kc(l, v, u, warn, sub) { return '<div class="ev-k"><small>' + esc(l) + '</small><b>' + v + ' <span>' + esc(u) + '</span></b><p class="ev-k-s">' + esc(sub) + '</p></div>'; }
    var k1 = '<div class="ev-kp">' + kc('Pelanggan pasang baru', gnf(tp), 'plg', 'Target pelanggan belum ditetapkan', H.tahun.map(function (t) { return t.tahun + ': ' + gnf(t.pelanggan); }).join(' · ')) +
      kc('Penjualan tenaga listrik', gnf(tk / 1e6, 1), 'GWh', 'Target GWh belum ditetapkan', 'Pemakaian ' + H.mulaiData + '–' + H.akhirData) +
      kc('Daya tersambung', gnf(tm, 1), 'MVA', 'Target MVA belum ditetapkan', '≈' + gnf(tm * 1e6 / tp) + ' VA per pelanggan') +
      kc('Pendapatan', 'Rp' + gnf(tr / 1e9, 1), 'miliar', 'Target Rp belum ditetapkan', 'Rekening riil · rata-rata Rp' + gnf(tr / tk) + '/kWh') + '</div>';
    var lastB = H.bulanan[H.bulanan.length - 1];
    k1 += '<div class="ev-kes k-n"><b>KESIMPULAN</b><span><strong>' + gnf(tp) + ' pelanggan tersambung</strong> sejak program berjalan, ' + gnf(bpbl / tp * 100, 0) + '% melalui jalur BPBL. Penjualan kumulatif ' + gnf(tk / 1e6, 1) + ' GWh dengan pendapatan Rp' + gnf(tr / 1e9, 1) + ' miliar; penjualan ' + esc(lastB.bulan) + ' mencapai ' + gnf(lastB.kwh / 1e6, 2) + ' GWh per bulan.</span></div>';

    /* 2. bulanan: metrik × tahun */
    var serK = {}, serP = {}, cum = 0, serKP = {};
    H.akuisisi.forEach(function (a) { serP[a.thbl] = a.pelanggan; });
    var ths = Object.keys(serP).map(Number).sort();
    H.bulanan.forEach(function (b) { serK[b.thbl] = b.kwh; });
    var allTh = ths.concat(Object.keys(serK).map(Number)).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort();
    allTh.forEach(function (th) { if (serK[th] != null && cum) serKP[th] = serK[th] / cum; cum += serP[th] || 0; });
    var years = allTh.map(function (t) { return Math.floor(t / 100); }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var curY = years[years.length - 1];
    function vchart(ser, fmt, unit) {
      var vals = Object.keys(ser).map(function (k) { return ser[k]; }), mx = Math.max.apply(null, vals.concat([1]));
      return years.map(function (y) {
        return '<div class="ev-vb pc-y" data-yr="' + y + '"' + (y === curY ? '' : ' hidden') + '>' + BLN.map(function (b, i) {
          var v = ser[y * 100 + i + 1];
          return '<div' + (v == null ? ' class="nil"' : '') + '>' + (v != null ? '<em>' + fmt(v) + '</em><i style="height:' + (v / mx * 100).toFixed(1) + '%"></i>' : '<i></i>') + '<span>' + b + '</span></div>';
        }).join('') + '</div>';
      }).join('') + '<div class="ev-lg"><span class="mu">' + esc(unit) + '</span></div>';
    }
    var sumY = function (ser, y) { var t = 0; Object.keys(ser).forEach(function (k) { if (Math.floor(k / 100) === y) t += ser[k]; }); return t; };
    var bln = '<div class="ev-bs">' + years.map(function (y) { return '<div><small>Pelanggan baru ' + y + '</small><b>' + gnf(sumY(serP, y)) + ' <span>plg</span></b></div><div><small>kWh terjual ' + y + '</small><b>' + gnf(sumY(serK, y) / 1e6, 1) + ' <span>GWh</span></b></div>'; }).join('') + '</div>' +
      '<div class="pc-ctl"><div class="ev-tabs" role="tablist"><button type="button" class="on" data-ptab="kwh">kWh terjual</button><button type="button" data-ptab="plg">Pelanggan baru</button><button type="button" data-ptab="kpb">kWh per pelanggan</button></div>' +
      '<div class="ev-tabs pc-yrs">' + years.map(function (y) { return '<button type="button" data-pyr="' + y + '"' + (y === curY ? ' class="on"' : '') + '>' + y + '</button>'; }).join('') + '</div></div>' +
      '<div class="pc-pane" data-ppane="kwh">' + vchart(serK, function (v) { return gnf(v / 1e6, 1); }, 'GWh per bulan') + '</div>' +
      '<div class="pc-pane" data-ppane="plg" hidden>' + vchart(serP, function (v) { return v >= 1000 ? gnf(v / 1000, 1) + 'rb' : gnf(v); }, 'Pelanggan baru per bulan (bulan peremajaan)') + '</div>' +
      '<div class="pc-pane" data-ppane="kpb" hidden>' + vchart(serKP, function (v) { return gnf(v); }, 'kWh per pelanggan per bulan = kWh bulan berjalan ÷ pelanggan tersambung s.d. bulan sebelumnya') + '</div>' +
      '<p class="ev-note">Sumber: ' + esc(C.sumber || '') + '. Pelanggan dicatat menurut bulan peremajaan; kWh dan pendapatan menurut bulan rekening.</p>';

    /* 3. rincian per UID */
    var U = H.uid, mk = U[0] ? U[0].kwh : 1;
    var nm = function (u) { return u.replace(/^UID |^UIW /, '').replace(/\b(\w)(\w*)/g, function (m, a, b) { return a + b.toLowerCase(); }).replace(/\bDan\b/g, 'dan').replace(/S2jb/, 'S2JB'); };
    var rin = '<div class="table-wrap"><table class="tbl"><thead><tr><th>UID/UIW</th><th class="num">Pelanggan</th><th class="num">2025 / 2026</th><th class="num">Penjualan (GWh)</th><th>Kontribusi GWh</th><th class="num">Pendapatan (Rp M)</th><th class="num">MVA</th><th class="num">kWh/plg</th></tr></thead><tbody>' +
      U.map(function (u) { return '<tr><td>' + esc(nm(u.unit)) + '</td><td class="num">' + gnf(u.pelanggan) + '</td><td class="num">' + gnf(u.p25) + ' / ' + gnf(u.p26) + '</td><td class="num">' + gnf(u.kwh / 1e6, 2) + '</td><td><span class="ev-sh" style="width:' + (u.kwh / mk * 110).toFixed(0) + 'px"></span>' + gnf(u.kwh / tk * 100, 1) + '%</td><td class="num">' + gnf(u.rp / 1e9, 2) + '</td><td class="num">' + gnf(u.va / 1e6, 2) + '</td><td class="num">' + gnf(u.kwh / u.pelanggan) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td><b>Total</b></td><td class="num">' + gnf(tp) + '</td><td class="num">' + H.tahun.map(function (t) { return gnf(t.pelanggan); }).join(' / ') + '</td><td class="num">' + gnf(tk / 1e6, 2) + '</td><td>100%</td><td class="num">' + gnf(tr / 1e9, 2) + '</td><td class="num">' + gnf(tm, 2) + '</td><td class="num">' + gnf(tk / tp) + '</td></tr></tfoot></table></div>' +
      '<p class="ev-note">kWh/plg adalah kWh kumulatif sejak penyambungan; unit dengan porsi pelanggan tahun 2026 besar wajar lebih rendah karena baru menyala.</p>';

    /* 4. kanal & segmen */
    function mini(title, head, rows, foot) { return '<div class="pc-mini"><h4 class="sub-h">' + esc(title) + '</h4><table class="tbl"><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>' + (foot ? '<tfoot><tr>' + foot.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr></tfoot>' : '') + '</table></div>'; }
    var seg = '<div class="pc-segs">' +
      mini('Per asal permohonan', ['Kanal', 'Pelanggan', '%', 'GWh', 'MVA'], H.kanal.map(function (k) { return [esc(k.kanal === 'AP2T V2.0.0' ? 'AP2T (PLN Mobile/web)' : k.kanal === 'LOKET PLN' ? 'Loket PLN' : k.kanal), gnf(k.pelanggan), gnf(k.pelanggan / tp * 100, 1) + '%', gnf(k.kwh / 1e6, 2), gnf(k.mva, 2)]; }), ['Total', gnf(tp), '100%', gnf(tk / 1e6, 2), gnf(tm, 2)]) +
      mini('Per tahun remaja', ['Tahun', 'Pelanggan', 'GWh', 'Rp M', 'kWh/plg'], H.tahun.map(function (t) { return [String(t.tahun), gnf(t.pelanggan), gnf(t.kwh / 1e6, 2), gnf(t.rp / 1e9, 1), gnf(t.kwh / t.pelanggan)]; }), ['Total', gnf(tp), gnf(tk / 1e6, 2), gnf(tr / 1e9, 1), gnf(tk / tp)]) +
      mini('Per daya', ['Daya', '2025', '2026', 'Total', '%'], Object.keys(H.daya).map(function (d) { var x = H.daya[d], t = x['2025'] + x['2026']; return [d, gnf(x['2025']), gnf(x['2026']), gnf(t), gnf(t / tp * 100, 1) + '%']; })) +
      mini('Per golongan tarif', ['Tarif', 'Pelanggan', '%'], Object.keys(H.tarif).sort(function (a, b) { return H.tarif[b] - H.tarif[a]; }).map(function (t) { return [t, gnf(H.tarif[t]), gnf(H.tarif[t] / tp * 100, 1) + '%']; })) +
      '</div>' + (H.belumPeremajaan ? '<p class="ev-note">Belum termasuk ' + gnf(H.belumPeremajaan.pelanggan) + ' pelanggan berstatus belum peremajaan (' + gnf(H.belumPeremajaan.mva, 2) + ' MVA).</p>' : '');

    /* 5–7 */
    var skB = (p.persyaratan && p.persyaratan.length ? '<ol class="ev-sk">' + p.persyaratan.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' : '') +
      '<p class="ev-note">Diringkas dari Juknis ' + esc(j.nomor || '') + '. Ketentuan yang mengikat adalah dokumen juknis asli.</p><a class="ev-more" href="#/produk/' + encodeURIComponent(p.id) + '">Lihat seluruh ketentuan, segmen, dan mekanisme ›</a>';
    var perB = '<div class="ev-pgrid"><div><small>Mulai</small><b>' + esc(B.fmtDate(p.periode.mulai)) + '</b></div><div><small>Berakhir</small><b>' + esc(B.fmtDate(p.periode.berakhir)) + '</b></div>' +
      '<div><small>Data pemakaian</small><b>' + esc(H.mulaiData + '–' + H.akhirData) + '</b></div><div><small>Status</small><b>' + esc((B.STATUS[st.key] || {}).label || '') + '</b></div></div>';
    var dokB = '<div class="ev-lns"><a class="ev-ln" href="#/produk/' + encodeURIComponent(p.id) + '"><b>Detail produk ' + esc(p.nama) + ' ›</b><span>Halaman katalog: ketentuan, segmen, mekanisme</span></a>' +
      (B.filled(j.url) ? '<a class="ev-ln" href="' + esc(j.url) + '" target="_blank" rel="noopener"><b>Juknis ' + esc(j.nomor || '') + ' ↗</b><span>' + esc(j.judul || '') + ' (PDF)</span></a>' : '') + '</div>';

    var CK = [['Pelanggan & GWh', true], ['MVA & pendapatan', true], ['Penjualan bulanan', true], ['Rincian per unit', true], ['Syarat & ketentuan', !!(p.persyaratan && p.persyaratan.length)]];
    var ckN = CK.filter(function (c) { return c[1]; }).length, ckP = Math.round(ckN / CK.length * 100);
    var SEC = [['ringkasan', 'Ringkasan capaian', 'target', k1], ['bulanan', 'Penjualan & pelanggan bulanan', 'bolt', bln], ['rincian', 'Rincian per UID/UIW', 'layers', rin],
      ['segmen', 'Kanal & segmen pelanggan', 'users', seg], ['ketentuan', 'Syarat & ketentuan', 'check', skB], ['periode', 'Periode & data', 'calendar', perB], ['dokumen', 'Dokumen', 'file', dokB]];
    return hero + '<section class="wrap detail-body evd"><aside class="dnav"><div class="dnav-in"><small>Isi halaman</small>' +
      SEC.map(function (z, i) { return '<a href="#s-' + z[0] + '" data-scroll="s-' + z[0] + '"><span>' + (i + 1) + '</span>' + esc(z[1]) + '</a>'; }).join('') +
      '<div class="compl"><small>Kelengkapan data</small><div class="progress sm"><i style="width:' + ckP + '%"></i></div><b>' + ckP + '%</b><em>' + ckN + ' dari ' + CK.length + ' data tersedia</em>' +
      '<ul class="ev-ck">' + CK.map(function (c) { return '<li class="' + (c[1] ? 'y' : 'n') + '">' + (c[1] ? '✓ ' : '✗ ') + esc(c[0]) + '</li>'; }).join('') + '</ul></div></div></aside>' +
      '<div class="dcontent">' + SEC.map(function (z, i) { return sec(z[0], i + 1, z[1], z[2], z[3]); }).join('') + '</div></section>';
  };

  function timeline(items, year, meta) {
    var yA = year, yB = year;
    if (!year) { var ys = B.state.years.slice().sort(); yA = ys[0]; yB = ys[ys.length - 1]; }
    var y0 = new Date(yA, 0, 1), y1 = new Date(yB, 11, 31), span = B.daysBetween(y0, y1) + 1;
    var t = B.today(meta);
    var rows = items.filter(function (p) { return B.parseDate(p.periode.mulai) || B.parseDate(p.periode.berakhir); })
      .sort(function (a, b) { return String(a.periode.mulai || '').localeCompare(String(b.periode.mulai || '')); });
    var todayPct = (t >= y0 && t <= y1) ? (B.daysBetween(y0, t) / span * 100) : null;
    var h = '<div class="panel-head"><h3>' + icon('calendar', 18) + 'Linimasa masa berlaku ' + (year ? year : yA + '–' + yB) + '</h3><span class="muted">' + rows.length + ' produk berperiode</span></div>';
    if (!rows.length) return h + '<p class="muted pad">Belum ada produk dengan periode pada tahun ini.</p>';
    var heads = year ? B.BLN.slice() : (function () { var o = []; for (var y = yA; y <= yB; y++) o.push(y); return o; })();
    h += '<div class="tl"><div class="tl-head"><span></span><div class="tl-months"' + (year ? '' : ' style="grid-template-columns:repeat(' + heads.length + ',1fr)"') + '>' + heads.map(function (b) { return '<span>' + b + '</span>'; }).join('') + '</div></div>';
    rows.forEach(function (p) {
      var a = B.parseDate(p.periode.mulai) || y0, b = B.parseDate(p.periode.berakhir) || y1;
      if (a < y0) a = y0; if (b > y1) b = y1;
      var left = B.daysBetween(y0, a) / span * 100, w = Math.max(1.5, (B.daysBetween(a, b) + 1) / span * 100);
      h += '<a class="tl-row" href="#/produk/' + encodeURIComponent(p.id) + '" title="' + esc(p.nama + ' · ' + B.fmtPeriod(p.periode) + ' · ' + p._st.label) + '">' +
        '<span class="tl-name">' + esc(p.nama) + '</span>' +
        '<span class="tl-track">' + (todayPct !== null ? '<i class="tl-today" style="left:' + todayPct.toFixed(2) + '%"></i>' : '') +
        '<i class="tl-bar ' + p._st.cls + '" style="left:' + left.toFixed(2) + '%;width:' + w.toFixed(2) + '%"></i></span></a>';
    });
    h += '</div><div class="legend">' + ['aktif', 'segera', 'akan', 'berakhir'].map(function (k) {
      return '<span><i class="lg ' + B.STATUS[k].cls + '"></i>' + B.STATUS[k].label + '</span>'; }).join('') +
      (todayPct !== null ? '<span><i class="lg lg-today"></i>Hari ini</span>' : '') + '</div>';
    return h;
  }

  /* ======================================================================
   * KATALOG
   * ==================================================================== */
  var SORTS = [
    ['kategori', 'Kategori (default)'], ['nama-asc', 'Nama A–Z'], ['nama-desc', 'Nama Z–A'],
    ['akhir-asc', 'Tanggal berakhir terdekat'], ['akhir-desc', 'Tanggal berakhir terjauh']
  ];
  B.views.catalogFilter = function (q) {
    var s = S(), list = s.items.slice();
    var term = (q.q || '').trim().toLowerCase();
    if (term) {
      list = list.filter(function (p) {
        var hay = [p.nama, p.id, p.ringkasan, (p.tags || []).join(' '), p.targetPelanggan].join(' ').toLowerCase();
        return term.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
      });
    }
    if (q.kat) list = list.filter(function (p) { return p.kategoriId === q.kat; });
    if (q.status) {
      list = list.filter(function (p) {
        if (q.status === 'pengembangan') return p._st.key === 'pengembangan' || p._st.key === 'akan';
        if (q.status === 'berlaku') return p._st.key === 'aktif' || p._st.key === 'segera';
        return p._st.key === q.status;
      });
    }
    if (q.periode) {
      var w = winList(s).filter(function (x) { return x.id === q.periode; })[0];
      if (w) list = list.filter(function (p) { return B.overlaps(p, w.from, w.to); });
    }
    var endKey = function (p, far) { var d = B.parseDate(p.periode.berakhir); return d ? +d : (far ? -Infinity : Infinity); };
    var sort = q.sort || 'kategori';
    var katOrder = {}; s.data.kategori.forEach(function (k, i) { katOrder[k.id] = i; });
    list.sort(function (a, b) {
      if (sort === 'nama-asc') return a.nama.localeCompare(b.nama, 'id');
      if (sort === 'nama-desc') return b.nama.localeCompare(a.nama, 'id');
      if (sort === 'akhir-asc') return endKey(a) - endKey(b) || a.nama.localeCompare(b.nama, 'id');
      if (sort === 'akhir-desc') return endKey(b, true) - endKey(a, true) || a.nama.localeCompare(b.nama, 'id');
      return ((katOrder[a.kategoriId] || 0) - (katOrder[b.kategoriId] || 0)) || (a._st.urut - b._st.urut) || a.nama.localeCompare(b.nama, 'id');
    });
    return list;
  };

  B.views.catalog = function (q) {
    var s = S();
    var opt = function (v, l, cur) { return '<option value="' + esc(v) + '"' + (v === (cur || '') ? ' selected' : '') + '>' + esc(l) + '</option>'; };
    var statusOpts = [['', 'Semua status'], ['berlaku', 'Sedang berlaku (aktif + segera berakhir)'], ['aktif', 'Aktif'], ['segera', 'Segera berakhir'],
      ['berakhir', 'Berakhir'], ['pengembangan', 'Dalam pengembangan / akan berlaku'], ['perlu', 'Periode belum diisi']];
    return '<section class="page-head"><div class="wrap">' +
        '<nav class="crumb"><a href="#/">Beranda</a><span>/</span>Katalog Produk</nav>' +
        '<h1>Katalog Produk ' + esc(B.yearLabel(s.year)) + '</h1>' +
        '<p>Seluruh produk dan layanan niaga yang terdaftar pada data master ' + (s.year ? 'tahun ' + esc(s.year) : 'untuk semua tahun') + '.</p>' +
      '</div></section>' +
      '<section class="wrap">' +
        '<div class="toolbar" role="search">' +
          '<label class="search">' + icon('search', 18) + '<input id="f-q" type="search" placeholder="Cari nama produk, ID, atau kata kunci…" value="' + esc(q.q || '') + '" aria-label="Cari produk"></label>' +
          '<select id="f-status" aria-label="Filter status">' + statusOpts.map(function (o) { return opt(o[0], o[1], q.status); }).join('') + '</select>' +
          '<select id="f-periode" aria-label="Filter periode">' + opt('', 'Semua periode', q.periode) +
            winList(s).map(function (w) { return opt(w.id, w.label, q.periode); }).join('') + '</select>' +
          '<select id="f-sort" aria-label="Urutkan">' + SORTS.map(function (o) { return opt(o[0], 'Urut: ' + o[1], q.sort); }).join('') + '</select>' +
        '</div>' +
        '<div class="chips" role="group" aria-label="Filter kategori">' +
          '<button class="chip' + (!q.kat ? ' on' : '') + '" data-kat="">Semua kategori <b>' + s.items.length + '</b></button>' +
          s.data.kategori.map(function (k) {
            return '<button class="chip' + (q.kat === k.id ? ' on' : '') + '" data-kat="' + esc(k.id) + '" style="--kc:' + esc(k.warna || '#0A72BA') + '">' +
              '<i style="background:' + esc(k.warna || '#0A72BA') + '"></i>' + esc(k.nama) + ' <b>' + katCount(s.items, k.id) + '</b></button>';
          }).join('') +
        '</div>' +
        '<div id="results" aria-live="polite"></div>' +
      '</section>';
  };

  B.views.catalogResults = function (q) {
    var s = S(), list = B.views.catalogFilter(q);
    var active = ['q', 'kat', 'status', 'periode'].filter(function (k) { return q[k]; }).length;
    var head = '<div class="results-head"><span><b>' + list.length + '</b> dari ' + s.items.length + ' produk</span>' +
      (active ? '<button class="link" id="f-reset">' + icon('x', 14) + 'Hapus filter</button>' : '') + '</div>';
    if (!list.length) {
      return head + B.ui.empty('Produk tidak ditemukan', 'Ubah kata kunci atau longgarkan filter untuk melihat produk lain.',
        '<button class="btn btn-primary" id="f-reset2">Tampilkan semua produk</button>');
    }
    var ctx = { katMap: s.katMap };
    if ((q.sort || 'kategori') === 'kategori' && !q.kat) {
      return head + s.data.kategori.map(function (k) {
        var g = list.filter(function (p) { return p.kategoriId === k.id; });
        if (!g.length) return '';
        return '<div class="group"><div class="group-head" style="--kc:' + esc(k.warna || '#0A72BA') + '"><span class="kat-ic sm">' + icon(k.ikon || 'layers', 18) + '</span>' +
          '<div><small>' + esc(k.nama) + '</small><h2>' + esc(k.subjudul || k.nama) + '</h2></div><span class="pill">' + g.length + ' produk</span></div>' +
          '<div class="grid">' + g.map(function (p) { return B.ui.card(p, ctx); }).join('') + '</div></div>';
      }).join('') + orphan(list, s);
    }
    return head + '<div class="grid">' + list.map(function (p) { return B.ui.card(p, ctx); }).join('') + '</div>';

    function orphan(list, s) {
      var g = list.filter(function (p) { return !s.katMap[p.kategoriId]; });
      return g.length ? '<div class="group"><div class="group-head"><div><small>Tanpa kategori terdaftar</small><h2>Lainnya</h2></div></div><div class="grid">' +
        g.map(function (p) { return B.ui.card(p, { katMap: s.katMap }); }).join('') + '</div></div>' : '';
    }
  };

  /* ======================================================================
   * DETAIL PRODUK
   * ==================================================================== */
  function listOrTbd(a, ordered) {
    a = (a || []).filter(B.filled);
    if (!a.length) return B.tbd();
    var tag = ordered ? 'ol' : 'ul';
    return '<' + tag + ' class="' + (ordered ? 'steps-list' : 'bullets') + '">' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</' + tag + '>';
  }
  function textOrTbd(t) { return B.filled(t) ? '<p>' + esc(t).replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>') + '</p>' : B.tbd(); }
  /* ---------- Capaian per produk (data statis dari paparan) ---------- */
  function fmtNum(v, col) {
    if (v == null || v === '') return v === '' ? '' : '—';
    var d = (typeof v === 'number' && v % 1 !== 0) ? 1 : 0;
    return Number(v).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function realisasiBlock(C) {
    if (!C) return null;
    var h = '';
    if (C.kpi && C.kpi.length) h += '<div class="rz-kpis">' + C.kpi.map(function (k) {
      return '<div class="rz-kpi"><small>' + esc(k.label) + '</small><b>' + esc(k.nilai) + (k.satuan ? ' <em>' + esc(k.satuan) + '</em>' : '') + '</b>' + (k.sub ? '<span>' + esc(k.sub) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
    if (C.tren && C.tren.seri) {
      var mx = Math.max.apply(null, C.tren.seri.map(function (x) { return Math.max(x.nilai || 0, x.proyeksi || 0); }).concat([1]));
      h += '<h4 class="sub-h">' + esc(C.tren.judul) + '</h4><div class="rz-chart">' + C.tren.seri.map(function (x, i) {
        var hv = (x.nilai || 0) / mx * 100, hp = x.proyeksi ? x.proyeksi / mx * 100 : 0, last = i === C.tren.seri.length - 1;
        return '<div class="rz-col"><div class="rz-stack">' +
          (hp ? '<div class="rz-proj" style="height:' + hp.toFixed(1) + '%"><span>' + esc(x.proyeksiTeks || '') + '</span></div>' : '') +
          '<div class="rz-bar' + (last ? ' now' : '') + '" style="height:' + Math.max(4, hv).toFixed(1) + '%"><span>' + esc(x.teks || fmtNum(x.nilai)) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span></div>' +
          '</div><b>' + esc(x.label) + '</b></div>';
      }).join('') + '</div>' + (C.tren.seri.some(function (x) { return x.proyeksi; }) ? '<div class="legend"><span><i class="lg rz-lg-a"></i>Realisasi</span><span><i class="lg rz-lg-p"></i>Proyeksi akhir tahun</span></div>' : '');
    }
    if (C.komposisi && C.komposisi.item) {
      var tot = C.komposisi.item.reduce(function (a, x) { return a + (x.nilai || 0); }, 0) || 1, cols = ['#F2C14E', '#3B82F6', '#14B8A6', '#A78BFA'];
      h += '<h4 class="sub-h">' + esc(C.komposisi.judul) + '</h4><div class="rz-comp">' + C.komposisi.item.map(function (x, i) {
        return '<i style="flex:' + x.nilai + ';background:' + cols[i % 4] + '" title="' + esc(x.label + ': ' + x.nilai) + '"></i>'; }).join('') + '</div>' +
        '<div class="legend">' + C.komposisi.item.map(function (x, i) {
          return '<span><i class="lg" style="background:' + cols[i % 4] + '"></i>' + esc(x.label) + ': ' + x.nilai + ' (' + Math.round(x.nilai / tot * 100) + '%)</span>'; }).join('') + '</div>';
    }
    if (C.tabel && C.tabel.baris) {
      var num = C.tabel.angka || [];
      var td = function (v, j, tag) { tag = tag || 'td'; return '<' + tag + (num.indexOf(j) >= 0 ? ' class="num"' : '') + '>' + (typeof v === 'number' || v === null ? fmtNum(v) : esc(v)) + '</' + tag + '>'; };
      h += '<h4 class="sub-h">' + esc(C.tabel.judul) + '</h4><div class="table-wrap"><table class="tbl rz-tbl"><thead><tr>' +
        C.tabel.kolom.map(function (k, j) { return '<th' + (num.indexOf(j) >= 0 ? ' class="num"' : '') + '>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        C.tabel.baris.map(function (r) { return '<tr>' + r.map(function (v, j) { return td(v, j); }).join('') + '</tr>'; }).join('') + '</tbody>' +
        (C.tabel.total ? '<tfoot><tr>' + C.tabel.total.map(function (v, j) { return td(v, j); }).join('') + '</tr></tfoot>' : '') + '</table></div>';
    }
    if (C.catatan && C.catatan.length) h += '<ul class="rz-notes">' + C.catatan.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (C.sumber) h += '<p class="muted rz-src">' + icon('info', 14) + ' Sumber: ' + esc(C.sumber) + '</p>';
    return h;
  }
  B.realisasiBlock = realisasiBlock;
  function lookerFrame(u, title, h) {
    return '<div class="looker"><iframe src="' + esc(u.embed) + '" title="' + esc(title) + '" loading="lazy" style="height:' + (h || 520) + 'px" allowfullscreen ' +
      'sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe></div>' +
      '<p class="muted looker-note">' + icon('info', 14) + ' Data realisasi dimuat langsung dari Looker Studio: perlu koneksi internet dan akun Google yang diberi akses ke laporan. ' +
      'Bila grafik tidak muncul, <a href="' + esc(u.view) + '" target="_blank" rel="noopener">buka laporan di Looker Studio</a>.</p>';
  }
  /** Bagian pencapaian di halaman detail; null = bagian disembunyikan (belum dikonfigurasi). */
  function lookerBlock(p) {
    var L = S().meta.looker || {};
    var u = B.lookerOk(p.lookerUrl) ? B.lookerUrls(p.lookerUrl) : B.lookerUrls(L.urlProduk, L.parameter || null, p.id);
    return u ? lookerFrame(u, 'Pencapaian ' + p.nama, 520) : null;
  }
  function sec(id, n, title, ic, body) {
    return '<section class="dsec" id="s-' + id + '"><h2><span class="dsec-n">' + n + '</span>' + icon(ic, 18) + esc(title) + '</h2><div class="dsec-body">' + body + '</div></section>';
  }

  B.views.detail = function (id) {
    var s = S();
    var p = s.all.filter(function (x) { return x.id === id; })[0];
    if (!p) return B.views.notFound('Produk dengan ID "' + id + '" tidak ditemukan pada data master.');
    var kat = s.katMap[p.kategoriId] || {}, st = p._st, j = p.juknis || {}, pic = p.pic || {};
    var back = s.lastCatalog || '#/katalog';

    var navList = s.items.filter(function (x) { return x.kategoriId === p.kategoriId; });
    var idx = navList.indexOf(p);
    var prev = idx > 0 ? navList[idx - 1] : null, next = idx >= 0 && idx < navList.length - 1 ? navList[idx + 1] : null;

    var pct = st.progress !== null ? Math.round(st.progress * 100) : null;

    var juknisBlock;
    if (B.filled(j.url) && B.isSafeUrl(j.url)) {
      juknisBlock = '<div class="doc-card">' +
        '<div class="doc-ic">' + icon('file', 28) + '<span>PDF</span></div>' +
        '<div class="doc-info"><h3>' + (/landasan produk/.test(j.judul || '') ? 'Petunjuk Teknis Generik Event 2.0 <em class="mini-tag">landasan produk</em>' : 'Petunjuk Teknis ' + esc(p.nama)) + (j.isContoh ? ' <em class="mini-tag">dokumen contoh</em>' : '') + '</h3>' +
          '<dl class="meta-grid">' +
            '<div><dt>Nomor</dt><dd>' + (B.filled(j.nomor) ? esc(j.nomor) : B.tbd()) + '</dd></div>' +
            '<div><dt>Tanggal</dt><dd>' + (B.filled(j.tanggal) ? esc(B.fmtDate(j.tanggal, true)) : B.tbd()) + '</dd></div>' +
            '<div><dt>Versi</dt><dd>' + (B.filled(j.versi) ? esc(j.versi) : B.tbd()) + '</dd></div>' +
            '<div><dt>Diperbarui</dt><dd>' + (B.filled(j.diperbaruiPada) ? esc(B.fmtDate(j.diperbaruiPada, true)) : B.tbd()) + '</dd></div>' +
          '</dl>' + (B.filled(j.catatan) ? '<p class="doc-note">' + icon('info', 14) + esc(j.catatan) + '</p>' : '') +
          '<div class="doc-actions">' +
            '<button class="btn btn-primary" data-act="preview" data-url="' + esc(j.url) + '" data-title="Juknis ' + esc(p.nama) + '" data-meta="' + esc([j.nomor, j.versi && ('Versi ' + j.versi)].filter(B.filled).join(' · ')) + '">' + icon('eye', 16) + 'Pratinjau</button>' +
            '<a class="btn btn-ghost" href="' + esc(j.url) + '" download="' + esc(B.dlName(j.url)) + '" target="_blank" rel="noopener">' + icon('download', 16) + 'Download PDF</a>' +
            '<a class="btn btn-text" href="' + esc(j.url) + '" target="_blank" rel="noopener">' + icon('external', 16) + 'Buka di tab baru</a>' +
          '</div></div></div>';
    } else {
      juknisBlock = '<div class="doc-card doc-missing"><div class="doc-ic">' + icon('file', 28) + '<span>—</span></div><div class="doc-info">' +
        '<h3>Juknis belum tersedia</h3><p class="muted">URL dokumen juknis belum diisi pada data master. Tombol unduh akan aktif otomatis setelah <code>juknis.url</code> diisi dengan tautan resmi.</p>' +
        '<dl class="meta-grid"><div><dt>Nomor</dt><dd>' + (B.filled(j.nomor) ? esc(j.nomor) : B.tbd()) + '</dd></div><div><dt>Versi</dt><dd>' + (B.filled(j.versi) ? esc(j.versi) : B.tbd()) + '</dd></div></dl></div></div>';
    }
    var hist = (p.riwayatJuknis || []).filter(B.filled);
    juknisBlock += '<h4 class="sub-h">' + icon('history', 16) + 'Riwayat versi juknis</h4>' + (hist.length ?
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>Versi</th><th>Nomor</th><th>Tanggal</th><th>Keterangan</th><th></th></tr></thead><tbody>' +
      hist.map(function (h) {
        return '<tr><td data-l="Versi">' + esc(h.versi || '-') + '</td><td data-l="Nomor">' + esc(h.nomor || '-') + '</td><td data-l="Tanggal">' + esc(B.fmtDate(h.tanggal) || '-') + '</td>' +
          '<td data-l="Keterangan">' + esc(h.keterangan || '-') + '</td><td>' + (B.isSafeUrl(h.url) ? '<a class="link" href="' + esc(h.url) + '" target="_blank" rel="noopener">' + icon('download', 14) + 'Arsip</a>' : '<span class="muted">Tidak ada file</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="muted">Belum ada riwayat versi sebelumnya yang dicatat.</p>');

    var docs = (p.dokumenPendukung || []).filter(B.filled);
    var docsBlock = docs.length ? '<ul class="doc-list">' + docs.map(function (d) {
      var ok = B.isSafeUrl(d.url);
      return '<li>' + icon('file', 18) + '<div><b>' + esc(d.judul || 'Dokumen') + '</b><small>' + esc([d.jenis, d.nomor, B.fmtDate(d.tanggal)].filter(B.filled).join(' · ')) + '</small>' + (B.filled(d.keterangan) ? '<small class="doc-ket">' + esc(d.keterangan) + '</small>' : '') + '</div>' +
        (ok ? '<span class="doc-list-act"><button class="btn btn-ghost btn-sm" data-act="preview" data-url="' + esc(d.url) + '" data-title="' + esc(d.judul || 'Dokumen') + '" data-meta="' + esc(d.nomor || '') + '">' + icon('eye', 14) + 'Pratinjau</button>' +
          '<a class="btn btn-ghost btn-sm" href="' + esc(d.url) + '" download="' + esc(B.dlName(d.url)) + '" target="_blank" rel="noopener">' + icon('download', 14) + 'PDF</a>' + (B.isSafeUrl(d.urlAsli) ? '<a class="btn btn-ghost btn-sm" href="' + esc(d.urlAsli) + '" download="' + esc(B.dlName(d.urlAsli)) + '" rel="noopener">' + icon('download', 14) + 'DOCX</a>' : '') + '</span>' : '<span class="muted">Tautan belum tersedia</span>') + '</li>';
    }).join('') + '</ul>' : B.tbd('Dokumen pendukung belum dicatat');

    var picBlock = B.filled(pic) ?
      '<div class="pic"><span class="pic-av">' + icon('users', 22) + '</span><div><b>' + (B.filled(pic.nama) ? esc(pic.nama) : B.tbd('Nama PIC perlu dilengkapi')) + '</b>' +
        '<small>' + esc(pic.unit || '') + '</small>' +
        '<div class="pic-links">' + (B.filled(pic.email) ? '<a href="mailto:' + esc(pic.email) + '">' + icon('mail', 14) + esc(pic.email) + '</a>' : '') +
        (B.filled(pic.telepon) ? '<a href="tel:' + esc(String(pic.telepon).replace(/[^\d+]/g, '')) + '">' + icon('phone', 14) + esc(pic.telepon) + '</a>' : '') + '</div></div></div>'
      : B.tbd('Kontak / PIC produk perlu dilengkapi');

    var sections = [
      ['deskripsi', 'Deskripsi lengkap', 'book', textOrTbd(p.deskripsiLengkap)],
      ['realisasi', 'Realisasi & capaian', 'trending', p.capaian && p.capaian.halaman ? '<a class="ev-ln pc-go" href="#/capaian-produk/' + encodeURIComponent(p.id) + '"><b>Buka halaman capaian lengkap ›</b><span>Penjualan bulanan, rincian per UID/UIW, kanal dan segmen pelanggan</span></a>' + realisasiBlock(p.capaian) : realisasiBlock(p.capaian)],
      ['latar', 'Latar belakang, tujuan & dasar hukum', 'target',
        '<h4 class="sub-h">Latar belakang</h4>' + textOrTbd(p.latarBelakang) + '<h4 class="sub-h">Tujuan</h4>' + textOrTbd(p.tujuan) +
        '<h4 class="sub-h">Dasar hukum & referensi' + (B.filled(j.nomor) ? ' <small class="muted">(sesuai Juknis ' + esc(j.nomor) + ')</small>' : '') + '</h4>' +
        ((p.dasarHukum || []).filter(B.filled).length ? '<ol class="law-list">' + p.dasarHukum.filter(B.filled).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' : B.tbd())],
      ['manfaat', 'Manfaat bagi pelanggan', 'check', listOrTbd(p.manfaat)],
      ['segmen', 'Segmentasi & target pelanggan', 'users',
        '<h4 class="sub-h">Target pelanggan</h4>' + (B.filled(p.targetPelanggan) ? '<p>' + esc(p.targetPelanggan) + '</p>' : B.tbd()) +
        '<h4 class="sub-h">Segmen</h4>' + ((p.segmenPelanggan || []).filter(B.filled).length ?
          '<div class="tags">' + p.segmenPelanggan.filter(B.filled).map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</div>' : B.tbd())],
      ['syarat', 'Persyaratan & ketentuan', 'list', listOrTbd(p.persyaratan)],
      ['mekanisme', 'Mekanisme pelaksanaan', 'flow', listOrTbd(p.mekanisme, true)],
      ['periode', 'Periode program', 'calendar',
        '<div class="period-box ' + st.cls + '"><div><small>Mulai</small><b>' + (B.filled(p.periode.mulai) ? esc(B.fmtDate(p.periode.mulai, true)) : '—') + '</b></div>' +
        '<div><small>Berakhir</small><b>' + (B.filled(p.periode.berakhir) ? esc(B.fmtDate(p.periode.berakhir, true)) : '—') + '</b></div>' +
        '<div><small>Status</small><b>' + esc(st.label) + '</b><em>' + esc(st.reason) + '</em></div></div>' +
        (pct !== null ? '<div class="progress" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></div><p class="progress-l">' + pct + '% masa berlaku telah terlewati</p>' : '') +
        (B.filled(p.periode.keterangan) ? '<p class="muted">' + icon('info', 14) + ' ' + esc(p.periode.keterangan) + '</p>' : '')],
      ['tarif', 'Informasi tarif / insentif', 'coins', textOrTbd(p.tarifInsentif)],
      ['capaian', 'Pencapaian produk', 'trending', lookerBlock(p)],
      ['juknis', 'Petunjuk teknis', 'file', juknisBlock],
      ['dokumen', 'Dokumen pendukung', 'folder', docsBlock],
      ['pic', 'Penyusun / PIC produk', 'phone', picBlock]
    ];

    sections = sections.filter(function (x) { return x[3] !== null; });
    var compl = B.completeness(p).pct;

    return '<section class="detail-hero" style="--kc:' + esc(kat.warna || '#0A72BA') + '"><div class="wrap">' +
        '<nav class="crumb"><a href="#/">Beranda</a><span>/</span><a href="' + esc(back) + '">Katalog</a><span>/</span>' + esc(p.nama) + '</nav>' +
        '<div class="dh-grid"><div class="dh-text">' +
          '<a class="back" href="' + esc(back) + '">' + icon('left', 16) + 'Kembali ke katalog</a>' +
          '<div class="dh-badges">' + B.ui.badge(st) + B.ui.ilusBadge(p) + '<span class="kat-tag">' + esc(kat.nama || p.kategoriId) + '</span></div>' +
          '<h1>' + esc(p.nama) + '</h1>' +
          '<p class="lead">' + (B.filled(p.ringkasan) ? esc(p.ringkasan) : B.tbd('Deskripsi singkat perlu dilengkapi')) + '</p>' +
          '<div class="dh-facts">' +
            '<div>' + icon('calendar', 18) + '<span><small>Masa berlaku</small>' + (B.fmtPeriod(p.periode) ? esc(B.fmtPeriod(p.periode)) : 'Belum ditetapkan') + '</span></div>' +
            '<div>' + icon('clock', 18) + '<span><small>Sisa waktu</small>' + esc(B.remainingText(st)) + '</span></div>' +
            '<div>' + icon('tag', 18) + '<span><small>Product ID</small>' + esc(p.id) + '</span></div>' +
          '</div>' +
          '<div class="dh-actions">' +
            (B.filled(j.url) && B.isSafeUrl(j.url) ? '<button class="btn btn-accent" data-act="preview" data-url="' + esc(j.url) + '" data-title="Juknis ' + esc(p.nama) + '" data-meta="' + esc(j.nomor || '') + '">' + icon('eye', 16) + 'Pratinjau Juknis</button>' : '') +
            B.ui.juknisButton(p) +
          '</div>' +
        '</div><div class="dh-media">' + B.ui.media(p, kat, 'hero') + '</div></div>' +
      '</div></section>' +
      '<section class="wrap detail-body">' +
        '<aside class="dnav"><div class="dnav-in"><small>Isi halaman</small>' +
          sections.map(function (x, i) { return '<a href="#s-' + x[0] + '" data-scroll="s-' + x[0] + '"><span>' + (i + 1) + '</span>' + esc(x[1]) + '</a>'; }).join('') +
          '<div class="compl"><small>Kelengkapan data</small><div class="progress sm"><i style="width:' + compl + '%"></i></div><b>' + compl + '%</b>' +
          '<em>Diperbarui ' + esc(B.fmtDate(p.diperbaruiPada) || '-') + '</em></div>' +
        '</div></aside>' +
        '<div class="dcontent">' +
          (p.sumberData === 'verifikasi' && /landasan produk/.test(j.judul || '') ? '<div class="notice notice-info">' + icon('info', 18) + '<div>Informasi di halaman ini <b>diringkas dari resume produk</b>. Produk ini menggunakan <b>landasan Petunjuk Teknis ' + esc(j.nomor || '') + '</b> (Generik Event 2.0).</div></div>' :
          p.sumberData === 'verifikasi' ? '<div class="notice notice-info">' + icon('info', 18) + '<div>Informasi di halaman ini <b>diringkas dari Petunjuk Teknis ' + esc(j.nomor || '') + '</b>. Ketentuan yang mengikat adalah dokumen juknis asli.</div></div>' :
            p.sumberData !== 'resmi' ? '<div class="notice notice-warn">' + icon('alert', 18) + '<div>Produk ini adalah <b>data ilustrasi</b> dari prototype. Informasi di halaman ini bukan ketentuan resmi PLN.</div></div>' : '') +
          sections.map(function (x, i) { return sec(x[0], i + 1, x[1], x[2], x[3]); }).join('') +
          '<nav class="pn">' +
            (prev ? '<a href="#/produk/' + encodeURIComponent(prev.id) + '" class="pn-prev">' + icon('left', 18) + '<span><small>Sebelumnya</small>' + esc(prev.nama) + '</span></a>' : '<span></span>') +
            (next ? '<a href="#/produk/' + encodeURIComponent(next.id) + '" class="pn-next"><span><small>Berikutnya</small>' + esc(next.nama) + '</span>' + icon('right', 18) + '</a>' : '<span></span>') +
          '</nav>' +
        '</div>' +
      '</section>';
  };

  /* ======================================================================
   * REPOSITORI DOKUMEN (juknis berlaku, versi sebelumnya, dokumen pendukung)
   * ==================================================================== */
  var DOC_ST = {
    berlaku:   { label: 'Berlaku', cls: 'st-aktif' },
    berakhir:  { label: 'Masa berlaku habis', cls: 'st-end' },
    digantikan:{ label: 'Versi sebelumnya', cls: 'st-end' },
    pendukung: { label: 'Dasar / pendukung', cls: 'st-akan' }
  };
  B.docRegistry = function () {
    var s = S(), out = [];
    s.all.forEach(function (p) {
      var j = p.juknis || {}, kat = s.katMap[p.kategoriId] || {};
      var base = { p: p, kat: kat };
      if (B.filled(j.url) || B.filled(j.nomor)) {
        out.push(Object.assign({ jenis: 'Petunjuk Teknis', judul: j.judul || ('Petunjuk Teknis ' + p.nama), nomor: j.nomor, tanggal: j.tanggal, versi: j.versi,
          url: j.url, isContoh: j.isContoh, st: p._st.key === 'berakhir' ? 'berakhir' : 'berlaku' }, base));
      }
      (p.riwayatJuknis || []).forEach(function (h) {
        if (!B.filled(h)) return;
        out.push(Object.assign({ jenis: 'Petunjuk Teknis', judul: h.judul || ('Petunjuk Teknis ' + p.nama), nomor: h.nomor, tanggal: h.tanggal, versi: h.versi,
          url: h.url, keterangan: h.keterangan, st: 'digantikan' }, base));
      });
      (p.dokumenPendukung || []).forEach(function (d) {
        if (!B.filled(d)) return;
        out.push(Object.assign({ jenis: d.jenis || 'Dokumen pendukung', judul: d.judul, nomor: d.nomor, tanggal: d.tanggal, url: d.url, urlAsli: d.urlAsli, keterangan: d.keterangan, st: 'pendukung' }, base));
      });
    });
    // Satu dokumen bisa dipakai beberapa produk (mis. Edaran GEAS): gabungkan menjadi satu baris.
    var seen = {}, merged = [];
    out.forEach(function (d) {
      var key = d.url || (d.nomor ? d.jenis + '|' + d.nomor : null);
      if (key && seen[key]) { seen[key].ps.push({ p: d.p, kat: d.kat }); if (d.st === 'berlaku') seen[key].st = 'berlaku'; return; }
      d.ps = [{ p: d.p, kat: d.kat }];
      if (key) seen[key] = d;
      merged.push(d);
    });
    out = merged;
    out.forEach(function (d) { d.hasFile = B.filled(d.url) && B.isSafeUrl(d.url); d.jenisKey = /keputusan|kepdir/i.test(d.jenis) ? 'kepdir' : /edaran/i.test(d.jenis) ? 'edaran' : /berita acara/i.test(d.jenis) ? 'ba' : /petunjuk|juknis/i.test(d.jenis) ? 'juknis' : 'lain'; });
    return out.sort(function (a, b) { return (b.hasFile - a.hasFile) || String(b.tanggal || '').localeCompare(String(a.tanggal || '')); });
  };

  B.views.juknis = function (q) {
    var s = S(), docs = B.docRegistry();
    var files = docs.filter(function (d) { return d.hasFile; });
    var n = function (f) { return files.filter(f).length; };
    var noFile = docs.length - files.length;
    var opt = function (v, l, cur) { return '<option value="' + esc(v) + '"' + (v === (cur || '') ? ' selected' : '') + '>' + esc(l) + '</option>'; };
    return '<section class="page-head"><div class="wrap">' +
        '<nav class="crumb"><a href="#/">Beranda</a><span>/</span>Repositori Juknis</nav>' +
        '<h1>Repositori Petunjuk Teknis & Dokumen</h1><p>Seluruh dokumen produk niaga yang tersimpan di folder aplikasi: juknis yang berlaku, versi sebelumnya, dan keputusan direksi pendukung.</p>' +
        '<div class="mini-stats"><span><b>' + files.length + '</b> dokumen tersedia</span>' +
          '<span><b>' + n(function (d) { return d.st === 'berlaku' && d.jenisKey === 'juknis'; }) + '</b> juknis berlaku</span>' +
          '<span><b>' + n(function (d) { return d.st === 'digantikan'; }) + '</b> versi sebelumnya</span>' +
          '<span><b>' + n(function (d) { return d.st === 'pendukung'; }) + '</b> dokumen pendukung</span>' +
          (noFile ? '<span class="warn"><b>' + noFile + '</b> direferensikan tanpa file</span>' : '') + '</div>' +
      '</div></section>' +
      '<section class="wrap">' +
        '<div class="toolbar tb-repo">' +
          '<label class="search">' + icon('search', 18) + '<input id="j-q" type="search" placeholder="Cari nomor, judul, atau produk…" value="' + esc(q.q || '') + '" aria-label="Cari dokumen"></label>' +
          '<select id="j-st" aria-label="Status dokumen">' + opt('', 'Semua status', q.st) + Object.keys(DOC_ST).map(function (k) { return opt(k, DOC_ST[k].label, q.st); }).join('') + '</select>' +
          '<select id="j-jenis" aria-label="Jenis dokumen">' + opt('', 'Semua jenis', q.jenis) + opt('juknis', 'Petunjuk Teknis', q.jenis) + opt('kepdir', 'Keputusan Direksi', q.jenis) + opt('edaran', 'Edaran Direksi', q.jenis) + opt('ba', 'Berita Acara', q.jenis) + '</select>' +
          '<select id="j-av" aria-label="Ketersediaan file">' + opt('', 'Semua ketersediaan', q.av) + opt('ada', 'File tersedia', q.av) + opt('belum', 'File tidak tersedia', q.av) + '</select>' +
        '</div><div id="j-results"></div>' +
      '</section>';
  };
  B.views.juknisResults = function (q) {
    var term = (q.q || '').toLowerCase().trim();
    var list = B.docRegistry().filter(function (d) {
      if (q.av === 'ada' && !d.hasFile) return false;
      if (q.av === 'belum' && d.hasFile) return false;
      if (q.st && d.st !== q.st) return false;
      if (q.jenis && d.jenisKey !== q.jenis) return false;
      if (q.kat && !d.ps.some(function (x) { return x.p.kategoriId === q.kat; })) return false;
      if (term && [d.nomor, d.judul, d.jenis].concat(d.ps.map(function (x) { return x.p.nama + ' ' + x.p.id; })).join(' ').toLowerCase().indexOf(term) < 0) return false;
      return true;
    });
    if (!list.length) return B.ui.empty('Tidak ada dokumen yang cocok', 'Ubah kata kunci atau filter.');
    var dash = '<span class="muted">—</span>';
    return '<div class="results-head"><span><b>' + list.length + '</b> dokumen</span></div>' +
      '<div class="table-wrap"><table class="tbl tbl-juknis"><thead><tr><th>Dokumen</th><th>Produk terkait</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (d) {
        var st = DOC_ST[d.st];
        return '<tr class="' + (d.hasFile ? '' : 'row-missing') + '">' +
          '<td data-l="Dokumen"><div class="t-doc"><span class="t-doc-ic ' + d.jenisKey + '">' + icon('file', 18) + '<em>' + ({ kepdir: 'KEPDIR', edaran: 'EDARAN', ba: 'BA' }[d.jenisKey] || 'JUKNIS') + '</em></span>' +
            '<span><b>' + (B.filled(d.nomor) ? esc(d.nomor) : 'Nomor belum dicatat') + '</b><small>' + esc(d.judul || '') + '</small>' +
            '<i>' + esc(d.jenis) + (B.filled(d.versi) ? ' · ' + esc(d.versi) : '') + (d.isContoh ? ' · contoh' : '') + '</i></span></div></td>' +
          '<td data-l="Produk">' + d.ps.map(function (x) { return '<a class="t-prod" href="#/produk/' + encodeURIComponent(x.p.id) + '"><b>' + esc(x.p.nama) + '</b><small>' + esc(x.kat.nama || '') + '</small></a>'; }).join('') + '</td>' +
          '<td data-l="Tanggal">' + (B.fmtDate(d.tanggal) || dash) + '</td>' +
          '<td data-l="Status"><span class="badge ' + st.cls + '"><i class="dot"></i>' + st.label + '</span>' + (d.keterangan ? '<small class="t-note">' + esc(d.keterangan) + '</small>' : '') + '</td>' +
          '<td data-l="Aksi" class="t-act">' + (d.hasFile ?
            '<button class="btn btn-ghost btn-sm" data-act="preview" data-url="' + esc(d.url) + '" data-title="' + esc(d.jenis + ' ' + (d.nomor || '')) + '" data-meta="' + esc(d.judul || '') + '">' + icon('eye', 14) + 'Pratinjau</button>' +
            '<a class="btn btn-primary btn-sm" href="' + esc(d.url) + '" download="' + esc(B.dlName(d.url)) + '" target="_blank" rel="noopener">' + icon('download', 14) + 'PDF</a>'
            + (B.isSafeUrl(d.urlAsli) ? '<a class="btn btn-ghost btn-sm" href="' + esc(d.urlAsli) + '" download="' + esc(B.dlName(d.urlAsli)) + '" rel="noopener">' + icon('download', 14) + 'DOCX</a>' : '')
            : '<span class="badge st-tbd"><i class="dot"></i>File tidak tersedia</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  };

  /* ======================================================================
   * PANDUAN
   * ==================================================================== */
  B.views.guide = function () {
    var s = S(), m = s.meta;
    var rows = s.data.kategori.map(function (k) {
      var ps = s.all.filter(function (p) { return p.kategoriId === k.id; });
      return ps.map(function (p, i) {
        return '<tr>' + (i === 0 ? '<td data-l="Kategori" rowspan="' + ps.length + '"><b>' + esc(k.nama) + '</b></td>' : '') +
          '<td data-l="Produk"><a href="#/produk/' + encodeURIComponent(p.id) + '">' + esc(p.nama) + '</a></td>' +
          '<td data-l="Dasar">' + (B.filled(p.juknis.nomor) ? 'Juknis ' + esc(p.juknis.nomor) : esc((p.dokumenPendukung[0] || {}).jenis || '') + ' ' + esc((p.dokumenPendukung[0] || {}).nomor || '')) + '</td>' +
          '<td data-l="Status">' + B.ui.badge(p._st) + '</td></tr>';
      }).join('');
    }).join('');
    return '<section class="page-head"><div class="wrap"><nav class="crumb"><a href="#/">Beranda</a><span>/</span>Panduan</nav>' +
      '<h1>Panduan Penggunaan & Pembaruan</h1><p>Isi booklet bersumber dari dokumen di folder <b>Produk Niaga</b>. Panduan lengkap tersedia di file <code>docs/PANDUAN.md</code>.</p></div></section>' +
      '<section class="wrap guide">' +
        '<article class="panel guide-wide"><h3>' + icon('folder', 18) + 'Isi booklet & sumber dokumennya</h3>' +
          '<p class="muted">' + esc(m.sumberDokumen || '') + '. Status dihitung otomatis per ' + esc(B.fmtDate(B.today(m), true)) + '.</p>' +
          '<div class="table-wrap"><table class="tbl"><thead><tr><th>Kategori</th><th>Produk</th><th>Dokumen dasar</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<p class="muted" style="margin-top:12px">' + icon('info', 14) + ' Ringkasan produk disusun dari isi dokumen (sebagian dokumen pindaian dibaca dengan OCR). Ketentuan yang mengikat tetap dokumen aslinya.</p></article>' +
        '<article class="panel"><h3>' + icon('search', 18) + 'Menggunakan katalog</h3><ol class="steps-list">' +
          '<li><b>Dashboard</b> merangkum status seluruh produk, capaian, produk yang perlu perhatian, dan linimasa masa berlaku.</li>' +
          '<li>Di <b>Katalog</b>, cari produk (mis. "SPKLU", "captive power", "3T") lalu saring per kategori, status, atau periode (semester/triwulan).</li>' +
          '<li><b>Detail Produk</b> memuat 11 bagian: manfaat, segmen, persyaratan, mekanisme, tarif/insentif, dasar hukum, periode, juknis, dan dokumen pendukung.</li>' +
          '<li><b>Repositori Juknis</b> berisi seluruh dokumen: juknis berlaku, versi sebelumnya, keputusan direksi, dan edaran direksi. Klik <b>Pratinjau</b> atau <b>PDF</b>.</li>' +
          '<li>Di halaman detail, tekan <kbd>←</kbd>/<kbd>→</kbd> untuk berpindah produk.</li>' +
        '</ol></article>' +
        '<article class="panel"><h3>' + icon('clock', 18) + 'Aturan status otomatis</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Status</th><th>Kondisi</th></tr></thead><tbody>' +
          '<tr><td>' + B.ui.badge({ cls: 'st-aktif', label: 'Aktif' }) + '</td><td>Dalam periode dan sisa waktu &gt; ' + esc(m.ambangSegeraBerakhirHari) + ' hari, atau juknis tidak menetapkan tanggal berakhir (mis. REC, Nyala Progresif)</td></tr>' +
          '<tr><td>' + B.ui.badge({ cls: 'st-segera', label: 'Segera Berakhir' }) + '</td><td>Sisa waktu ≤ ' + esc(m.ambangSegeraBerakhirHari) + ' hari (mis. produk yang berakhir 31 Desember 2026)</td></tr>' +
          '<tr><td>' + B.ui.badge({ cls: 'st-akan', label: 'Akan Berlaku' }) + '</td><td>Hari ini sebelum tanggal mulai</td></tr>' +
          '<tr><td>' + B.ui.badge({ cls: 'st-end', label: 'Berakhir' }) + '</td><td>Melewati tanggal berakhir, atau ditandai dihentikan</td></tr>' +
          '<tr><td>' + B.ui.badge({ cls: 'st-dev', label: 'Dalam Pengembangan' }) + '</td><td>Ditandai manual untuk produk yang belum diluncurkan</td></tr>' +
        '</tbody></table></div></article>' +
        '<article class="panel"><h3>' + icon('plus', 18) + 'Menambah produk dari dokumen baru</h3><ol class="steps-list">' +
          '<li>Simpan PDF juknis baru di folder <b>Produk Niaga</b>, lalu salin ke <code>docs/juknis/</code> dengan pola nama <code>PN-&lt;nomor&gt;-&lt;tahun&gt;_Juknis_&lt;Nama&gt;.pdf</code>, contoh <code>PN-0040-2026_Juknis_PACP.pdf</code>.</li>' +
          '<li>Buka <a href="admin.html">Kelola Data</a> → <b>Tambah produk</b>. Isi dari juknis: latar belakang, tujuan, dasar hukum, syarat dan ketentuan, mekanisme, insentif, serta masa berlaku.</li>' +
          '<li><b>Validasi</b> → <b>Pratinjau draft</b> → <b>Unduh products.js</b>, lalu timpa <code>data/products.js</code>.</li>' +
          '<li>Buat ulang file siap bagi: <code>python tools/build_single_html.py</code>.</li>' +
        '</ol></article>' +
        '<article class="panel"><h3>' + icon('history', 18) + 'Saat terbit juknis pengganti</h3><ol class="steps-list">' +
          '<li>Contoh: Juknis 0033.PTs/DIR/2026 menggantikan 0007.I/DIR/2024 untuk insentif BP dan JL SPKLU/SPBKLU.</li>' +
          '<li>Di admin, buka produk → <b>Arsipkan versi saat ini ke riwayat</b>. Versi lama tetap tersedia di Repositori sebagai "Versi sebelumnya".</li>' +
          '<li>Isi nomor, judul, tanggal, URL, dan masa berlaku juknis baru, lalu perbarui ringkasan produk bila ketentuannya berubah.</li>' +
          '<li>Ekspor <code>products.js</code> dan buat ulang file HTML siap bagi.</li>' +
        '</ol></article>' +
      '</section>';
  };

  B.views.notFound = function (msg) {
    return '<section class="wrap section">' + B.ui.empty('Halaman tidak ditemukan', msg || 'Alamat yang dibuka tidak tersedia.',
      '<a class="btn btn-primary" href="#/katalog">Kembali ke katalog</a>') + '</section>';
  };
})();
