/* ============================================================================
   ALLSAFE — Logika Panel Superadmin: pengguna, peran & matriks izin dinamis,
   zona kerja (geofencing), pengaturan, pengumuman, audit log, blast WA, antrean.
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {}; CC.aksi = CC.aksi || function (n, d) { CC.A[n] = d; };   /* aman dimuat sebelum inti */

CC.izinKeTeks = function (z) { if (!z) return ''; return (z.v ? 'V' : '') + (z.c ? 'C' : '') + (z.e ? 'E' : '') + (z.a ? 'A' : '') + (z.d ? 'D' : '') + '@' + (z.scope || 'OWN'); };

CC.aksi('admin.users', { level: 1, fn: function () {
  var roles = {}; CC.env.db.all('Roles').forEach(function (r) { roles[r.id] = r.nama; });
  return CC.env.db.all('Users').map(function (u) { return { id: u.id, nik: u.nik, nama: u.nama, jabatan: u.jabatan, role: u.role, role_nama: u.role === 'SUPERADMIN' ? 'Superadmin' : (roles[u.role] || u.role), perusahaan: u.perusahaan, zona: u.zona, hp: u.hp, email: u.email, status: u.status, induksi: u.induksi, terkunci: !!(u.kunci_sampai && CC.u.parse(u.kunci_sampai) > CC.env.now()), dibuat: u.dibuat }; })
    .sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
} });
CC.aksi('admin.users.simpan', { level: 1, tulis: true, fn: function (ctx, p) { CC.wajib(p, { nik: 'NIK', nama: 'Nama', role: 'Peran' }); return CC.simpanUser(ctx, p); } });
CC.aksi('admin.users.resetPin', { level: 1, tulis: true, fn: function (ctx, p) {
  var u = CC.wajibAda('Users', p.id, 'Pengguna'), pin = CC.pinAcak(), salt = CC.uid() + CC.uid();
  CC.env.db.update('Users', u.id, { salt: salt, pin_hash: CC.env.hashPin(pin, salt), gagal: 0, kunci_sampai: '', sesi_rev: String(CC.env.now().getTime()), diubah: CC.u.sekarang() });
  CC.audit(ctx, 'admin', 'reset_pin', u.id, u.nama);
  return { id: u.id, nama: u.nama, nik: u.nik, pin: pin };
} });
/* Impor massal (tempel dari Excel): upsert berdasarkan NIK, idempoten, dengan mode pindai (dry-run) */
CC.aksi('admin.users.impor', { level: 1, tulis: true, fn: function (ctx, p) {
  var rows = (p.rows || []).slice(0, 1000), hasil = { tambah: 0, ubah: 0, lewati: 0, galat: [], pinBaru: [] }, seen = {};
  var byNik = {}; CC.env.db.all('Users').forEach(function (u) { byNik[String(u.nik).toLowerCase()] = u; });
  var roleOk = {}; CC.env.db.all('Roles').forEach(function (r) { roleOk[r.id] = 1; roleOk[r.nama.toLowerCase()] = r.id; });
  var zonaId = {}; CC.env.db.all('Zones').forEach(function (z) { zonaId[z.id.toLowerCase()] = z.id; zonaId[String(z.nama).toLowerCase()] = z.id; });
  rows.forEach(function (r, i) {
    var nik = CC.u.str(r.nik, 40), k = nik.toLowerCase();
    if (!nik || !CC.u.str(r.nama)) { hasil.galat.push('Baris ' + (i + 2) + ': NIK/Nama kosong'); return; }
    if (seen[k]) { hasil.lewati++; return; } seen[k] = 1;
    var role = r.role ? (roleOk[r.role] === 1 ? r.role : roleOk[String(r.role).toLowerCase()]) : 'PEKERJA';
    if (!role || role === 'SUPERADMIN') { hasil.galat.push('Baris ' + (i + 2) + ': peran "' + r.role + '" tidak dikenal'); return; }
    var zona = CC.u.daftar(r.zona).map(function (z) { return zonaId[z.toLowerCase()] || ''; }).filter(Boolean).join(',');
    var lama = byNik[k];
    if (lama) {
      if (lama.role === 'SUPERADMIN') { hasil.lewati++; return; }
      var patch = {}, ubah = false;
      ['nama', 'jabatan', 'perusahaan', 'hp', 'email'].forEach(function (f) { var v = f === 'hp' ? CC.u.hp08(r[f]) : CC.u.str(r[f]); if (v && String(lama[f]) !== v) { patch[f] = v; ubah = true; } });
      if (zona && lama.zona !== zona) { patch.zona = zona; ubah = true; }
      if (!ubah) { hasil.lewati++; return; }
      hasil.ubah++; if (!p.dryRun) CC.env.db.update('Users', lama.id, Object.assign(patch, { diubah: CC.u.sekarang() }));
    } else {
      hasil.tambah++;
      if (!p.dryRun) { var res = CC.simpanUser(ctx, { nik: nik, nama: r.nama, jabatan: r.jabatan || 'Pekerja', role: role, perusahaan: r.perusahaan, zona: zona, hp: r.hp, email: r.email }); hasil.pinBaru.push({ nik: nik, nama: r.nama, pin: res.pin }); }
    }
  });
  if (!p.dryRun) CC.audit(ctx, 'admin', 'impor_user', '', 'tambah ' + hasil.tambah + ', ubah ' + hasil.ubah);
  hasil.dryRun = !!p.dryRun;
  return hasil;
} });

CC.aksi('admin.roles', { level: 1, fn: function () {
  var perms = CC.u.grup(CC.env.db.all('Permissions'), 'role'), pakai = CC.u.hitung(CC.env.db.all('Users'), 'role');
  return { modul: CC.MODUL, roles: CC.env.db.all('Roles').map(function (r) {
    var m = {}; (perms[r.id] || []).forEach(function (x) { m[x.modul] = CC.izinKeTeks({ v: CC.izinBool(x.v), c: CC.izinBool(x.c), e: CC.izinBool(x.e), a: CC.izinBool(x.a), d: CC.izinBool(x.d), scope: x.scope }); });
    return Object.assign({}, r, { level: CC.u.num(r.level), izin: m, pengguna: pakai[r.id] || 0 });
  }).sort(function (a, b) { return a.level - b.level; }) };
} });
CC.izinBool = function (x) { return x === true || x === 1 || x === '1' || String(x).toUpperCase() === 'TRUE' ? 1 : 0; };
CC.aksi('admin.roles.simpan', { level: 1, tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { id: 'Kode peran', nama: 'Nama peran', level: 'Level' });
  var id = CC.u.str(p.id, 30).toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  if (id === 'SUPERADMIN') throw CC.galat('FORBIDDEN', 'Peran Superadmin selalu memiliki akses penuh dan tidak dapat diubah.');
  var lvl = Math.min(5, Math.max(2, Math.round(CC.u.num(p.level, 4))));
  var r = CC.env.db.get('Roles', id);
  if (r) CC.env.db.update('Roles', id, { nama: CC.u.str(p.nama, 60), level: lvl, deskripsi: CC.u.str(p.deskripsi, 200) });
  else CC.env.db.insert('Roles', [{ id: id, nama: CC.u.str(p.nama, 60), level: lvl, deskripsi: CC.u.str(p.deskripsi, 200), sistem: '' }]);
  var izin = p.izin || {}, baru = [];
  CC.MODUL.forEach(function (m) {
    if (m.k === 'admin') return;                                   // panel admin hanya untuk Superadmin
    var t = String(izin[m.k] || ''), aksi = t.split('@')[0], scope = (t.split('@')[1] || 'OWN').toUpperCase();
    if (['ALL', 'ZONE', 'OWN'].indexOf(scope) < 0) scope = 'OWN';
    var pid = id + '|' + m.k, d = { role: id, modul: m.k, v: aksi.indexOf('V') > -1 ? 'TRUE' : 'FALSE', c: aksi.indexOf('C') > -1 ? 'TRUE' : 'FALSE', e: aksi.indexOf('E') > -1 ? 'TRUE' : 'FALSE', a: aksi.indexOf('A') > -1 ? 'TRUE' : 'FALSE', d: aksi.indexOf('D') > -1 ? 'TRUE' : 'FALSE', scope: scope };
    if (d.c === 'TRUE' || d.e === 'TRUE' || d.a === 'TRUE' || d.d === 'TRUE') d.v = 'TRUE';
    if (CC.env.db.get('Permissions', pid)) CC.env.db.update('Permissions', pid, d); else baru.push(Object.assign({ id: pid }, d));
  });
  if (baru.length) CC.env.db.insert('Permissions', baru);
  CC.audit(ctx, 'admin', 'simpan_peran', id, JSON.stringify(izin).slice(0, 280));
  return { id: id };
} });

CC.aksi('admin.zona', { level: 2, fn: function () {
  var pek = {}; CC.env.db.all('Users').forEach(function (u) { if (u.status === 'Aktif') CC.zonaUser(u).forEach(function (z) { pek[z] = (pek[z] || 0) + 1; }); });
  return CC.env.db.all('Zones').map(function (z) { return Object.assign({}, z, { lat: CC.u.num(z.lat), lng: CC.u.num(z.lng), radius: CC.u.num(z.radius, 50), aktif: String(z.aktif) !== 'false', pekerja: pek[z.id] || 0 }); });
} });
CC.aksi('admin.zona.simpan', { level: 1, tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { nama: 'Nama zona', lat: 'Latitude', lng: 'Longitude', radius: 'Radius' });
  var lat = CC.u.num(p.lat, 999), lng = CC.u.num(p.lng, 999), rad = Math.round(CC.u.num(p.radius, 50));
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) throw CC.galat('VALIDATION', 'Koordinat tidak valid.', { lat: 'Klik titik di peta.' });
  if (rad < 10 || rad > 500) throw CC.galat('VALIDATION', 'Radius harus 10–500 m.', { radius: 'Radius 10–500 m.' });
  var d = { nama: CC.u.str(p.nama, 80), area: CC.u.str(p.area, 80), lat: lat.toFixed(6), lng: lng.toFixed(6), radius: rad, aktif: p.aktif === false ? 'false' : 'true' };
  if (p.id && CC.env.db.get('Zones', p.id)) { CC.env.db.update('Zones', p.id, d); CC.audit(ctx, 'admin', 'ubah_zona', p.id, d.nama + ' r=' + rad); return Object.assign({ id: p.id }, d); }
  var row = Object.assign({ id: CC.idBaru('Zones', 'Z', 2, true) }, d);
  CC.env.db.insert('Zones', [row]); CC.audit(ctx, 'admin', 'tambah_zona', row.id, d.nama);
  return row;
} });

CC.aksi('admin.setting', { level: 1, fn: function () {
  return Object.keys(CC.SETTING_BAWAAN).map(function (k) { var r = CC.env.db.get('Settings', k); return { id: k, value: r && r.value !== undefined && r.value !== '' ? String(r.value) : CC.SETTING_BAWAAN[k][0], ket: CC.SETTING_BAWAAN[k][1] }; })
    .concat([{ id: '__events', value: CC.u.js(CC.matriksNotif()), ket: 'Matriks notifikasi' }]);
} });
CC.aksi('admin.setting.simpan', { level: 1, tulis: true, fn: function (ctx, p) {
  var v = p.values || {}, n = 0, baru = [];
  Object.keys(v).forEach(function (k) {
    if (!CC.SETTING_BAWAAN[k]) return;                             // allowlist: hanya kunci yang dikenal
    var val = CC.u.str(v[k], 4000);
    if (CC.env.db.get('Settings', k)) CC.env.db.update('Settings', k, { value: val }); else baru.push({ id: k, value: val, ket: CC.SETTING_BAWAAN[k][1] });
    n++;
  });
  if (baru.length) CC.env.db.insert('Settings', baru);
  CC.audit(ctx, 'admin', 'pengaturan', '', Object.keys(v).join(', '));
  return { disimpan: n };
} });

CC.aksi('admin.pengumuman', { level: 2, fn: function () { return CC.semua('Pengumuman').sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; }); } });
CC.aksi('admin.pengumuman.simpan', { level: 2, tulis: true, fn: function (ctx, p) {
  if (p.hapus) { CC.wajibAda('Pengumuman', p.id, 'Pengumuman'); CC.env.db.update('Pengumuman', p.id, { hapus: CC.u.sekarang() }); return { id: p.id }; }
  CC.wajib(p, { judul: 'Judul', isi: 'Isi' });
  var d = { judul: CC.u.str(p.judul, 120), isi: CC.u.str(p.isi, 600), mulai: CC.u.str(p.mulai, 10) || CC.u.hariIni(), selesai: CC.u.str(p.selesai, 10) };
  if (p.id && CC.ambil('Pengumuman', p.id)) { CC.env.db.update('Pengumuman', p.id, d); return CC.env.db.get('Pengumuman', p.id); }
  var row = Object.assign({ id: 'PG-' + CC.uid(), oleh: ctx.user.id, dibuat: CC.u.sekarang(), hapus: '' }, d);
  CC.env.db.insert('Pengumuman', [row]); return row;
} });

CC.aksi('admin.audit', { level: 1, fn: function (ctx, p) {
  var rows = CC.env.db.all('AuditLog');
  if (p.modul) rows = rows.filter(function (r) { return r.modul === p.modul; });
  if (p.user) rows = rows.filter(function (r) { return r.user === p.user; });
  if (p.dari) rows = rows.filter(function (r) { return r.waktu >= p.dari; });
  return rows.sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; }).slice(0, 300).map(function (r) { return Object.assign({}, r, { user_nama: CC.namaUser(r.user) }); });
} });

/* Blast WA (antrean ber-batch, diproses pemicu tiap menit) */
CC.aksi('admin.blast', { level: 2, tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { judul: 'Judul', pesan: 'Pesan' });
  var roles = CC.u.daftar(p.role), zona = CC.u.daftar(p.zona), now = CC.u.sekarang(), id = 'BLW-' + CC.uid();
  var sasaran = CC.env.db.all('Users').filter(function (u) { return u.status === 'Aktif' && CC.u.hpValid(u.hp) && (!roles.length || roles.indexOf(u.role) > -1) && (!zona.length || CC.zonaUser(u).some(function (z) { return zona.indexOf(z) > -1; })); });
  if (!sasaran.length) throw CC.galat('VALIDATION', 'Tidak ada penerima dengan nomor WA valid pada sasaran ini.');
  if (p.dryRun) return { total: sasaran.length, dryRun: true };
  var pesan = CC.u.str(p.pesan, 2000);
  CC.env.db.insert('AntrianNotif', sasaran.map(function (u) { return { id: CC.uid(), kanal: 'WA', tujuan: CC.u.hp62(u.hp), nama: u.nama, subjek: CC.u.str(p.judul, 100), pesan: CC.u.isi(pesan, { nama: u.nama }), event: 'BLAST', ref: id, blast: id, status: 'Antri', percobaan: 0, respon: '', dibuat: now, dikirim: '' }; }));
  CC.env.db.insert('BlastWA', [{ id: id, judul: CC.u.str(p.judul, 100), pesan: pesan, sasaran: CC.u.js({ role: roles, zona: zona }), total: sasaran.length, batch: Math.min(50, Math.max(5, CC.u.num(p.batch, 20))), jeda: Math.min(15, Math.max(3, CC.u.num(p.jeda, 5))), status: 'Berjalan', oleh: ctx.user.id, dibuat: now }]);
  if (CC.env.nq) CC.env.nq(sasaran.length);
  CC.audit(ctx, 'admin', 'blast', id, p.judul + ' → ' + sasaran.length);
  return { id: id, total: sasaran.length };
} });
CC.aksi('admin.antrean', { level: 2, fn: function () {
  var rows = CC.env.db.all('AntrianNotif');
  return { status: CC.u.hitung(rows, 'status'), kanal: CC.u.hitung(rows.filter(function (r) { return r.status === 'Antri'; }), 'kanal'),
    terbaru: rows.slice(-60).reverse().map(function (r) { return { id: r.id, kanal: r.kanal, nama: r.nama, tujuan: r.kanal === 'WA' ? String(r.tujuan).replace(/(\d{4})\d+(\d{3})/, '$1••••$2') : r.tujuan, event: r.event, status: r.status, respon: CC.u.str(r.respon, 120), dibuat: r.dibuat, dikirim: r.dikirim }; }),
    blast: CC.env.db.all('BlastWA').slice(-20).reverse(), saklar: { wa: CC.setting('notif_wa_aktif'), email: CC.setting('notif_email_aktif') } };
} });

/* Rahasia (Kelas A) — hanya adaptor server yang menyimpan di Script Properties; frontend hanya melihat versi tersamar */
CC.aksi('admin.rahasia', { level: 1, fn: function () { return CC.env.rahasia ? CC.env.rahasia.status() : { tersedia: false }; } });
CC.aksi('admin.rahasia.simpan', { level: 1, tulis: true, kunci: false, fn: function (ctx, p) {
  if (!CC.env.rahasia) throw CC.galat('UNSUPPORTED', 'Penyimpanan rahasia hanya tersedia di server.');
  var r = CC.env.rahasia.simpan(p.kunci, p.nilai);
  CC.env.lock(function () { CC.audit(ctx, 'admin', 'rahasia', p.kunci, 'diperbarui'); });
  return r;
} });

/* Mesin dokumen (template Google Docs) — adaptor server */
CC.aksi('admin.template', { level: 2, fn: function () { return CC.env.doc ? CC.env.doc.daftar() : []; } });
CC.aksi('admin.template.pindai', { level: 2, tulis: true, kunci: false, fn: function (ctx, p) { if (!CC.env.doc) throw CC.galat('UNSUPPORTED', 'Hanya tersedia di server.'); return CC.env.doc.pindai(p.kode, p.fileId); } });
CC.aksi('dok.buat', { tulis: true, kunci: false, fn: function (ctx, p) {
  if (!CC.env.doc) throw CC.galat('UNSUPPORTED', 'Pembuatan PDF hanya tersedia di server. Gunakan tombol Cetak.');
  if (p.jenis === 'ptw') { CC.cek(ctx, 'ptw', 'v'); return CC.env.doc.ptw(p.id, true); }
  if (p.jenis === 'laporan') { CC.cek(ctx, 'lap', 'v'); return CC.env.doc.laporan(p.id, true); }
  throw CC.galat('VALIDATION', 'Jenis dokumen tidak dikenal.');
} });

/* Berkas (foto, TTD, dokumen) — adaptor menyimpan di Drive (server) / localStorage (demo) */
CC.aksi('berkas.unggah', { tulis: true, kunci: false, fn: function (ctx, p) {
  CC.wajib(p, { data: 'Data berkas', mime: 'Jenis berkas' });
  if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(p.mime)) throw CC.galat('VALIDATION', 'Jenis berkas tidak diizinkan (hanya JPG/PNG/WebP/PDF).');
  if (String(p.data).length > 7000000) throw CC.galat('VALIDATION', 'Berkas terlalu besar (maks ±5 MB).');
  var folder = ['observasi', 'capa', 'ptw', 'inspeksi', 'insiden', 'sertifikat', 'apd', 'dokumen', 'laporan'].indexOf(p.folder) > -1 ? p.folder : 'lain';
  return CC.env.simpanBerkas({ nama: CC.u.str(p.nama, 80) || ('berkas-' + CC.uid()), mime: p.mime, data: p.data, folder: folder, oleh: ctx.user.id });
} });
CC.aksi('berkas.ambil', { fn: function (ctx, p) { CC.wajib(p, { id: 'ID berkas' }); return CC.env.ambilBerkas(String(p.id), p.ukuran); } });
