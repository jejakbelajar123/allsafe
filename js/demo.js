/* ============================================================================
   ALLSAFE — Mode DEMO (adaptor peramban). Logika bisnis yang SAMA dengan server
   dijalankan di peramban dengan database memori + localStorage, sehingga
   aplikasi dapat dicoba tanpa backend. Dimuat HANYA bila mode demo aktif.
   Juga dipakai uji Node (tanpa DOM).
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};

CC.sha256 = function (ascii) {
  function rr(v, n) { return (v >>> n) | (v << (32 - n)); }
  var K = [], H = [], i, j, p = 2, cand = 0;
  while (K.length < 64) { var prime = true; for (j = 2; j * j <= p; j++) if (p % j === 0) { prime = false; break; } if (prime) { if (H.length < 8) H.push((Math.pow(p, 1 / 2) * 4294967296) | 0); K.push((Math.pow(p, 1 / 3) * 4294967296) | 0); } p++; }
  var s = unescape(encodeURIComponent(ascii)), words = [], bitLen = s.length * 8;
  s += '\x80'; while (s.length % 64 - 56) s += '\x00';
  for (i = 0; i < s.length; i++) { j = s.charCodeAt(i); words[i >> 2] |= j << ((3 - i) % 4) * 8; }
  words[words.length] = (bitLen / 4294967296) | 0; words[words.length] = bitLen;
  var hash = H.slice(0);
  for (j = 0; j < words.length;) {
    var w = words.slice(j, j += 16), old = hash.slice(0);
    for (i = 0; i < 64; i++) {
      var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
      var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + K[i] + (w[i] = i < 16 ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
      var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(t1 + t2) | 0].concat(hash); hash[4] = (hash[4] + t1) | 0; hash.length = 8;
    }
    for (i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
  }
  var hex = ''; for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; hex += (b < 16 ? '0' : '') + b.toString(16); }
  return hex;
};

/* Pabrik env demo. opsi: { simpan(teks), muat() → teks|null, simpanBerkas, latensi } */
CC.buatEnvDemo = function (opsi) {
  opsi = opsi || {};
  var DB = {}, idx = {}, nq = 0, secret = 'demo-secret-allsafe';
  var tabel = function (t) { if (!DB[t]) { DB[t] = []; idx[t] = null; } return DB[t]; };
  var indeks = function (t) { var rows = tabel(t); if (!idx[t] || idx[t].n !== rows.length) { var m = {}; rows.forEach(function (r, i) { m[r.id] = i; }); idx[t] = { m: m, n: rows.length }; } return idx[t].m; };
  var kotor = false, tulisDebounce = null;
  var persist = function () { if (!opsi.simpan) return; kotor = true; clearTimeout(tulisDebounce); tulisDebounce = setTimeout(function () { if (kotor) { try { opsi.simpan(JSON.stringify(DB)); } catch (e) { } kotor = false; } }, 300); };
  var berkas = {};
  var env = {
    db: {
      all: function (t) { return tabel(t); },
      get: function (t, id) { var i = indeks(t)[id]; return i === undefined ? null : DB[t][i]; },
      insert: function (t, rows) { var a = tabel(t); rows.forEach(function (r) { var o = {}; Object.keys(r).forEach(function (k) { o[k] = r[k] === undefined || r[k] === null ? '' : (typeof r[k] === 'object' ? JSON.stringify(r[k]) : r[k]); }); a.push(o); }); persist(); },
      update: function (t, id, patch) { var r = env.db.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t); Object.keys(patch).forEach(function (k) { r[k] = patch[k] === undefined || patch[k] === null ? '' : patch[k]; }); persist(); }
    },
    now: function () { return new Date(); },
    uuid: function () { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); },
    hmac: function (s) { return CC.u.b64e(CC.sha256(secret + '|' + s)).slice(0, 43); },
    hashPin: function (pin, salt) { return CC.sha256(salt + ':' + pin); },
    acak: function (n) { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < n; i++) s += A[Math.floor(Math.random() * A.length)]; return s; },
    lock: function (fn) { return fn(); },
    nq: function (n) { nq += n || 1; },
    log: function (m) { if (typeof console !== 'undefined') console.warn(m); },
    simpanBerkas: function (b) { var id = 'demo-' + env.uuid().slice(0, 12); berkas[id] = { mime: b.mime, data: b.data }; if (opsi.simpanBerkas) opsi.simpanBerkas(id, berkas[id]); return { id: id, nama: b.nama }; },
    ambilBerkas: function (id) { var b = berkas[id] || (opsi.muatBerkas ? opsi.muatBerkas(id) : null); if (!b) throw CC.galat('NOT_FOUND', 'Berkas tidak tersedia di mode demo.'); return b; }
  };
  env._DB = DB; env._ambilNq = function () { var n = nq; nq = 0; return n; };
  env.isi = function () {
    Object.keys(CC.SKEMA).forEach(tabel);
    var awal = CC.dataAwal(); Object.keys(awal).forEach(function (t) { env.db.insert(t, awal[t]); });
    var c = CC.dataContoh('123456');
    Object.keys(c).forEach(function (t) { if (t === 'Settings') c[t].forEach(function (r) { if (env.db.get('Settings', r.id)) env.db.update('Settings', r.id, { value: r.value }); else env.db.insert('Settings', [r]); }); else env.db.insert(t, c[t]); });
    /* foto ilustrasi untuk data contoh (SVG buatan sendiri) */
    if (CC.fotoDemo) env.db.all('CAPA').forEach(function (r) {
      var b = env.simpanBerkas({ nama: 'before.svg', mime: 'image/svg+xml', data: CC.fotoDemo(r.kategori, false) }).id, patch = { foto_before: b };
      if (r.status === 'Pending Close Validation' || r.status === 'Closed') patch.foto_after = env.simpanBerkas({ nama: 'after.svg', mime: 'image/svg+xml', data: CC.fotoDemo(r.kategori, true) }).id;
      env.db.update('CAPA', r.id, patch);
      var o = env.db.get('Observasi', r.sumber_id); if (o) env.db.update('Observasi', o.id, { foto: b });
    });
    /* satu laporan bulanan bulan lalu yang sudah disetujui (terlihat oleh klien) */
    var t = new Date(), d1 = CC.u.fmt(new Date(t.getFullYear(), t.getMonth() - 1, 1)), d2 = CC.u.fmt(new Date(t.getFullYear(), t.getMonth(), 0));
    var lap = CC.buatLaporan({ user: { id: 'U-HSE1' } }, 'Bulanan', d1, d2);
    env.db.update('Laporan', lap.id, { status: 'Disetujui', approver: 'U-HSE1', klien: 'Ya', pdf: '' });
  };
  env.muat = function () {
    var raw = opsi.muat ? opsi.muat() : null;
    if (raw) { try { var o = JSON.parse(raw); Object.keys(o).forEach(function (t) { DB[t] = o[t]; idx[t] = null; }); Object.keys(CC.SKEMA).forEach(tabel); return true; } catch (e) { } }
    return false;
  };
  return env;
};

/* Server tiruan: kontrak sama dengan doPost GAS (batch, _sesudah, ms, v, cached, nq) */
CC.buatServerDemo = function (env) {
  var BACA_SAJA = function (a) { var d = CC.A[a]; return d && !d.tulis; };
  var jalan = function (req) { CC.env = env; return CC.handle(req); };
  return {
    panggil: function (req) {
      var t0 = Date.now(), res;
      if (req.action === 'batch') {
        res = { ok: true, data: ((req.payload && req.payload.calls) || []).slice(0, 10).map(function (c) { return BACA_SAJA(c.action) ? jalan({ action: c.action, token: req.token, payload: c.payload || {} }) : { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; }) };
      } else {
        var p = req.payload || {}, sesudah = p._sesudah; if (sesudah) delete p._sesudah;
        res = jalan(req);
        if (res.ok && sesudah) { var tok = res.tokenBaru || (res.data && res.data.token) || req.token; res.sesudah = sesudah.slice(0, 6).map(function (c) { return BACA_SAJA(c[0]) ? jalan({ action: c[0], token: tok, payload: c[1] || {} }) : { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; }); }
      }
      res.ms = Date.now() - t0; res.v = CC.VERSI + '-demo';
      return JSON.parse(JSON.stringify(res));
    }
  };
};

/* Ilustrasi foto lapangan (SVG orisinal) untuk mode demo: sebelum = kondisi tidak aman, sesudah = sudah diperbaiki */
CC.fotoDemo = (function () {
  var b64 = typeof btoa === 'function' ? function (x) { return btoa(unescape(encodeURIComponent(x))); } : (typeof Buffer !== 'undefined' ? function (x) { return Buffer.from(x, 'utf8').toString('base64'); } : null);
  if (!b64) return null;
  return function (kat, sesudah) {
    var warna = { 'Working at Height': '#8FB3E8', 'Electrical': '#9AA7B8', 'Chemical': '#A9C7A1', 'Housekeeping': '#D8C6A4', 'PPE': '#B9B2D9', 'Hot Work': '#E3B19C', 'Lifting': '#C9C29A' }[kat] || '#B8C4D6';
    var obj = kat === 'Working at Height' ? '<rect x="70" y="60" width="8" height="140" fill="#5B6B80"/><rect x="230" y="60" width="8" height="140" fill="#5B6B80"/><rect x="70" y="110" width="168" height="10" fill="#7C8796"/>' + (sesudah ? '<rect x="70" y="78" width="168" height="6" fill="#F59E0B"/><rect x="70" y="94" width="168" height="6" fill="#F59E0B"/>' : '<rect x="160" y="78" width="78" height="6" fill="#F59E0B"/>')
      : kat === 'Electrical' ? '<rect x="100" y="55" width="120" height="145" rx="6" fill="#6B7280"/><rect x="112" y="68" width="96" height="70" rx="4" fill="#4B5563"/>' + (sesudah ? '<rect x="150" y="138" width="20" height="62" fill="#111827"/>' : '<path d="M160 138 C150 160 175 170 158 200" stroke="#111827" stroke-width="6" fill="none"/><path d="M166 160 l10 -6 l-4 12 z" fill="#FACC15"/>')
      : kat === 'Chemical' ? '<ellipse cx="160" cy="170" rx="80" ry="18" fill="' + (sesudah ? '#9CA3AF' : '#7C5A2E') + '"/><rect x="128" y="80" width="64" height="90" rx="8" fill="#2563EB"/><rect x="128" y="100" width="64" height="8" fill="#1E40AF"/>'
      : kat === 'Housekeeping' ? (sesudah ? '<rect x="40" y="170" width="240" height="8" fill="#FACC15"/><rect x="200" y="110" width="70" height="60" fill="#A16207"/>' : '<rect x="80" y="130" width="60" height="40" fill="#A16207" transform="rotate(-12 110 150)"/><rect x="150" y="140" width="70" height="30" fill="#92400E" transform="rotate(8 185 155)"/><rect x="200" y="120" width="40" height="50" fill="#B45309"/>')
      : kat === 'Hot Work' ? '<rect x="140" y="90" width="40" height="110" rx="18" fill="' + (sesudah ? '#16A34A' : '#DC2626') + '"/>' + (sesudah ? '<rect x="130" y="120" width="60" height="6" fill="#111827"/>' : '') + '<rect x="150" y="78" width="20" height="14" fill="#6B7280"/>'
      : '<rect x="110" y="80" width="100" height="110" rx="10" fill="#64748B"/><circle cx="160" cy="120" r="22" fill="' + (sesudah ? '#16A34A' : '#DC2626') + '"/>';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220"><defs><linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF1FB"/><stop offset="1" stop-color="' + warna + '"/></linearGradient></defs><rect width="320" height="220" fill="url(#l)"/><rect y="190" width="320" height="30" fill="#8A96A8"/>' + obj +
      '<rect x="10" y="10" rx="6" width="' + (sesudah ? 74 : 82) + '" height="24" fill="' + (sesudah ? '#16A34A' : '#DC2626') + '"/><text x="18" y="27" font-family="Arial" font-size="13" font-weight="700" fill="#fff">' + (sesudah ? 'SESUDAH' : 'SEBELUM') + '</text></svg>';
    return b64(svg);
  };
})();
