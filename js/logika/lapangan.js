/* ============================================================================
   ALLSAFE — Logika modul lapangan: TBT (GPS geofencing) & man-hours, STOP Card,
   CAPA 5 tahap, JSA, E-PTW (cek kelayakan sertifikat), Inspeksi, Insiden.
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {}; CC.aksi = CC.aksi || function (n, d) { CC.A[n] = d; };   /* aman dimuat sebelum inti */

/* =========================== TBT & MAN-HOURS =========================== */
CC.statusSesi = function (s) {
  if (s.status !== 'Dibuka') return 'Ditutup';
  var hari = CC.u.hariIni();
  if (s.tanggal < hari) return 'Ditutup';
  if (s.tanggal === hari && s.tutup) { var jam = CC.u.fmt(CC.env.now(), true).slice(11); if (jam > s.tutup) return 'Ditutup'; }
  return 'Dibuka';
};
CC.zonaDalamScope = function (ctx, scope, zona) {
  if (scope === 'ALL') return true;
  var z = CC.zonaUser(ctx.user); return !z.length || z.indexOf(String(zona)) > -1;
};

CC.aksi('tbt.list', { modul: 'tbt', perlu: 'v', fn: function (ctx, p) {
  var dari = p.dari || CC.u.tambahHari(CC.u.hariIni(), -30), sampai = p.sampai || CC.u.hariIni();
  var sesi = CC.semua('TBT_Sesi').filter(function (s) { return s.tanggal >= dari && s.tanggal <= sampai; });
  sesi = CC.saring(ctx, ctx.scope === 'OWN' ? 'ZONE' : ctx.scope, sesi, { zona: 'zona', own: ['oleh'] });
  var hadir = {}, tandai = {};
  CC.env.db.all('TBT_Absen').forEach(function (a) { if (a.tanggal < dari) return; if (a.status !== 'Ditolak') hadir[a.sesi] = (hadir[a.sesi] || 0) + 1; if (a.status === 'Ditandai') tandai[a.sesi] = (tandai[a.sesi] || 0) + 1; });
  var pekerjaZona = CC.u.hitung(CC.env.db.all('Users').filter(function (u) { return u.status === 'Aktif'; }).reduce(function (acc, u) { CC.zonaUser(u).forEach(function (z) { acc.push({ z: z }); }); return acc; }, []), 'z');
  return sesi.map(function (s) { return Object.assign({}, s, { zona_nama: CC.namaZona(s.zona), pemateri_nama: s.pemateri, hadir: hadir[s.id] || 0, ditandai: tandai[s.id] || 0, target: pekerjaZona[s.zona] || 0, status_tampil: CC.statusSesi(s) }); })
    .sort(function (a, b) { return (b.tanggal + b.mulai) < (a.tanggal + a.mulai) ? -1 : 1; });
} });

CC.aksi('tbt.buat', { modul: 'tbt', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { jenis: 'Jenis', tanggal: 'Tanggal', zona: 'Zona', topik: 'Topik', pemateri: 'Pemateri' });
  if (!CC.ambil('Zones', p.zona)) throw CC.galat('VALIDATION', 'Zona tidak dikenal.', { zona: 'Pilih zona yang valid.' });
  if (ctx.scope !== 'ALL' && CC.zonaUser(ctx.user).indexOf(p.zona) < 0) throw CC.galat('FORBIDDEN', 'Anda hanya boleh membuat sesi di zona tugas Anda.');
  var id = CC.idBaru('TBT_Sesi', p.jenis === 'Induction' ? 'IND' : 'TBT', 4);
  var row = { id: id, jenis: p.jenis === 'Induction' ? 'Induction' : 'TBT', tanggal: p.tanggal, mulai: CC.u.str(p.mulai, 5) || '07:00', tutup: CC.u.str(p.tutup, 5) || '08:00', zona: p.zona,
    topik: CC.u.str(p.topik, 200), pemateri: CC.u.str(p.pemateri, 100), jam_kerja: CC.u.num(p.jam_kerja, CC.settingNum('jam_kerja_default') || 8), status: 'Dibuka', oleh: ctx.user.id, dibuat: CC.u.sekarang() };
  CC.env.db.insert('TBT_Sesi', [row]);
  CC.audit(ctx, 'tbt', 'buat', id, row.topik);
  return row;
} });

CC.aksi('tbt.tutup', { modul: 'tbt', perlu: 'c', tulis: true, fn: function (ctx, p) {
  var s = CC.wajibAda('TBT_Sesi', p.id, 'Sesi');
  if (ctx.scope !== 'ALL' && s.oleh !== ctx.user.id && !CC.boleh(ctx, 'tbt', 'a')) throw CC.galat('FORBIDDEN', 'Hanya pembuat sesi atau HSE yang dapat menutup sesi.');
  CC.env.db.update('TBT_Sesi', s.id, { status: 'Ditutup' });
  return { id: s.id, status: 'Ditutup' };
} });

CC.aksi('tbt.aktif', { modul: 'tbt', perlu: 'v', fn: function (ctx) {
  var hari = CC.u.hariIni(), me = ctx.user.id, zUser = CC.zonaUser(ctx.user);
  var absen = {}; CC.env.db.all('TBT_Absen').forEach(function (a) { if (a.user === me && a.tanggal === hari) absen[a.sesi] = a; });
  var sesi = CC.semua('TBT_Sesi').filter(function (s) { return s.tanggal === hari && (absen[s.id] || CC.statusSesi(s) === 'Dibuka') && (!zUser.length || ctx.scope === 'ALL' || zUser.indexOf(s.zona) > -1); });
  return { batas_akurasi: CC.settingNum('gps_akurasi_maks') || 50, siap: Object.keys(absen).some(function (k) { return absen[k].status !== 'Ditolak'; }),
    sesi: sesi.map(function (s) { var z = CC.env.db.get('Zones', s.zona) || {}; return Object.assign({}, s, { zona_nama: z.nama || s.zona, lat: CC.u.num(z.lat), lng: CC.u.num(z.lng), radius: CC.u.num(z.radius, 50), absen: absen[s.id] || null, status_tampil: CC.statusSesi(s) }); }) };
} });

CC.aksi('tbt.absen', { modul: 'tbt', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { sesi: 'Sesi', lat: 'Lokasi GPS', lng: 'Lokasi GPS' });
  var s = CC.wajibAda('TBT_Sesi', p.sesi, 'Sesi TBT');
  if (s.tanggal !== CC.u.hariIni() || CC.statusSesi(s) !== 'Dibuka') throw CC.galat('CLOSED', 'Sesi absen sudah ditutup.');
  var me = ctx.user.id;
  if (CC.env.db.all('TBT_Absen').some(function (a) { return a.sesi === s.id && a.user === me; })) throw CC.galat('DUPLICATE', 'Anda sudah absen di sesi ini.');
  var z = CC.wajibAda('Zones', s.zona, 'Zona');
  var lat = CC.u.num(p.lat), lng = CC.u.num(p.lng), akurasi = CC.u.num(p.akurasi, 9999), batas = CC.settingNum('gps_akurasi_maks') || 50;
  var jarak = Math.round(CC.u.haversine(lat, lng, CC.u.num(z.lat), CC.u.num(z.lng))), radius = CC.u.num(z.radius, 50);
  if (akurasi > batas) throw CC.galat('GPS_WEAK', 'Sinyal GPS lemah (±' + Math.round(akurasi) + ' m). Batas ±' + batas + ' m. Pindah ke area terbuka lalu coba lagi.');
  if (jarak > radius) throw CC.galat('OUT_OF_ZONE', 'Anda berada ' + jarak + ' m dari pusat ' + z.nama + ' (radius ' + radius + ' m). Mendekatlah ke zona.');
  var curiga = [];
  if (akurasi <= 0) curiga.push('akurasi 0 (indikasi GPS palsu)');
  var sama = CC.env.db.all('TBT_Absen').filter(function (a) { return a.sesi === s.id && CC.u.num(a.lat).toFixed(6) === lat.toFixed(6) && CC.u.num(a.lng).toFixed(6) === lng.toFixed(6); });
  if (sama.length) curiga.push('koordinat identik dengan ' + sama.length + ' absen lain');
  var lalu = CC.env.db.all('TBT_Absen').filter(function (a) { return a.user === me; }).sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; })[0];
  if (lalu) { var dt = (CC.env.now() - CC.u.parse(lalu.waktu)) / 3600e3, dk = CC.u.haversine(lat, lng, CC.u.num(lalu.lat), CC.u.num(lalu.lng)) / 1000; if (dt > 0 && dt < 2 && dk / dt > 150) curiga.push('lompatan lokasi ' + Math.round(dk) + ' km dalam ' + Math.round(dt * 60) + ' menit'); }
  var row = { id: CC.uid(), sesi: s.id, tanggal: s.tanggal, user: me, waktu: CC.u.sekarang(), lat: lat.toFixed(6), lng: lng.toFixed(6), jarak: jarak, akurasi: Math.round(akurasi), device: CC.u.str(p.device, 120),
    status: curiga.length ? 'Ditandai' : 'Valid', catatan: curiga.join('; ') };
  CC.env.db.insert('TBT_Absen', [row]);
  return { status: row.status, jarak: jarak, waktu: row.waktu, zona: z.nama, catatan: row.catatan };
} });

CC.aksi('tbt.detail', { modul: 'tbt', perlu: 'v', fn: function (ctx, p) {
  var s = CC.wajibAda('TBT_Sesi', p.id, 'Sesi');
  var absen = CC.env.db.all('TBT_Absen').filter(function (a) { return a.sesi === s.id; }).map(function (a) { var u = CC.env.db.get('Users', a.user) || {}; return Object.assign({}, a, { nama: u.nama || a.user, nik: u.nik, jabatan: u.jabatan, perusahaan: u.perusahaan }); });
  return Object.assign({}, s, { zona_nama: CC.namaZona(s.zona), status_tampil: CC.statusSesi(s), absen: absen.sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; }) });
} });

CC.aksi('tbt.tinjau', { modul: 'tbt', perlu: 'a', tulis: true, fn: function (ctx, p) {
  var a = CC.wajibAda('TBT_Absen', p.id, 'Absen');
  var st = p.status === 'Ditolak' ? 'Ditolak' : 'Valid';
  CC.env.db.update('TBT_Absen', a.id, { status: st, catatan: (a.catatan ? a.catatan + ' · ' : '') + 'Ditinjau ' + ctx.user.nama + ': ' + st });
  CC.audit(ctx, 'tbt', 'tinjau', a.id, st);
  return { id: a.id, status: st };
} });

/* Man-hours harian: rekap tersimpan (ManHours) + hitung langsung untuk tanggal yang belum direkap.
   Satu pekerja dihitung sekali per hari (jam kerja terbesar dari sesi yang diikuti). */
CC.mhHarian = function (dari, sampai) {
  var hasil = {}, terekap = {};
  CC.env.db.all('ManHours').forEach(function (m) { if (m.tanggal >= dari && m.tanggal <= sampai) { terekap[m.tanggal] = 1; var h = hasil[m.tanggal] = hasil[m.tanggal] || { mh: 0, pekerja: 0 }; h.mh += CC.u.num(m.mh); h.pekerja += CC.u.num(m.pekerja); } });
  var jam = {}; CC.env.db.all('TBT_Sesi').forEach(function (s) { if (s.tanggal >= dari && s.tanggal <= sampai && !terekap[s.tanggal]) jam[s.id] = CC.u.num(s.jam_kerja, 8); });
  var per = {};
  CC.env.db.all('TBT_Absen').forEach(function (a) { if (a.status === 'Ditolak' || jam[a.sesi] === undefined) return; var k = a.tanggal + '|' + a.user; per[k] = Math.max(per[k] || 0, jam[a.sesi]); });
  Object.keys(per).forEach(function (k) { var t = k.split('|')[0], h = hasil[t] = hasil[t] || { mh: 0, pekerja: 0 }; h.mh += per[k]; h.pekerja += 1; });
  return hasil;
};
CC.rekapManHours = function () {
  var kemarin = CC.u.tambahHari(CC.u.hariIni(), -1), dari = CC.u.tambahHari(kemarin, -60);
  var ada = {}; CC.env.db.all('ManHours').forEach(function (m) { ada[m.tanggal] = 1; });
  var sesi = {}; CC.env.db.all('TBT_Sesi').forEach(function (s) { if (s.tanggal >= dari && s.tanggal <= kemarin && !ada[s.tanggal]) sesi[s.id] = s; });
  var per = {};
  CC.env.db.all('TBT_Absen').forEach(function (a) { var s = sesi[a.sesi]; if (!s || a.status === 'Ditolak') return; var k = s.tanggal + '|' + s.zona + '|' + a.user; per[k] = Math.max(per[k] || 0, CC.u.num(s.jam_kerja, 8)); });
  var agg = {}; Object.keys(per).forEach(function (k) { var x = k.split('|'), kk = x[0] + '|' + x[1]; agg[kk] = agg[kk] || { mh: 0, pekerja: 0 }; agg[kk].mh += per[k]; agg[kk].pekerja++; });
  var rows = Object.keys(agg).map(function (k) { var x = k.split('|'); return { id: k, tanggal: x[0], zona: x[1], pekerja: agg[k].pekerja, mh: agg[k].mh }; });
  if (rows.length) CC.env.db.insert('ManHours', rows);
  return rows.length;
};

/* =========================== CAPA =========================== */
CC.logCapa = function (id, dari, ke, oleh, catatan) { CC.env.db.insert('CAPA_Log', [{ id: CC.uid(), capa: id, dari: dari || '', ke: ke, oleh: oleh, waktu: CC.u.sekarang(), catatan: CC.u.str(catatan, 400) }]); };
CC.dueDefault = function (risiko) { return CC.u.tambahHari(CC.u.hariIni(), CC.settingNum(risiko === 'High' ? 'due_high' : risiko === 'Low' ? 'due_low' : 'due_medium') || 7); };
CC.buatCapa = function (ctx, d) {
  var id = CC.idBaru('CAPA', 'CAPA', 5), now = CC.u.sekarang();
  var langsung = d.pic && d.risiko;
  var row = { id: id, sumber: d.sumber || 'Manual', sumber_id: d.sumber_id || '', judul: CC.u.str(d.judul, 160), deskripsi: CC.u.str(d.deskripsi, 1500), zona: d.zona || '', kategori: d.kategori || '',
    foto_before: d.foto_before || '', risiko: d.risiko || '', pic: d.pic || '', due: langsung ? (d.due || CC.dueDefault(d.risiko)) : '', status: langsung ? 'In Progress' : 'Reported',
    val_open: langsung ? ctx.user.id : '', tgl_open: langsung ? now : '', tindakan: '', foto_after: '', tgl_selesai: '', val_close: '', tgl_close: '', catatan: '', n_reject: 0, pelapor: d.pelapor || ctx.user.id, dibuat: now, diubah: now };
  CC.env.db.insert('CAPA', [row]);
  CC.logCapa(id, '', row.status, ctx.user.id, 'Dibuat dari ' + row.sumber + (row.sumber_id ? ' ' + row.sumber_id : ''));
  if (langsung) { var pic = CC.env.db.get('Users', row.pic); CC.notif('CAPA_DITUGASKAN', [pic], { id: id, judul: row.judul, risiko: row.risiko, due: row.due }, id, 'capa/' + id); }
  return row;
};
CC.capaOpt = { zona: 'zona', own: ['pic', 'pelapor'] };
CC.perkayaCapa = function (c) {
  var hari = CC.u.hariIni();
  return Object.assign({}, c, { zona_nama: CC.namaZona(c.zona), pic_nama: c.pic ? CC.namaUser(c.pic) : '', pelapor_nama: CC.namaUser(c.pelapor),
    overdue: !!(c.due && c.due < hari && ['In Progress', 'Open Validation', 'Reported'].indexOf(c.status) > -1), n_reject: CC.u.num(c.n_reject) });
};

CC.aksi('capa.list', { modul: 'capa', perlu: 'v', fn: function (ctx, p) {
  var rows = CC.saring(ctx, ctx.scope, CC.semua('CAPA'), CC.capaOpt);
  if (!p.semua) rows = rows.filter(function (c) { return c.status !== 'Invalid'; });
  if (p.saya) rows = rows.filter(function (c) { return c.pic === ctx.user.id; });
  return rows.map(CC.perkayaCapa).sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; });
} });

CC.aksi('capa.detail', { modul: 'capa', perlu: 'v', fn: function (ctx, p) {
  var c = CC.wajibAda('CAPA', p.id, 'CAPA');
  if (!CC.dalamScope(ctx, ctx.scope, c, CC.capaOpt)) throw CC.galat('FORBIDDEN', 'CAPA ini di luar cakupan akses Anda.');
  var log = CC.env.db.all('CAPA_Log').filter(function (l) { return l.capa === c.id; }).map(function (l) { return Object.assign({}, l, { oleh_nama: CC.namaUser(l.oleh) }); }).sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; });
  return Object.assign(CC.perkayaCapa(c), { log: log, val_open_nama: c.val_open ? CC.namaUser(c.val_open) : '', val_close_nama: c.val_close ? CC.namaUser(c.val_close) : '' });
} });

CC.aksi('capa.buat', { modul: 'capa', perlu: 'v', tulis: true, fn: function (ctx, p) {
  if (!CC.boleh(ctx, 'capa', 'c') && !CC.boleh(ctx, 'capa', 'a')) throw CC.galat('FORBIDDEN', 'Anda tidak dapat membuat CAPA.');
  CC.wajib(p, { judul: 'Judul', zona: 'Zona', deskripsi: 'Deskripsi' });
  var bisaTetapkan = !!CC.boleh(ctx, 'capa', 'a');
  var row = CC.buatCapa(ctx, { sumber: p.sumber || 'Manual', judul: p.judul, deskripsi: p.deskripsi, zona: p.zona, kategori: p.kategori, foto_before: p.foto_before,
    risiko: bisaTetapkan ? p.risiko : '', pic: bisaTetapkan ? p.pic : '', due: bisaTetapkan ? p.due : '' });
  CC.audit(ctx, 'capa', 'buat', row.id, row.judul);
  return CC.perkayaCapa(row);
} });

CC.aksi('capa.validasiBuka', { modul: 'capa', perlu: 'a', tulis: true, fn: function (ctx, p) {
  var c = CC.wajibAda('CAPA', p.id, 'CAPA'), now = CC.u.sekarang();
  if (['Reported', 'Open Validation'].indexOf(c.status) < 0) throw CC.galat('STATE', 'CAPA tidak sedang menunggu validasi pembukaan (status: ' + c.status + ').');
  if (p.tahap === 'tinjau') {
    CC.env.db.update('CAPA', c.id, { status: 'Open Validation', val_open: ctx.user.id, diubah: now });
    CC.logCapa(c.id, c.status, 'Open Validation', ctx.user.id, p.catatan || 'Verifikasi lapangan dimulai');
    return CC.perkayaCapa(CC.env.db.get('CAPA', c.id));
  }
  if (p.tahap === 'invalid') {
    CC.wajib(p, { catatan: 'Alasan' });
    CC.env.db.update('CAPA', c.id, { status: 'Invalid', val_open: ctx.user.id, tgl_open: now, catatan: CC.u.str(p.catatan, 400), diubah: now });
    CC.logCapa(c.id, c.status, 'Invalid', ctx.user.id, p.catatan);
    return CC.perkayaCapa(CC.env.db.get('CAPA', c.id));
  }
  CC.wajib(p, { risiko: 'Tingkat risiko', pic: 'PIC', due: 'Due date' });
  if (CC.u.parse(p.due) < CC.u.parse(CC.u.hariIni())) throw CC.galat('VALIDATION', 'Due date tidak boleh di masa lalu.', { due: 'Due date tidak boleh di masa lalu.' });
  var pic = CC.wajibAda('Users', p.pic, 'PIC');
  CC.env.db.update('CAPA', c.id, { status: 'In Progress', risiko: p.risiko, pic: pic.id, due: p.due, val_open: ctx.user.id, tgl_open: now, catatan: CC.u.str(p.catatan, 400), diubah: now });
  CC.logCapa(c.id, c.status, 'In Progress', ctx.user.id, 'Risiko ' + p.risiko + ', PIC ' + pic.nama + ', due ' + p.due + (p.catatan ? ' — ' + p.catatan : ''));
  CC.notif('CAPA_DITUGASKAN', [pic], { id: c.id, judul: c.judul, risiko: p.risiko, due: p.due }, c.id, 'capa/' + c.id);
  CC.audit(ctx, 'capa', 'validasi_buka', c.id, p.risiko + ' → ' + pic.nama);
  return CC.perkayaCapa(CC.env.db.get('CAPA', c.id));
} });

CC.aksi('capa.tindakLanjut', { modul: 'capa', perlu: 'e', tulis: true, fn: function (ctx, p) {
  var c = CC.wajibAda('CAPA', p.id, 'CAPA');
  if (c.status !== 'In Progress') throw CC.galat('STATE', 'CAPA tidak dalam status In Progress.');
  if (c.pic !== ctx.user.id && ctx.scope !== 'ALL') throw CC.galat('FORBIDDEN', 'Hanya PIC yang dapat mengirim tindak lanjut.');
  CC.wajib(p, { tindakan: 'Tindakan perbaikan', foto_after: 'Foto After' });
  var now = CC.u.sekarang();
  CC.env.db.update('CAPA', c.id, { status: 'Pending Close Validation', tindakan: CC.u.str(p.tindakan, 1500), foto_after: p.foto_after, tgl_selesai: now, diubah: now });
  CC.logCapa(c.id, 'In Progress', 'Pending Close Validation', ctx.user.id, p.tindakan);
  if (c.val_open) CC.env.db.insert('Notif_InApp', [{ id: CC.uid(), user: c.val_open, judul: c.id + ' menunggu validasi penutupan', isi: ctx.user.nama + ' mengirim bukti perbaikan.', link: 'capa/' + c.id, baca: '', waktu: now }]);
  return CC.perkayaCapa(CC.env.db.get('CAPA', c.id));
} });

CC.aksi('capa.validasiTutup', { modul: 'capa', perlu: 'a', tulis: true, fn: function (ctx, p) {
  var c = CC.wajibAda('CAPA', p.id, 'CAPA'), now = CC.u.sekarang();
  if (c.status !== 'Pending Close Validation') throw CC.galat('STATE', 'CAPA tidak sedang menunggu validasi penutupan.');
  if (c.pic === ctx.user.id) throw CC.galat('FORBIDDEN', 'Validator penutupan tidak boleh sama dengan PIC.');
  if (!c.foto_after) throw CC.galat('VALIDATION', 'Foto After belum ada.');
  var pic = CC.env.db.get('Users', c.pic), pelapor = CC.env.db.get('Users', c.pelapor);
  if (p.setuju) {
    CC.env.db.update('CAPA', c.id, { status: 'Closed', val_close: ctx.user.id, tgl_close: now, catatan: CC.u.str(p.catatan, 400), diubah: now });
    CC.logCapa(c.id, c.status, 'Closed', ctx.user.id, p.catatan || 'Before-After sesuai, diverifikasi');
    CC.notif('CAPA_CLOSED', [pic, pelapor], { id: c.id, judul: c.judul }, c.id, 'capa/' + c.id);
  } else {
    CC.wajib(p, { catatan: 'Alasan penolakan' });
    CC.env.db.update('CAPA', c.id, { status: 'In Progress', catatan: CC.u.str(p.catatan, 400), n_reject: CC.u.num(c.n_reject) + 1, diubah: now });
    CC.logCapa(c.id, c.status, 'In Progress', ctx.user.id, 'DITOLAK: ' + p.catatan);
    CC.notif('CAPA_DITOLAK', [pic], { id: c.id, catatan: p.catatan }, c.id, 'capa/' + c.id);
  }
  CC.audit(ctx, 'capa', p.setuju ? 'tutup' : 'tolak_tutup', c.id, p.catatan || '');
  return CC.perkayaCapa(CC.env.db.get('CAPA', c.id));
} });

/* =========================== STOP CARD / OBSERVASI =========================== */
CC.aksi('obs.buat', { modul: 'obs', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { jenis: 'Jenis', kategori: 'Kategori bahaya', zona: 'Zona', deskripsi: 'Deskripsi' });
  if (CC.PILIHAN.jenis_obs.indexOf(p.jenis) < 0) throw CC.galat('VALIDATION', 'Jenis observasi tidak valid.');
  var id = CC.idBaru('Observasi', 'OBS', 5), now = CC.u.sekarang();
  var row = { id: id, jenis: p.jenis, kategori: CC.u.str(p.kategori, 60), zona: p.zona, lokasi: CC.u.str(p.lokasi, 120), deskripsi: CC.u.str(p.deskripsi, 1500), tindakan: CC.u.str(p.tindakan, 1000),
    foto: CC.u.daftar(p.foto).join(','), lat: p.lat ? CC.u.num(p.lat).toFixed(6) : '', lng: p.lng ? CC.u.num(p.lng).toFixed(6) : '', pelapor: ctx.user.id, capa: '', dibuat: now };
  if (p.jenis !== 'Positive') {
    var c = CC.buatCapa(ctx, { sumber: 'STOP Card', sumber_id: id, judul: p.kategori + ': ' + CC.u.str(p.deskripsi, 90), deskripsi: p.deskripsi + (p.tindakan ? '\nTindakan langsung: ' + p.tindakan : ''), zona: p.zona, kategori: p.kategori, foto_before: CC.u.daftar(p.foto)[0] || '' });
    row.capa = c.id;
  }
  CC.env.db.insert('Observasi', [row]);
  return row;
} });

CC.aksi('obs.list', { modul: 'obs', perlu: 'v', fn: function (ctx, p) {
  var rows = CC.saring(ctx, ctx.scope, CC.semua('Observasi'), { zona: 'zona', own: ['pelapor'] });
  if (p.saya) rows = rows.filter(function (r) { return r.pelapor === ctx.user.id; });
  return rows.map(function (r) { var c = r.capa ? CC.env.db.get('CAPA', r.capa) : null; return Object.assign({}, r, { zona_nama: CC.namaZona(r.zona), pelapor_nama: CC.namaUser(r.pelapor), capa_status: c ? c.status : '' }); })
    .sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; });
} });

/* =========================== JSA =========================== */
CC.levelRisiko = function (skor) { skor = CC.u.num(skor); return skor >= 15 ? 'Extreme' : skor >= 10 ? 'High' : skor >= 5 ? 'Medium' : 'Low'; };
CC.aksi('jsa.list', { modul: 'ptw', perlu: 'v', fn: function (ctx, p) {
  var rows = CC.saring(ctx, ctx.scope, CC.semua('JSA'), { zona: 'zona', own: ['oleh'] });
  if (p.disetujui) rows = rows.filter(function (r) { return r.status === 'Disetujui'; });
  return rows.map(function (r) { return Object.assign({}, r, { langkah: CC.u.json(r.langkah, []), hira: CC.u.daftar(r.hira), zona_nama: CC.namaZona(r.zona), oleh_nama: CC.namaUser(r.oleh) }); })
    .sort(function (a, b) { return a.diubah < b.diubah ? 1 : -1; });
} });
CC.aksi('jsa.simpan', { modul: 'ptw', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { judul: 'Judul pekerjaan', zona: 'Zona', langkah: 'Langkah kerja' });
  var langkah = (p.langkah || []).filter(function (l) { return l && CC.u.str(l.langkah); }).slice(0, 40).map(function (l) {
    var L = Math.min(5, Math.max(1, CC.u.num(l.l, 1))), S = Math.min(5, Math.max(1, CC.u.num(l.s, 1)));
    return { langkah: CC.u.str(l.langkah, 200), bahaya: CC.u.str(l.bahaya, 300), l: L, s: S, skor: L * S, level: CC.levelRisiko(L * S), kontrol: CC.u.str(l.kontrol, 400), pic: CC.u.str(l.pic, 80) };
  });
  if (!langkah.length) throw CC.galat('VALIDATION', 'Isi minimal satu langkah kerja.', { langkah: 'Isi minimal satu langkah kerja.' });
  var now = CC.u.sekarang();
  if (p.id) {
    var lama = CC.wajibAda('JSA', p.id, 'JSA');
    if (lama.oleh !== ctx.user.id && !CC.boleh(ctx, 'ptw', 'a')) throw CC.galat('FORBIDDEN', 'Hanya penyusun atau HSE yang dapat mengubah JSA.');
    CC.env.db.update('JSA', lama.id, { judul: CC.u.str(p.judul, 160), zona: p.zona, hira: CC.u.daftar(p.hira).join(','), langkah: CC.u.js(langkah), status: 'Draft', revisi: CC.u.num(lama.revisi) + (lama.status === 'Disetujui' ? 1 : 0), approver: '', diubah: now });
    return CC.env.db.get('JSA', lama.id);
  }
  var row = { id: CC.idBaru('JSA', 'JSA', 4), judul: CC.u.str(p.judul, 160), zona: p.zona, hira: CC.u.daftar(p.hira).join(','), langkah: CC.u.js(langkah), oleh: ctx.user.id, status: 'Draft', revisi: 0, approver: '', dibuat: now, diubah: now };
  CC.env.db.insert('JSA', [row]);
  return row;
} });
CC.aksi('jsa.setujui', { modul: 'ptw', perlu: 'a', tulis: true, fn: function (ctx, p) {
  var j = CC.wajibAda('JSA', p.id, 'JSA');
  CC.env.db.update('JSA', j.id, { status: p.setuju === false ? 'Draft' : 'Disetujui', approver: ctx.user.id, diubah: CC.u.sekarang() });
  CC.audit(ctx, 'ptw', 'jsa_setujui', j.id, j.judul);
  return CC.env.db.get('JSA', j.id);
} });

/* =========================== E-PTW =========================== */
CC.statusPtw = function (x) {
  if (x.status !== 'Disetujui') return x.status;
  var now = CC.u.fmt(CC.env.now(), true);
  if (x.berakhir && now > x.berakhir) return 'Kedaluwarsa';
  if (x.mulai && now >= x.mulai) return 'Aktif';
  return 'Disetujui';
};
CC.sertifikatUser = function (uid) { return CC.semua('Sertifikat').filter(function (s) { return s.user === uid; }); };
CC.statusSertifikat = function (s) { var sisa = CC.u.selisihHari(CC.u.hariIni(), s.kedaluwarsa); return !s.kedaluwarsa ? 'Berlaku' : sisa < 0 ? 'Kedaluwarsa' : sisa <= 30 ? 'Akan Habis' : 'Berlaku'; };
/* Kelayakan pekerja untuk PTW: MCU berlaku + sertifikat sesuai peran, berlaku sampai PTW berakhir */
CC.cekKelayakan = function (uid, peran, sampai) {
  var u = CC.env.db.get('Users', uid);
  if (!u || u.status !== 'Aktif') return { layak: false, alasan: 'Pengguna tidak aktif' };
  var tgl = String(sampai || CC.u.hariIni()).slice(0, 10), certs = CC.sertifikatUser(uid), alasan = [];
  var berlaku = function (jenis, kelas) {
    var cocok = certs.filter(function (c) { return c.jenis === jenis && (!kelas || String(c.kelas || '').toLowerCase().indexOf(kelas) > -1); });
    if (!cocok.length) return { ok: false, msg: 'Tidak punya ' + jenis + (kelas ? ' (' + kelas + ')' : '') };
    var terbaik = cocok.sort(function (a, b) { return a.kedaluwarsa < b.kedaluwarsa ? 1 : -1; })[0];
    if (terbaik.kedaluwarsa && terbaik.kedaluwarsa < tgl) return { ok: false, msg: jenis + (kelas ? ' ' + kelas : '') + ' kedaluwarsa ' + terbaik.kedaluwarsa, c: terbaik };
    return { ok: true, c: terbaik };
  };
  var mcu = berlaku('MCU', '');
  if (!mcu.ok) alasan.push(mcu.msg);
  (CC.PERAN_PTW[peran] || []).forEach(function (r) { var h = berlaku(r.jenis, r.kelas); if (!h.ok) alasan.push(h.msg); });
  return { layak: !alasan.length, alasan: alasan.join('; '), nama: u.nama, jabatan: u.jabatan, nik: u.nik };
};
CC.aksi('ptw.cekPekerja', { modul: 'ptw', perlu: 'v', fn: function (ctx, p) {
  return (p.pekerja || []).slice(0, 60).map(function (x) { return Object.assign({ user: x.user, peran: x.peran }, CC.cekKelayakan(x.user, x.peran, p.berakhir)); });
} });
CC.ptwOpt = { zona: 'zona', own: ['pemohon', 'supervisor'] };
CC.perkayaPtw = function (x) { return Object.assign({}, x, { zona_nama: CC.namaZona(x.zona), pemohon_nama: CC.namaUser(x.pemohon), supervisor_nama: x.supervisor ? CC.namaUser(x.supervisor) : '', approver_nama: x.approver ? CC.namaUser(x.approver) : '', status_tampil: CC.statusPtw(x), prasyarat: CC.u.json(x.prasyarat, {}), gas: CC.u.json(x.gas, null) }); };

CC.aksi('ptw.list', { modul: 'ptw', perlu: 'v', fn: function (ctx) {
  var nPek = CC.u.hitung(CC.env.db.all('PTW_Pekerja'), 'ptw');
  var rows = CC.saring(ctx, ctx.scope, CC.semua('PTW'), CC.ptwOpt);
  return rows.map(function (x) { return Object.assign(CC.perkayaPtw(x), { n_pekerja: nPek[x.id] || 0 }); }).sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; });
} });
CC.aksi('ptw.detail', { modul: 'ptw', perlu: 'v', fn: function (ctx, p) {
  var x = CC.wajibAda('PTW', p.id, 'PTW');
  if (!CC.dalamScope(ctx, ctx.scope, x, CC.ptwOpt)) throw CC.galat('FORBIDDEN', 'PTW ini di luar cakupan akses Anda.');
  var pek = CC.env.db.all('PTW_Pekerja').filter(function (w) { return w.ptw === x.id; }).map(function (w) { var u = CC.env.db.get('Users', w.user) || {}; return Object.assign({}, w, { nama: u.nama, nik: u.nik, jabatan: u.jabatan }); });
  var j = x.jsa ? CC.env.db.get('JSA', x.jsa) : null;
  return Object.assign(CC.perkayaPtw(x), { pekerja: pek, jsa_data: j ? { id: j.id, judul: j.judul, langkah: CC.u.json(j.langkah, []), status: j.status } : null, daftar_prasyarat: CC.PRASYARAT_PTW[x.jenis] || [], url_verif: x.kode_verif ? CC.tautan('v/' + x.kode_verif) : '' });
} });
CC.cekGas = function (g) {
  var e = {}; if (!g) return { wajib: 'Hasil gas test wajib diisi.' };
  var o2 = CC.u.num(g.o2, -1), lel = CC.u.num(g.lel, -1), h2s = CC.u.num(g.h2s, -1), co = CC.u.num(g.co, -1);
  if (o2 < 19.5 || o2 > 23.5) e.o2 = 'O₂ harus 19,5–23,5%.';
  if (lel < 0 || lel >= 10) e.lel = 'LEL harus < 10%.';
  if (h2s < 0 || h2s > 1) e.h2s = 'H₂S harus ≤ 1 ppm (NAB).';
  if (co < 0 || co > 25) e.co = 'CO harus ≤ 25 ppm (NAB).';
  return e;
};
CC.aksi('ptw.ajukan', { modul: 'ptw', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { jenis: 'Jenis izin', jsa: 'JSA', zona: 'Zona', deskripsi: 'Deskripsi pekerjaan', mulai: 'Waktu mulai', berakhir: 'Waktu berakhir', ttd_pemohon: 'Tanda tangan pemohon' });
  if (CC.PILIHAN.jenis_ptw.indexOf(p.jenis) < 0) throw CC.galat('VALIDATION', 'Jenis PTW tidak valid.');
  if (!CC.zonaDalamScope(ctx, ctx.scope, p.zona)) throw CC.galat('FORBIDDEN', 'Anda hanya dapat mengajukan PTW di zona tugas Anda.');
  var j = CC.wajibAda('JSA', p.jsa, 'JSA');
  if (j.status !== 'Disetujui') throw CC.galat('VALIDATION', 'JSA ' + j.id + ' belum disetujui HSE.', { jsa: 'Pilih JSA yang sudah disetujui.' });
  var m = CC.u.parse(p.mulai), b = CC.u.parse(p.berakhir);
  if (!m || !b || b <= m) throw CC.galat('VALIDATION', 'Waktu berakhir harus setelah waktu mulai.', { berakhir: 'Harus setelah waktu mulai.' });
  if ((b - m) > 24 * 3600e3) throw CC.galat('VALIDATION', 'Masa berlaku PTW maksimal 24 jam (satu hari kerja).', { berakhir: 'Maksimal 24 jam dari waktu mulai.' });
  if (b < CC.env.now()) throw CC.galat('VALIDATION', 'Waktu berakhir sudah lewat.', { berakhir: 'Sudah lewat.' });
  var daftar = CC.PRASYARAT_PTW[p.jenis] || [], cek = p.prasyarat || {};
  var kurang = daftar.filter(function (x) { return !cek[x]; });
  if (kurang.length) throw CC.galat('VALIDATION', 'Prasyarat belum lengkap: ' + kurang.join(', '), { prasyarat: 'Semua prasyarat wajib dicentang.' });
  var wajibGas = CC.u.daftar(CC.setting('gas_test_wajib')).indexOf(p.jenis) > -1;
  if (wajibGas) { var eg = CC.cekGas(p.gas); if (Object.keys(eg).length) throw CC.galat('VALIDATION', 'Hasil gas test tidak aman / belum lengkap. Pekerjaan tidak boleh dimulai.', eg); }
  var pek = (p.pekerja || []).filter(function (w) { return w && w.user; });
  if (!pek.length) throw CC.galat('VALIDATION', 'Tambahkan minimal satu pekerja.', { pekerja: 'Tambahkan minimal satu pekerja.' });
  var tolak = [];
  var hasil = pek.map(function (w) { var k = CC.cekKelayakan(w.user, w.peran || 'Pekerja', p.berakhir); if (!k.layak) tolak.push(k.nama + ': ' + k.alasan); return { w: w, k: k }; });
  if (tolak.length) throw CC.galat('NOT_ELIGIBLE', 'Pekerja tidak layak: ' + tolak.join(' | '), { pekerja: tolak.join(' | ') });
  var id = CC.idBaru('PTW', 'PTW', 4), now = CC.u.sekarang();
  var row = { id: id, jenis: p.jenis, jsa: j.id, zona: p.zona, deskripsi: CC.u.str(p.deskripsi, 600), pemohon: ctx.user.id, supervisor: p.supervisor || '', mulai: CC.u.str(p.mulai, 16).replace('T', ' '), berakhir: CC.u.str(p.berakhir, 16).replace('T', ' '),
    prasyarat: CC.u.js(cek), gas: wajibGas || p.gas ? CC.u.js(p.gas || null) : '', ttd_pemohon: p.ttd_pemohon, ttd_approver: '', approver: '', tgl_approve: '', status: 'Diajukan', catatan: '', pdf: '', kode_verif: '', dibuat: now, diubah: now };
  CC.env.db.insert('PTW', [row]);
  CC.env.db.insert('PTW_Pekerja', hasil.map(function (h) { return { id: CC.uid(), ptw: id, user: h.w.user, peran: h.w.peran || 'Pekerja', cek: 'Layak', alasan: '', waktu: now }; }));
  CC.notif('PTW_DIAJUKAN', CC.penerimaHSE(), { id: id, jenis: p.jenis, zona: CC.namaZona(p.zona), pemohon: ctx.user.nama }, id, 'ptw/' + id);
  CC.audit(ctx, 'ptw', 'ajukan', id, p.jenis);
  return CC.perkayaPtw(row);
} });
CC.aksi('ptw.putuskan', { modul: 'ptw', perlu: 'a', tulis: true, fn: function (ctx, p) {
  var x = CC.wajibAda('PTW', p.id, 'PTW'), now = CC.u.sekarang();
  if (x.status !== 'Diajukan') throw CC.galat('STATE', 'PTW tidak sedang menunggu persetujuan.');
  if (x.pemohon === ctx.user.id && ctx.user.role !== 'SUPERADMIN') throw CC.galat('FORBIDDEN', 'Pemohon tidak boleh menyetujui PTW sendiri.');
  var patch;
  if (p.setuju) {
    CC.wajib(p, { ttd: 'Tanda tangan approver' });
    var tolak = CC.env.db.all('PTW_Pekerja').filter(function (w) { return w.ptw === x.id; }).map(function (w) { var k = CC.cekKelayakan(w.user, w.peran, x.berakhir); return k.layak ? null : k.nama + ': ' + k.alasan; }).filter(Boolean);
    if (tolak.length) throw CC.galat('NOT_ELIGIBLE', 'Tidak dapat disetujui. Pekerja tidak layak: ' + tolak.join(' | '));
    patch = { status: 'Disetujui', approver: ctx.user.id, tgl_approve: now, ttd_approver: p.ttd, catatan: CC.u.str(p.catatan, 400), kode_verif: CC.env.acak(20), pdf: 'antri', diubah: now };
  } else {
    CC.wajib(p, { catatan: 'Alasan penolakan' });
    patch = { status: 'Ditolak', approver: ctx.user.id, tgl_approve: now, catatan: CC.u.str(p.catatan, 400), diubah: now };
  }
  CC.env.db.update('PTW', x.id, patch);
  var st = p.setuju ? 'DISETUJUI' : 'DITOLAK';
  CC.notif('PTW_DIPUTUSKAN', [CC.env.db.get('Users', x.pemohon), x.supervisor ? CC.env.db.get('Users', x.supervisor) : null], { id: x.id, jenis: x.jenis, status: st, catatan: p.catatan || '' }, x.id, 'ptw/' + x.id);
  CC.audit(ctx, 'ptw', p.setuju ? 'setujui' : 'tolak', x.id, p.catatan || '');
  return CC.perkayaPtw(CC.env.db.get('PTW', x.id));
} });
CC.aksi('ptw.ubahStatus', { modul: 'ptw', perlu: 'e', tulis: true, fn: function (ctx, p) {
  var x = CC.wajibAda('PTW', p.id, 'PTW'), st = CC.statusPtw(x), now = CC.u.sekarang(), ke;
  if (p.aksi === 'tangguhkan') { CC.cek(ctx, 'ptw', 'a'); if (['Aktif', 'Disetujui'].indexOf(st) < 0) throw CC.galat('STATE', 'Hanya PTW aktif yang dapat ditangguhkan.'); CC.wajib(p, { catatan: 'Alasan' }); ke = 'Ditangguhkan'; }
  else if (p.aksi === 'lanjutkan') { CC.cek(ctx, 'ptw', 'a'); if (x.status !== 'Ditangguhkan') throw CC.galat('STATE', 'PTW tidak sedang ditangguhkan.'); ke = 'Disetujui'; }
  else if (p.aksi === 'tutup') { if (['Aktif', 'Disetujui', 'Ditangguhkan'].indexOf(st) < 0) throw CC.galat('STATE', 'PTW tidak dapat ditutup pada status ' + st + '.'); if (x.pemohon !== ctx.user.id && x.supervisor !== ctx.user.id && !CC.boleh(ctx, 'ptw', 'a')) throw CC.galat('FORBIDDEN', 'Hanya pemohon, supervisor, atau HSE yang dapat menutup PTW.'); ke = 'Ditutup'; }
  else throw CC.galat('VALIDATION', 'Aksi tidak dikenal.');
  CC.env.db.update('PTW', x.id, { status: ke, catatan: CC.u.str(p.catatan || x.catatan, 400), diubah: now });
  CC.audit(ctx, 'ptw', p.aksi, x.id, p.catatan || '');
  return CC.perkayaPtw(CC.env.db.get('PTW', x.id));
} });
CC.aksi('ptw.area', { modul: 'ptw', perlu: 'v', fn: function (ctx) {
  var me = ctx.user.id, zUser = CC.zonaUser(ctx.user), saya = {};
  CC.env.db.all('PTW_Pekerja').forEach(function (w) { if (w.user === me) saya[w.ptw] = w.peran; });
  return CC.semua('PTW').filter(function (x) { var st = CC.statusPtw(x); return (st === 'Aktif' || st === 'Disetujui' || st === 'Ditangguhkan') && (saya[x.id] || !zUser.length || zUser.indexOf(x.zona) > -1); })
    .map(function (x) { return Object.assign(CC.perkayaPtw(x), { peran_saya: saya[x.id] || '' }); }).sort(function (a, b) { return a.mulai < b.mulai ? -1 : 1; });
} });
CC.tutupPtwKedaluwarsa = function () {
  var n = 0; CC.env.db.all('PTW').forEach(function (x) { if (x.status === 'Disetujui' && CC.statusPtw(x) === 'Kedaluwarsa') { CC.env.db.update('PTW', x.id, { status: 'Kedaluwarsa', diubah: CC.u.sekarang() }); n++; } });
  return n;
};

/* =========================== INSPEKSI =========================== */
CC.aksi('insp.template', { fn: function () {
  return CC.env.db.all('Template_Inspeksi').filter(function (t) { return String(t.aktif) !== 'false'; }).map(function (t) { return Object.assign({}, t, { item: CC.u.json(t.item, []) }); });
} });
CC.aksi('insp.template.simpan', { modul: 'insp', perlu: 'a', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { nama: 'Nama template', item: 'Item' });
  var item = (p.item || []).map(function (x) { return CC.u.str(x, 200); }).filter(Boolean);
  if (p.id && CC.env.db.get('Template_Inspeksi', p.id)) { CC.env.db.update('Template_Inspeksi', p.id, { nama: CC.u.str(p.nama, 80), ikon: p.ikon || 'list-checks', item: CC.u.js(item), aktif: p.aktif === false ? 'false' : 'true' }); return CC.env.db.get('Template_Inspeksi', p.id); }
  var row = { id: CC.idBaru('Template_Inspeksi', 'TPL', 3, true), nama: CC.u.str(p.nama, 80), ikon: p.ikon || 'list-checks', item: CC.u.js(item), aktif: 'true' };
  CC.env.db.insert('Template_Inspeksi', [row]); return row;
} });
CC.aksi('insp.buat', { modul: 'insp', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { template: 'Template', objek: 'Objek / No. alat', zona: 'Zona' });
  var t = CC.wajibAda('Template_Inspeksi', p.template, 'Template'), item = CC.u.json(t.item, []), hasil = p.hasil || [], f = {};
  if (!CC.zonaDalamScope(ctx, ctx.scope, p.zona)) throw CC.galat('FORBIDDEN', 'Zona di luar cakupan Anda.');
  var rapi = item.map(function (teks, i) { var h = hasil[i] || {}; var j = h.jawab; if (['OK', 'NOK', 'NA'].indexOf(j) < 0) f['item' + i] = 'Belum dijawab'; if (j === 'NOK' && (!h.foto || !CC.u.str(h.catatan))) f['item' + i] = 'Not OK wajib foto & catatan'; return { item: teks, jawab: j, foto: h.foto || '', catatan: CC.u.str(h.catatan, 400) }; });
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Lengkapi semua item. Item Not OK wajib foto & catatan.', f);
  var ok = rapi.filter(function (x) { return x.jawab === 'OK'; }).length, nok = rapi.filter(function (x) { return x.jawab === 'NOK'; }).length;
  var id = CC.idBaru('Inspeksi', 'INSP', 5), now = CC.u.sekarang();
  var row = { id: id, template: t.id, objek: CC.u.str(p.objek, 120), zona: p.zona, inspektor: ctx.user.id, tanggal: now, hasil: '', n_nc: nok, skor: ok + nok ? Math.round(ok / (ok + nok) * 100) : 100, tag: nok ? 'Tidak Layak' : 'Layak', dibuat: now };
  var kat = { 'TPL-HK': 'Housekeeping', 'TPL-APAR': 'Lainnya', 'TPL-LAS': 'Hot Work', 'TPL-LIFT': 'Lifting', 'TPL-SCAF': 'Working at Height', 'TPL-ALAT': 'Lainnya' }[t.id] || 'Lainnya';
  rapi.forEach(function (x) { if (x.jawab === 'NOK') { var c = CC.buatCapa(ctx, { sumber: 'Inspeksi', sumber_id: id, judul: t.nama + ' ' + row.objek + ': ' + x.item, deskripsi: x.catatan, zona: p.zona, kategori: kat, foto_before: x.foto }); x.capa = c.id; } });
  row.hasil = CC.u.js(rapi);
  CC.env.db.insert('Inspeksi', [row]);
  return Object.assign({}, row, { hasil: rapi });
} });
CC.aksi('insp.list', { modul: 'insp', perlu: 'v', fn: function (ctx) {
  var tpl = {}; CC.env.db.all('Template_Inspeksi').forEach(function (t) { tpl[t.id] = t.nama; });
  return CC.saring(ctx, ctx.scope, CC.semua('Inspeksi'), { zona: 'zona', own: ['inspektor'] }).map(function (r) { return Object.assign({}, r, { hasil: undefined, template_nama: tpl[r.template] || r.template, zona_nama: CC.namaZona(r.zona), inspektor_nama: CC.namaUser(r.inspektor) }); })
    .sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; });
} });
CC.aksi('insp.detail', { modul: 'insp', perlu: 'v', fn: function (ctx, p) {
  var r = CC.wajibAda('Inspeksi', p.id, 'Inspeksi'), t = CC.env.db.get('Template_Inspeksi', r.template) || {};
  return Object.assign({}, r, { hasil: CC.u.json(r.hasil, []), template_nama: t.nama, zona_nama: CC.namaZona(r.zona), inspektor_nama: CC.namaUser(r.inspektor) });
} });

/* =========================== INSIDEN =========================== */
CC.insOpt = { zona: 'zona', own: ['pelapor'] };
CC.aksi('ins.buat', { modul: 'ins', perlu: 'c', tulis: true, fn: function (ctx, p) {
  CC.wajib(p, { jenis: 'Jenis insiden', waktu: 'Waktu kejadian', zona: 'Zona', judul: 'Judul singkat', kronologi: 'Kronologi awal' });
  if (CC.PILIHAN.jenis_insiden.indexOf(p.jenis) < 0) throw CC.galat('VALIDATION', 'Jenis insiden tidak valid.');
  var id = CC.idBaru('Insiden', 'INC', 4), now = CC.u.sekarang();
  var rec = ['Medical Treatment', 'Lost Time Injury', 'Fatality'].indexOf(p.jenis) > -1;
  var row = { id: id, jenis: p.jenis, waktu: CC.u.str(p.waktu, 16).replace('T', ' '), zona: p.zona, judul: CC.u.str(p.judul, 160), kronologi: CC.u.str(p.kronologi, 3000), korban: CC.u.js((p.korban || []).slice(0, 20)),
    foto: CC.u.daftar(p.foto).join(','), pelapor: ctx.user.id, recordable: rec ? 'Ya' : 'Tidak', hari_hilang: CC.u.num(p.hari_hilang), rca: '', tim: '', status: 'Dilaporkan', dibuat: now, diubah: now };
  CC.env.db.insert('Insiden', [row]);
  CC.notif('INSIDEN_BARU', CC.penerimaHSE(), { jenis: p.jenis, judul: row.judul, zona: CC.namaZona(p.zona), pelapor: ctx.user.nama, waktu: row.waktu }, id, 'insiden/' + id);
  CC.audit(ctx, 'ins', 'lapor', id, p.jenis + ' — ' + row.judul);
  return row;
} });
CC.perkayaIns = function (r) { return Object.assign({}, r, { korban: CC.u.json(r.korban, []), rca: CC.u.json(r.rca, null), tim: CC.u.daftar(r.tim), zona_nama: CC.namaZona(r.zona), pelapor_nama: CC.namaUser(r.pelapor) }); };
CC.aksi('ins.list', { modul: 'ins', perlu: 'v', fn: function (ctx) {
  return CC.saring(ctx, ctx.scope, CC.semua('Insiden'), CC.insOpt).map(CC.perkayaIns).sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; });
} });
CC.aksi('ins.detail', { modul: 'ins', perlu: 'v', fn: function (ctx, p) {
  var r = CC.wajibAda('Insiden', p.id, 'Insiden');
  if (!CC.dalamScope(ctx, ctx.scope, r, CC.insOpt)) throw CC.galat('FORBIDDEN', 'Insiden ini di luar cakupan akses Anda.');
  var capa = CC.semua('CAPA').filter(function (c) { return c.sumber === 'Insiden' && c.sumber_id === r.id; }).map(CC.perkayaCapa);
  return Object.assign(CC.perkayaIns(r), { capa: capa, tim_nama: CC.u.daftar(r.tim).map(CC.namaUser) });
} });
CC.aksi('ins.investigasi', { modul: 'ins', perlu: 'a', tulis: true, fn: function (ctx, p) {
  var r = CC.wajibAda('Insiden', p.id, 'Insiden'), patch = { diubah: CC.u.sekarang() };
  if (p.rca) patch.rca = CC.u.js(p.rca);
  if (p.tim) patch.tim = CC.u.daftar(p.tim).join(',');
  if (p.recordable) patch.recordable = p.recordable === 'Ya' ? 'Ya' : 'Tidak';
  if (p.hari_hilang !== undefined) patch.hari_hilang = CC.u.num(p.hari_hilang);
  if (p.jenis && CC.PILIHAN.jenis_insiden.indexOf(p.jenis) > -1) patch.jenis = p.jenis;
  if (p.status && ['Dilaporkan', 'Investigasi', 'CAPA', 'Ditutup'].indexOf(p.status) > -1) patch.status = p.status;
  else if (r.status === 'Dilaporkan') patch.status = 'Investigasi';
  if (patch.status === 'Ditutup') { var buka = CC.semua('CAPA').filter(function (c) { return c.sumber === 'Insiden' && c.sumber_id === r.id && c.status !== 'Closed' && c.status !== 'Invalid'; }); if (buka.length) throw CC.galat('STATE', 'Masih ada ' + buka.length + ' CAPA terbuka untuk insiden ini.'); }
  CC.env.db.update('Insiden', r.id, patch);
  CC.audit(ctx, 'ins', 'investigasi', r.id, patch.status || '');
  return CC.perkayaIns(CC.env.db.get('Insiden', r.id));
} });
CC.aksi('ins.capa', { modul: 'ins', perlu: 'a', tulis: true, fn: function (ctx, p) {
  var r = CC.wajibAda('Insiden', p.id, 'Insiden');
  CC.wajib(p, { judul: 'Tindakan perbaikan', pic: 'PIC', risiko: 'Risiko', due: 'Due date' });
  var c = CC.buatCapa(ctx, { sumber: 'Insiden', sumber_id: r.id, judul: p.judul, deskripsi: 'Tindakan dari investigasi ' + r.id + ': ' + r.judul, zona: r.zona, kategori: p.kategori || 'Lainnya', foto_before: CC.u.daftar(r.foto)[0] || '', risiko: p.risiko, pic: p.pic, due: p.due });
  if (r.status !== 'Ditutup') CC.env.db.update('Insiden', r.id, { status: 'CAPA', diubah: CC.u.sekarang() });
  return CC.perkayaCapa(c);
} });
