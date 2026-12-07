/* ============================================================================
   ALLSAFE — Skema data, peran, modul, izin bawaan, dan daftar pilihan.
   Berkas ini dipakai bersama oleh: backend GAS (Logika_Skema.gs), mode demo
   peramban, dan uji Node. JANGAN memakai API khusus GAS/peramban di sini.
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};

CC.VERSI = '1.0.0';

/* ---------- Tabel & kolom (baris 1 di Google Sheets) ---------- */
CC.SKEMA = {
  Users:            ['id', 'nik', 'nama', 'jabatan', 'role', 'perusahaan', 'zona', 'hp', 'email', 'pin_hash', 'salt', 'foto', 'status', 'gagal', 'kunci_sampai', 'sesi_rev', 'induksi', 'dibuat', 'diubah'],
  Roles:            ['id', 'nama', 'level', 'deskripsi', 'sistem'],
  Permissions:      ['id', 'role', 'modul', 'v', 'c', 'e', 'a', 'd', 'scope'],
  Zones:            ['id', 'nama', 'area', 'lat', 'lng', 'radius', 'aktif'],
  Settings:         ['id', 'value', 'ket'],
  Pengumuman:       ['id', 'judul', 'isi', 'mulai', 'selesai', 'oleh', 'dibuat', 'hapus'],
  TBT_Sesi:         ['id', 'jenis', 'tanggal', 'mulai', 'tutup', 'zona', 'topik', 'pemateri', 'jam_kerja', 'status', 'oleh', 'dibuat'],
  TBT_Absen:        ['id', 'sesi', 'tanggal', 'user', 'waktu', 'lat', 'lng', 'jarak', 'akurasi', 'device', 'status', 'catatan'],
  Observasi:        ['id', 'jenis', 'kategori', 'zona', 'lokasi', 'deskripsi', 'tindakan', 'foto', 'lat', 'lng', 'pelapor', 'capa', 'dibuat'],
  CAPA:             ['id', 'sumber', 'sumber_id', 'judul', 'deskripsi', 'zona', 'kategori', 'foto_before', 'risiko', 'pic', 'due', 'status', 'val_open', 'tgl_open', 'tindakan', 'foto_after', 'tgl_selesai', 'val_close', 'tgl_close', 'catatan', 'n_reject', 'pelapor', 'dibuat', 'diubah'],
  CAPA_Log:         ['id', 'capa', 'dari', 'ke', 'oleh', 'waktu', 'catatan'],
  JSA:              ['id', 'judul', 'zona', 'hira', 'langkah', 'oleh', 'status', 'revisi', 'approver', 'dibuat', 'diubah'],
  PTW:              ['id', 'jenis', 'jsa', 'zona', 'deskripsi', 'pemohon', 'supervisor', 'mulai', 'berakhir', 'prasyarat', 'gas', 'ttd_pemohon', 'ttd_approver', 'approver', 'tgl_approve', 'status', 'catatan', 'pdf', 'kode_verif', 'dibuat', 'diubah'],
  PTW_Pekerja:      ['id', 'ptw', 'user', 'peran', 'cek', 'alasan', 'waktu'],
  Template_Inspeksi:['id', 'nama', 'ikon', 'item', 'aktif'],
  Inspeksi:         ['id', 'template', 'objek', 'zona', 'inspektor', 'tanggal', 'hasil', 'n_nc', 'skor', 'tag', 'dibuat'],
  Insiden:          ['id', 'jenis', 'waktu', 'zona', 'judul', 'kronologi', 'korban', 'foto', 'pelapor', 'recordable', 'hari_hilang', 'rca', 'tim', 'status', 'dibuat', 'diubah'],
  Sertifikat:       ['id', 'user', 'jenis', 'kelas', 'nomor', 'penerbit', 'terbit', 'kedaluwarsa', 'file', 'dibuat', 'hapus'],
  APD_Stok:         ['id', 'nama', 'kategori', 'ukuran', 'satuan', 'stok', 'minimum', 'lokasi', 'aktif'],
  APD_Transaksi:    ['id', 'item', 'jenis', 'jumlah', 'user', 'alasan', 'ttd', 'petugas', 'tanggal', 'status', 'grup'],
  HIRA:             ['id', 'aktivitas', 'pekerjaan', 'bahaya', 'dampak', 'l', 's', 'risiko', 'level', 'kontrol', 'l2', 's2', 'risiko2', 'level2', 'pic', 'revisi', 'review', 'dibuat', 'diubah', 'hapus'],
  Dokumen:          ['id', 'jenis', 'kode', 'judul', 'revisi', 'iso', 'pemilik', 'berlaku', 'review', 'status', 'file', 'akses', 'dibuat', 'diubah'],
  ManHours:         ['id', 'tanggal', 'zona', 'pekerja', 'mh'],
  Laporan:          ['id', 'jenis', 'periode', 'mulai', 'selesai', 'judul', 'oleh', 'status', 'approver', 'pdf', 'klien', 'ringkasan', 'dibuat'],
  Notif_InApp:      ['id', 'user', 'judul', 'isi', 'link', 'baca', 'waktu'],
  AntrianNotif:     ['id', 'kanal', 'tujuan', 'nama', 'subjek', 'pesan', 'event', 'ref', 'blast', 'status', 'percobaan', 'respon', 'dibuat', 'dikirim'],
  BlastWA:          ['id', 'judul', 'pesan', 'sasaran', 'total', 'batch', 'jeda', 'status', 'oleh', 'dibuat'],
  AuditLog:         ['id', 'waktu', 'user', 'modul', 'aksi', 'ref', 'ringkasan'],
  DE_Template:      ['id', 'kode', 'nama', 'modul', 'file_id', 'bidang', 'versi', 'aktif', 'diubah']
};

/* Kolom yang di-format teks polos di Sheets (semua kolom memakai format '@' saat setup). */

/* ---------- Peran bawaan (5 level PRD) ---------- */
CC.ROLES_BAWAAN = [
  { id: 'SUPERADMIN', nama: 'Superadmin', level: 1, deskripsi: 'HSE Lead / System Admin — kontrol penuh sistem' },
  { id: 'HSE', nama: 'HSE Management & Officer', level: 2, deskripsi: 'HSE Manager, Coordinator, Officer, Admin' },
  { id: 'AREA', nama: 'Area / Construction Mgmt', level: 3, deskripsi: 'PM, CM, Site Engineer, Supervisor, Foreman' },
  { id: 'PEKERJA', nama: 'Pekerja / Eksekutor', level: 4, deskripsi: 'Welder, Fitter, Rigger, Scaffolder, Operator, Helper' },
  { id: 'VIEWER', nama: 'Viewer / Eksternal', level: 5, deskripsi: 'Client / Owner, Auditor Eksternal (baca saja)' }
];

/* ---------- Modul (urutan menu) ---------- */
CC.MODUL = [
  { k: 'dash',  label: 'Dashboard',      ikon: 'layout-dashboard', href: 'beranda' },
  { k: 'tbt',   label: 'TBT & Absensi',  ikon: 'users',            href: 'tbt' },
  { k: 'obs',   label: 'STOP Card',      ikon: 'triangle-alert',   href: 'stop' },
  { k: 'capa',  label: 'CAPA',           ikon: 'clipboard-list',   href: 'capa' },
  { k: 'ptw',   label: 'E-PTW & JSA',    ikon: 'file-check',       href: 'ptw' },
  { k: 'insp',  label: 'Inspeksi',       ikon: 'search',           href: 'inspeksi' },
  { k: 'ins',   label: 'Insiden',        ikon: 'siren',            href: 'insiden' },
  { k: 'mp',    label: 'Manpower',       ikon: 'hard-hat',         href: 'manpower' },
  { k: 'apd',   label: 'APD',            ikon: 'shield',           href: 'apd' },
  { k: 'hira',  label: 'HIRA',           ikon: 'target',           href: 'hira' },
  { k: 'doc',   label: 'Dokumen',        ikon: 'folder',           href: 'dokumen' },
  { k: 'lap',   label: 'Laporan',        ikon: 'chart-column',     href: 'laporan' },
  { k: 'admin', label: 'Pengaturan',     ikon: 'settings',         href: 'admin' }
];

/* ---------- Matriks izin bawaan: 'VCEAD@SCOPE' ---------- */
CC.IZIN_BAWAAN = {
  HSE:     { dash: 'V@ALL', tbt: 'VCEA@ALL', obs: 'VCE@ALL', capa: 'VCEA@ALL', ptw: 'VCEA@ALL', insp: 'VCEA@ALL', ins: 'VCEA@ALL', mp: 'VCEA@ALL', apd: 'VCEA@ALL', hira: 'VCEA@ALL', doc: 'VCEA@ALL', lap: 'VCEA@ALL' },
  AREA:    { dash: 'V@ZONE', tbt: 'VC@ZONE', obs: 'VC@ZONE', capa: 'VE@ZONE', ptw: 'VCE@ZONE', insp: 'VC@ZONE', ins: 'VC@ZONE', mp: 'V@ZONE', apd: 'VC@ZONE', hira: 'V@ALL', doc: 'V@ALL', lap: 'V@ZONE' },
  PEKERJA: { tbt: 'VC@OWN', obs: 'VC@OWN', capa: 'VE@OWN', ptw: 'V@ZONE', ins: 'VC@OWN', mp: 'V@OWN', apd: 'V@OWN', doc: 'V@ALL' },
  VIEWER:  { dash: 'V@ALL', doc: 'V@ALL', lap: 'V@ALL' }
};

/* ---------- Pengaturan bawaan (Kelas C — boleh di Sheets) ---------- */
CC.SETTING_BAWAAN = {
  nama_perusahaan: ['PT Contoh Konstruksi', 'Nama perusahaan / kontraktor'],
  nama_proyek: ['Proyek Contoh', 'Nama proyek'],
  slogan: ['Safe Work, Zero Harm', 'Slogan aplikasi'],
  alamat: ['Jakarta, Indonesia', 'Alamat proyek (footer)'],
  telepon: ['+62 21 0000 0000', 'Telepon (footer)'],
  website: ['www.contoh.co.id', 'Situs (footer)'],
  app_url: ['', 'Alamat frontend (untuk QR verifikasi & tautan notifikasi), mis. https://user.github.io/allsafe'],
  gps_akurasi_maks: ['50', 'Batas akurasi GPS absen TBT (meter)'],
  jam_kerja_default: ['8', 'Jam kerja default per hari'],
  due_high: ['3', 'Due date CAPA risiko High (hari)'],
  due_medium: ['7', 'Due date CAPA risiko Medium (hari)'],
  due_low: ['14', 'Due date CAPA risiko Low (hari)'],
  ltifr_basis: ['1000000', 'Pengali LTIFR'],
  trir_basis: ['200000', 'Pengali TRIR'],
  mh_awal: ['0', 'Safe man-hours sebelum aplikasi dipakai'],
  tgl_mulai_proyek: ['', 'Tanggal mulai proyek (yyyy-mm-dd) untuk hitung Hari Tanpa LTI'],
  sertifikat_alert: ['30,7', 'Peringatan sertifikat (hari sebelum habis)'],
  gas_test_wajib: ['Confined Space,Hot Work', 'Jenis PTW yang wajib gas test'],
  notif_wa_aktif: ['off', 'Saklar utama WhatsApp (on/off)'],
  notif_email_aktif: ['on', 'Saklar utama Email (on/off)'],
  notif_matriks: ['', 'JSON matriks notifikasi per kejadian (kosong = bawaan)'],
  email_ringkasan: ['', 'Email penerima ringkasan harian (pisahkan koma)'],
  wa_batch: ['20', 'Ukuran batch kirim WA per menit'],
  wa_jeda: ['5', 'Jeda antar pesan WA (detik)']
};
CC.SETTING_PUBLIK = ['nama_perusahaan', 'nama_proyek', 'slogan', 'alamat', 'telepon', 'website', 'app_url', 'gps_akurasi_maks', 'jam_kerja_default', 'gas_test_wajib', 'due_high', 'due_medium', 'due_low'];

/* ---------- Registry kejadian notifikasi (gas-notifikasi-wa-crm) ---------- */
CC.EVENTS = {
  CAPA_DITUGASKAN: { label: 'CAPA ditugaskan ke PIC', wa: true, email: true, subjek: 'CAPA {id} ditugaskan kepada Anda',
    pesan: 'Halo {nama},\nAnda ditunjuk sebagai PIC untuk *{id}* — {judul}.\nRisiko: *{risiko}* · Due: *{due}*.\nBuka: {link}\n— Allsafe {proyek}' },
  CAPA_DITOLAK: { label: 'Penutupan CAPA ditolak', wa: true, email: true, subjek: 'Penutupan {id} ditolak',
    pesan: 'Halo {nama},\nPenutupan *{id}* ditolak. Catatan: {catatan}\nMohon perbaiki dan unggah bukti baru.\n{link}\n— Allsafe' },
  CAPA_CLOSED: { label: 'CAPA ditutup', wa: false, email: true, subjek: '{id} telah Closed',
    pesan: 'Halo {nama},\n*{id}* — {judul} telah divalidasi dan ditutup. Terima kasih.\n— Allsafe' },
  PTW_DIAJUKAN: { label: 'PTW diajukan (ke HSE)', wa: true, email: true, subjek: 'PTW {id} menunggu persetujuan',
    pesan: 'PTW *{id}* ({jenis}) di {zona} diajukan oleh {pemohon} dan menunggu persetujuan.\n{link}\n— Allsafe' },
  PTW_DIPUTUSKAN: { label: 'PTW disetujui / ditolak', wa: true, email: true, subjek: 'PTW {id} {status}',
    pesan: 'Halo {nama},\nPTW *{id}* ({jenis}) *{status}*. {catatan}\n{link}\n— Allsafe' },
  INSIDEN_BARU: { label: 'Insiden baru dilaporkan', wa: true, email: true, subjek: '[SEGERA] {jenis} — {judul}',
    pesan: '⚠️ *{jenis}* dilaporkan di {zona} oleh {pelapor}.\n{judul}\nWaktu: {waktu}\n{link}\n— Allsafe' },
  SERTIFIKAT_EXPIRY: { label: 'Sertifikat akan habis (H-30/H-7)', wa: true, email: true, subjek: 'Sertifikat {jenis} akan habis {sisa} hari lagi',
    pesan: 'Halo {nama},\nSertifikat *{jenis}* ({nomor}) berakhir {tanggal} ({sisa} hari lagi). Mohon segera diperpanjang.\n— Allsafe' },
  RINGKASAN_HARIAN: { label: 'Ringkasan harian HSE', wa: false, email: true, subjek: 'Ringkasan HSE {tanggal}',
    pesan: '{isi}' },
  BLAST: { label: 'Blast pengumuman', wa: true, email: false, subjek: '{judul}', pesan: '{pesan}' }
};

/* ---------- Daftar pilihan ---------- */
CC.PILIHAN = {
  kategori_bahaya: ['Working at Height', 'Electrical', 'Lifting', 'Housekeeping', 'PPE', 'Hot Work', 'Chemical', 'Confined Space', 'Lainnya'],
  jenis_obs: ['Unsafe Act', 'Unsafe Condition', 'Positive'],
  risiko: ['Low', 'Medium', 'High'],
  status_capa: ['Reported', 'Open Validation', 'In Progress', 'Pending Close Validation', 'Closed', 'Invalid'],
  jenis_ptw: ['Hot Work', 'Working at Height', 'Confined Space', 'Lifting', 'Umum'],
  jenis_insiden: ['Near-Miss', 'First Aid', 'Medical Treatment', 'Lost Time Injury', 'Fatality', 'Property Damage', 'Environmental'],
  jenis_sertifikat: ['SIO', 'Sertifikat K3', 'MCU', 'Induction', 'Lainnya'],
  jenis_dokumen: ['SOP', 'WI', 'MSDS/B3', 'Form', 'Rekaman Audit', 'Manual'],
  status_dokumen: ['Draft', 'Review', 'Terbit', 'Obsolete'],
  iso: ['9001', '14001', '45001'],
  kategori_apd: ['Kepala', 'Mata & Wajah', 'Pernapasan', 'Tangan', 'Kaki', 'Badan', 'Jatuh', 'Telinga'],
  jenis_laporan: ['Harian', 'Mingguan', 'Bulanan', 'CAPA Before-After', 'Custom'],
  kontrol_hira: ['Eliminasi', 'Substitusi', 'Rekayasa', 'Administratif', 'APD']
};

/* Prasyarat per jenis PTW */
CC.PRASYARAT_PTW = {
  'Hot Work': ['Area bebas bahan mudah terbakar radius 11 m', 'APAR tersedia & siap pakai', 'Fire watch ditunjuk', 'Gas test LEL = 0%', 'Welding screen terpasang'],
  'Working at Height': ['Full body harness diperiksa', 'Anchor point tersertifikasi', 'Scaffolding ber-tag hijau', 'Area bawah dibarikade', 'Cuaca & angin aman'],
  'Confined Space': ['Isolasi energi (LOTO) selesai', 'Gas test O2/LEL/H2S/CO aman', 'Ventilasi paksa terpasang', 'Standby man di pintu masuk', 'Rencana penyelamatan siap'],
  'Lifting': ['Lifting plan disetujui', 'Crane & alat angkat ber-SIA', 'Rigging gear diperiksa', 'Area angkat dibarikade', 'Signalman ditunjuk'],
  'Umum': ['JSA dibahas dengan tim', 'APD lengkap', 'Area kerja aman & rapi']
};

/* Kebutuhan sertifikat per peran pekerja PTW. Semua peran wajib MCU berlaku. */
CC.PERAN_PTW = {
  'Pekerja':            [],
  'Welder':             [{ jenis: 'SIO', kelas: 'las' }],
  'Operator Crane':     [{ jenis: 'SIO', kelas: 'crane' }],
  'Rigger':             [{ jenis: 'Sertifikat K3', kelas: 'rigger' }],
  'Scaffolder':         [{ jenis: 'Sertifikat K3', kelas: 'scaffold' }],
  'Pekerja Ketinggian': [{ jenis: 'Sertifikat K3', kelas: 'ketinggian' }],
  'Confined Space Entrant': [{ jenis: 'Sertifikat K3', kelas: 'ruang terbatas' }],
  'Gas Tester':         [{ jenis: 'Sertifikat K3', kelas: 'gas' }],
  'Fire Watch':         [{ jenis: 'Sertifikat K3', kelas: 'kebakaran' }],
  'Pengawas':           [{ jenis: 'Sertifikat K3', kelas: '' }]
};

/* Template inspeksi bawaan */
CC.TEMPLATE_INSPEKSI = [
  { id: 'TPL-ALAT', nama: 'Alat Berat', ikon: 'construction', item: ['Lampu & klakson berfungsi', 'Alarm mundur berfungsi', 'Rem & rem parkir baik', 'Tidak ada kebocoran oli/hidrolik', 'Ban/track dalam kondisi baik', 'Sabuk pengaman operator ada', 'APAR tersedia di kabin', 'Kaca & spion bersih tidak retak'] },
  { id: 'TPL-SCAF', nama: 'Scaffolding', ikon: 'layers', item: ['Base plate & sole board terpasang', 'Pipa & clamp tidak rusak', 'Guardrail atas & tengah lengkap', 'Toe board terpasang', 'Platform penuh & terkunci', 'Akses tangga aman', 'Bracing diagonal lengkap', 'Tag scaffolding terpasang & valid'] },
  { id: 'TPL-APAR', nama: 'APAR', ikon: 'flame', item: ['Tekanan pada zona hijau', 'Segel & pin pengaman utuh', 'Selang tidak retak/tersumbat', 'Label & tanggal isi ulang valid', 'Mudah dijangkau, tidak terhalang', 'Tanda/signage APAR terpasang'] },
  { id: 'TPL-LAS', nama: 'Mesin Las', ikon: 'zap', item: ['Kabel tidak terkelupas', 'Grounding terpasang baik', 'Holder & konektor baik', 'Regulator & selang gas baik', 'Flashback arrestor terpasang', 'Tabung gas diikat tegak'] },
  { id: 'TPL-LIFT', nama: 'Lifting Gear', ikon: 'package', item: ['Sling tidak putus/terburai', 'Shackle & hook ber-SWL jelas', 'Safety latch hook berfungsi', 'Tag inspeksi warna bulan berjalan', 'Tidak ada deformasi/karat berat', 'Chain block berfungsi baik'] },
  { id: 'TPL-HK', nama: 'Housekeeping', ikon: 'list-checks', item: ['Jalur jalan bebas hambatan', 'Material tersusun rapi', 'Sampah dipilah & dibuang', 'Tidak ada tumpahan oli/kimia', 'Kabel tertata, tidak melintang', 'Penerangan memadai', 'Rambu keselamatan terpasang'] }
];
