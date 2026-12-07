/* ============================================================================
   ALLSAFE — Logika modul office: Manpower & Sertifikat, APD, HIRA, Dokumen,
   Laporan & ringkasan KPI, Dashboard eksekutif, Beranda pekerja.
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {}; CC.aksi = CC.aksi || function (n, d) { CC.A[n] = d; };   /* aman dimuat sebelum inti */

/* =========================== MANPOWER & SERTIFIKAT =========================== */
CC.ringkasSertifikat = function (certs) {
  var o = { total: certs.length, berlaku: 0, akan: 0, mati: 0, terdekat: null };
  certs.forEach(function (c) { var st = CC.statusSertifikat(c); if (st === 'Kedaluwarsa') o.mati++; else if (st === 'Akan Habis') o.akan++; else o.berlaku++;
    if (c.kedaluwarsa && st !== 'Kedaluwarsa' && (!o.terdekat || c.kedaluwarsa < o.terdekat.kedaluwarsa)) o.terdekat = { jenis: c.jenis, kelas: c.kelas, kedaluwarsa: c.kedaluwarsa }; });
  o.persen = o.total ? Math.round((o.berlaku + o.akan) / o.total * 100) : 0;
  return o;
};
CC.userDalamScope = function (ctx, scope, u) {
  if (scope === 'ALL' || u.id === ctx.user.id) return true;
  if (scope === 'ZONE') { var z = CC.zonaUser(ctx.user); return CC.zonaUser(u).some(function (x) { return z.indexOf(x) > -1; }); }
  return false;
};
CC.aksi('mp.list', { modul: 'mp', perlu: 'v', fn: function (ctx) {
  var certs = CC.u.grup(CC.semua('Sertifikat'), 'user'), roles = {};
  CC.env.db.all('Roles').forEach(function (r) { roles[r.id] = r.nama; });
  var rows = CC.env.db.all('Users').filter(function (u) { return u.role !== 'SUPERADMIN' && CC.userDalamScope(ctx, ctx.scope, u); }).map(function (u) {
    var r = CC.ringkasSertifikat(certs[u.id] || []);
    return { id: u.id, nik: u.nik, nama: u.nama, jabatan: u.jabatan, role: u.role, role_nama: roles[u.role] || u.role, perusahaan: u.perusahaan, zona: u.zona, zona_nama: CC.zonaUser(u).map(CC.namaZona).join(', '), status: u.status, hp: u.hp, induksi: u.induksi, sertifikat: r };
  }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
  var tot = { berlaku: 0, akan: 0, mati: 0 }; rows.forEach(function (u) { tot.berlaku += u.sertifikat.berlaku; tot.akan += u.sertifikat.akan; tot.mati += u.sertifikat.mati; });
  return { rows: rows, ringkasan: tot };
} });
CC.aksi('mp.detail', { fn: function (ctx, p) {
  var id = p.id || ctx.user.id, u = CC.wajibAda('Users', id, 'Pekerja');
  if (id !== ctx.user.id) { var sc = CC.cek(ctx, 'mp', 'v'); if (!CC.userDalamScope(ctx, sc, u)) throw CC.galat('FORBIDDEN', 'Pekerja ini di luar cakupan akses Anda.'); }
  var certs = CC.sertifikatUser(id).map(function (c) { return Object.assign({}, c, { status: CC.statusSertifikat(c), sisa: c.kedaluwarsa ? CC.u.selisihHari(CC.u.hariIni(), c.kedaluwarsa) : null }); })
    .sort(function (a, b) { return a.kedaluwarsa < b.kedaluwarsa ? -1 : 1; });
  var dari = CC.u.tambahHari(CC.u.hariIni(), -30);
  var tbt = CC.env.db.all('TBT_Absen').filter(function (a) { return a.user === id && a.tanggal >= dari && a.status !== 'Ditolak'; }).length;
  var apd = CC.env.db.all('APD_Transaksi').filter(function (t) { return t.user === id && t.jenis === 'Keluar'; }).length;
  return { profil: CC.profil(u), status: u.status, sertifikat: certs, ringkasan: CC.ringkasSertifikat(certs), tbt30: tbt, apd: apd, bisaUbah: !!(CC.boleh(ctx, 'mp', 'c') || CC.boleh(ctx, 'mp', 'e')) };
} });
CC.aksi('mp.simpan', { modul: 'mp', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { nik: 'NIK', nama: 'Nama', jabatan: 'Jabatan' });
  var role = p.role || 'PEKERJA', r = CC.env.db.get('Roles', role);
  if (!r || (CC.levelUser(ctx.user) > 1 && CC.u.num(r.level) < 3)) throw CC.galat('FORBIDDEN', 'Peran ini hanya dapat diberikan oleh Superadmin.');
  return CC.simpanUser(ctx, Object.assign({}, p, { role: role }));
} });
CC.aksi('mp.sertifikat.simpan', { modul: 'mp', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { user: 'Pekerja', jenis: 'Jenis', nomor: 'Nomor', kedaluwarsa: 'Tanggal kedaluwarsa' });
  CC.wajibAda('Users', p.user, 'Pekerja');
  if (p.terbit && p.kedaluwarsa < p.terbit) throw CC.galat('VALIDATION', 'Tanggal kedaluwarsa sebelum tanggal terbit.', { kedaluwarsa: 'Harus setelah tanggal terbit.' });
  var d = { user: p.user, jenis: p.jenis, kelas: CC.u.str(p.kelas, 100), nomor: CC.u.str(p.nomor, 80), penerbit: CC.u.str(p.penerbit, 100), terbit: CC.u.str(p.terbit, 10), kedaluwarsa: CC.u.str(p.kedaluwarsa, 10), file: p.file || '' };
  if (p.id && CC.ambil('Sertifikat', p.id)) { CC.env.db.update('Sertifikat', p.id, d); CC.audit(ctx, 'mp', 'ubah_sertifikat', p.id, d.jenis + ' ' + d.nomor); return CC.env.db.get('Sertifikat', p.id); }
  var row = Object.assign({ id: 'CERT-' + CC.uid(), dibuat: CC.u.sekarang(), hapus: '' }, d);
  CC.env.db.insert('Sertifikat', [row]); CC.audit(ctx, 'mp', 'tambah_sertifikat', row.id, d.jenis + ' ' + d.nomor);
  return row;
} });
CC.aksi('mp.sertifikat.hapus', { modul: 'mp', perlu: 'e', tulis: true, fn: function (ctx, p) {
  var c = CC.wajibAda('Sertifikat', p.id, 'Sertifikat'); CC.env.db.update('Sertifikat', c.id, { hapus: CC.u.sekarang() }); CC.audit(ctx, 'mp', 'hapus_sertifikat', c.id, c.jenis + ' ' + c.nomor); return { id: c.id };
} });

/* Simpan user (dipakai Manpower & Admin). PIN acak 6 digit hanya dikembalikan sekali. */
CC.pinAcak = function () { var s = ''; while (s.length < 6) { var c = CC.env.acak(8).replace(/\D/g, ''); s += c; if (!c) s += String(CC.env.now().getTime() % 10); } return s.slice(0, 6); };
CC.simpanUser = function (ctx, p) {
  var nik = CC.u.str(p.nik, 40), now = CC.u.sekarang();
  var ganda = CC.env.db.all('Users').filter(function (u) { return String(u.nik).toLowerCase() === nik.toLowerCase() && u.id !== p.id; })[0];
  if (ganda) throw CC.galat('VALIDATION', 'NIK sudah dipakai oleh ' + ganda.nama + '.', { nik: 'NIK sudah terdaftar.' });
  if (!CC.env.db.get('Roles', p.role) && p.role !== 'SUPERADMIN') throw CC.galat('VALIDATION', 'Peran tidak dikenal.', { role: 'Pilih peran yang valid.' });
  var d = { nik: nik, nama: CC.u.str(p.nama, 100), jabatan: CC.u.str(p.jabatan, 80), role: p.role, perusahaan: CC.u.str(p.perusahaan, 100), zona: CC.u.daftar(p.zona).join(','), hp: CC.u.hp08(p.hp), email: CC.u.str(p.email, 120).toLowerCase(), induksi: CC.u.str(p.induksi, 10), diubah: now };
  if (p.status) d.status = p.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
  if (p.id) {
    var lama = CC.wajibAda('Users', p.id, 'Pengguna');
    if (lama.role === 'SUPERADMIN' && CC.levelUser(ctx.user) > 1) throw CC.galat('FORBIDDEN', 'Hanya Superadmin yang dapat mengubah akun Superadmin.');
    if (d.status === 'Nonaktif') d.sesi_rev = String(CC.env.now().getTime());
    CC.env.db.update('Users', lama.id, d); CC.audit(ctx, 'admin', 'ubah_user', lama.id, d.nama + ' (' + d.role + ')');
    return { user: CC.profil(CC.env.db.get('Users', lama.id)) };
  }
  var pin = CC.pinAcak(), salt = CC.uid() + CC.uid();
  var row = Object.assign({ id: 'U' + CC.uid(), pin_hash: CC.env.hashPin(pin, salt), salt: salt, foto: '', status: 'Aktif', gagal: 0, kunci_sampai: '', sesi_rev: '', dibuat: now }, d);
  CC.env.db.insert('Users', [row]); CC.audit(ctx, 'admin', 'tambah_user', row.id, row.nama + ' (' + row.role + ')');
  return { user: CC.profil(row), pin: pin };
};

/* =========================== APD =========================== */
CC.aksi('apd.stok', { modul: 'apd', perlu: 'v', fn: function () {
  return CC.env.db.all('APD_Stok').filter(function (s) { return String(s.aktif) !== 'false'; }).map(function (s) { var st = CC.u.num(s.stok), mn = CC.u.num(s.minimum); return Object.assign({}, s, { stok: st, minimum: mn, rendah: st <= mn }); })
    .sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
} });
CC.aksi('apd.stok.simpan', { modul: 'apd', perlu: 'e', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { nama: 'Nama APD', kategori: 'Kategori', satuan: 'Satuan' });
  var d = { nama: CC.u.str(p.nama, 100), kategori: p.kategori, ukuran: CC.u.str(p.ukuran, 30), satuan: CC.u.str(p.satuan, 20), minimum: CC.u.num(p.minimum), lokasi: CC.u.str(p.lokasi, 60), aktif: p.aktif === false ? 'false' : 'true' };
  if (p.id && CC.env.db.get('APD_Stok', p.id)) { CC.env.db.update('APD_Stok', p.id, d); return CC.env.db.get('APD_Stok', p.id); }
  var row = Object.assign({ id: CC.idBaru('APD_Stok', 'APD', 3, true), stok: CC.u.num(p.stok) }, d);
  CC.env.db.insert('APD_Stok', [row]);
  if (row.stok) CC.env.db.insert('APD_Transaksi', [{ id: CC.uid(), item: row.id, jenis: 'Masuk', jumlah: row.stok, user: '', alasan: 'Stok awal', ttd: '', petugas: ctx.user.id, tanggal: CC.u.sekarang(), status: 'Selesai', grup: '' }]);
  return row;
} });
CC.aksi('apd.masuk', { modul: 'apd', perlu: 'e', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { item: 'Item', jumlah: 'Jumlah' });
  var s = CC.wajibAda('APD_Stok', p.item, 'Item APD'), n = Math.round(CC.u.num(p.jumlah));
  if (n <= 0) throw CC.galat('VALIDATION', 'Jumlah harus lebih dari 0.', { jumlah: 'Harus > 0.' });
  CC.env.db.update('APD_Stok', s.id, { stok: CC.u.num(s.stok) + n });
  CC.env.db.insert('APD_Transaksi', [{ id: CC.uid(), item: s.id, jenis: 'Masuk', jumlah: n, user: '', alasan: CC.u.str(p.catatan, 200) || 'Penerimaan stok', ttd: '', petugas: ctx.user.id, tanggal: CC.u.sekarang(), status: 'Selesai', grup: '' }]);
  return { id: s.id, stok: CC.u.num(s.stok) + n };
} });
CC.aksi('apd.serah', { modul: 'apd', perlu: 'e', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { user: 'Penerima', items: 'Item APD', alasan: 'Alasan', ttd: 'Tanda tangan penerima' });
  var u = CC.wajibAda('Users', p.user, 'Penerima'), grup = 'SRH-' + CC.uid(), now = CC.u.sekarang(), f = {};
  var items = (p.items || []).filter(function (x) { return x && x.item && CC.u.num(x.jumlah) > 0; });
  if (!items.length) throw CC.galat('VALIDATION', 'Pilih minimal satu item APD.');
  items.forEach(function (x, i) { var s = CC.env.db.get('APD_Stok', x.item); if (!s) f['item' + i] = 'Item tidak dikenal'; else if (CC.u.num(s.stok) < CC.u.num(x.jumlah)) f['item' + i] = 'Stok ' + s.nama + ' tinggal ' + s.stok; });
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Stok tidak mencukupi: ' + Object.keys(f).map(function (k) { return f[k]; }).join(', '), f);
  var rows = items.map(function (x) { var s = CC.env.db.get('APD_Stok', x.item), n = Math.round(CC.u.num(x.jumlah)); CC.env.db.update('APD_Stok', s.id, { stok: CC.u.num(s.stok) - n });
    return { id: CC.uid(), item: s.id, jenis: p.alasan === 'Penggantian' ? 'Ganti' : 'Keluar', jumlah: n, user: u.id, alasan: p.alasan + (p.catatan ? ' — ' + CC.u.str(p.catatan, 150) : ''), ttd: p.ttd, petugas: ctx.user.id, tanggal: now, status: 'Selesai', grup: grup }; });
  CC.env.db.insert('APD_Transaksi', rows);
  if (p.permintaan) CC.env.db.all('APD_Transaksi').forEach(function (t) { if (t.grup === p.permintaan && t.status === 'Disetujui') CC.env.db.update('APD_Transaksi', t.id, { status: 'Diserahkan' }); });
  CC.audit(ctx, 'apd', 'serah', grup, u.nama + ': ' + rows.length + ' item');
  return { grup: grup, n: rows.length };
} });
CC.aksi('apd.minta', { modul: 'apd', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { user: 'Untuk pekerja', items: 'Item', alasan: 'Alasan' });
  var u = CC.wajibAda('Users', p.user, 'Pekerja'), grup = 'MNT-' + CC.uid(), now = CC.u.sekarang();
  var rows = (p.items || []).filter(function (x) { return x && x.item && CC.u.num(x.jumlah) > 0; }).map(function (x) { CC.wajibAda('APD_Stok', x.item, 'Item'); return { id: CC.uid(), item: x.item, jenis: 'Permintaan', jumlah: Math.round(CC.u.num(x.jumlah)), user: u.id, alasan: CC.u.str(p.alasan, 200), ttd: '', petugas: ctx.user.id, tanggal: now, status: 'Diminta', grup: grup }; });
  if (!rows.length) throw CC.galat('VALIDATION', 'Pilih minimal satu item.');
  CC.env.db.insert('APD_Transaksi', rows);
  return { grup: grup, n: rows.length };
} });
CC.aksi('apd.proses', { modul: 'apd', perlu: 'a', tulis: true, fn: function (ctx, p) {
  var n = 0; CC.env.db.all('APD_Transaksi').forEach(function (t) { if (t.grup === p.grup && t.status === 'Diminta') { CC.env.db.update('APD_Transaksi', t.id, { status: p.setuju ? 'Disetujui' : 'Ditolak' }); n++; } });
  if (!n) throw CC.galat('NOT_FOUND', 'Permintaan tidak ditemukan atau sudah diproses.');
  return { grup: p.grup, status: p.setuju ? 'Disetujui' : 'Ditolak' };
} });
CC.aksi('apd.riwayat', { modul: 'apd', perlu: 'v', fn: function (ctx, p) {
  var items = {}; CC.env.db.all('APD_Stok').forEach(function (s) { items[s.id] = s; });
  var rows = CC.env.db.all('APD_Transaksi');
  if (ctx.scope === 'OWN') rows = rows.filter(function (t) { return t.user === ctx.user.id; });
  else if (ctx.scope === 'ZONE') { var z = CC.zonaUser(ctx.user); rows = rows.filter(function (t) { var u = CC.env.db.get('Users', t.user); return !t.user || t.petugas === ctx.user.id || (u && CC.zonaUser(u).some(function (x) { return z.indexOf(x) > -1; })); }); }
  if (p.user) rows = rows.filter(function (t) { return t.user === p.user; });
  if (p.jenis) rows = rows.filter(function (t) { return t.jenis === p.jenis; });
  return rows.map(function (t) { var s = items[t.item] || {}; return Object.assign({}, t, { item_nama: s.nama || t.item, ukuran: s.ukuran, satuan: s.satuan, user_nama: t.user ? CC.namaUser(t.user) : '', petugas_nama: CC.namaUser(t.petugas) }); })
    .sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).slice(0, 400);
} });

/* =========================== HIRA / IBPR =========================== */
CC.aksi('hira.list', { modul: 'hira', perlu: 'v', fn: function () {
  return CC.semua('HIRA').map(function (h) { return Object.assign({}, h, { l: CC.u.num(h.l), s: CC.u.num(h.s), risiko: CC.u.num(h.risiko), l2: CC.u.num(h.l2), s2: CC.u.num(h.s2), risiko2: CC.u.num(h.risiko2), kontrol: CC.u.json(h.kontrol, {}), pic_nama: h.pic }); })
    .sort(function (a, b) { return b.risiko - a.risiko; });
} });
CC.aksi('hira.simpan', { modul: 'hira', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { aktivitas: 'Aktivitas', bahaya: 'Bahaya', l: 'Likelihood', s: 'Severity' });
  var cl = function (v) { return Math.min(5, Math.max(1, Math.round(CC.u.num(v, 1)))); };
  var L = cl(p.l), S = cl(p.s), L2 = cl(p.l2 || p.l), S2 = cl(p.s2 || p.s), now = CC.u.sekarang(), k = {};
  CC.PILIHAN.kontrol_hira.forEach(function (x) { if (p.kontrol && CC.u.str(p.kontrol[x])) k[x] = CC.u.str(p.kontrol[x], 300); });
  var d = { aktivitas: CC.u.str(p.aktivitas, 160), pekerjaan: CC.u.str(p.pekerjaan, 80), bahaya: CC.u.str(p.bahaya, 300), dampak: CC.u.str(p.dampak, 300), l: L, s: S, risiko: L * S, level: CC.levelRisiko(L * S),
    kontrol: CC.u.js(k), l2: L2, s2: S2, risiko2: L2 * S2, level2: CC.levelRisiko(L2 * S2), pic: CC.u.str(p.pic, 80), review: CC.u.str(p.review, 10) || CC.u.tambahHari(CC.u.hariIni(), 365), diubah: now };
  if (L2 * S2 > L * S) throw CC.galat('VALIDATION', 'Risiko sisa tidak boleh lebih tinggi dari risiko awal.', { l2: 'Periksa nilai risiko sisa.' });
  if (p.id && CC.ambil('HIRA', p.id)) { var lama = CC.env.db.get('HIRA', p.id); d.revisi = CC.u.num(lama.revisi) + 1; CC.env.db.update('HIRA', p.id, d); return CC.env.db.get('HIRA', p.id); }
  var row = Object.assign({ id: CC.idBaru('HIRA', 'HIRA', 4, true), revisi: 0, dibuat: now, hapus: '' }, d);
  CC.env.db.insert('HIRA', [row]); CC.audit(ctx, 'hira', 'tambah', row.id, row.aktivitas);
  return row;
} });
CC.aksi('hira.hapus', { modul: 'hira', perlu: 'a', tulis: true, fn: function (ctx, p) { var h = CC.wajibAda('HIRA', p.id, 'HIRA'); CC.env.db.update('HIRA', h.id, { hapus: CC.u.sekarang() }); CC.audit(ctx, 'hira', 'hapus', h.id, h.aktivitas); return { id: h.id }; } });

/* =========================== DOKUMEN =========================== */
CC.aksi('doc.list', { modul: 'doc', perlu: 'v', fn: function (ctx) {
  var lvl = CC.levelUser(ctx.user), kelola = !!(CC.boleh(ctx, 'doc', 'c') || CC.boleh(ctx, 'doc', 'a'));
  var rows = CC.env.db.all('Dokumen');
  if (!kelola) rows = rows.filter(function (d) { return d.status === 'Terbit' && (lvl < 5 ? d.jenis !== 'Rekaman Audit' : d.akses === 'Klien'); });
  return rows.map(function (d) { return Object.assign({}, d, { iso: CC.u.daftar(d.iso), pemilik_nama: d.pemilik, perlu_review: d.review && d.review <= CC.u.tambahHari(CC.u.hariIni(), 30) && d.status === 'Terbit' }); })
    .sort(function (a, b) { return a.kode < b.kode ? -1 : a.kode > b.kode ? 1 : (CC.u.num(b.revisi) - CC.u.num(a.revisi)); });
} });
CC.aksi('doc.simpan', { modul: 'doc', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { jenis: 'Jenis', kode: 'Kode', judul: 'Judul' });
  var now = CC.u.sekarang(), d = { jenis: p.jenis, kode: CC.u.str(p.kode, 40).toUpperCase(), judul: CC.u.str(p.judul, 200), iso: CC.u.daftar(p.iso).join(','), pemilik: CC.u.str(p.pemilik, 80), berlaku: CC.u.str(p.berlaku, 10), review: CC.u.str(p.review, 10), akses: p.akses === 'Klien' ? 'Klien' : 'Internal', diubah: now };
  if (p.file) d.file = p.file;
  if (p.id && CC.env.db.get('Dokumen', p.id)) {
    var lama = CC.env.db.get('Dokumen', p.id);
    if (lama.status === 'Terbit' && p.revisiBaru) {   // revisi baru: baris baru, lama tetap Terbit sampai yang baru terbit
      var rb = Object.assign({ id: 'DOC-' + CC.uid(), revisi: CC.u.num(lama.revisi) + 1, status: 'Draft', dibuat: now, file: p.file || lama.file }, d);
      CC.env.db.insert('Dokumen', [rb]); return rb;
    }
    CC.env.db.update('Dokumen', lama.id, d); return CC.env.db.get('Dokumen', lama.id);
  }
  var row = Object.assign({ id: 'DOC-' + CC.uid(), revisi: CC.u.num(p.revisi), status: 'Draft', dibuat: now, file: p.file || '' }, d);
  CC.env.db.insert('Dokumen', [row]); CC.audit(ctx, 'doc', 'tambah', row.id, row.kode + ' ' + row.judul);
  return row;
} });
CC.aksi('doc.status', { modul: 'doc', perlu: 'a', tulis: true, fn: function (ctx, p) {
  var d = CC.wajibAda('Dokumen', p.id, 'Dokumen');
  if (CC.PILIHAN.status_dokumen.indexOf(p.status) < 0) throw CC.galat('VALIDATION', 'Status tidak valid.');
  if (p.status === 'Terbit' && !d.file) throw CC.galat('VALIDATION', 'Unggah berkas dokumen sebelum menerbitkan.');
  CC.env.db.update('Dokumen', d.id, { status: p.status, berlaku: p.status === 'Terbit' && !d.berlaku ? CC.u.hariIni() : d.berlaku, diubah: CC.u.sekarang() });
  if (p.status === 'Terbit') CC.env.db.all('Dokumen').forEach(function (x) { if (x.id !== d.id && x.kode === d.kode && x.status === 'Terbit') CC.env.db.update('Dokumen', x.id, { status: 'Obsolete', diubah: CC.u.sekarang() }); });
  CC.audit(ctx, 'doc', 'status', d.id, d.kode + ' → ' + p.status);
  return CC.env.db.get('Dokumen', d.id);
} });

/* =========================== RINGKASAN KPI & LAPORAN =========================== */
CC.ltiTerakhir = function (zona) {
  var t = ''; CC.env.db.all('Insiden').forEach(function (i) { if ((i.jenis === 'Lost Time Injury' || i.jenis === 'Fatality') && (!zona || zona.indexOf(i.zona) > -1) && i.waktu > t) t = i.waktu; });
  return t.slice(0, 10);
};
CC.ringkasan = function (dari, sampai, zona) {
  var inZ = function (z) { return !zona || zona.indexOf(String(z)) > -1; }, inP = function (t) { t = String(t || '').slice(0, 10); return t >= dari && t <= sampai; };
  var mh = CC.mhHarian(dari, sampai), totMh = 0, hariKerja = 0; Object.keys(mh).forEach(function (k) { totMh += mh[k].mh; hariKerja++; });
  var sesi = CC.env.db.all('TBT_Sesi').filter(function (s) { return inP(s.tanggal) && inZ(s.zona); }), idSesi = {}; sesi.forEach(function (s) { idSesi[s.id] = 1; });
  var absen = CC.env.db.all('TBT_Absen').filter(function (a) { return idSesi[a.sesi] && a.status !== 'Ditolak'; }).length;
  var obs = CC.env.db.all('Observasi').filter(function (o) { return inP(o.dibuat) && inZ(o.zona); });
  var capaAll = CC.semua('CAPA').filter(function (c) { return inZ(c.zona) && c.status !== 'Invalid'; }), hari = CC.u.hariIni();
  var capaBaru = capaAll.filter(function (c) { return inP(c.dibuat); }), closed = capaAll.filter(function (c) { return c.status === 'Closed' && inP(c.tgl_close); });
  var tepat = closed.filter(function (c) { return !c.due || c.tgl_close.slice(0, 10) <= c.due; }).length;
  var terbuka = capaAll.filter(function (c) { return c.status !== 'Closed'; }), overdue = terbuka.filter(function (c) { return c.due && c.due < hari; });
  var ins = CC.env.db.all('Insiden').filter(function (i) { return inP(i.waktu) && inZ(i.zona); });
  var lti = ins.filter(function (i) { return i.jenis === 'Lost Time Injury' || i.jenis === 'Fatality'; }).length, rec = ins.filter(function (i) { return i.recordable === 'Ya'; }).length;
  var ptw = CC.env.db.all('PTW').filter(function (x) { return inP(x.dibuat) && inZ(x.zona); });
  var insp = CC.env.db.all('Inspeksi').filter(function (x) { return inP(x.dibuat) && inZ(x.zona); }), skor = 0; insp.forEach(function (x) { skor += CC.u.num(x.skor); });
  var ltiT = CC.ltiTerakhir(zona), mulai = CC.setting('tgl_mulai_proyek') || '';
  return {
    periode: { dari: dari, sampai: sampai }, mh: Math.round(totMh), hari_kerja: hariKerja,
    ltifr: totMh ? +(lti * CC.settingNum('ltifr_basis') / totMh).toFixed(2) : 0, trir: totMh ? +(rec * CC.settingNum('trir_basis') / totMh).toFixed(2) : 0,
    hari_tanpa_lti: CC.u.selisihHari(ltiT || mulai || CC.u.tambahHari(hari, -365), hari), lti_terakhir: ltiT,
    tbt: { sesi: sesi.length, hadir: absen, rata: sesi.length ? Math.round(absen / sesi.length) : 0 },
    observasi: { total: obs.length, jenis: CC.u.hitung(obs, 'jenis'), kategori: CC.u.hitung(obs, 'kategori') },
    capa: { baru: capaBaru.length, closed: closed.length, tepat_waktu: closed.length ? Math.round(tepat / closed.length * 100) : 100, terbuka: terbuka.length, overdue: overdue.length, status: CC.u.hitung(capaAll.filter(function (c) { return c.status !== 'Closed' || inP(c.tgl_close); }), 'status'), kategori: CC.u.hitung(capaBaru, 'kategori'), zona: CC.u.hitung(capaBaru, function (c) { return CC.namaZona(c.zona); }), sumber: CC.u.hitung(capaBaru, 'sumber') },
    insiden: { total: ins.length, lti: lti, recordable: rec, jenis: CC.u.hitung(ins, 'jenis'), daftar: ins.slice(0, 20).map(function (i) { return { id: i.id, jenis: i.jenis, judul: i.judul, waktu: i.waktu, zona: CC.namaZona(i.zona), status: i.status }; }) },
    ptw: { total: ptw.length, jenis: CC.u.hitung(ptw, 'jenis'), status: CC.u.hitung(ptw, function (x) { return CC.statusPtw(x); }) },
    inspeksi: { total: insp.length, nc: insp.reduce(function (a, x) { return a + CC.u.num(x.n_nc); }, 0), skor_rata: insp.length ? Math.round(skor / insp.length) : 0 }
  };
};
CC.rentangPeriode = function (periode, ref) {
  var t = CC.u.parse(ref || CC.u.hariIni()), y = t.getFullYear(), m = t.getMonth(), f = CC.u.fmt, d1, d2;
  if (periode === 'minggu') { var dow = (t.getDay() + 6) % 7; d1 = new Date(y, m, t.getDate() - dow); d2 = new Date(y, m, t.getDate() - dow + 6); }
  else if (periode === 'kuartal') { var q = Math.floor(m / 3) * 3; d1 = new Date(y, q, 1); d2 = new Date(y, q + 3, 0); }
  else if (periode === 'tahun') { d1 = new Date(y, 0, 1); d2 = new Date(y, 11, 31); }
  else if (periode === 'hari') { d1 = t; d2 = t; }
  else { d1 = new Date(y, m, 1); d2 = new Date(y, m + 1, 0); }
  var len = Math.round((d2 - d1) / 864e5) + 1;
  return { dari: f(d1), sampai: f(d2), lalu_dari: f(new Date(d1.getFullYear(), d1.getMonth(), d1.getDate() - len)), lalu_sampai: f(new Date(d1.getFullYear(), d1.getMonth(), d1.getDate() - 1)) };
};
CC.zonaFilter = function (ctx, scope, zonaParam) {
  var z = scope === 'ALL' ? null : CC.zonaUser(ctx.user);
  if (zonaParam) z = z ? z.filter(function (x) { return x === zonaParam; }) : [zonaParam];
  return z;
};

CC.aksi('lap.pratinjau', { modul: 'lap', perlu: 'v', fn: function (ctx, p) {
  var r = p.mulai && p.selesai ? { dari: p.mulai, sampai: p.selesai } : CC.rentangPeriode(p.periode || 'bulan');
  return CC.ringkasan(r.dari, r.sampai, CC.zonaFilter(ctx, ctx.scope, p.zona));
} });
CC.aksi('lap.list', { modul: 'lap', perlu: 'v', fn: function (ctx) {
  var lvl = CC.levelUser(ctx.user), rows = CC.env.db.all('Laporan');
  if (lvl >= 5 || !CC.boleh(ctx, 'lap', 'c')) rows = rows.filter(function (l) { return l.status === 'Disetujui' && (lvl < 5 || l.klien === 'Ya'); });
  return rows.map(function (l) { return Object.assign({}, l, { ringkasan: undefined, oleh_nama: CC.namaUser(l.oleh), approver_nama: l.approver ? CC.namaUser(l.approver) : '' }); }).sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; });
} });
CC.buatLaporan = function (ctx, jenis, dari, sampai, judul) {
  var ring = CC.ringkasan(dari, sampai, null);
  if (jenis === 'CAPA Before-After') ring.capa_closed = CC.semua('CAPA').filter(function (c) { return c.status === 'Closed' && c.tgl_close.slice(0, 10) >= dari && c.tgl_close.slice(0, 10) <= sampai; })
    .map(function (c) { return { id: c.id, judul: c.judul, zona: CC.namaZona(c.zona), pic: CC.namaUser(c.pic), validator: CC.namaUser(c.val_close), tgl_close: c.tgl_close, foto_before: c.foto_before, foto_after: c.foto_after, tindakan: c.tindakan }; }).slice(0, 60);
  var row = { id: CC.idBaru('Laporan', 'LAP', 4), jenis: jenis, periode: dari + ' s.d. ' + sampai, mulai: dari, selesai: sampai, judul: judul || ('Laporan HSE ' + jenis + ' ' + dari + (dari !== sampai ? ' s.d. ' + sampai : '')),
    oleh: ctx.user ? ctx.user.id : 'SISTEM', status: 'Draft', approver: '', pdf: 'antri', klien: 'Tidak', ringkasan: CC.u.js(ring), dibuat: CC.u.sekarang() };
  CC.env.db.insert('Laporan', [row]);
  return row;
};
CC.aksi('lap.buat', { modul: 'lap', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { jenis: 'Jenis laporan' });
  var r = p.mulai && p.selesai ? { dari: p.mulai, sampai: p.selesai } : CC.rentangPeriode({ Harian: 'hari', Mingguan: 'minggu', Bulanan: 'bulan' }[p.jenis] || 'bulan', p.tanggal);
  if (r.sampai < r.dari) throw CC.galat('VALIDATION', 'Rentang tanggal tidak valid.');
  var row = CC.buatLaporan(ctx, p.jenis, r.dari, r.sampai, CC.u.str(p.judul, 160));
  CC.audit(ctx, 'lap', 'buat', row.id, row.judul);
  return Object.assign({}, row, { ringkasan: undefined });
} });
CC.aksi('lap.detail', { modul: 'lap', perlu: 'v', fn: function (ctx, p) {
  var l = CC.wajibAda('Laporan', p.id, 'Laporan'), lvl = CC.levelUser(ctx.user);
  if ((lvl >= 5 || !CC.boleh(ctx, 'lap', 'c')) && (l.status !== 'Disetujui' || (lvl >= 5 && l.klien !== 'Ya'))) throw CC.galat('FORBIDDEN', 'Laporan belum disetujui untuk dibagikan.');
  return Object.assign({}, l, { ringkasan: CC.u.json(l.ringkasan, {}), oleh_nama: CC.namaUser(l.oleh), approver_nama: l.approver ? CC.namaUser(l.approver) : '', perusahaan: CC.setting('nama_perusahaan'), proyek: CC.setting('nama_proyek') });
} });
CC.aksi('lap.setujui', { modul: 'lap', perlu: 'a', tulis: true, fn: function (ctx, p) {
  var l = CC.wajibAda('Laporan', p.id, 'Laporan');
  CC.env.db.update('Laporan', l.id, { status: 'Disetujui', approver: ctx.user.id, klien: p.klien ? 'Ya' : 'Tidak' });
  CC.audit(ctx, 'lap', 'setujui', l.id, p.klien ? 'tampil ke klien' : 'internal');
  return { id: l.id, status: 'Disetujui', klien: p.klien ? 'Ya' : 'Tidak' };
} });

/* =========================== DASHBOARD =========================== */
CC.aksi('dash.data', { modul: 'dash', perlu: 'v', fn: function (ctx, p) {
  var per = p.periode || 'bulan', r = CC.rentangPeriode(per), z = CC.zonaFilter(ctx, ctx.scope, p.zona), hari = CC.u.hariIni();
  var sampaiKini = r.sampai < hari ? r.sampai : hari, berjalan = CC.u.selisihHari(r.dari, sampaiKini);   /* bandingkan periode berjalan dengan rentang sama periode lalu */
  var now = CC.ringkasan(r.dari, r.sampai, z), lalu = CC.ringkasan(r.lalu_dari, CC.u.tambahHari(r.lalu_dari, berjalan), z);
  var delta = function (a, b) { return b ? Math.round((a - b) / b * 100) : (a ? 100 : 0); };
  /* Safe man-hours kumulatif sejak LTI terakhir (+ jam awal bila belum pernah LTI) */
  var ltiT = CC.ltiTerakhir(z), dariMh = ltiT ? CC.u.tambahHari(ltiT, 1) : '2000-01-01', semuaMh = CC.mhHarian(dariMh, hari), kum = ltiT ? 0 : CC.settingNum('mh_awal');
  Object.keys(semuaMh).forEach(function (k) { kum += semuaMh[k].mh; });
  /* Tren harian (atau bulanan untuk tahun) */
  var tren = [], mhP = CC.mhHarian(r.dari, r.sampai);
  if (per === 'tahun') { for (var mo = 0; mo < 12; mo++) { var key = r.dari.slice(0, 4) + '-' + CC.u.pad(mo + 1), s = 0; Object.keys(mhP).forEach(function (k) { if (k.slice(0, 7) === key) s += mhP[k].mh; }); tren.push({ x: key, y: Math.round(s) }); } }
  else { for (var d = r.dari; d <= r.sampai && d <= hari; d = CC.u.tambahHari(d, 1)) tren.push({ x: d, y: Math.round((mhP[d] || {}).mh || 0) }); }
  /* LTIFR/TRIR 12 bulan */
  var bulanan = [], t0 = CC.u.parse(hari);
  for (var i = 11; i >= 0; i--) { var b1 = new Date(t0.getFullYear(), t0.getMonth() - i, 1), b2 = new Date(t0.getFullYear(), t0.getMonth() - i + 1, 0), rk = CC.ringkasanRingan(CC.u.fmt(b1), CC.u.fmt(b2), z); bulanan.push({ x: CC.u.fmt(b1).slice(0, 7), ltifr: rk.ltifr, trir: rk.trir }); }
  var capaBuka = CC.semua('CAPA').filter(function (c) { return (!z || z.indexOf(c.zona) > -1) && c.status !== 'Closed' && c.status !== 'Invalid'; });
  var perZona = CC.u.hitung(capaBuka, 'zona');
  var ptwAktif = CC.semua('PTW').filter(function (x) { var st = CC.statusPtw(x); return (!z || z.indexOf(x.zona) > -1) && ['Aktif', 'Disetujui', 'Diajukan', 'Ditangguhkan'].indexOf(st) > -1; })
    .map(function (x) { return { id: x.id, jenis: x.jenis, zona: CC.namaZona(x.zona), mulai: x.mulai, berakhir: x.berakhir, status: CC.statusPtw(x), mau_habis: CC.statusPtw(x) === 'Aktif' && (CC.u.parse(x.berakhir) - CC.env.now()) < 2 * 3600e3 }; })
    .sort(function (a, b) { return a.mulai < b.mulai ? -1 : 1; }).slice(0, 6);
  var sesiHariIni = CC.semua('TBT_Sesi').filter(function (s) { return s.tanggal === hari && CC.statusSesi(s) === 'Dibuka' && (!z || z.indexOf(s.zona) > -1); }).sort(function (a, b) { return a.tutup < b.tutup ? -1 : 1; })[0] || null;
  var me = CC.ringkasSertifikat(CC.sertifikatUser(ctx.user.id));
  return {
    periode: r, kpi: {
      safe_mh: Math.round(kum), hari_tanpa_lti: now.hari_tanpa_lti, ltifr: now.ltifr, trir: now.trir,
      capa_tepat: now.capa.tepat_waktu, capa_tepat_d: now.capa.tepat_waktu - lalu.capa.tepat_waktu, temuan_buka: capaBuka.length, temuan_baru: now.capa.baru, temuan_baru_d: delta(now.capa.baru, lalu.capa.baru),
      mh_periode: now.mh, mh_d: delta(now.mh, lalu.mh), ptw_aktif: ptwAktif.filter(function (x) { return x.status === 'Aktif'; }).length, tbt_rata: now.tbt.rata, tbt_d: delta(now.tbt.hadir, lalu.tbt.hadir), capa_overdue: now.capa.overdue
    },
    tren: tren, kategori: CC.gabungHitung(now.observasi.kategori, now.capa.kategori), capa_status: now.capa.status, zona: now.capa.zona,
    piramida: now.insiden.jenis, bulanan: bulanan, peta: CC.env.db.all('Zones').map(function (x) { return { id: x.id, nama: x.nama, lat: CC.u.num(x.lat), lng: CC.u.num(x.lng), radius: CC.u.num(x.radius, 50), capa: perZona[x.id] || 0 }; }),
    ptw: ptwAktif, sesi: sesiHariIni ? { id: sesiHariIni.id, topik: sesiHariIni.topik, zona: CC.namaZona(sesiHariIni.zona), tutup: sesiHariIni.tutup } : null,
    sertifikat_saya: me, badge: CC.badge(ctx), insiden_buka: CC.semua('Insiden').filter(function (i) { return i.status !== 'Ditutup' && (!z || z.indexOf(i.zona) > -1); }).length
  };
} });
CC.ringkasanRingan = function (dari, sampai, zona) {
  var mh = CC.mhHarian(dari, sampai), tot = 0; Object.keys(mh).forEach(function (k) { tot += mh[k].mh; });
  var ins = CC.env.db.all('Insiden').filter(function (i) { var t = String(i.waktu).slice(0, 10); return t >= dari && t <= sampai && (!zona || zona.indexOf(i.zona) > -1); });
  var lti = ins.filter(function (i) { return i.jenis === 'Lost Time Injury' || i.jenis === 'Fatality'; }).length, rec = ins.filter(function (i) { return i.recordable === 'Ya'; }).length;
  return { mh: tot, ltifr: tot ? +(lti * CC.settingNum('ltifr_basis') / tot).toFixed(2) : 0, trir: tot ? +(rec * CC.settingNum('trir_basis') / tot).toFixed(2) : 0 };
};
CC.gabungHitung = function (a, b) { var o = {}; [a, b].forEach(function (m) { Object.keys(m || {}).forEach(function (k) { o[k] = (o[k] || 0) + m[k]; }); }); return o; };

/* =========================== BERANDA PEKERJA (HP) =========================== */
CC.aksi('beranda.data', { fn: function (ctx) {
  var me = ctx.user.id, hari = CC.u.hariIni(), zUser = CC.zonaUser(ctx.user), out = {};
  if (CC.boleh(ctx, 'tbt', 'v')) { ctx.scope = CC.boleh(ctx, 'tbt', 'v'); out.tbt = CC.A['tbt.aktif'].fn(ctx, {}); }
  out.tugas = CC.semua('CAPA').filter(function (c) { return c.pic === me && (c.status === 'In Progress'); }).map(CC.perkayaCapa).sort(function (a, b) { return a.due < b.due ? -1 : 1; }).slice(0, 6);
  out.ptw_area = CC.boleh(ctx, 'ptw', 'v') ? CC.semua('PTW').filter(function (x) { return CC.statusPtw(x) === 'Aktif' && (!zUser.length || zUser.indexOf(x.zona) > -1); }).length : 0;
  out.sertifikat = CC.ringkasSertifikat(CC.sertifikatUser(me));
  out.zona = zUser.map(function (id) { return { id: id, nama: CC.namaZona(id) }; });
  out.laporan_saya = CC.env.db.all('Observasi').filter(function (o) { return o.pelapor === me && o.dibuat.slice(0, 10) >= CC.u.tambahHari(hari, -30); }).length;
  out.badge = CC.badge(ctx);
  return out;
} });
