/*
 * Gerbang login Booklet Digital Produk Niaga PLN (versi GitHub Pages).
 * Data (data/products.enc) dan dokumen (docs/**.enc) terenkripsi AES-256-GCM.
 * Kunci data dibungkus per akun dengan kunci turunan PBKDF2-SHA256 dari kata sandi (auth.json).
 */
(function () {
  'use strict';
  var KEY_STORE = 'booklet_k';
  var te = new TextEncoder(), td = new TextDecoder();
  var cs = window.crypto && window.crypto.subtle;
  var dataKey = null, AUTH = null, resolveGate;
  window.BOOKLET_GATE = new Promise(function (r) { resolveGate = r; });

  function b64(a) { var s = ''; a = new Uint8Array(a); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }

  function getAuth() {
    if (AUTH) return Promise.resolve(AUTH);
    return fetch('auth.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('auth'); return r.json(); }).then(function (j) { AUTH = j; return j; });
  }
  function decryptBuf(key, buf) {
    buf = new Uint8Array(buf);
    return cs.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
  }
  function importData(raw) { return cs.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt']); }

  function unwrap(user, pass) {
    return getAuth().then(function (A) {
      var u = String(user || '').trim().toLowerCase(), acc = A.akun[u];
      if (!acc) throw new Error('cred');
      return cs.importKey('raw', te.encode(u + '\u0000' + pass), 'PBKDF2', false, ['deriveKey']).then(function (base) {
        return cs.deriveKey({ name: 'PBKDF2', salt: unb64(acc.salt), iterations: A.iterasi, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      }).then(function (kek) {
        return cs.decrypt({ name: 'AES-GCM', iv: unb64(acc.iv) }, kek, unb64(acc.wk));
      }).catch(function () { throw new Error('cred'); });
    });
  }

  function openData(raw) {
    return importData(raw).then(function (k) {
      dataKey = k;
      return fetch('data/products.enc', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('data'); return r.arrayBuffer(); })
        .then(function (b) { return decryptBuf(k, b); });
    }).then(function (plain) {
      var s = document.createElement('script');
      s.text = td.decode(plain);
      document.head.appendChild(s);
      if (!window.BOOKLET_DATA) throw new Error('data');
    });
  }

  /* ---------- Dokumen terenkripsi ---------- */
  var cache = {};
  function docBlob(url) {
    if (cache[url]) return Promise.resolve(cache[url]);
    return fetch(url + '.enc').then(function (r) { if (!r.ok) throw new Error('doc'); return r.arrayBuffer(); })
      .then(function (b) { return decryptBuf(dataKey, b); })
      .then(function (plain) {
        var type = /\.pdf$/i.test(url) ? 'application/pdf' : /\.docx$/i.test(url) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/octet-stream';
        var bu = URL.createObjectURL(new Blob([plain], { type: type }));
        var B = window.Booklet; if (B) { B._names = B._names || {}; B._names[bu] = (B.dlName ? B.dlName(url) : url.split('/').pop()); }
        cache[url] = bu; return bu;
      });
  }
  function isDoc(u) { return /^docs\//.test(u || ''); }
  function toast(m) { var B = window.Booklet; if (B && B.ui && B.ui.toast) B.ui.toast(m); }
  document.addEventListener('click', function (e) {
    if (!dataKey) return;
    var pv = e.target.closest('[data-act="preview"]');
    if (pv && isDoc(pv.getAttribute('data-url'))) {
      e.preventDefault(); e.stopPropagation();
      var u = pv.getAttribute('data-url'); toast('Membuka dokumen…');
      docBlob(u).then(function (bu) { window.Booklet.ui.openPreview(bu, pv.getAttribute('data-title'), pv.getAttribute('data-meta')); })
        .catch(function () { toast('Dokumen tidak dapat dibuka.'); });
      return;
    }
    var a = e.target.closest('a[href^="docs/"]');
    if (a) {
      e.preventDefault(); e.stopPropagation();
      var href = a.getAttribute('href'); toast('Menyiapkan dokumen…');
      docBlob(href).then(function (bu) {
        var t = document.createElement('a'); t.href = bu; t.download = window.Booklet.dlName(href); document.body.appendChild(t); t.click(); t.remove();
      }).catch(function () { toast('Dokumen tidak dapat dibuka.'); });
    }
  }, true);

  /* ---------- Tampilan login ---------- */
  function logout() { ss(KEY_STORE, null); location.reload(); }
  function addLogout() {
    var box = document.querySelector('.bz-actions');
    if (!box || box.querySelector('.gate-out')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'gate-out'; b.title = 'Keluar'; b.textContent = 'Keluar';
    b.addEventListener('click', logout); box.appendChild(b);
  }
  function done() {
    var ov = document.getElementById('gate'); if (ov) ov.remove();
    document.documentElement.classList.remove('gate-lock');
    resolveGate();
    new MutationObserver(addLogout).observe(document.getElementById('topbar'), { childList: true, subtree: true }); addLogout();
  }
  function showLogin() {
    var ov = document.getElementById('gate'); ov.hidden = false;
    var f = ov.querySelector('form'), err = ov.querySelector('.gate-err'), btn = ov.querySelector('button[type=submit]');
    ov.querySelector('#gate-u').focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault(); err.textContent = ''; btn.disabled = true; btn.textContent = 'Memeriksa…';
      unwrap(f.u.value, f.p.value).then(function (raw) {
        return openData(raw).then(function () { ss(KEY_STORE, b64(raw)); done(); });
      }).catch(function (x) {
        err.textContent = x && x.message === 'cred' ? 'Nama pengguna atau kata sandi salah.' : 'Data tidak dapat dimuat. Coba muat ulang halaman.';
        btn.disabled = false; btn.textContent = 'Masuk'; f.p.value = ''; f.p.focus();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!cs) { document.getElementById('gate').hidden = false; document.querySelector('.gate-err').textContent = 'Browser tidak mendukung. Gunakan Chrome, Edge, Firefox, atau Safari terbaru.'; return; }
    var saved = ss(KEY_STORE);
    if (saved) {
      openData(unb64(saved)).then(done).catch(function () { ss(KEY_STORE, null); showLogin(); });
    } else showLogin();
  });
})();
