/* ============================================================================
 * core.js — utilitas, mesin status, validasi, dan pemuatan data
 * Dipakai bersama oleh index.html (katalog) dan admin.html (pengelolaan).
 * ========================================================================== */
(function () {
  'use strict';
  var B = (window.Booklet = window.Booklet || {});

  /* ---------- Penyimpanan lokal (aman bila diblokir browser) ---------- */
  B.storage = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del: function (k) { try { window.localStorage.removeItem(k); } catch (e) { /* abaikan */ } }
  };
  B.DRAFT_KEY = 'booklet_pn_draft_v1';

  /* ---------- Teks & HTML ---------- */
  B.esc = function (s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  B.filled = function (v) {
    if (v === null || v === undefined) return false;
    if (Array.isArray(v)) return v.filter(function (x) { return B.filled(x); }).length > 0;
    if (typeof v === 'object') return Object.keys(v).some(function (k) { return B.filled(v[k]); });
    return String(v).trim() !== '';
  };
  B.TBD_TEXT = 'Data perlu dilengkapi';
  B.tbd = function (label) {
    return '<span class="tbd" title="Belum ada data resmi pada data master">' +
      B.icon('alert', 14) + B.esc(label || B.TBD_TEXT) + '</span>';
  };
  B.slug = function (s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };
  B.isSafeUrl = function (u) {
    if (!B.filled(u)) return false;
    var s = String(u).trim();
    if (/^(javascript|data|vbscript):/i.test(s)) return false;
    return true;
  };

  /* ---------- Tanggal ---------- */
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  B.BLN = BLN; B.BULAN = BULAN;
  B.parseDate = function (s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s).trim());
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
    return d;
  };
  B.today = function (meta) {
    var acuan = meta && B.parseDate(meta.tanggalAcuan);
    var d = acuan || new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  };
  B.daysBetween = function (a, b) { return Math.round((b - a) / 86400000); };
  B.fmtDate = function (s, long) {
    var d = s instanceof Date ? s : B.parseDate(s);
    if (!d) return '';
    return d.getDate() + ' ' + (long ? BULAN : BLN)[d.getMonth()] + ' ' + d.getFullYear();
  };
  B.fmtPeriod = function (p) {
    p = p || {};
    var a = B.parseDate(p.mulai), b = B.parseDate(p.berakhir);
    if (a && b) return B.fmtDate(a) + ' – ' + B.fmtDate(b);
    if (a && !b) return 'Mulai ' + B.fmtDate(a) + ' (tanpa batas akhir)';
    if (!a && b) return 'Berakhir ' + B.fmtDate(b);
    return '';
  };

  /* ---------- Mesin status otomatis ---------- */
  B.STATUS = {
    aktif:        { label: 'Aktif',              cls: 'st-aktif',  urut: 1 },
    segera:       { label: 'Segera Berakhir',    cls: 'st-segera', urut: 2 },
    akan:         { label: 'Akan Berlaku',       cls: 'st-akan',   urut: 3 },
    pengembangan: { label: 'Dalam Pengembangan', cls: 'st-dev',    urut: 4 },
    berakhir:     { label: 'Berakhir',           cls: 'st-end',    urut: 5 },
    perlu:        { label: 'Periode Belum Diisi', cls: 'st-tbd',   urut: 6 }
  };
  B.computeStatus = function (p, meta) {
    var t = B.today(meta);
    var thr = (meta && +meta.ambangSegeraBerakhirHari) || 30;
    var per = p.periode || {};
    var a = B.parseDate(per.mulai), b = B.parseDate(per.berakhir);
    var r = { key: 'aktif', daysLeft: null, daysToStart: null, progress: null, reason: '' };
    if (a && b) {
      var tot = Math.max(1, B.daysBetween(a, b));
      r.progress = Math.min(1, Math.max(0, B.daysBetween(a, t) / tot));
    }
    if (b) r.daysLeft = B.daysBetween(t, b);
    if (a) r.daysToStart = B.daysBetween(t, a);

    if (p.statusManual === 'pengembangan') { r.key = 'pengembangan'; r.reason = 'Ditetapkan manual pada data master'; }
    else if (p.statusManual === 'dihentikan') { r.key = 'berakhir'; r.reason = 'Dihentikan (ditetapkan manual)'; }
    else if (!a && !b) { r.key = 'perlu'; r.reason = 'Tanggal mulai dan berakhir belum diisi'; }
    else if (a && t < a) { r.key = 'akan'; r.reason = 'Mulai berlaku dalam ' + r.daysToStart + ' hari'; }
    else if (b && t > b) { r.key = 'berakhir'; r.reason = 'Berakhir ' + Math.abs(r.daysLeft) + ' hari lalu'; }
    else if (b && r.daysLeft <= thr) { r.key = 'segera'; r.reason = 'Sisa ' + r.daysLeft + ' hari (ambang ' + thr + ' hari)'; }
    else { r.key = 'aktif'; r.reason = b ? 'Sisa ' + r.daysLeft + ' hari' : 'Berlaku tanpa batas akhir'; }
    r.label = B.STATUS[r.key].label;
    r.cls = B.STATUS[r.key].cls;
    r.urut = B.STATUS[r.key].urut;
    return r;
  };
  B.remainingText = function (st) {
    if (st.key === 'pengembangan') return 'Belum diluncurkan';
    if (st.key === 'perlu') return 'Periode belum ditetapkan';
    if (st.key === 'akan') return 'Mulai dalam ' + st.daysToStart + ' hari';
    if (st.key === 'berakhir') return st.daysLeft !== null ? 'Berakhir ' + Math.abs(st.daysLeft) + ' hari lalu' : 'Tidak berlaku';
    if (st.daysLeft === null) return 'Tanpa batas akhir';
    if (st.daysLeft === 0) return 'Berakhir hari ini';
    return 'Sisa ' + st.daysLeft + ' hari';
  };

  /* ---------- Kelengkapan data (11 bagian halaman detail) ---------- */
  B.COMPLETENESS_FIELDS = [
    ['deskripsi', 'Deskripsi', 'Desk.'], ['latar', 'Latar & tujuan', 'Latar'], ['manfaat', 'Manfaat', 'Manf.'],
    ['segmen', 'Target & segmen', 'Segmen'], ['syarat', 'Persyaratan', 'Syarat'], ['mekanisme', 'Mekanisme', 'Mekan.'],
    ['periode', 'Periode', 'Periode'], ['tarif', 'Tarif / insentif', 'Tarif'], ['juknis', 'Juknis', 'Juknis'],
    ['dokumen', 'Dasar hukum & dokumen', 'Dasar'], ['pic', 'Penyusun / PIC', 'PIC']
  ];
  B.completeness = function (p) {
    var per = p.periode || {}, j = p.juknis || {}, pic = p.pic || {};
    var v = {
      deskripsi: p.deskripsiLengkap, latar: p.latarBelakang || p.tujuan, manfaat: p.manfaat,
      segmen: p.targetPelanggan || (p.segmenPelanggan || []).filter(B.filled).length, syarat: p.persyaratan, mekanisme: p.mekanisme,
      periode: per.mulai || per.berakhir, tarif: p.tarifInsentif, juknis: j.url && !j.isContoh ? j.url : null,
      dokumen: (p.dokumenPendukung || []).filter(B.filled).length || (p.dasarHukum || []).filter(B.filled).length ? 1 : null, pic: pic.nama
    };
    var cells = B.COMPLETENESS_FIELDS.map(function (f) { return { id: f[0], label: f[1], short: f[2], ok: B.filled(v[f[0]]) && v[f[0]] !== 0, partial: f[0] === 'juknis' && !!(j.url && j.isContoh) }; });
    var n = cells.filter(function (c) { return c.ok; }).length;
    return { cells: cells, filled: n, pct: Math.round(n / cells.length * 100) };
  };

  /* ---------- Periode & tahun katalog ---------- */
  B.overlaps = function (p, from, to) {
    var a = B.parseDate(p.periode && p.periode.mulai), b = B.parseDate(p.periode && p.periode.berakhir);
    if (!a && !b) return false;
    a = a || new Date(1900, 0, 1); b = b || new Date(2999, 11, 31);
    return a <= to && b >= from;
  };
  B.periodWindows = function (year) {
    function w(id, label, m1, m2) { return { id: id, label: label, from: new Date(year, m1, 1), to: new Date(year, m2 + 1, 0) }; }
    return [
      w('S1', 'Semester I (Jan–Jun)', 0, 5), w('S2', 'Semester II (Jul–Des)', 6, 11),
      w('TW1', 'Triwulan I (Jan–Mar)', 0, 2), w('TW2', 'Triwulan II (Apr–Jun)', 3, 5),
      w('TW3', 'Triwulan III (Jul–Sep)', 6, 8), w('TW4', 'Triwulan IV (Okt–Des)', 9, 11)
    ];
  };
  /** Produk tampil pada tahun Y jika periodenya beririsan dengan Y, atau belum punya periode / dalam pengembangan. */
  B.inYear = function (p, year) {
    if (!year) return true; /* 0 = semua tahun */
    if (p.statusManual === 'pengembangan') return true;
    var a = p.periode && p.periode.mulai, b = p.periode && p.periode.berakhir;
    if (!a && !b) return true;
    return B.overlaps(p, new Date(year, 0, 1), new Date(year, 11, 31));
  };
  /* ---------- Looker Studio (pencapaian produk) ---------- */
  B.lookerOk = function (u) { return typeof u === 'string' && /^https:\/\/(lookerstudio|datastudio)\.google\.com\//.test(u.trim()); };
  /** URL laporan Looker Studio → {embed, view}; opsional mengisi parameter laporan (mis. ds0.id_produk) via ?params= */
  B.lookerUrls = function (base, param, value) {
    if (!B.lookerOk(base)) return null;
    var u = base.trim().replace(/\/(u\/\d+\/)?reporting\//, '/reporting/');
    var view = u.replace('/embed/reporting/', '/reporting/');
    if (param && value != null) {
      var q = {}; q[param] = String(value);
      view += (view.indexOf('?') >= 0 ? '&' : '?') + 'params=' + encodeURIComponent(JSON.stringify(q));
    }
    return { view: view, embed: view.replace('/reporting/', '/embed/reporting/') };
  };
  B.yearLabel = function (y) { return y ? String(y) : 'Semua Tahun'; };
  B.availableYears = function (data) {
    var ys = {};
    ys[+data.meta.tahunKatalog || new Date().getFullYear()] = 1;
    (data.produk || []).forEach(function (p) {
      var a = B.parseDate(p.periode && p.periode.mulai), b = B.parseDate(p.periode && p.periode.berakhir);
      if (a && b) { for (var y = a.getFullYear(); y <= b.getFullYear() && y - a.getFullYear() < 10; y++) ys[y] = 1; }
      else if (a) ys[a.getFullYear()] = 1;
      else if (b) ys[b.getFullYear()] = 1;
    });
    return Object.keys(ys).map(Number).sort(function (x, y) { return y - x; });
  };

  /* ---------- Normalisasi & validasi data master ---------- */
  function obj(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function arr(v) { return Array.isArray(v) ? v : (B.filled(v) ? [v] : []); }
  B.normalize = function (raw) {
    var d = JSON.parse(JSON.stringify(raw || {}));
    d.meta = obj(d.meta);
    d.kategori = arr(d.kategori).map(function (k) { k = obj(k); k.urutan = +k.urutan || 99; return k; })
      .sort(function (a, b) { return a.urutan - b.urutan; });
    d.produk = arr(d.produk).map(function (p) {
      p = obj(p);
      ['manfaat', 'segmenPelanggan', 'persyaratan', 'mekanisme', 'riwayatJuknis', 'dokumenPendukung', 'dasarHukum', 'tags']
        .forEach(function (f) { p[f] = arr(p[f]); });
      p.periode = obj(p.periode); p.foto = obj(p.foto); p.juknis = obj(p.juknis); p.pic = obj(p.pic);
      return p;
    });
    return d;
  };
  B.validate = function (d) {
    var errors = [], warnings = [], ids = {};
    var katIds = {}; (d.kategori || []).forEach(function (k) {
      if (!B.filled(k.id)) errors.push('Ada kategori tanpa ID.');
      else if (katIds[k.id]) errors.push('ID kategori ganda: ' + k.id);
      katIds[k.id] = 1;
    });
    (d.produk || []).forEach(function (p, i) {
      var tag = '[' + (p.id || ('baris ' + (i + 1))) + '] ';
      if (!B.filled(p.id)) errors.push(tag + 'Product ID wajib diisi.');
      else if (ids[p.id]) errors.push(tag + 'Product ID ganda.');
      ids[p.id] = 1;
      if (!B.filled(p.nama)) errors.push(tag + 'Nama produk wajib diisi.');
      if (!katIds[p.kategoriId]) errors.push(tag + 'Kategori "' + (p.kategoriId || '-') + '" tidak terdaftar.');
      ['mulai', 'berakhir'].forEach(function (f) {
        var v = p.periode && p.periode[f];
        if (B.filled(v) && !B.parseDate(v)) errors.push(tag + 'Tanggal ' + f + ' tidak valid (format YYYY-MM-DD): ' + v);
      });
      var a = B.parseDate(p.periode && p.periode.mulai), b = B.parseDate(p.periode && p.periode.berakhir);
      if (a && b && b < a) errors.push(tag + 'Tanggal berakhir lebih awal dari tanggal mulai.');
      if (p.juknis && B.filled(p.juknis.url) && !B.isSafeUrl(p.juknis.url)) errors.push(tag + 'URL juknis tidak diizinkan.');
      if (p.sumberData === 'resmi') {
        if (!B.filled(p.juknis && p.juknis.url)) warnings.push(tag + 'Produk resmi belum memiliki URL juknis.');
        if (!B.filled(p.pic && p.pic.nama)) warnings.push(tag + 'PIC produk belum diisi.');
        if (p.juknis && p.juknis.isContoh) warnings.push(tag + 'Produk resmi masih memakai dokumen contoh.');
      }
      if (p.juknis && B.filled(p.juknis.url) && !B.filled(p.juknis.nomor)) warnings.push(tag + 'Juknis tersedia tetapi nomor juknis kosong.');
    });
    return { errors: errors, warnings: warnings };
  };

  /** Ambil data: dari file master, atau draft admin bila URL memuat ?preview=draft */
  B.loadData = function () {
    var source = 'file', raw = window.BOOKLET_DATA;
    if (/[?&]preview=draft/.test(window.location.search)) {
      var dr = B.storage.get(B.DRAFT_KEY);
      if (dr) { try { raw = JSON.parse(dr).data; source = 'draft'; } catch (e) { /* pakai file */ } }
    }
    if (!raw) return { data: null, source: 'none' };
    var d = B.normalize(raw);
    if (window.BOOKLET_EMBEDDED_FILES) B.applyEmbedded(d);
    return { data: d, source: source };
  };

  B._names = {};
  /** Nama file saat diunduh (blob URL tidak membawa nama asli). */
  B.dlName = function (u) { return B._names[u] || String(u || '').split('/').pop().split('?')[0] || 'dokumen.pdf'; };
  /** Versi satu-file: path dokumen lokal diganti blob URL dari file yang disematkan. */
  B.applyEmbedded = function (d) {
    var files = window.BOOKLET_EMBEDDED_FILES, cache = {};
    function res(u) {
      if (!u || !files[u]) return u;
      if (!cache[u]) {
        var f = files[u], bin = atob(f.b64), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        cache[u] = URL.createObjectURL(new Blob([arr], { type: f.type }));
        B._names[cache[u]] = u.split('/').pop();
      }
      return cache[u];
    }
    d.produk.forEach(function (p) {
      p.juknis.url = res(p.juknis.url); p.foto.url = res(p.foto.url);
      p.riwayatJuknis.forEach(function (h) { h.url = res(h.url); });
      p.dokumenPendukung.forEach(function (x) { x.url = res(x.url); x.urlAsli = res(x.urlAsli); });
    });
    d.meta.logoUrl = res(d.meta.logoUrl);
    ((d.meta.capaian || {}).item || []).forEach(function (x) { x.banner = res(x.banner); (x.rincian || []).forEach(function (r) { r.banner = res(r.banner); }); });
  };

  B.serializeJs = function (data) {
    return '/*\n * DATA MASTER — BOOKLET DIGITAL PRODUK NIAGA PLN\n' +
      ' * Diekspor dari admin.html pada ' + new Date().toISOString() + '\n' +
      ' * Isi setelah "window.BOOKLET_DATA =" adalah JSON murni.\n */\n' +
      'window.BOOKLET_DATA = ' + JSON.stringify(data, null, 2) + ';\n';
  };
  B.parseImport = function (text) {
    var t = String(text).trim();
    var m = /^\s*window\.BOOKLET_DATA\s*=/m.exec(t); // baris penugasan, bukan teks di komentar
    if (m) { t = t.slice(m.index + m[0].length).trim().replace(/;\s*$/, ''); }
    return JSON.parse(t);
  };

  /* ---------- Ikon SVG (garis sederhana, 24x24) ---------- */
  var P = {
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    ev: '<rect x="3" y="4" width="10" height="16" rx="2"/><path d="M7 8h2l-2 4h3l-3 4"/><path d="M13 9h3a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z"/><path d="m9 12 2 2 4-4"/>',
    leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19c3-4 6-6 10-8"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
    stove: '<rect x="4" y="10" width="16" height="10" rx="2"/><circle cx="9" cy="15" r="2"/><circle cx="15" cy="15" r="2"/><path d="M8 3c0 2 2 2 2 4M14 3c0 2 2 2 2 4"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    trending: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 20c0-3-2-5-5-5.7"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    alert: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.5v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4V4zM20 4h-6a3 3 0 0 0-3 3"/><path d="M20 4v14h-7"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8L3 5z"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    flow: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M6 9v4a2 2 0 0 0 2 2h7"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.7-2.7-3-6-3"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 8v4l3 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    upload: '<path d="M12 21V9"/><path d="m7 14 5-5 5 5"/><path d="M5 3h14"/>',
    save: '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v6h8M7 21v-7h10v7"/>'
  };
  B.ICONS = Object.keys(P);
  B.icon = function (name, size, cls) {
    var s = size || 18;
    return '<svg class="ic ' + (cls || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (P[name] || P.bolt) + '</svg>';
  };
})();
