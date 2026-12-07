/* ============================================================================
   ALLSAFE HSE — Halaman umum: Masuk, Verifikasi publik, Beranda (Dashboard HSE /
   Beranda HP pekerja), Tugas, Notifikasi, Profil.
   ========================================================================== */

/* ------------------------------- MASUK ------------------------------- */
Router.daftar('masuk', { polos: true, kerangka: 'form', tanpaSegarDiam: true, render: function (ctx) {
  API.hangatkan('masuk');
  var st = { pin: ['', '', '', '', '', ''] };
  ctx.el.innerHTML = '<div class="masuk"><div class="masuk-kiri"><div class="logo-p"><span>' + ik('shield-check', 's') + '</span>Allsafe HSE</div>' +
    '<div class="tengah"><div class="bingkai">' + Ilus.pekerja(380) + '</div><h1>Selamat datang di Allsafe</h1><p>Keselamatan lapangan dan kepatuhan dalam satu tempat.</p></div>' +
    '<div class="bawah-p"><span>' + ik('shield', 's') + ' Safe Work. Zero Harm.</span><span>Mendukung ISO 9001 · 14001 · 45001</span></div></div>' +
    '<div class="masuk-kanan"><form class="masuk-form" id="fMasuk" autocomplete="on"><div class="logo"><span class="lg">' + ik('shield-check') + '</span><span><b>Allsafe</b><small>Safe Work, Zero Harm</small></span></div>' +
    '<div><h2 style="font-size:24px">Masuk</h2><p class="redup" style="margin-top:6px">Masukkan NIK / Username dan PIN 6 digit untuk membuka ruang kerja Anda.</p></div>' +
    (DEMO ? '<div class="demo-pita"><b>Mode demo</b> — data contoh tersimpan di browser ini. Coba <code>HSE-001</code> (HSE Manager), <code>SPV-001</code> (Supervisor), <code>W-101</code> (Pekerja), <code>CLIENT-01</code> (Klien), atau <code>admin</code>. PIN semua: <code>123456</code>.</div>' : '') +
    UI.fld('NIK / Username', '<div class="inp-ikon">' + ik('fingerprint') + '<input name="nik" id="inNik" autocomplete="username" placeholder="mis. HSE-20491" required></div>', { nama: 'nik' }) +
    '<div class="fld" data-f="pin"><div class="baris antara"><label for="pin0">PIN 6 digit</label><button type="button" class="btn hantu kecil" id="btnLihat">' + ik('eye', 's') + 'Lihat</button></div><div class="pin-kotak">' +
    [0, 1, 2, 3, 4, 5].map(function (i) { return '<input id="pin' + i + '" class="inp" inputmode="numeric" type="password" maxlength="1" aria-label="Digit PIN ' + (i + 1) + '" autocomplete="' + (i ? 'off' : 'current-password') + '">'; }).join('') + '</div></div>' +
    '<label class="baris" style="cursor:pointer"><input type="checkbox" id="inIngat" checked style="width:18px;height:18px;accent-color:var(--pri)"> Ingat perangkat ini</label>' +
    '<button class="btn pri besar penuh" id="btnMasuk" type="submit">Masuk ' + ik('arrow-right', 's') + '</button>' +
    '<p class="redup kecil" style="text-align:center;border-top:1px solid var(--garis);padding-top:14px">' + ik('circle-help', 's') + ' Lupa PIN? Hubungi HSE Admin untuk reset PIN 6 digit.</p></form></div></div>';
  var kotak = $$('.pin-kotak input', ctx.el);
  kotak.forEach(function (inp, i) {
    inp.addEventListener('input', function () { inp.value = inp.value.replace(/\D/g, '').slice(-1); if (inp.value && kotak[i + 1]) kotak[i + 1].focus(); if (kotak.every(function (k) { return k.value; })) $('#btnMasuk', ctx.el).click(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !inp.value && kotak[i - 1]) { kotak[i - 1].focus(); kotak[i - 1].value = ''; } });
    inp.addEventListener('paste', function (e) { var t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (t.length) { e.preventDefault(); t.split('').forEach(function (c, j) { if (kotak[j]) kotak[j].value = c; }); (kotak[t.length] || kotak[5]).focus(); if (t.length === 6) $('#btnMasuk', ctx.el).click(); } });
  });
  $('#btnLihat', ctx.el).onclick = function () { var lihat = kotak[0].type === 'password'; kotak.forEach(function (k) { k.type = lihat ? 'text' : 'password'; }); this.innerHTML = ik(lihat ? 'eye-off' : 'eye', 's') + (lihat ? 'Sembunyikan' : 'Lihat'); };
  $('#fMasuk', ctx.el).onsubmit = function (e) {
    e.preventDefault();
    var nik = $('#inNik', ctx.el).value.trim(), pin = kotak.map(function (k) { return k.value; }).join('');
    if (!nik) { $('#inNik', ctx.el).focus(); return; }
    if (pin.length < 6) { (kotak.filter(function (k) { return !k.value; })[0] || kotak[0]).focus(); return; }
    UI.proses($('#btnMasuk', ctx.el), function () {
      return Sesi.masuk(nik, pin, $('#inIngat', ctx.el).checked).then(function () { location.hash = '#/beranda'; Polling.mulai(); Antrean.kirim(); },
        function (er) { kotak.forEach(function (k) { k.value = ''; }); kotak[0].focus(); throw er; });
    });
  };
  ctx.nanti(function () { var n = $('#inNik'); if (n && window.innerWidth > 900) n.focus(); });
} });

/* ------------------------------- VERIFIKASI PUBLIK (QR) ------------------------------- */
Router.daftar('verifikasi', { polos: true, render: function (ctx) {
  var kode = ctx.p[0] || '';
  return API.panggil('verif.cek', { kode: kode }).then(function (v) {
    var ok = v.valid, st = v.status || '';
    ctx.el.innerHTML = '<div class="verif"><div class="kartu"><div class="logo" style="justify-content:center;padding:0"><span class="lg">' + ik('shield-check') + '</span><span style="text-align:left"><b>Allsafe</b><small>Verifikasi dokumen</small></span></div>' +
      '<div class="status" style="background:' + (ok ? '#DCFCE7;color:#166534' : '#FEE2E2;color:#991B1B') + '">' + ik(ok ? 'badge-check' : 'shield-alert', 'xl') + (ok ? 'IZIN KERJA VALID' : st ? 'IZIN ' + st.toUpperCase() : 'TIDAK TERDAFTAR') + '</div>' +
      (v.id ? '<table class="tbl" style="text-align:left"><tr><td class="redup">Dokumen</td><td><b>' + esc(v.jenisDok) + '</b> ' + esc(v.id) + '</td></tr><tr><td class="redup">Jenis</td><td>' + esc(v.jenis) + '</td></tr><tr><td class="redup">Zona</td><td>' + esc(v.zona) + '</td></tr><tr><td class="redup">Berlaku</td><td>' + F.tglJam(v.mulai) + ' — ' + F.tglJam(v.berakhir) + '</td></tr><tr><td class="redup">Status</td><td>' + UI.bdg(st) + '</td></tr><tr><td class="redup">Disetujui</td><td>' + esc(v.approver) + '<br><span class="redup kecil">' + F.tglJam(v.tgl_approve) + '</span></td></tr></table><p class="redup kecil">' + esc(v.perusahaan + ' — ' + v.proyek) + '</p>' : '<p class="redup">' + esc(v.pesan || '') + '</p>') +
      '<p class="redup kecil">Diperiksa ' + F.tglJam(F.isoJam()) + '</p></div></div>';
  });
} });

/* ------------------------------- BERANDA ------------------------------- */
function modeDashboard() { return !!Sesi.izin('dash') && Sesi.me.role !== 'PEKERJA'; }
Router.daftar('beranda', { judul: 'Dashboard', menu: 'beranda', kerangka: 'dash',
  muat: function () { return modeDashboard() ? [['dash.data', { periode: (HST.beranda && HST.beranda.periode) || 'bulan' }]] : [['beranda.data', {}]]; },
  render: function (ctx) { return modeDashboard() ? renderDashboard(ctx) : renderBerandaHP(ctx); } });

function renderDashboard(ctx) {
  var st = ctx.st; st.periode = st.periode || 'bulan';
  return Q('dash.data', { periode: st.periode }).then(function (d) {
    if (ctx.basi()) return;
    var me = Sesi.me, k = d.kpi, b = d.badge || {}, lvl = Sesi.level(), jam = new Date().getHours();
    var sapa = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
    var qa;
    if (lvl <= 2) qa = [['bir', 'clipboard-check', 'Validasi CAPA', (b.capa || 0) + ' temuan menunggu', 'Tinjau', 'pri', '#/capa'], ['hij', 'file-check', 'Setujui PTW', (b.ptw || 0) + ' PTW menunggu', 'Buka PTW', 'hij', '#/ptw', b.ptw ? 'LIVE' : ''], ['ung', 'siren', 'Insiden', (d.insiden_buka || 0) + ' dalam investigasi', 'Lihat Insiden', 'ung', '#/insiden'], ['mer', 'chart-column', 'Laporan', 'Harian, mingguan, bulanan', 'Buat', 'mer', '#/laporan']];
    else if (lvl === 3) qa = [['bir', 'file-plus-2', 'Ajukan PTW', 'Izin kerja berisiko tinggi', 'Ajukan', 'pri', '#/ptw/baru'], ['hij', 'clipboard-check', 'CAPA Saya', (b.tugas || 0) + ' tindak lanjut', 'Kerjakan', 'hij', '#/tugas'], ['ung', 'search', 'Inspeksi', 'Checklist alat & area', 'Mulai', 'ung', '#/inspeksi'], ['mer', 'triangle-alert', 'STOP Card', 'Laporkan temuan', 'Lapor', 'mer', '#/stop/baru']];
    else qa = [['bir', 'chart-column', 'Laporan', 'Laporan resmi disetujui', 'Buka', 'pri', '#/laporan'], ['hij', 'folder', 'Dokumen', 'SOP & dokumen proyek', 'Buka', 'hij', '#/dokumen']];
    qa = qa.filter(function (x) { var m = { '#/capa': 'capa', '#/ptw': 'ptw', '#/insiden': 'ins', '#/laporan': 'lap', '#/ptw/baru': 'ptw', '#/tugas': 'capa', '#/inspeksi': 'insp', '#/stop/baru': 'obs', '#/dokumen': 'doc' }[x[6]]; return !m || Sesi.izin(m); });
    var tren = d.tren, maksI = 0; tren.forEach(function (t, i) { if (t.y >= tren[maksI].y) maksI = i; });
    var kat = Object.keys(d.kategori || {}).map(function (x) { return { l: x, n: d.kategori[x] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 6);
    var sertif = d.sertifikat_saya || {}, png = (Sesi.boot.pengumuman || []);
    ctx.el.innerHTML = '<div class="dash"><div class="dash-kiri">' +
      '<section class="hero"><div><h1>' + sapa + ',<br>' + esc(me.nama) + '! 👋</h1><p>Siap bekerja aman hari ini? Tinjau temuan terbuka dan izin kerja hari ini.</p>' +
      (Sesi.izin('obs', 'c') ? '<a class="btn putih" href="#/stop/baru">Lapor Temuan Baru ' + ik('arrow-right', 's') + '</a>' : '<a class="btn putih" href="#/laporan">Lihat Laporan ' + ik('arrow-right', 's') + '</a>') + '</div>' +
      '<div class="seni">' + Ilus.pekerja(180) + '<div class="tumpuk r">' +
      (d.sesi ? '<div class="mengambang"><span class="kotak-ik bir">' + ik('timer', 's') + '</span><div><span class="redup">Absen ditutup dalam <b id="hitung" style="display:inline;color:var(--pri)">--:--:--</b></span><b>TBT — ' + esc(d.sesi.zona) + '</b></div></div>' : '<div class="mengambang"><span class="kotak-ik hij">' + ik('calendar', 's') + '</span><div><span class="redup">Hari tanpa LTI</span><b>' + F.angka(k.hari_tanpa_lti) + ' hari</b></div></div>') +
      '<div class="mengambang" style="justify-content:space-between"><div><span class="redup">Safe Man-Hours</span><b>' + F.angka(k.safe_mh) + '</b></div>' + Grafik.spark(tren.slice(-10).map(function (t) { return t.y; })) + '</div></div></div></section>' +
      '<section class="grid4">' + qa.map(function (x) { return '<div class="qa ' + x[0] + '"><div class="atas"><span class="kotak-ik">' + ik(x[1]) + '</span><div class="isi-penuh"><div class="baris antara"><h3>' + x[2] + '</h3>' + (x[7] ? '<span class="bdg padat">' + x[7] + '</span>' : '') + '</div><p>' + x[3] + '</p></div></div><a class="btn ' + x[5] + '" href="' + x[6] + '"><span>' + x[4] + '</span>' + ik('arrow-right', 's') + '</a></div>'; }).join('') + '</section>' +
      '<section class="kartu p"><div class="kartu-h"><h2>Ringkasan Kinerja</h2><select class="inp" id="selPeriode" style="width:auto;height:36px;border-radius:999px;background:var(--pri-s);border-color:transparent;font-size:13px;font-weight:500">' + UI.opsi([{ v: 'minggu', l: 'Minggu ini' }, { v: 'bulan', l: 'Bulan ini' }, { v: 'kuartal', l: 'Kuartal ini' }, { v: 'tahun', l: 'Tahun ini' }], st.periode) + '</select></div><div class="grid4">' +
      UI.stat('users', 'bir', F.angka(k.safe_mh), 'Safe Man-Hours', UI.tren(k.mh_d)) + UI.stat('shield-check', 'hij', F.angka(k.hari_tanpa_lti), 'Hari Tanpa LTI', '<span class="tren-n">LTIFR <b>' + k.ltifr + '</b> · TRIR <b>' + k.trir + '</b></span>') +
      UI.stat('target', 'ung', k.capa_tepat + '%', 'CAPA Closed Tepat Waktu', UI.tren(k.capa_tepat_d)) + UI.stat('clipboard-list', 'mer', F.angka(k.temuan_buka), 'Temuan Terbuka', '<span class="tren-n"><b class="' + (k.capa_overdue ? 'turun' : 'naik') + '">' + k.capa_overdue + ' overdue</b> · ' + k.temuan_baru + ' baru</span>') + '</div></section>' +
      '<section class="dua-kolom"><div class="kartu p"><div class="kartu-h"><h2>Tren Safe Man-Hours</h2>' + (tren.length ? '<span class="bdg bir">' + F.angka(tren[maksI].y) + ' MH · ' + labelTgl(tren[maksI].x) + '</span>' : '') + '</div><div class="grafik">' + Grafik.area(tren, { labelX: labelTgl, sorot: maksI, satuan: ' MH', label: 'Tren man-hours' }) + '</div></div>' +
      '<div class="kartu p"><div class="kartu-h"><h2>Temuan per Kategori</h2></div>' + (kat.length ? Grafik.donut(kat, { pusat: 'temuan' }) : UI.kosong('triangle-alert', 'Belum ada temuan', 'Temuan periode ini akan tampil di sini.')) + '</div></section></div>' +
      '<div class="dash-kanan"><section class="kartu p"><div class="kartu-h"><h2>Profil Saya</h2><a href="#/profil" aria-label="Profil">' + ik('ellipsis-vertical') + '</a></div><div class="baris" style="gap:12px">' + UI.avatar(me.nama, 'l') + '<div><b style="font-family:var(--f-j);font-size:16px">' + esc(me.nama) + '</b><div class="redup kecil">NIK ' + esc(me.nik) + '</div><div class="kecil" style="color:var(--pri)">' + esc(me.jabatan) + '</div></div></div>' +
      '<div class="baris antara kecil" style="margin-top:16px"><span>Kepatuhan Sertifikat</span><b>' + (sertif.total ? sertif.persen : 0) + '%</b></div><div class="progres" style="margin-top:6px"><i style="width:' + (sertif.persen || 0) + '%"></i></div></section>' +
      '<section class="kartu p"><div class="kartu-h"><h2>PTW Aktif & Jadwal</h2><a href="#/ptw">Lihat semua</a></div><div class="daftar">' + (d.ptw.length ? d.ptw.map(function (x) { var t = F.parse(x.mulai) || new Date(); return '<a class="item" href="#/ptw/' + x.id + '"><span class="tgl-kotak"><b>' + t.getDate() + '</b><span>' + BULAN[t.getMonth()] + '</span></span><span class="isi-penuh"><b class="potong" style="display:block">' + esc(x.jenis) + ' — ' + esc(x.zona) + '</b><span class="redup kecil">' + F.jam(x.mulai) + ' – ' + F.jam(x.berakhir) + '</span></span>' + UI.bdg(x.mau_habis ? 'Kedaluwarsa' : x.status, x.mau_habis ? 'Segera habis' : null) + '</a>'; }).join('') : '<p class="redup kecil">Tidak ada PTW aktif.</p>') + '</div></section>' +
      '<section class="kartu p"><div class="kartu-h"><h2>Pengumuman</h2>' + (lvl <= 2 ? '<a href="#/admin?tab=pengumuman">Kelola</a>' : '') + '</div>' + (png.length ? '<div id="slidePg"></div><div class="titik" id="titikPg">' + png.map(function (p, i) { return '<i data-i="' + i + '"' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '<p class="redup kecil">Belum ada pengumuman.</p>') + '</section></div></div>';
    var pg = function (i) { var p = png[i]; if (!p) return; $('#slidePg', ctx.el).innerHTML = '<div class="pengumuman"><span class="kotak-ik bir" style="width:38px;height:38px;border-radius:10px;background:#fff;flex-shrink:0">' + ik('megaphone', 's') + '</span><div><b>' + esc(p.judul) + '</b><p class="redup kecil" style="margin-top:4px">' + esc(p.isi) + '</p></div></div>'; $$('#titikPg i', ctx.el).forEach(function (t, j) { t.classList.toggle('on', i === j); }); };
    if (png.length) { pg(0); ctx.on('click', '#titikPg i', function () { pg(+this.getAttribute('data-i')); }); }
    $('#selPeriode', ctx.el).onchange = function () { st.periode = this.value; Router.muatUlang(); };
    if (d.sesi) ctx.nanti(function () {
      var el = $('#hitung'); var tik = function () { if (ctx.basi() || !document.body.contains(el)) return clearInterval(iv); var now = new Date(), t = d.sesi.tutup.split(':'), tutup = new Date(now.getFullYear(), now.getMonth(), now.getDate(), +t[0], +t[1]), s = Math.max(0, Math.floor((tutup - now) / 1000)); el.textContent = F.pad(Math.floor(s / 3600)) + ':' + F.pad(Math.floor(s % 3600 / 60)) + ':' + F.pad(s % 60); };
      var iv = setInterval(tik, 1000); tik();
    });
  });
}
function labelTgl(x) { if (String(x).length === 7) { var p = x.split('-'); return BULAN[+p[1] - 1]; } var d = F.parse(x); return d ? d.getDate() + ' ' + BULAN[d.getMonth()] : x; }

function renderBerandaHP(ctx) {
  return Q('beranda.data', {}).then(function (d) {
    if (ctx.basi()) return;
    var me = Sesi.me, jam = new Date().getHours(), sapa = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
    var tbt = d.tbt || { sesi: [], siap: false }, sesiBuka = tbt.sesi.filter(function (s) { return !s.absen; }), zona = (d.zona[0] || {}).nama || 'Belum ada zona tugas', s = d.sertifikat || {};
    ctx.el.innerHTML = '<div class="tumpuk l" style="max-width:720px;margin:0 auto">' +
      '<section class="hp-hero"><h2>' + sapa + ', ' + esc(me.nama.split(' ')[0]) + ' 👷</h2><p>' + (tbt.siap ? 'Anda sudah absen TBT hari ini. Bekerja aman!' : 'Lakukan absen TBT pra-kerja untuk membuka akses zona kerja.') + '</p>' +
      '<span class="pil">' + ik('map-pin', 's') + esc(zona) + '</span><br><span class="pil ' + (tbt.siap ? 'hij' : 'mer') + '">' + ik(tbt.siap ? 'circle-check' : 'clock', 's') + (tbt.siap ? 'Siap Kerja' : 'Belum siap: TBT belum absen') + '</span></section>' +
      '<section><div class="baris antara" style="margin-bottom:12px"><h2>Aksi Cepat</h2><span class="redup kecil">Ketuk untuk mulai</span></div><div class="qa-hp">' +
      (Sesi.izin('tbt') ? '<a href="' + (sesiBuka.length === 1 ? '#/tbt/absen/' + sesiBuka[0].id : '#/tbt') + '"><span class="kotak-ik bir">' + ik('users', 'l') + '</span><span><b>Absen TBT</b><span style="color:var(--pri)">' + (tbt.siap ? 'Sudah absen ✓' : sesiBuka.length ? 'Wajib hari ini' : 'Belum ada sesi dibuka') + '</span></span></a>' : '') +
      (Sesi.izin('obs', 'c') ? '<a href="#/stop/baru"><span class="kotak-ik hij">' + ik('shield-check', 'l') + '</span><span><b>STOP Card</b><span style="color:var(--hij)">Observasi keselamatan</span></span></a>' : '') +
      (Sesi.izin('ptw') ? '<a href="#/ptw"><span class="kotak-ik ung">' + ik('clipboard-check', 'l') + '</span><span><b>PTW Area</b><span class="redup">' + d.ptw_area + ' PTW aktif</span></span></a>' : '') +
      '<a href="#/sertifikat"><span class="kotak-ik mer">' + ik('award', 'l') + '</span><span><b>Sertifikat Saya</b><span class="' + (s.mati ? 'turun' : 'redup') + '">' + (s.mati ? s.mati + ' kedaluwarsa' : s.akan ? s.akan + ' akan habis' : s.total ? 'Berlaku semua' : 'Belum ada data') + '</span></span></a>' +
      (Sesi.izin('ins', 'c') ? '<a href="#/insiden/baru"><span class="kotak-ik ora">' + ik('siren', 'l') + '</span><span><b>Lapor Insiden</b><span class="redup">Near-miss & cedera</span></span></a>' : '') +
      '</div></section>' +
      '<section><div class="baris antara" style="margin-bottom:12px"><h2>Tugas Saya</h2><a href="#/tugas">Lihat semua</a></div><div class="daftar">' +
      (d.tugas.length ? d.tugas.map(function (c) { return '<a class="item" href="#/capa/' + c.id + '"><span class="kotak-ik ' + (c.overdue ? 'mer' : 'bir') + '">' + ik('clipboard-list') + '</span><span class="isi-penuh"><b class="potong" style="display:block">' + esc(c.judul) + '</b><span class="redup kecil">' + c.id + ' · Due: ' + F.relatif(c.due) + '</span></span>' + (c.overdue ? UI.bdg('Kedaluwarsa', 'Overdue') : UI.bdg(c.risiko)) + '</a>'; }).join('')
        : '<div class="kartu ps">' + UI.kosong('clipboard-check', 'Tidak ada tugas', 'Tindakan perbaikan yang ditugaskan kepada Anda akan muncul di sini.') + '</div>') + '</div></section>' +
      '<p class="redup kecil" style="text-align:center">' + d.laporan_saya + ' laporan STOP Card Anda dalam 30 hari terakhir · <a href="#/stop">Laporan Saya</a></p></div>';
  });
}

/* ------------------------------- TUGAS ------------------------------- */
Router.daftar('tugas', { judul: 'Tugas Saya', menu: 'tugas', muat: function () { return [['capa.list', { saya: true }]]; }, bolehTanpaIzin: function () { return true; },
  render: function (ctx) {
    if (!Sesi.izin('capa')) { ctx.el.innerHTML = '<div class="kartu p">' + UI.kosong('clipboard-check', 'Tidak ada tugas', 'Peran Anda tidak memiliki modul CAPA.') + '</div>'; return; }
    return Q('capa.list', { saya: true }).then(function (rows) {
      if (ctx.basi()) return;
      var buka = rows.filter(function (c) { return c.status === 'In Progress'; }), lain = rows.filter(function (c) { return c.status !== 'In Progress'; });
      var item = function (c) { return '<a class="item" href="#/capa/' + c.id + '"><span class="kotak-ik ' + (c.overdue ? 'mer' : c.status === 'Closed' ? 'hij' : 'bir') + '">' + ik('clipboard-list') + '</span><span class="isi-penuh"><b class="potong" style="display:block">' + esc(c.judul) + '</b><span class="redup kecil">' + c.id + ' · ' + esc(c.zona_nama) + (c.due ? ' · Due ' + F.tgl(c.due) : '') + '</span></span>' + (c.overdue ? UI.bdg('Kedaluwarsa', 'Overdue') : UI.bdg(c.status)) + '</a>'; };
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>Tugas Saya</h1><p>Tindakan perbaikan (CAPA) yang ditugaskan kepada Anda sebagai PIC.</p></div></div><div class="tumpuk l" style="max-width:860px">' +
        '<section><h3 style="margin-bottom:10px">Perlu dikerjakan (' + buka.length + ')</h3><div class="daftar">' + (buka.length ? buka.map(item).join('') : '<div class="kartu ps">' + UI.kosong('circle-check', 'Semua beres!', 'Tidak ada CAPA yang perlu ditindaklanjuti.') + '</div>') + '</div></section>' +
        (lain.length ? '<section><h3 style="margin-bottom:10px">Riwayat</h3><div class="daftar">' + lain.slice(0, 20).map(item).join('') + '</div></section>' : '') + '</div>';
    });
  } });

/* ------------------------------- NOTIFIKASI ------------------------------- */
Router.daftar('notifikasi', { judul: 'Notifikasi', menu: 'notifikasi', muat: function () { return [['notif.inapp', {}]]; }, bolehTanpaIzin: function () { return true; },
  render: function (ctx) {
    return Q('notif.inapp', {}, { ttl: 5000 }).then(function (n) {
      if (ctx.basi()) return;
      Shell.badge(n.badge);
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>Notifikasi</h1><p>' + n.belum + ' belum dibaca</p></div>' + (n.belum ? '<button class="btn garis" id="btnBaca">' + ik('check', 's') + 'Tandai semua dibaca</button>' : '') + '</div><div class="daftar" style="max-width:820px">' +
        (n.daftar.length ? n.daftar.map(function (x) { return '<a class="item" href="' + (x.link ? '#/' + x.link : '#/notifikasi') + '" data-id="' + x.id + '" style="' + (x.baca ? '' : 'border-color:var(--pri-s2);background:#FAFCFF') + '"><span class="kotak-ik ' + (x.baca ? 'abu' : 'bir') + '">' + ik('bell') + '</span><span class="isi-penuh"><b>' + esc(x.judul) + '</b><p class="redup kecil" style="white-space:pre-line">' + esc(x.isi) + '</p><span class="redup kecil">' + F.tglJam(x.waktu) + '</span></span>' + (x.baca ? '' : '<span class="bdg bir">Baru</span>') + '</a>'; }).join('') : '<div class="kartu p">' + UI.kosong('bell', 'Belum ada notifikasi', 'Penugasan CAPA, persetujuan PTW, dan pengingat sertifikat akan muncul di sini.') + '</div>') + '</div>';
      var b = $('#btnBaca', ctx.el); if (b) b.onclick = function () { UI.proses(b, function () { return T('notif.baca', {}).then(function () { Router.muatUlang(); }); }); };
      ctx.on('click', 'a[data-id]', function () { var id = this.getAttribute('data-id'); T('notif.baca', { id: id }, { diam: true }).catch(function () { }); });
    });
  } });

/* ------------------------------- PROFIL ------------------------------- */
Router.daftar('profil', { judul: 'Profil', menu: 'profil', kerangka: 'form', bolehTanpaIzin: function () { return true; }, tanpaSegarDiam: true,
  render: function (ctx) {
    var me = Sesi.me, b = Sesi.boot;
    ctx.el.innerHTML = '<div class="hal-h"><div><h1>Profil & Keamanan</h1><p>Data akun, ganti PIN, dan pengaturan perangkat.</p></div></div><div class="dua-kolom">' +
      '<div class="tumpuk"><section class="kartu p"><div class="baris" style="gap:16px">' + UI.avatar(me.nama, 'xl') + '<div><h2>' + esc(me.nama) + '</h2><p class="redup">' + esc(me.jabatan) + ' · ' + esc(me.role_nama) + '</p><p class="kecil">NIK <b>' + esc(me.nik) + '</b> · ' + esc(me.perusahaan || '-') + '</p></div></div>' +
      '<div class="grid2" style="margin-top:18px"><div><span class="redup kecil">Zona tugas</span><p>' + (me.zona.length ? me.zona.map(UI.namaZona).map(esc).join('<br>') : '-') + '</p></div><div><span class="redup kecil">Kontak</span><p>' + esc(me.hp || '-') + '<br>' + esc(me.email || '') + '</p></div></div>' +
      '<div class="baris wrap" style="margin-top:18px"><a class="btn garis" href="#/sertifikat">' + ik('award', 's') + 'Sertifikat Saya</a><a class="btn garis" href="#/tugas">' + ik('clipboard-check', 's') + 'Tugas Saya</a>' + (Sesi.izin('obs') ? '<a class="btn garis" href="#/stop">' + ik('triangle-alert', 's') + 'Laporan Saya</a>' : '') + '</div></section>' +
      '<section class="kartu p"><h2 style="margin-bottom:14px">Ganti PIN</h2><form id="fPin" class="tumpuk">' + UI.fld('PIN lama', '<input name="lama" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password">', { nama: 'lama' }) + UI.fld('PIN baru (6 digit angka)', '<input name="baru" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password">', { nama: 'baru' }) + UI.fld('Ulangi PIN baru', '<input name="ulang" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password">', { nama: 'ulang' }) +
      '<p class="redup kecil">Setelah PIN diganti, sesi di perangkat lain otomatis keluar.</p><div><button class="btn pri" id="btnPin">' + ik('key-round', 's') + 'Simpan PIN</button></div></form></section></div>' +
      '<div class="tumpuk"><section class="kartu p"><h2 style="margin-bottom:12px">Aplikasi</h2><div class="daftar">' +
      '<button class="item klik" id="btnInstal" style="text-align:left">' + '<span class="kotak-ik bir">' + ik('download') + '</span><span class="isi-penuh"><b>Pasang di HP / Laptop</b><br><span class="redup kecil">Buka Allsafe seperti aplikasi, layar penuh</span></span></button>' +
      '<button class="item klik" id="btnSegar" style="text-align:left"><span class="kotak-ik hij">' + ik('refresh-cw') + '</span><span class="isi-penuh"><b>Segarkan data</b><br><span class="redup kecil">Ambil ulang data terbaru dari server</span></span></button>' +
      (DEMO ? '<button class="item klik" id="btnResetDemo" style="text-align:left"><span class="kotak-ik ora">' + ik('history') + '</span><span class="isi-penuh"><b>Ulang data demo</b><br><span class="redup kecil">Kembalikan data contoh ke kondisi awal</span></span></button>' : '') +
      '<a class="item" href="#" data-keluar><span class="kotak-ik mer">' + ik('log-out') + '</span><span class="isi-penuh"><b>Keluar</b><br><span class="redup kecil">Akhiri sesi di perangkat ini</span></span></a></div>' +
      '<p class="redup kecil" style="margin-top:14px">Allsafe HSE v' + VERSI_KLIEN + ' · server ' + esc(API.versiServer || b.versi || '-') + (API.lastMs ? ' · respons terakhir ' + API.lastMs + ' ms' : '') + (DEMO ? ' · <b>mode demo</b>' : '') + '</p></section></div></div>';
    var f = $('#fPin', ctx.el);
    f.onsubmit = function (e) { e.preventDefault(); var v = UI.ambilForm(f); if (v.baru !== v.ulang) { UI.galatForm(f, { fields: { ulang: 'PIN baru tidak sama.' } }); return; }
      UI.proses($('#btnPin', ctx.el), function () { return T('auth.gantiPin', { lama: v.lama, baru: v.baru }).then(function (r) { Sesi.simpanToken(r.token); f.reset(); Toast.ok('PIN berhasil diganti.'); }); }, f); };
    $('#btnInstal', ctx.el).onclick = function () { PWA.instal(); };
    $('#btnSegar', ctx.el).onclick = function () { Data.hapusSemua(); Sesi.muatBoot().then(function () { Toast.ok('Data diperbarui.'); }); };
    var rd = $('#btnResetDemo', ctx.el); if (rd) rd.onclick = function () { Modal.konfirmasi('Ulang data demo?', 'Semua perubahan di mode demo akan dihapus dan data contoh dimuat ulang.', { tombol: 'Ulang', bahaya: true }).then(function (y) { if (y) { try { localStorage.removeItem('allsafe_demo_db'); localStorage.removeItem('allsafe_demo_files'); } catch (e) { } Sesi.hapus(); location.hash = '#/masuk'; location.reload(); } }); };
  } });

/* ------------------------------- LAIN-LAIN ------------------------------- */
Router.daftar('tidakada', { judul: 'Tidak ditemukan', render: function (ctx) { ctx.el.innerHTML = '<div class="kartu p">' + UI.kosong('circle-help', 'Halaman tidak ditemukan', 'Alamat yang Anda buka tidak tersedia.', '<a class="btn pri" href="#/beranda">Ke Beranda</a>') + '</div>'; } });
Router.daftar('dilarang', { judul: 'Tidak ada akses', render: function (ctx) { ctx.el.innerHTML = '<div class="kartu p">' + UI.kosong('lock', 'Anda tidak memiliki akses', 'Modul ini tidak tersedia untuk peran Anda. Hubungi Superadmin bila perlu akses.', '<a class="btn pri" href="#/beranda">Ke Beranda</a>') + '</div>'; } });
