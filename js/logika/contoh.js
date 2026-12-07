/* ============================================================================
   ALLSAFE — Data awal & data contoh.
   CC.dataAwal()   : peran, matriks izin, pengaturan, template inspeksi (wajib).
   CC.dataContoh() : proyek contoh lengkap (zona, pekerja, sertifikat, TBT 30 hari,
                     CAPA, PTW, inspeksi, insiden, APD, HIRA, dokumen) untuk uji coba.
   Dipakai oleh setup GAS (isiDataContoh) dan mode demo peramban.
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {}; CC.aksi = CC.aksi || function (n, d) { CC.A[n] = d; };   /* aman dimuat sebelum inti */

CC.dataAwal = function () {
  var perm = [];
  Object.keys(CC.IZIN_BAWAAN).forEach(function (role) {
    CC.MODUL.forEach(function (m) {
      if (m.k === 'admin') return;
      var t = CC.IZIN_BAWAAN[role][m.k] || '', a = t.split('@')[0], s = t.split('@')[1] || 'OWN', b = function (h) { return a.indexOf(h) > -1 ? 'TRUE' : 'FALSE'; };
      perm.push({ id: role + '|' + m.k, role: role, modul: m.k, v: b('V'), c: b('C'), e: b('E'), a: b('A'), d: b('D'), scope: s });
    });
  });
  return {
    Roles: CC.ROLES_BAWAAN.map(function (r) { return { id: r.id, nama: r.nama, level: r.level, deskripsi: r.deskripsi, sistem: 'Ya' }; }),
    Permissions: perm,
    Settings: Object.keys(CC.SETTING_BAWAAN).map(function (k) { return { id: k, value: CC.SETTING_BAWAAN[k][0], ket: CC.SETTING_BAWAAN[k][1] }; }),
    Template_Inspeksi: CC.TEMPLATE_INSPEKSI.map(function (t) { return { id: t.id, nama: t.nama, ikon: t.ikon, item: JSON.stringify(t.item), aktif: 'true' }; })
  };
};

CC.dataContoh = function (pinDemo) {
  var H = CC.u.hariIni(), hari = function (n) { return CC.u.tambahHari(H, n); }, waktu = function (n, jam) { return hari(n) + ' ' + (jam || '08:00') + ':00'; };
  var now = CC.u.sekarang(), seed = 7, acak = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }, pilih = function (a) { return a[Math.floor(acak() * a.length)]; };
  var T = {};
  var pin = function (p) { var salt = 'demo' + Math.floor(acak() * 1e9); return { salt: salt, pin_hash: CC.env.hashPin(p || pinDemo || '123456', salt) }; };
  T.Zones = [
    { id: 'Z-01', nama: 'Zona A — Pipe Rack', area: 'Area Proses', lat: '-6.200000', lng: '106.816600', radius: 60, aktif: 'true' },
    { id: 'Z-02', nama: 'Zona B — Tank Farm', area: 'Area Penyimpanan', lat: '-6.201200', lng: '106.818400', radius: 80, aktif: 'true' },
    { id: 'Z-03', nama: 'Zona C — Utility', area: 'Area Utilitas', lat: '-6.198700', lng: '106.819300', radius: 50, aktif: 'true' },
    { id: 'Z-04', nama: 'Zona D — Warehouse', area: 'Gudang & Workshop', lat: '-6.202300', lng: '106.815200', radius: 50, aktif: 'true' }
  ];
  var U = function (id, nik, nama, jabatan, role, zona, perusahaan, hp, email) { return Object.assign({ id: id, nik: nik, nama: nama, jabatan: jabatan, role: role, perusahaan: perusahaan || 'PT Contoh Konstruksi', zona: zona, hp: hp || '', email: email || '', foto: '', status: 'Aktif', gagal: 0, kunci_sampai: '', sesi_rev: '', induksi: hari(-90), dibuat: now, diubah: now }, pin()); };
  T.Users = [
    U('U-ADMIN', 'admin', 'Administrator Sistem', 'System Admin', 'SUPERADMIN', '', '', '', ''),
    U('U-HSE1', 'HSE-001', 'Bagus Pratama', 'HSE Manager', 'HSE', 'Z-01,Z-02,Z-03,Z-04', '', '081200000001', 'hse.manager@contoh.co.id'),
    U('U-HSE2', 'HSE-002', 'Nadia Putri', 'HSE Officer', 'HSE', 'Z-01,Z-02,Z-03,Z-04', '', '081200000002', 'hse.officer@contoh.co.id'),
    U('U-SPV1', 'SPV-001', 'Budi Santoso', 'Supervisor Mekanikal', 'AREA', 'Z-01,Z-02', '', '081200000003', 'budi@contoh.co.id'),
    U('U-SPV2', 'SPV-002', 'Dewi Lestari', 'Site Engineer', 'AREA', 'Z-03,Z-04', '', '081200000004', 'dewi@contoh.co.id'),
    U('U-CLIENT', 'CLIENT-01', 'Rina Owner Rep', 'Client Representative', 'VIEWER', '', 'PT Pemilik Proyek', '', 'client@pemilik.co.id')
  ];
  var pek = [['W-101', 'Andi Wijaya', 'Welder', 'Z-01'], ['W-102', 'Ahmad Fauzi', 'Welder', 'Z-01'], ['W-103', 'Rudi Hartono', 'Fire Watch', 'Z-01'], ['W-104', 'Dedi Kurniawan', 'Welding Assistant', 'Z-01'],
    ['W-105', 'Siti Rahma', 'Rigger', 'Z-02'], ['W-106', 'Reza Maulana', 'Operator Crane', 'Z-02'], ['W-107', 'Joko Susilo', 'Scaffolder', 'Z-02'], ['W-108', 'Yusuf Hidayat', 'Fitter', 'Z-02'],
    ['W-109', 'Eko Prasetyo', 'Electrician', 'Z-03'], ['W-110', 'Agus Salim', 'Helper', 'Z-03'], ['W-111', 'Hendra Gunawan', 'Operator Forklift', 'Z-04'], ['W-112', 'Wahyu Nugroho', 'Helper', 'Z-04']];
  pek.forEach(function (w, i) { T.Users.push(U('U' + w[0], w[0], w[1], w[2], 'PEKERJA', w[3], i % 3 === 2 ? 'CV Mitra Teknik' : 'PT Contoh Konstruksi', '0812000001' + (10 + i), '')); });
  /* Sertifikat: MCU semua pekerja (W-104 kedaluwarsa), SIO/K3 sesuai jabatan */
  var C = []; var cert = function (u, jenis, kelas, exp, terbit) { C.push({ id: 'CERT-' + u + '-' + C.length, user: u, jenis: jenis, kelas: kelas, nomor: (jenis === 'MCU' ? 'MCU/' : jenis === 'SIO' ? 'SIO/' : 'K3/') + (2400 + C.length), penerbit: jenis === 'MCU' ? 'Klinik Sehat Utama' : jenis === 'SIO' ? 'Disnaker' : 'PJK3 Mandiri Safety', terbit: terbit || hari(-300), kedaluwarsa: exp, file: '', dibuat: now, hapus: '' }); };
  pek.forEach(function (w, i) { cert('U' + w[0], 'MCU', 'Berkala', w[0] === 'W-104' ? hari(-12) : hari(120 + i * 20)); cert('U' + w[0], 'Induction', 'Safety Induction Proyek', hari(275)); });
  cert('UW-101', 'SIO', 'Juru Las Kelas II', hari(410)); cert('UW-102', 'SIO', 'Juru Las Kelas I', hari(21));
  cert('UW-103', 'Sertifikat K3', 'Petugas Peran Kebakaran', hari(300)); cert('UW-104', 'SIO', 'Juru Las Kelas III', hari(-5));
  cert('UW-105', 'Sertifikat K3', 'Rigger Tingkat II', hari(200)); cert('UW-106', 'SIO', 'Operator Crane Mobile Kelas II', hari(26));
  cert('UW-107', 'Sertifikat K3', 'Teknisi Scaffolding Tingkat Dasar', hari(500)); cert('UW-107', 'Sertifikat K3', 'Bekerja di Ketinggian (TKBT 1)', hari(330));
  cert('UW-108', 'Sertifikat K3', 'Bekerja di Ketinggian (TKBT 1)', hari(90)); cert('UW-109', 'Sertifikat K3', 'Teknisi K3 Listrik', hari(700)); cert('UW-111', 'SIO', 'Operator Forklift Kelas II', hari(-30));
  cert('U-SPV1', 'MCU', 'Berkala', hari(200)); cert('U-SPV1', 'Sertifikat K3', 'Ahli K3 Umum', hari(800)); cert('U-HSE1', 'Sertifikat K3', 'Ahli K3 Umum', hari(900)); cert('U-HSE1', 'MCU', 'Berkala', hari(150));
  cert('U-HSE2', 'Sertifikat K3', 'Gas Tester', hari(18)); cert('U-HSE2', 'MCU', 'Berkala', hari(160));
  T.Sertifikat = C;
  /* TBT 30 hari terakhir: 2 sesi/hari (Zona A+B, Zona C+D) */
  T.TBT_Sesi = []; T.TBT_Absen = [];
  var topik = ['Bekerja di Ketinggian & Harness', 'Hot Work & Fire Watch', 'Housekeeping Area Kerja', 'Pengangkatan & Rigging Aman', 'Bahaya Listrik & LOTO', 'APD yang Benar', 'Heat Stress & Hidrasi', 'Manual Handling'];
  for (var d = -30; d <= 0; d++) {
    var tgl = hari(d), dow = CC.u.parse(tgl).getDay(); if (dow === 0) continue;
    [['Z-01', 'U-SPV1', ['UW-101', 'UW-102', 'UW-103', 'UW-104']], ['Z-02', 'U-SPV1', ['UW-105', 'UW-106', 'UW-107', 'UW-108']], ['Z-03', 'U-SPV2', ['UW-109', 'UW-110']], ['Z-04', 'U-SPV2', ['UW-111', 'UW-112']]].forEach(function (g, gi) {
      var sid = 'TBT-' + tgl.slice(0, 4) + '-' + CC.u.pad(T.TBT_Sesi.length + 1, 4), z = T.Zones[gi], hariIni = d === 0;
      T.TBT_Sesi.push({ id: sid, jenis: 'TBT', tanggal: tgl, mulai: '07:00', tutup: hariIni ? '23:59' : '07:30', zona: g[0], topik: topik[(d + 40 + gi) % topik.length], pemateri: CC.namaContoh(g[1], T.Users), jam_kerja: 8, status: 'Dibuka', oleh: g[1], dibuat: waktu(d, '06:45') });
      if (hariIni) return;
      g[2].forEach(function (u, ui) { if (acak() < 0.08) return; var jitter = (acak() - 0.5) * 0.0004;
        T.TBT_Absen.push({ id: 'ABS' + T.TBT_Absen.length, sesi: sid, tanggal: tgl, user: u, waktu: tgl + ' 07:' + CC.u.pad(2 + ui * 3) + ':00', lat: (CC.u.num(z.lat) + jitter).toFixed(6), lng: (CC.u.num(z.lng) - jitter).toFixed(6), jarak: Math.round(10 + acak() * 30), akurasi: Math.round(5 + acak() * 15), device: 'Android', status: 'Valid', catatan: '' }); });
    });
  }
  /* Observasi & CAPA */
  T.Observasi = []; T.CAPA = []; T.CAPA_Log = [];
  var capaDef = [
    ['Missing guardrail on platform B', 'Working at Height', 'Z-01', 'Reported', '', '', -1],
    ['Kabel panel listrik terkelupas di ruang boiler', 'Electrical', 'Z-03', 'Open Validation', 'High', '', -2],
    ['Containment tray pompa 4 berkarat dan bocor', 'Chemical', 'Z-02', 'In Progress', 'Medium', 'U-SPV1', -9],
    ['Pintu darurat terhalang palet di loading bay 2', 'Housekeeping', 'Z-04', 'In Progress', 'High', 'U-SPV2', -6],
    ['Garis jalur pejalan kaki pudar di area assembly', 'Housekeeping', 'Z-04', 'In Progress', 'Low', 'U-SPV2', -3],
    ['APAR di lab QA tekanan di bawah zona hijau', 'Lainnya', 'Z-03', 'Pending Close Validation', 'High', 'U-SPV2', -8],
    ['Pekerja tidak memakai kacamata saat grinding', 'PPE', 'Z-01', 'Closed', 'Medium', 'U-SPV1', -20],
    ['Handrail tangga utara longgar', 'Working at Height', 'Z-02', 'Closed', 'Low', 'U-SPV1', -16],
    ['Tabung gas las tidak diikat tegak', 'Hot Work', 'Z-01', 'Closed', 'High', 'U-SPV1', -25],
    ['Sling baja terburai dipakai untuk lifting', 'Lifting', 'Z-02', 'In Progress', 'High', 'UW-105', -12],
    ['Tumpahan oli di jalur forklift', 'Housekeeping', 'Z-04', 'Closed', 'Medium', 'U-SPV2', -11],
    ['Pekerja di ketinggian tanpa double lanyard', 'Working at Height', 'Z-02', 'Reported', '', '', 0]
  ];
  capaDef.forEach(function (c, i) {
    var oid = 'OBS-' + H.slice(0, 4) + '-' + CC.u.pad(i + 1, 5), cid = 'CAPA-' + H.slice(0, 4) + '-' + CC.u.pad(i + 1, 5), dibuat = waktu(c[6], '09:' + CC.u.pad(10 + i)), pel = pilih(['UW-101', 'UW-105', 'UW-109', 'U-HSE2', 'UW-111']);
    var due = c[4] ? CC.u.tambahHari(dibuat, c[4] === 'High' ? 3 : c[4] === 'Medium' ? 7 : 14) : '';
    T.Observasi.push({ id: oid, jenis: i % 3 === 1 ? 'Unsafe Act' : 'Unsafe Condition', kategori: c[1], zona: c[2], lokasi: '', deskripsi: c[0], tindakan: 'Area diberi tanda dan pekerja diingatkan', foto: '', lat: '', lng: '', pelapor: pel, capa: cid, dibuat: dibuat });
    var cl = c[3] === 'Closed', pend = c[3] === 'Pending Close Validation' || cl;
    T.CAPA.push({ id: cid, sumber: 'STOP Card', sumber_id: oid, judul: c[1] + ': ' + c[0], deskripsi: c[0], zona: c[2], kategori: c[1], foto_before: '', risiko: c[4], pic: c[5], due: due, status: c[3],
      val_open: c[4] ? 'U-HSE2' : '', tgl_open: c[4] ? CC.u.tambahHari(dibuat, 0) + ' 10:00:00' : '', tindakan: pend ? 'Perbaikan telah dilakukan dan area dicek ulang.' : '', foto_after: '', tgl_selesai: pend ? CC.u.tambahHari(dibuat, 2) + ' 15:00:00' : '',
      val_close: cl ? 'U-HSE1' : '', tgl_close: cl ? CC.u.tambahHari(dibuat, 3) + ' 09:00:00' : '', catatan: '', n_reject: 0, pelapor: pel, dibuat: dibuat, diubah: dibuat });
    T.CAPA_Log.push({ id: 'LOG' + i, capa: cid, dari: '', ke: 'Reported', oleh: pel, waktu: dibuat, catatan: 'Dibuat dari STOP Card ' + oid });
    if (c[4]) T.CAPA_Log.push({ id: 'LOGb' + i, capa: cid, dari: 'Reported', ke: c[3] === 'Open Validation' ? 'Open Validation' : 'In Progress', oleh: 'U-HSE2', waktu: CC.u.tambahHari(dibuat, 0) + ' 10:00:00', catatan: 'Risiko ' + c[4] + (c[5] ? ', PIC ' + CC.namaContoh(c[5], T.Users) : '') });
    if (pend) T.CAPA_Log.push({ id: 'LOGc' + i, capa: cid, dari: 'In Progress', ke: 'Pending Close Validation', oleh: c[5], waktu: CC.u.tambahHari(dibuat, 2) + ' 15:00:00', catatan: 'Perbaikan selesai' });
    if (cl) T.CAPA_Log.push({ id: 'LOGd' + i, capa: cid, dari: 'Pending Close Validation', ke: 'Closed', oleh: 'U-HSE1', waktu: CC.u.tambahHari(dibuat, 3) + ' 09:00:00', catatan: 'Before-After sesuai' });
  });
  T.Observasi.push({ id: 'OBS-' + H.slice(0, 4) + '-00013', jenis: 'Positive', kategori: 'PPE', zona: 'Z-02', lokasi: 'Tank 3', deskripsi: 'Tim rigging melakukan pre-lift meeting dan cek sling dengan baik', tindakan: 'Apresiasi diberikan', foto: '', lat: '', lng: '', pelapor: 'U-HSE2', capa: '', dibuat: waktu(-4) });
  /* JSA & PTW */
  var lk = function (a, b, l, s, k) { return { langkah: a, bahaya: b, l: l, s: s, skor: l * s, level: CC.levelRisiko(l * s), kontrol: k, pic: 'Supervisor' }; };
  T.JSA = [
    { id: 'JSA-' + H.slice(0, 4) + '-0001', judul: 'Pengelasan pipa di Tank 3', zona: 'Z-01', hira: 'HIRA-0002', langkah: JSON.stringify([lk('Persiapan area & APAR', 'Material mudah terbakar', 3, 4, 'Bersihkan radius 11 m, siapkan APAR & fire blanket'), lk('Pengelasan', 'Percikan api, asap las', 3, 4, 'Welding screen, fire watch, respirator'), lk('Pendinginan & inspeksi', 'Benda panas', 2, 2, 'Sarung tangan kulit, tanda panas')]), oleh: 'U-SPV1', status: 'Disetujui', revisi: 0, approver: 'U-HSE1', dibuat: waktu(-10), diubah: waktu(-9) },
    { id: 'JSA-' + H.slice(0, 4) + '-0002', judul: 'Pemasangan pipe support di ketinggian 8 m', zona: 'Z-01', hira: 'HIRA-0001', langkah: JSON.stringify([lk('Naik scaffolding', 'Jatuh dari ketinggian', 3, 5, 'Harness double lanyard, scaffolding tag hijau'), lk('Pemasangan support', 'Benda jatuh', 3, 3, 'Tool lanyard, barikade bawah')]), oleh: 'U-SPV1', status: 'Disetujui', revisi: 1, approver: 'U-HSE1', dibuat: waktu(-14), diubah: waktu(-12) },
    { id: 'JSA-' + H.slice(0, 4) + '-0003', judul: 'Pengangkatan pompa dengan crane mobile', zona: 'Z-02', hira: 'HIRA-0003', langkah: JSON.stringify([lk('Rigging beban', 'Sling putus', 2, 5, 'Cek sling & SWL, rigger bersertifikat'), lk('Pengangkatan', 'Beban jatuh/menabrak', 2, 5, 'Barikade, signalman, tag line')]), oleh: 'U-SPV1', status: 'Disetujui', revisi: 0, approver: 'U-HSE2', dibuat: waktu(-7), diubah: waktu(-6) },
    { id: 'JSA-' + H.slice(0, 4) + '-0004', judul: 'Pembersihan sump pit (ruang terbatas)', zona: 'Z-03', hira: 'HIRA-0004', langkah: JSON.stringify([lk('Isolasi & gas test', 'Atmosfer beracun', 3, 5, 'LOTO, gas test kontinu')]), oleh: 'U-SPV2', status: 'Draft', revisi: 0, approver: '', dibuat: waktu(-1), diubah: waktu(-1) }
  ];
  var jam = function (n, h) { return hari(n) + ' ' + h; }, rel = function (jamGeser) { return CC.u.fmt(new Date(CC.env.now().getTime() + jamGeser * 3600e3), true); }, pr = function (j) { var o = {}; (CC.PRASYARAT_PTW[j] || []).forEach(function (x) { o[x] = true; }); return JSON.stringify(o); };
  var gas = JSON.stringify({ o2: 20.9, lel: 0, h2s: 0, co: 2, waktu: '06:50', penguji: 'Nadia Putri' });
  T.PTW = [
    { id: 'PTW-' + H.slice(0, 4) + '-0084', jenis: 'Hot Work', jsa: T.JSA[0].id, zona: 'Z-01', deskripsi: 'Pengelasan pipa 6" di Tank 3', pemohon: 'U-SPV1', supervisor: 'U-SPV1', mulai: rel(-2), berakhir: rel(6), prasyarat: pr('Hot Work'), gas: gas, ttd_pemohon: '', ttd_approver: '', approver: 'U-HSE1', tgl_approve: waktu(0, '06:55'), status: 'Disetujui', catatan: '', pdf: '', kode_verif: 'DEMOVERIF0084HOTWORK', dibuat: waktu(0, '06:30'), diubah: waktu(0, '06:55') },
    { id: 'PTW-' + H.slice(0, 4) + '-0085', jenis: 'Lifting', jsa: T.JSA[2].id, zona: 'Z-02', deskripsi: 'Pengangkatan pompa P-04 dengan crane 25 ton', pemohon: 'U-SPV1', supervisor: 'U-SPV1', mulai: rel(1), berakhir: rel(9), prasyarat: pr('Lifting'), gas: '', ttd_pemohon: '', ttd_approver: '', approver: '', tgl_approve: '', status: 'Diajukan', catatan: '', pdf: '', kode_verif: '', dibuat: waktu(0, '07:10'), diubah: waktu(0, '07:10') },
    { id: 'PTW-' + H.slice(0, 4) + '-0082', jenis: 'Working at Height', jsa: T.JSA[1].id, zona: 'Z-01', deskripsi: 'Pemasangan pipe support elevasi +8 m', pemohon: 'U-SPV1', supervisor: 'U-SPV1', mulai: jam(-1, '07:00'), berakhir: jam(-1, '17:00'), prasyarat: pr('Working at Height'), gas: '', ttd_pemohon: '', ttd_approver: '', approver: 'U-HSE2', tgl_approve: waktu(-1, '06:50'), status: 'Ditutup', catatan: 'Pekerjaan selesai', pdf: '', kode_verif: 'DEMOVERIF0082WAHPIPE', dibuat: waktu(-1, '06:20'), diubah: waktu(-1, '17:05') },
    { id: 'PTW-' + H.slice(0, 4) + '-0079', jenis: 'Hot Work', jsa: T.JSA[0].id, zona: 'Z-01', deskripsi: 'Cutting bracket lama', pemohon: 'U-SPV1', supervisor: 'U-SPV1', mulai: jam(-3, '07:00'), berakhir: jam(-3, '15:00'), prasyarat: pr('Hot Work'), gas: gas, ttd_pemohon: '', ttd_approver: '', approver: 'U-HSE1', tgl_approve: waktu(-3, '06:40'), status: 'Kedaluwarsa', catatan: '', pdf: '', kode_verif: 'DEMOVERIF0079CUTTING', dibuat: waktu(-3, '06:10'), diubah: waktu(-3, '06:40') }
  ];
  T.PTW_Pekerja = [['PTW-' + H.slice(0, 4) + '-0084', 'UW-101', 'Welder'], ['PTW-' + H.slice(0, 4) + '-0084', 'UW-103', 'Fire Watch'], ['PTW-' + H.slice(0, 4) + '-0085', 'UW-105', 'Rigger'], ['PTW-' + H.slice(0, 4) + '-0085', 'UW-106', 'Operator Crane'],
    ['PTW-' + H.slice(0, 4) + '-0082', 'UW-107', 'Scaffolder'], ['PTW-' + H.slice(0, 4) + '-0082', 'UW-108', 'Pekerja Ketinggian'], ['PTW-' + H.slice(0, 4) + '-0079', 'UW-102', 'Welder']]
    .map(function (x, i) { return { id: 'PP' + i, ptw: x[0], user: x[1], peran: x[2], cek: 'Layak', alasan: '', waktu: now }; });
  /* Inspeksi */
  T.Inspeksi = [];
  [['TPL-SCAF', 'SCF-A-012', 'Z-01', 0, -2], ['TPL-APAR', 'APAR-C-07', 'Z-03', 1, -8], ['TPL-HK', 'Workshop D', 'Z-04', 1, -6], ['TPL-LIFT', 'Sling SL-22', 'Z-02', 1, -12], ['TPL-ALAT', 'Forklift FL-02', 'Z-04', 0, -4]].forEach(function (x, i) {
    var t = CC.TEMPLATE_INSPEKSI.filter(function (q) { return q.id === x[0]; })[0], hasil = t.item.map(function (it, j) { return { item: it, jawab: x[3] && j === 1 ? 'NOK' : 'OK', foto: '', catatan: x[3] && j === 1 ? 'Ditemukan ketidaksesuaian' : '' }; });
    T.Inspeksi.push({ id: 'INSP-' + H.slice(0, 4) + '-' + CC.u.pad(i + 1, 5), template: x[0], objek: x[1], zona: x[2], inspektor: 'U-HSE2', tanggal: waktu(x[4], '10:00'), hasil: JSON.stringify(hasil), n_nc: x[3], skor: Math.round((t.item.length - x[3]) / t.item.length * 100), tag: x[3] ? 'Tidak Layak' : 'Layak', dibuat: waktu(x[4], '10:00') });
  });
  /* Insiden */
  T.Insiden = [
    { id: 'INC-' + H.slice(0, 4) + '-0007', jenis: 'Near-Miss', waktu: jam(-5, '10:20'), zona: 'Z-02', judul: 'Kunci pas jatuh dari scaffolding elevasi +6 m', kronologi: 'Saat pemasangan pipa, kunci pas terlepas dari tangan scaffolder dan jatuh ke area bawah yang sudah dibarikade. Tidak ada korban.', korban: '[]', foto: '', pelapor: 'UW-107', recordable: 'Tidak', hari_hilang: 0, rca: JSON.stringify({ why: ['Kunci pas terlepas', 'Tidak memakai tool lanyard', 'Tool lanyard tidak tersedia di gudang', 'Belum masuk daftar APD wajib'], fishbone: { Man: ['Lupa memakai tool lanyard'], Machine: [], Method: ['Prosedur belum mewajibkan tool lanyard'], Material: ['Stok tool lanyard kosong'], Environment: [], Management: [] }, akar: 'Tool lanyard belum menjadi APD wajib untuk pekerjaan di ketinggian.' }), tim: 'U-HSE2,U-SPV1', status: 'Investigasi', dibuat: waktu(-5, '10:40'), diubah: waktu(-4) },
    { id: 'INC-' + H.slice(0, 4) + '-0006', jenis: 'First Aid', waktu: jam(-17, '14:05'), zona: 'Z-04', judul: 'Jari tergores saat membuka kemasan material', kronologi: 'Helper tergores cutter saat membuka kemasan. Diberi P3K di lokasi, kembali bekerja.', korban: JSON.stringify([{ nama: 'Wahyu Nugroho', cedera: 'Luka gores ringan', bagian: 'Jari telunjuk kiri' }]), foto: '', pelapor: 'U-SPV2', recordable: 'Tidak', hari_hilang: 0, rca: '', tim: '', status: 'Ditutup', dibuat: waktu(-17, '14:30'), diubah: waktu(-15) }
  ];
  /* APD */
  T.APD_Stok = [['APD-001', 'Safety Helmet', 'Kepala', 'All Size', 'pcs', 46, 20], ['APD-002', 'Safety Shoes', 'Kaki', '42', 'pasang', 8, 10], ['APD-003', 'Full Body Harness', 'Jatuh', 'L', 'set', 14, 6], ['APD-004', 'Kacamata Safety', 'Mata & Wajah', 'All Size', 'pcs', 60, 25],
    ['APD-005', 'Sarung Tangan Kulit (Welding)', 'Tangan', 'L', 'pasang', 5, 12], ['APD-006', 'Masker Respirator Half Face', 'Pernapasan', 'M', 'pcs', 18, 8], ['APD-007', 'Ear Plug', 'Telinga', 'All Size', 'pasang', 200, 50], ['APD-008', 'Rompi Reflektif', 'Badan', 'XL', 'pcs', 30, 15]]
    .map(function (x) { return { id: x[0], nama: x[1], kategori: x[2], ukuran: x[3], satuan: x[4], stok: x[5], minimum: x[6], lokasi: 'Gudang HSE', aktif: 'true' }; });
  T.APD_Transaksi = [['APD-001', 'Keluar', 1, 'UW-110', 'Pekerja baru', -20], ['APD-002', 'Keluar', 1, 'UW-110', 'Pekerja baru', -20], ['APD-005', 'Ganti', 1, 'UW-101', 'Penggantian', -6], ['APD-003', 'Keluar', 1, 'UW-108', 'Pekerja baru', -12]]
    .map(function (x, i) { return { id: 'TRX' + i, item: x[0], jenis: x[1], jumlah: x[2], user: x[3], alasan: x[4], ttd: '', petugas: 'U-HSE2', tanggal: waktu(x[5], '13:00'), status: 'Selesai', grup: 'SRH-demo' + i }; });
  T.APD_Transaksi.push({ id: 'TRXm', item: 'APD-006', jenis: 'Permintaan', jumlah: 2, user: 'UW-109', alasan: 'Pekerjaan pengecatan', ttd: '', petugas: 'U-SPV2', tanggal: waktu(-1, '09:00'), status: 'Diminta', grup: 'MNT-demo1' });
  /* HIRA */
  var hr = function (id, akt, pk, bh, dp, l, s, k, l2, s2) { return { id: id, aktivitas: akt, pekerjaan: pk, bahaya: bh, dampak: dp, l: l, s: s, risiko: l * s, level: CC.levelRisiko(l * s), kontrol: JSON.stringify(k), l2: l2, s2: s2, risiko2: l2 * s2, level2: CC.levelRisiko(l2 * s2), pic: 'HSE Officer', revisi: 0, review: hari(200), dibuat: waktu(-60), diubah: waktu(-60), hapus: '' }; };
  T.HIRA = [
    hr('HIRA-0001', 'Bekerja di ketinggian > 1,8 m', 'Mekanikal', 'Jatuh dari ketinggian', 'Cedera berat / fatal', 4, 5, { Rekayasa: 'Guardrail & scaffolding standar', Administratif: 'PTW Working at Height, TKBT bersertifikat', APD: 'Full body harness double lanyard' }, 2, 5),
    hr('HIRA-0002', 'Pengelasan & pemotongan', 'Hot Work', 'Kebakaran, paparan asap las', 'Luka bakar, gangguan pernapasan', 3, 4, { Eliminasi: 'Prefabrikasi di workshop bila memungkinkan', Rekayasa: 'Welding screen, exhaust', Administratif: 'PTW Hot Work, fire watch', APD: 'Respirator, apron & sarung tangan kulit' }, 2, 3),
    hr('HIRA-0003', 'Pengangkatan dengan crane', 'Lifting', 'Beban jatuh, crane terguling', 'Fatal, kerusakan aset', 3, 5, { Rekayasa: 'Crane ber-SIA, load cell', Administratif: 'Lifting plan, operator & rigger bersertifikat', APD: 'Helm, sarung tangan' }, 1, 5),
    hr('HIRA-0004', 'Masuk ruang terbatas', 'Confined Space', 'Kekurangan oksigen, gas beracun', 'Pingsan / fatal', 3, 5, { Rekayasa: 'Ventilasi paksa', Administratif: 'PTW Confined Space, gas test, standby man', APD: 'SCBA untuk penyelamatan' }, 2, 4),
    hr('HIRA-0005', 'Pekerjaan listrik panel', 'Elektrikal', 'Sengatan listrik, arc flash', 'Luka bakar / fatal', 3, 5, { Rekayasa: 'LOTO, alat berinsulasi', Administratif: 'Teknisi K3 listrik', APD: 'Sarung tangan & baju arc rated' }, 1, 4),
    hr('HIRA-0006', 'Operasi forklift', 'Logistik', 'Tertabrak, beban jatuh', 'Cedera berat', 3, 4, { Rekayasa: 'Alarm mundur, lampu strobo', Administratif: 'Jalur forklift terpisah, SIO operator' }, 2, 3),
    hr('HIRA-0007', 'Housekeeping area kerja', 'Umum', 'Tersandung, terpeleset', 'Cedera ringan', 3, 2, { Administratif: 'Program 5R harian', APD: 'Safety shoes' }, 2, 2)
  ];
  /* Dokumen */
  T.Dokumen = [['SOP', 'SOP-HSE-001', 'Prosedur Permit to Work', 3, '45001', 'Terbit', 'Klien'], ['SOP', 'SOP-HSE-002', 'Prosedur Bekerja di Ketinggian', 2, '45001', 'Terbit', 'Internal'], ['WI', 'WI-HSE-010', 'Instruksi Kerja Gas Test', 1, '45001', 'Terbit', 'Internal'],
    ['MSDS/B3', 'MSDS-014', 'MSDS Thinner A', 0, '14001', 'Terbit', 'Internal'], ['Manual', 'MAN-HSE-001', 'HSE Plan Proyek', 4, '9001,14001,45001', 'Terbit', 'Klien'], ['SOP', 'SOP-HSE-005', 'Pengelolaan Limbah B3', 1, '14001', 'Review', 'Internal'],
    ['Rekaman Audit', 'AUD-2026-01', 'Laporan Audit Internal ISO 45001', 0, '45001', 'Terbit', 'Internal'], ['Form', 'FRM-HSE-003', 'Form Inspeksi APAR', 2, '45001', 'Draft', 'Internal']]
    .map(function (x, i) { return { id: 'DOC-demo' + i, jenis: x[0], kode: x[1], judul: x[2], revisi: x[3], iso: x[4], pemilik: 'HSE Manager', berlaku: hari(-120 + i * 5), review: hari(i === 1 ? 20 : 240), status: x[5], file: '', akses: x[6], dibuat: waktu(-130), diubah: waktu(-100) }; });
  T.Pengumuman = [
    { id: 'PG-1', judul: 'Safety Stand-Down Jumat', isi: 'Seluruh supervisor wajib hadir briefing keselamatan pukul 08.00 di site office.', mulai: hari(-2), selesai: hari(5), oleh: 'U-HSE1', dibuat: waktu(-2), hapus: '' },
    { id: 'PG-2', judul: 'Waspada Heat Stress', isi: 'Suhu siang tinggi. Istirahat 10 menit tiap jam dan minum air minimal 1 gelas per 20 menit.', mulai: hari(-1), selesai: hari(10), oleh: 'U-HSE2', dibuat: waktu(-1), hapus: '' }
  ];
  T.Settings = [{ id: 'mh_awal', value: '1180000', ket: CC.SETTING_BAWAAN.mh_awal[1] }, { id: 'tgl_mulai_proyek', value: hari(-312), ket: CC.SETTING_BAWAAN.tgl_mulai_proyek[1] }, { id: 'nama_proyek', value: 'Proyek Ekspansi Plant Cilegon', ket: '' }];
  return T;
};
CC.namaContoh = function (id, users) { var u = users.filter(function (x) { return x.id === id; })[0]; return u ? u.nama : id; };
