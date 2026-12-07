/* ============================================================================
   ALLSAFE — Inti logika: utilitas, galat, registry aksi, token sesi HMAC, RBAC,
   audit, notifikasi (antrean), autentikasi, referensi, notifikasi in-app.
   Murni: hanya memakai CC.env (db, now, uuid, hmac, hashPin, lock, ...).
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {};

/* ---------------- Utilitas ---------------- */
CC.u = {
  pad: function (n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; },
  fmt: function (d, jam) {
    if (!d) return '';
    var s = d.getFullYear() + '-' + CC.u.pad(d.getMonth() + 1) + '-' + CC.u.pad(d.getDate());
    return jam ? s + ' ' + CC.u.pad(d.getHours()) + ':' + CC.u.pad(d.getMinutes()) + (jam === 's' ? ':' + CC.u.pad(d.getSeconds()) : '') : s;
  },
  sekarang: function () { return CC.u.fmt(CC.env.now(), 's'); },
  hariIni: function () { return CC.u.fmt(CC.env.now()); },
  parse: function (s) {
    if (!s) return null; if (s instanceof Date) return s;
    var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  },
  tambahHari: function (tgl, n) { var d = CC.u.parse(tgl) || CC.env.now(); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return CC.u.fmt(d); },
  selisihHari: function (a, b) { var x = CC.u.parse(a), y = CC.u.parse(b); if (!x || !y) return 0; x = new Date(x.getFullYear(), x.getMonth(), x.getDate()); y = new Date(y.getFullYear(), y.getMonth(), y.getDate()); return Math.round((y - x) / 864e5); },
  num: function (v, def) { var n = parseFloat(String(v === undefined || v === null ? '' : v).replace(',', '.')); return isNaN(n) ? (def === undefined ? 0 : def) : n; },
  json: function (s, def) { if (s && typeof s === 'object') return s; try { return s ? JSON.parse(s) : def; } catch (e) { return def; } },
  js: function (o) { return JSON.stringify(o === undefined ? null : o); },
  str: function (v, max) { v = v === undefined || v === null ? '' : String(v).trim(); return max ? v.slice(0, max) : v; },
  daftar: function (v) { if (Array.isArray(v)) return v.filter(Boolean).map(String); return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); },
  haversine: function (lat1, lng1, lat2, lng2) {
    var R = 6371000, r = Math.PI / 180, dLat = (lat2 - lat1) * r, dLng = (lng2 - lng1) * r;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  },
  isi: function (tpl, v) { return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] === undefined || v[k] === null ? '' : String(v[k]); }); },
  hp08: function (hp) { var s = String(hp || '').replace(/[^\d+]/g, ''); if (s.indexOf('+62') === 0) s = '0' + s.slice(3); else if (s.indexOf('62') === 0) s = '0' + s.slice(2); else if (s && s[0] === '8') s = '0' + s; return s; },
  hp62: function (hp) { var s = CC.u.hp08(hp); return s ? '62' + s.slice(1) : ''; },
  hpValid: function (hp) { return /^08\d{7,12}$/.test(CC.u.hp08(hp)); },
  emailValid: function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim()); },
  samaAman: function (a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; },
  b64e: function (str) {
    var utf = unescape(encodeURIComponent(str)), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', o = '', i;
    for (i = 0; i < utf.length; i += 3) {
      var a = utf.charCodeAt(i), b = utf.charCodeAt(i + 1), c = utf.charCodeAt(i + 2), n = (a << 16) | ((b || 0) << 8) | (c || 0);
      o += A[(n >> 18) & 63] + A[(n >> 12) & 63] + (isNaN(b) ? '' : A[(n >> 6) & 63]) + (isNaN(c) ? '' : A[n & 63]);
    }
    return o;
  },
  b64d: function (s) {
    var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', o = '', buf = 0, bits = 0;
    for (var i = 0; i < s.length; i++) { var v = A.indexOf(s[i]); if (v < 0) continue; buf = (buf << 6) | v; bits += 6; if (bits >= 8) { bits -= 8; o += String.fromCharCode((buf >> bits) & 255); } }
    return decodeURIComponent(escape(o));
  },
  grup: function (rows, kunci) { var o = {}; rows.forEach(function (r) { var k = typeof kunci === 'function' ? kunci(r) : r[kunci]; (o[k] = o[k] || []).push(r); }); return o; },
  hitung: function (rows, kunci) { var o = {}; rows.forEach(function (r) { var k = typeof kunci === 'function' ? kunci(r) : r[kunci]; if (k === undefined || k === '') k = 'Lainnya'; o[k] = (o[k] || 0) + 1; }); return o; }
};

/* ---------------- Galat ---------------- */
CC.galat = function (code, message, fields) { var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e; };
CC.wajib = function (p, daftar) {
  var f = {};
  Object.keys(daftar).forEach(function (k) { var v = p[k]; if (v === undefined || v === null || String(v).trim() === '' || (Array.isArray(v) && !v.length)) f[k] = daftar[k] + ' wajib diisi.'; });
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
};

/* ---------------- Registry aksi ---------------- */
/* def: { modul, perlu:'v|c|e|a|d', tulis, publik, kunci(false = tulis tanpa lock), level (maks level peran), fn(ctx, p) } */
CC.aksi = function (nama, def) { CC.A[nama] = def; };

CC.handle = function (req) {
  try {
    var a = CC.A[req.action];
    if (!a) throw CC.galat('VALIDATION', 'Aksi tidak dikenal: ' + req.action);
    var ctx = { p: req.payload || {}, sesi: {} };
    if (!a.publik) {
      var u = CC.verifikasiToken(req.token, ctx.sesi);
      if (!u) throw CC.galat('AUTH_REQUIRED', 'Sesi berakhir. Silakan masuk kembali.');
      ctx.user = u;
      ctx.izin = CC.izinUser(u);
      if (a.level && CC.levelUser(u) > a.level) throw CC.galat('FORBIDDEN', 'Anda tidak memiliki akses ke fitur ini.');
      if (a.modul && a.perlu) ctx.scope = CC.cek(ctx, a.modul, a.perlu);
    }
    var jalan = function () { return a.fn(ctx, ctx.p); };
    var data = (a.tulis && a.kunci !== false) ? CC.env.lock(jalan) : jalan();
    var res = { ok: true, data: data === undefined ? null : data };
    if (ctx.sesi.tokenBaru) res.tokenBaru = ctx.sesi.tokenBaru;
    return res;
  } catch (e) {
    var code = e.code || 'SERVER';
    if (code === 'SERVER' && CC.env.log) CC.env.log('GALAT ' + req.action + ': ' + (e.stack || e.message));
    return { ok: false, error: { code: code, message: code === 'SERVER' ? 'Terjadi kesalahan server: ' + e.message : e.message, fields: e.fields || null } };
  }
};

/* ---------------- Tabel bantu ---------------- */
CC.db = function () { return CC.env.db; };
CC.semua = function (t) { return CC.env.db.all(t).filter(function (r) { return !r.hapus; }); };
CC.ambil = function (t, id) { var r = CC.env.db.get(t, id); return r && !r.hapus ? r : null; };
CC.wajibAda = function (t, id, label) { var r = CC.ambil(t, id); if (!r) throw CC.galat('NOT_FOUND', (label || 'Data') + ' tidak ditemukan.'); return r; };

CC.setting = function (k, def) {
  var r = CC.env.db.get('Settings', k);
  if (r && r.value !== '' && r.value !== undefined) return String(r.value);
  if (CC.SETTING_BAWAAN[k]) return CC.SETTING_BAWAAN[k][0];
  return def === undefined ? '' : def;
};
CC.settingNum = function (k) { return CC.u.num(CC.setting(k), 0); };

/* ID tampilan: PREFIX-YYYY-00001 (dihitung dari isi tabel di dalam kunci → aman bersamaan) */
CC.idBaru = function (tabel, prefix, digit, tanpaTahun) {
  var awal = prefix + '-' + (tanpaTahun ? '' : CC.env.now().getFullYear() + '-'), maks = 0;
  CC.env.db.all(tabel).forEach(function (r) { var id = String(r.id || ''); if (id.indexOf(awal) === 0) { var n = parseInt(id.slice(awal.length), 10); if (n > maks) maks = n; } });
  return awal + CC.u.pad(maks + 1, digit || 5);
};
CC.uid = function () { return CC.env.uuid().replace(/-/g, '').slice(0, 12); };

/* ---------------- Token sesi HMAC (tanpa penyimpanan) ---------------- */
CC.buatToken = function (u) {
  var now = CC.env.now().getTime(), jam = u.role === 'PEKERJA' ? 12 : 8;
  var body = CC.u.b64e(JSON.stringify({ u: u.id, r: u.role, i: now, x: now + jam * 3600e3 }));
  return body + '.' + CC.env.hmac(body);
};
CC.verifikasiToken = function (t, sesi) {
  try {
    var parts = String(t || '').split('.');
    if (parts.length !== 2 || !CC.u.samaAman(CC.env.hmac(parts[0]), parts[1])) return null;
    var p = JSON.parse(CC.u.b64d(parts[0])), now = CC.env.now().getTime();
    if (!p.x || p.x < now) return null;
    var u = CC.env.db.get('Users', p.u);
    if (!u || u.status !== 'Aktif') return null;
    if (u.sesi_rev && p.i < CC.u.num(u.sesi_rev)) return null;      // sesi dicabut (ganti PIN / reset)
    if (sesi && now - p.i > (p.x - p.i) / 2) sesi.tokenBaru = CC.buatToken(u);   // sliding session
    return u;
  } catch (e) { return null; }
};

/* ---------------- RBAC ---------------- */
CC.levelUser = function (u) { if (u.role === 'SUPERADMIN') return 1; var r = CC.env.db.get('Roles', u.role); return r ? CC.u.num(r.level, 4) : 4; };
CC.izinUser = function (u) {
  var m = {};
  if (u.role === 'SUPERADMIN') { CC.MODUL.forEach(function (x) { m[x.k] = { v: 1, c: 1, e: 1, a: 1, d: 1, scope: 'ALL' }; }); return m; }
  CC.env.db.all('Permissions').forEach(function (r) {
    if (r.role !== u.role) return;
    var b = function (x) { return x === true || x === 1 || String(x).toUpperCase() === 'TRUE' || x === '1' ? 1 : 0; };
    m[r.modul] = { v: b(r.v), c: b(r.c), e: b(r.e), a: b(r.a), d: b(r.d), scope: r.scope || 'OWN' };
  });
  return m;
};
CC.boleh = function (ctx, modul, aksi) { var z = ctx.izin && ctx.izin[modul]; return z && z[aksi || 'v'] ? z.scope : null; };
CC.cek = function (ctx, modul, aksi) {
  var s = CC.boleh(ctx, modul, aksi);
  if (!s) throw CC.galat('FORBIDDEN', 'Anda tidak memiliki izin untuk tindakan ini.');
  return s;
};
CC.zonaUser = function (u) { return CC.u.daftar(u.zona); };
/* opt: { zona: 'zona', own: ['pelapor','pic'] } */
CC.dalamScope = function (ctx, scope, row, opt) {
  if (scope === 'ALL') return true;
  var me = ctx.user.id, own = (opt.own || []).some(function (f) { return CC.u.daftar(row[f]).indexOf(me) > -1; });
  if (own) return true;
  if (scope === 'ZONE' && opt.zona) { var z = CC.zonaUser(ctx.user); return z.indexOf(String(row[opt.zona])) > -1; }
  return false;
};
CC.saring = function (ctx, scope, rows, opt) { return scope === 'ALL' ? rows : rows.filter(function (r) { return CC.dalamScope(ctx, scope, r, opt); }); };

/* ---------------- Audit ---------------- */
CC.audit = function (ctx, modul, aksi, ref, ringkasan) {
  CC.env.db.insert('AuditLog', [{ id: CC.uid(), waktu: CC.u.sekarang(), user: ctx.user ? ctx.user.id : '-', modul: modul, aksi: aksi, ref: ref || '', ringkasan: CC.u.str(ringkasan, 300) }]);
};

/* ---------------- Ringkas user ---------------- */
CC.namaUser = function (id) { var u = id ? CC.env.db.get('Users', id) : null; return u ? u.nama : (id || '-'); };
CC.namaZona = function (id) { var z = id ? CC.env.db.get('Zones', id) : null; return z ? z.nama : (id || '-'); };
CC.profil = function (u) {
  var r = CC.env.db.get('Roles', u.role);
  return { id: u.id, nik: u.nik, nama: u.nama, jabatan: u.jabatan, role: u.role, role_nama: r ? r.nama : u.role, perusahaan: u.perusahaan,
    zona: CC.zonaUser(u), hp: u.hp, email: u.email, foto: u.foto, induksi: u.induksi, level: CC.levelUser(u) };
};
CC.usersPeran = function (roles) { return CC.env.db.all('Users').filter(function (u) { return u.status === 'Aktif' && roles.indexOf(u.role) > -1; }); };

/* ---------------- Notifikasi: in-app + antrean WA/Email (tanpa kirim di jalur respons) ---------------- */
CC.matriksNotif = function () {
  var m = {}, ov = CC.u.json(CC.setting('notif_matriks'), {});
  Object.keys(CC.EVENTS).forEach(function (k) { var e = CC.EVENTS[k], o = ov[k] || {}; m[k] = { wa: o.wa === undefined ? e.wa : !!o.wa, email: o.email === undefined ? e.email : !!o.email, subjek: o.subjek || e.subjek, pesan: o.pesan || e.pesan, label: e.label }; });
  return m;
};
CC.tautan = function (path) { var b = CC.setting('app_url'); return b ? b.replace(/\/+$/, '') + '/#/' + path : ''; };
CC.notif = function (event, penerima, vars, ref, path, inapp) {
  var m = CC.matriksNotif()[event]; if (!m) return 0;
  var waOn = CC.setting('notif_wa_aktif') === 'on', emOn = CC.setting('notif_email_aktif') === 'on';
  var rows = [], inRows = [], now = CC.u.sekarang(), seen = {};
  var dasar = { proyek: CC.setting('nama_proyek'), link: CC.tautan(path || '') };
  (penerima || []).forEach(function (p) {
    if (!p) return; var kunci = p.id || p.hp || p.email; if (seen[kunci]) return; seen[kunci] = 1;
    var v = Object.assign({}, dasar, { nama: p.nama || 'Bapak/Ibu' }, vars || {});
    if (p.id && inapp !== false) inRows.push({ id: CC.uid(), user: p.id, judul: CC.u.isi(m.subjek, v), isi: CC.u.str(CC.u.isi(m.pesan, v).replace(/\*/g, ''), 400), link: path || '', baca: '', waktu: now });
    if (waOn && m.wa && CC.u.hpValid(p.hp)) rows.push({ id: CC.uid(), kanal: 'WA', tujuan: CC.u.hp62(p.hp), nama: p.nama || '', subjek: '', pesan: CC.u.isi(m.pesan, v), event: event, ref: ref || '', blast: '', status: 'Antri', percobaan: 0, respon: '', dibuat: now, dikirim: '' });
    if (emOn && m.email && CC.u.emailValid(p.email)) rows.push({ id: CC.uid(), kanal: 'EMAIL', tujuan: String(p.email).trim(), nama: p.nama || '', subjek: CC.u.isi(m.subjek, v), pesan: CC.u.isi(m.pesan, v), event: event, ref: ref || '', blast: '', status: 'Antri', percobaan: 0, respon: '', dibuat: now, dikirim: '' });
  });
  if (inRows.length) CC.env.db.insert('Notif_InApp', inRows);
  if (rows.length) { CC.env.db.insert('AntrianNotif', rows); if (CC.env.nq) CC.env.nq(rows.length); }
  return rows.length;
};
CC.penerimaHSE = function () { return CC.usersPeran(['HSE', 'SUPERADMIN']); };

/* ---------------- Autentikasi ---------------- */
CC.aksi('auth.login', { publik: true, tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { nik: 'NIK / Username', pin: 'PIN' });
  var nik = CC.u.str(p.nik).toLowerCase(), now = CC.env.now();
  var u = CC.env.db.all('Users').filter(function (x) { return String(x.nik).toLowerCase() === nik; })[0];
  var salah = CC.galat('AUTH_FAILED', 'NIK atau PIN salah.');
  if (!u) throw salah;
  if (u.status !== 'Aktif') throw CC.galat('AUTH_FAILED', 'Akun tidak aktif. Hubungi HSE Admin.');
  var kunci = CC.u.parse(u.kunci_sampai);
  if (kunci && kunci > now) throw CC.galat('LOCKED', 'Akun terkunci sampai ' + CC.u.fmt(kunci, true).slice(11) + ' karena 5x salah PIN.');
  var cocok = CC.u.samaAman(CC.env.hashPin(String(p.pin), u.salt), u.pin_hash);
  if (!cocok) {
    var g = CC.u.num(u.gagal) + 1, patch = { gagal: g };
    if (g >= 5) { patch.gagal = 0; patch.kunci_sampai = CC.u.fmt(new Date(now.getTime() + 15 * 60e3), 's'); }
    CC.env.db.update('Users', u.id, patch);
    throw g >= 5 ? CC.galat('LOCKED', 'Akun terkunci 15 menit karena 5x salah PIN.') : CC.galat('AUTH_FAILED', 'NIK atau PIN salah. Sisa percobaan: ' + (5 - g) + '.');
  }
  if (CC.u.num(u.gagal) || u.kunci_sampai) CC.env.db.update('Users', u.id, { gagal: 0, kunci_sampai: '' });
  CC.audit({ user: u }, 'auth', 'login', u.id, 'Masuk');
  return { token: CC.buatToken(u), me: CC.profil(u) };
} });

CC.aksi('auth.boot', { fn: function (ctx) {
  var u = ctx.user, iz = ctx.izin, me = CC.profil(u);
  var menu = CC.MODUL.filter(function (m) { return iz[m.k] && iz[m.k].v; }).map(function (m) { return { k: m.k, label: m.label, ikon: m.ikon, href: m.href }; });
  var setting = {}; CC.SETTING_PUBLIK.forEach(function (k) { setting[k] = CC.setting(k); });
  var zona = CC.env.db.all('Zones').filter(function (z) { return String(z.aktif) !== 'false' && z.aktif !== 'Tidak'; })
    .map(function (z) { return { id: z.id, nama: z.nama, area: z.area, lat: CC.u.num(z.lat), lng: CC.u.num(z.lng), radius: CC.u.num(z.radius, 50) }; });
  var hari = CC.u.hariIni();
  var pengumuman = CC.semua('Pengumuman').filter(function (x) { return (!x.mulai || x.mulai <= hari) && (!x.selesai || x.selesai >= hari); })
    .sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; }).slice(0, 5).map(function (x) { return { id: x.id, judul: x.judul, isi: x.isi, dibuat: x.dibuat }; });
  return { me: me, izin: iz, menu: menu, setting: setting, zona: zona, pengumuman: pengumuman, badge: CC.badge(ctx), versi: CC.VERSI };
} });

CC.badge = function (ctx) {
  var b = { notif: 0, capa: 0, ptw: 0, tugas: 0 }, me = ctx.user.id;
  b.notif = CC.env.db.all('Notif_InApp').filter(function (n) { return n.user === me && !n.baca; }).length;
  var capa = CC.env.db.all('CAPA');
  if (CC.boleh(ctx, 'capa', 'a')) b.capa = capa.filter(function (c) { return c.status === 'Reported' || c.status === 'Open Validation' || c.status === 'Pending Close Validation'; }).length;
  b.tugas = capa.filter(function (c) { return c.pic === me && c.status === 'In Progress'; }).length;
  if (CC.boleh(ctx, 'ptw', 'a')) b.ptw = CC.env.db.all('PTW').filter(function (x) { return x.status === 'Diajukan'; }).length;
  return b;
};

CC.aksi('auth.gantiPin', { tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { lama: 'PIN lama', baru: 'PIN baru' });
  if (!/^\d{6}$/.test(String(p.baru))) throw CC.galat('VALIDATION', 'PIN baru harus 6 digit angka.', { baru: 'PIN harus 6 digit angka.' });
  var u = CC.env.db.get('Users', ctx.user.id);
  if (!CC.u.samaAman(CC.env.hashPin(String(p.lama), u.salt), u.pin_hash)) throw CC.galat('VALIDATION', 'PIN lama salah.', { lama: 'PIN lama salah.' });
  var salt = CC.uid() + CC.uid();
  CC.env.db.update('Users', u.id, { salt: salt, pin_hash: CC.env.hashPin(String(p.baru), salt), sesi_rev: String(CC.env.now().getTime()), diubah: CC.u.sekarang() });
  CC.audit(ctx, 'auth', 'ganti_pin', u.id, 'Ganti PIN');
  var baru = Object.assign({}, u, { sesi_rev: '' });
  return { token: CC.buatToken(baru) };
} });

/* Daftar ringkas pengguna aktif untuk pemilih (PIC, pekerja PTW, penerima APD) */
CC.aksi('ref.users', { fn: function () {
  return CC.env.db.all('Users').filter(function (u) { return u.status === 'Aktif'; })
    .map(function (u) { return { id: u.id, nik: u.nik, nama: u.nama, jabatan: u.jabatan, role: u.role, zona: u.zona, perusahaan: u.perusahaan }; })
    .sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
} });

/* ---------------- Notifikasi in-app ---------------- */
CC.aksi('notif.inapp', { fn: function (ctx) {
  var me = ctx.user.id, rows = CC.env.db.all('Notif_InApp').filter(function (n) { return n.user === me; });
  rows.sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; });
  return { belum: rows.filter(function (n) { return !n.baca; }).length, daftar: rows.slice(0, 40), badge: CC.badge(ctx) };
} });
CC.aksi('notif.baca', { tulis: true, fn: function (ctx, p) {
  var me = ctx.user.id, now = CC.u.sekarang(), n = 0;
  CC.env.db.all('Notif_InApp').forEach(function (x) { if (x.user === me && !x.baca && (!p.id || p.id === x.id)) { CC.env.db.update('Notif_InApp', x.id, { baca: now }); n++; } });
  return { dibaca: n };
} });

/* ---------------- Verifikasi publik dokumen ber-QR ---------------- */
CC.aksi('verif.cek', { publik: true, fn: function (ctx, p) {
  var kode = CC.u.str(p.kode, 40); if (!kode) throw CC.galat('VALIDATION', 'Kode verifikasi kosong.');
  var x = CC.env.db.all('PTW').filter(function (r) { return r.kode_verif && r.kode_verif === kode; })[0];
  if (!x) return { valid: false, pesan: 'Kode tidak dikenal. Dokumen ini tidak terdaftar di Allsafe.' };
  var st = CC.statusPtw(x);
  return { valid: st === 'Aktif' || st === 'Disetujui', jenisDok: 'Permit to Work', id: x.id, jenis: x.jenis, zona: CC.namaZona(x.zona), mulai: x.mulai, berakhir: x.berakhir,
    status: st, approver: CC.namaUser(x.approver), tgl_approve: x.tgl_approve, perusahaan: CC.setting('nama_perusahaan'), proyek: CC.setting('nama_proyek') };
} });
