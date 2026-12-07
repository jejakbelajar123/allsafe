/* ============================================================================
   ALLSAFE HSE — Halaman modul lapangan: TBT & absen GPS, STOP Card, CAPA,
   E-PTW & JSA, Inspeksi digital, Insiden & investigasi.
   ========================================================================== */
function hariIniISO() { return F.iso(new Date()); }
function jarakM(a, b, c, d) { var R = 6371000, r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return 2 * R * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y)); }
function dueDefault(risiko) { var s = Sesi.boot.setting || {}, n = +(risiko === 'High' ? s.due_high || 3 : risiko === 'Low' ? s.due_low || 14 : s.due_medium || 7); var d = new Date(); d.setDate(d.getDate() + n); return F.iso(d); }
function warnaRisiko(r) { return r === 'High' || r === 'Extreme' ? 'mer' : r === 'Medium' ? 'kun' : r === 'Low' ? 'hij' : 'abu'; }

/* ================================ TBT ================================ */
function tbtKelola() { var s = Sesi.izin('tbt', 'c'); return s && s !== 'OWN'; }
Router.daftar('tbt', { judul: function (r) { return r.p[0] === 'absen' ? 'Absen TBT' : 'TBT & Absensi'; }, menu: 'tbt', modul: 'tbt',
  muat: function () { return tbtKelola() ? [['tbt.list', {}]] : [['tbt.aktif', {}]]; },
  tanpaSegarDiam: false,
  render: function (ctx) {
    if (ctx.p[0] === 'absen') return renderAbsen(ctx);
    var st = ctx.st; st.tab = ctx.q.tab || st.tab || (tbtKelola() ? 'sesi' : 'absen');
    if (!tbtKelola()) st.tab = 'absen';
    var tab = tbtKelola() ? '<div class="tab"><button data-tab="sesi" class="' + (st.tab === 'sesi' ? 'on' : '') + '">' + ik('calendar', 's') + 'Sesi TBT & Induction</button><button data-tab="absen" class="' + (st.tab === 'absen' ? 'on' : '') + '">' + ik('scan-line', 's') + 'Absen Saya</button></div>' : '';
    var kepala = '<div class="hal-h"><div><h1>TBT & Absensi</h1><p>Toolbox talk & safety induction dengan absensi GPS (geofencing) — otomatis menghitung Safe Man-Hours.</p></div>' + (tbtKelola() ? '<button class="btn pri" id="btnSesi">' + ik('plus', 's') + 'Sesi Baru</button>' : '') + '</div>';
    ctx.on('click', '[data-tab]', function () { st.tab = this.getAttribute('data-tab'); Router.muatUlang(); });
    ctx.on('click', '#btnSesi', function () { formSesi(); });
    if (st.tab === 'absen') return Q('tbt.aktif', {}, { ttl: 10000 }).then(function (a) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = kepala + tab + '<div class="tumpuk" style="max-width:760px">' + (a.siap ? '<div class="catatan ok">' + ik('circle-check') + '<span>Anda sudah absen hari ini — status <b>Siap Kerja</b>.</span></div>' : '') +
        (a.sesi.length ? a.sesi.map(function (s) { return '<div class="kartu p"><div class="baris antara"><span class="bdg bir" style="background:var(--pri);color:#fff">' + esc(s.jenis) + '</span><span class="redup kecil">' + ik('clock', 's') + ' Ditutup ' + esc(s.tutup) + '</span></div><h2 style="margin:10px 0 4px">' + esc(s.topik) + '</h2><p class="redup">' + ik('map-pin', 's') + esc(s.zona_nama) + ' · ' + ik('user', 's') + esc(s.pemateri) + '</p><div style="margin-top:14px">' +
          (s.absen ? '<div class="catatan ' + (s.absen.status === 'Valid' ? 'ok' : 'peringatan') + '">' + ik('circle-check') + '<span>Sudah absen ' + F.jam(s.absen.waktu) + ' · ' + s.absen.jarak + ' m dari pusat zona' + (s.absen.status !== 'Valid' ? ' · ' + esc(s.absen.status) : '') + '</span></div>' : s.status_tampil === 'Dibuka' ? '<a class="btn hij besar penuh" href="#/tbt/absen/' + s.id + '">' + ik('scan-line') + 'Absen Sekarang</a>' : '<span class="bdg abu">Ditutup</span>') + '</div></div>'; }).join('')
          : '<div class="kartu p">' + UI.kosong('calendar', 'Belum ada sesi TBT hari ini', 'Supervisor/HSE akan membuka sesi TBT di zona Anda. Tarik ke bawah atau buka kembali halaman ini nanti.') + '</div>') + '</div>';
    });
    return Q('tbt.list', {}).then(function (rows) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = kepala + tab + '<div class="kartu" id="tblTbt"></div>';
      UI.tabel($('#tblTbt', ctx.el), { st: st, baris: rows, cari: ['topik', 'id', 'pemateri', 'zona_nama'], cariPh: 'Cari topik, ID, pemateri…', ekspor: 'Sesi TBT',
        filter: [{ k: 'zona', label: 'Semua zona', opsi: (Sesi.boot.zona || []).map(function (z) { return { v: z.id, l: z.nama }; }) }, { k: 'status_tampil', label: 'Semua status', opsi: ['Dibuka', 'Ditutup'] }, { k: 'jenis', label: 'Semua jenis', opsi: ['TBT', 'Induction'] }],
        kolom: [{ k: 'tanggal', label: 'Tanggal', render: function (r) { return '<b class="id">' + F.tgl(r.tanggal) + '</b><br><span class="redup kecil">' + esc(r.mulai + '–' + r.tutup) + '</span>'; }, teks: function (r) { return r.tanggal; } },
          { k: 'topik', label: 'Topik', render: function (r) { return '<b>' + esc(r.topik) + '</b><br><span class="redup kecil">' + esc(r.id) + ' · ' + esc(r.jenis) + '</span>'; } },
          { k: 'zona_nama', label: 'Zona' }, { k: 'pemateri', label: 'Pemateri' },
          { k: 'hadir', label: 'Kehadiran', render: function (r) { var p = r.target ? Math.min(100, Math.round(r.hadir / r.target * 100)) : 0; return '<b>' + r.hadir + '</b>' + (r.target ? '/' + r.target : '') + (r.ditandai ? ' <span class="bdg kun">' + r.ditandai + ' ditandai</span>' : '') + '<div class="progres" style="margin-top:4px;width:110px"><i style="width:' + p + '%"></i></div>'; } },
          { k: 'status_tampil', label: 'Status', render: function (r) { return UI.bdg(r.status_tampil); } }],
        klik: function (r) { detailSesi(r.id); } });
    });
  } });
function formSesi() {
  var m = Modal.buka({ judul: 'Sesi TBT / Induction baru', isi: '<form class="tumpuk" id="fSesi"><div class="grid2">' + UI.fld('Jenis', '<select name="jenis">' + UI.opsi(['TBT', 'Induction']) + '</select>') + UI.fld('Tanggal', '<input type="date" name="tanggal" value="' + hariIniISO() + '">', { nama: 'tanggal' }) + '</div>' +
    UI.fld('Zona kerja', '<select name="zona">' + UI.zonaOpsi('', 'Pilih zona…', 'tbt') + '</select>', { nama: 'zona', wajib: true, bantu: 'Pekerja hanya bisa absen bila GPS berada di dalam radius zona ini.' }) + UI.fld('Topik', '<input name="topik" placeholder="mis. Bekerja di ketinggian & harness">', { nama: 'topik', wajib: true }) +
    UI.fld('Pemateri', '<input name="pemateri" value="' + esc(Sesi.me.nama) + '">', { nama: 'pemateri', wajib: true }) + '<div class="grid3">' + UI.fld('Mulai', '<input type="time" name="mulai" value="07:00">') + UI.fld('Absen ditutup', '<input type="time" name="tutup" value="08:00">') + UI.fld('Jam kerja', '<input type="number" name="jam_kerja" min="1" max="16" value="' + esc((Sesi.boot.setting || {}).jam_kerja_default || 8) + '">') + '</div></form>',
    kaki: '<button class="btn garis" data-tutup>Batal</button><button class="btn pri" id="btnSimpanSesi">' + ik('check', 's') + 'Buka Sesi</button>' });
  $('#btnSimpanSesi', m.el).onclick = function () { var f = $('#fSesi', m.el); UI.proses(this, function () { return T('tbt.buat', UI.ambilForm(f)).then(function (r) { m.tutup(); Toast.ok('Sesi ' + r.id + ' dibuka. Pekerja dapat absen sekarang.'); Router.muatUlang(); }); }, f); };
}
function detailSesi(id) {
  var m = Modal.buka({ judul: 'Detail sesi', kelas: 'lebar', laci: true, isi: '<div class="skel b"></div>' });
  Q('tbt.detail', { id: id }, { ttl: 5000 }).then(function (s) {
    var bisaTinjau = Sesi.izin('tbt', 'a');
    $('.modal-b', m.el).innerHTML = '<div class="tumpuk"><div class="baris antara"><div><h2>' + esc(s.topik) + '</h2><p class="redup">' + esc(s.id) + ' · ' + esc(s.jenis) + ' · ' + F.tgl(s.tanggal) + ' ' + esc(s.mulai + '–' + s.tutup) + '</p></div>' + UI.bdg(s.status_tampil) + '</div>' +
      '<div class="baris wrap"><span class="chip lembut">' + ik('map-pin') + esc(s.zona_nama) + '</span><span class="chip lembut">' + ik('user') + esc(s.pemateri) + '</span><span class="chip lembut">' + ik('clock') + s.jam_kerja + ' jam kerja</span><span class="chip lembut">' + ik('users') + s.absen.length + ' hadir</span></div>' +
      '<div class="kartu" id="tblAbsen"></div>' + (s.status_tampil === 'Dibuka' ? '<div><button class="btn garis-mer" id="btnTutupSesi">' + ik('lock', 's') + 'Tutup absen sekarang</button></div>' : '') + '</div>';
    UI.tabel($('#tblAbsen', m.el), { baris: s.absen, cari: ['nama', 'nik'], ekspor: 'Absen ' + s.id, perHal: 50,
      kolom: [{ k: 'nama', label: 'Nama', render: function (a) { return '<b>' + esc(a.nama) + '</b><br><span class="redup kecil">' + esc(a.nik + ' · ' + (a.jabatan || '')) + '</span>'; } }, { k: 'waktu', label: 'Waktu', render: function (a) { return F.jam(a.waktu); } },
        { k: 'jarak', label: 'Jarak', render: function (a) { return a.jarak + ' m <span class="redup kecil">±' + a.akurasi + ' m</span>'; } }, { k: 'status', label: 'Status', render: function (a) { return UI.bdg(a.status) + (a.catatan ? '<br><span class="redup kecil">' + esc(a.catatan) + '</span>' : ''); } },
        { k: '', label: '', urut: false, render: function (a) { return bisaTinjau && a.status === 'Ditandai' ? '<button class="btn hij kecil" data-tinjau="' + a.id + '" data-s="Valid">Valid</button> <button class="btn garis-mer kecil" data-tinjau="' + a.id + '" data-s="Ditolak">Tolak</button>' : ''; } }] });
    m.el.addEventListener('click', function (e) { var b = e.target.closest('[data-tinjau]'); if (b) UI.proses(b, function () { return T('tbt.tinjau', { id: b.getAttribute('data-tinjau'), status: b.getAttribute('data-s') }).then(function () { Toast.ok('Absen ditinjau.'); m.tutup(); detailSesi(id); }); }); });
    var tb = $('#btnTutupSesi', m.el); if (tb) tb.onclick = function () { UI.proses(tb, function () { return T('tbt.tutup', { id: id }).then(function () { Toast.ok('Sesi ditutup.'); m.tutup(); Router.muatUlang(); }); }); };
  }, function (e) { $('.modal-b', m.el).innerHTML = UI.kosong('circle-alert', 'Gagal memuat', esc(e.message)); });
}
function renderAbsen(ctx) {
  return Q('tbt.aktif', {}, { paksa: true }).then(function (a) {
    if (ctx.basi()) return;
    var s = a.sesi.filter(function (x) { return x.id === ctx.p[1]; })[0];
    if (!s) { ctx.el.innerHTML = '<div class="kartu p">' + UI.kosong('calendar', 'Sesi tidak tersedia', 'Sesi sudah ditutup atau bukan untuk zona Anda.', '<a class="btn pri" href="#/tbt">Kembali</a>') + '</div>'; return; }
    if (s.absen) { ctx.el.innerHTML = layarSukses('Anda sudah absen', 'Tercatat ' + F.jam(s.absen.waktu) + ' di ' + s.zona_nama + '.', '#/beranda'); return; }
    var batas = a.batas_akurasi, posisi = null;
    ctx.el.innerHTML = '<div class="tumpuk" style="max-width:640px;margin:0 auto"><div class="baris antara"><a class="btn hantu" href="#/tbt">' + ik('arrow-left', 's') + 'Kembali</a><span class="bdg bir">' + ik('circle-dot', 's') + esc(s.zona_nama.split('—')[0]) + '</span></div>' +
      '<div class="kartu p"><div class="baris antara"><span class="bdg" style="background:var(--pri);color:#fff;padding:5px 14px">' + esc(s.jenis) + '</span><span class="redup">' + ik('clock', 's') + ' Ditutup ' + esc(s.tutup) + '</span></div><h2 style="margin:12px 0">' + esc(s.topik) + '</h2><div class="baris" style="border-top:1px solid var(--garis);padding-top:12px">' + '<span class="kotak-ik bir" style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center">' + ik('user', 's') + '</span><b>' + esc(s.pemateri) + '</b></div></div>' +
      '<div class="peta" id="petaAbsen"></div>' +
      '<div class="kartu ps"><div class="item" style="border:0;padding:4px" id="infoJarak"><span class="kotak-ik abu">' + ik('crosshair') + '</span><span class="isi-penuh"><b>Mencari lokasi GPS…</b><br><span class="redup kecil">Pastikan GPS/lokasi aktif dan izinkan akses lokasi.</span></span></div></div>' +
      (DEMO ? '<label class="cek" id="cekSim"><input type="checkbox" id="inSim"><span><b>Simulasikan berada di zona (mode demo)</b><br><span class="redup kecil">Lokasi Anda sebenarnya kemungkinan jauh dari zona contoh di Jakarta.</span></span></label>' : '') +
      '<div class="cekin-btn"><button class="btn besar penuh mati" id="btnAbsen" style="background:#E1E8F5;color:var(--teks-2)">' + ik('circle-check') + 'Menunggu GPS…</button></div></div>';
    var peta = null, penanda = null;
    Peta.buat($('#petaAbsen', ctx.el), [s.lat, s.lng], 17).then(function (m) { peta = m; Peta.zona(m, { lat: s.lat, lng: s.lng, radius: s.radius, nama: s.zona_nama }, { tetap: true }); L.marker([s.lat, s.lng]).addTo(m); }).catch(function () { $('#petaAbsen', ctx.el).innerHTML = '<div class="kosong">Peta tidak dapat dimuat (offline). Absen tetap bisa dilakukan.</div>'; });
    var perbarui = function (p) {
      if (ctx.basi()) return; posisi = p;
      var d = Math.round(jarakM(p.lat, p.lng, s.lat, s.lng)), dalam = d <= s.radius, akurOk = p.akurasi <= batas, siap = dalam && akurOk;
      $('#infoJarak', ctx.el).innerHTML = '<span class="kotak-ik ' + (siap ? 'hij' : 'ora') + '">' + ik(siap ? 'circle-check' : 'navigation') + '</span><span class="isi-penuh"><b>Anda ' + d + ' m dari pusat zona</b><br><span class="kecil ' + (akurOk ? 'naik' : 'turun') + '">Akurasi GPS ±' + Math.round(p.akurasi) + ' m (' + (akurOk ? 'Baik' : 'Lemah, batas ±' + batas + ' m') + ')' + (p.sim ? ' · simulasi' : '') + '</span></span>';
      var b = $('#btnAbsen', ctx.el);
      if (siap) { b.className = 'btn hij besar penuh'; b.style.cssText = ''; b.innerHTML = ik('circle-check') + 'Absen Sekarang'; }
      else { b.className = 'btn besar penuh mati'; b.style.cssText = 'background:#E1E8F5;color:var(--teks-2)'; b.innerHTML = !akurOk ? 'Sinyal GPS lemah — pindah ke area terbuka' : 'Mendekatlah ke zona (' + (d - s.radius) + ' m lagi)'; }
      if (peta && window.L) { if (!penanda) penanda = L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#1D4ED8', fillOpacity: 1 }).addTo(peta); else penanda.setLatLng([p.lat, p.lng]); }
    };
    var galat = function (e) { if (ctx.basi()) return; $('#infoJarak', ctx.el).innerHTML = '<span class="kotak-ik mer">' + ik('circle-alert') + '</span><span class="isi-penuh"><b>' + esc(e.message) + '</b></span>'; };
    var henti = Lokasi.pantau(perbarui, galat); ctx.bersih(function () { henti(); Lokasi.simulasi = null; });
    var sim = $('#inSim', ctx.el); if (sim) sim.onchange = function () { henti(); Lokasi.simulasi = sim.checked ? { lat: s.lat, lng: s.lng } : null; henti = Lokasi.pantau(perbarui, galat); };
    $('#btnAbsen', ctx.el).onclick = function () {
      if (!posisi) return;
      UI.proses(this, function () { return T('tbt.absen', { sesi: s.id, lat: posisi.lat, lng: posisi.lng, akurasi: posisi.akurasi, device: navigator.userAgent.slice(0, 110) }).then(function (r) {
        henti(); ctx.el.innerHTML = layarSukses('Absen berhasil', 'Tercatat ' + F.jam(r.waktu) + ' · ' + r.jarak + ' m dari pusat ' + r.zona + '.' + (r.status !== 'Valid' ? '<br><span class="bdg kun">Ditandai untuk ditinjau HSE</span>' : '<br>Anda <b>Siap Kerja</b> hari ini.'), '#/beranda');
      }); });
    };
  });
}
function layarSukses(judul, pesan, ke, tombol2) { return '<div class="kartu"><div class="layar-sukses"><div class="lingkar">' + ik('check', 'xl') + '</div><h2>' + judul + '</h2><p class="redup">' + pesan + '</p><div class="baris wrap" style="justify-content:center;margin-top:8px">' + (tombol2 || '') + '<a class="btn pri" href="' + ke + '">Selesai</a></div></div></div>'; }

/* ================================ STOP CARD ================================ */
Router.daftar('stop', { judul: function (r) { return r.p[0] === 'baru' ? 'STOP Card Baru' : 'STOP Card'; }, menu: 'stop', modul: 'obs', kerangka: 'tabel',
  muat: function () { return [['obs.list', {}]]; },
  tanpaSegarDiam: false,
  render: function (ctx) {
    if (ctx.p[0] === 'baru') return formStop(ctx);
    return Q('obs.list', {}).then(function (rows) {
      if (ctx.basi()) return;
      var semua = Sesi.izin('obs') === 'ALL';
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>' + (semua ? 'STOP Card & Observasi' : 'Laporan Saya') + '</h1><p>Laporan unsafe act / unsafe condition otomatis masuk antrean validasi CAPA.</p></div>' + (Sesi.izin('obs', 'c') ? '<a class="btn pri" href="#/stop/baru">' + ik('plus', 's') + 'STOP Card Baru</a>' : '') + '</div>' +
        '<div class="grid3" style="margin-bottom:18px">' + UI.stat('triangle-alert', 'ung', rows.filter(function (r) { return r.jenis === 'Unsafe Act'; }).length, 'Unsafe Act') + UI.stat('octagon-alert', 'mer', rows.filter(function (r) { return r.jenis === 'Unsafe Condition'; }).length, 'Unsafe Condition') + UI.stat('badge-check', 'hij', rows.filter(function (r) { return r.jenis === 'Positive'; }).length, 'Observasi Positif') + '</div><div class="kartu" id="tblObs"></div>';
      UI.tabel($('#tblObs', ctx.el), { st: ctx.st, baris: rows, cari: ['id', 'deskripsi', 'pelapor_nama', 'kategori'], ekspor: 'STOP Card', cariPh: 'Cari ID, deskripsi, pelapor…',
        filter: [{ k: 'jenis', label: 'Semua jenis', opsi: CC.PILIHAN.jenis_obs }, { k: 'kategori', label: 'Semua kategori', opsi: CC.PILIHAN.kategori_bahaya }, { k: 'zona', label: 'Semua zona', opsi: (Sesi.boot.zona || []).map(function (z) { return { v: z.id, l: z.nama }; }) }],
        kolom: [{ k: 'id', label: 'ID & Tanggal', render: function (r) { return '<b class="id">' + esc(r.id) + '</b><br><span class="redup kecil">' + F.tglJam(r.dibuat) + '</span>'; } },
          { k: 'jenis', label: 'Jenis', render: function (r) { return '<span class="bdg ' + (r.jenis === 'Positive' ? 'hij' : r.jenis === 'Unsafe Act' ? 'ung' : 'mer') + '">' + esc(r.jenis) + '</span><br><span class="redup kecil">' + esc(r.kategori) + '</span>'; } },
          { k: 'deskripsi', label: 'Deskripsi', render: function (r) { return '<span style="display:block;max-width:340px">' + esc(r.deskripsi) + '</span><span class="redup kecil">' + esc(r.zona_nama) + ' · ' + esc(r.pelapor_nama) + '</span>'; } },
          { k: 'capa_status', label: 'CAPA', render: function (r) { return r.capa ? '<a href="#/capa/' + r.capa + '">' + esc(r.capa) + '</a><br>' + UI.bdg(r.capa_status) : '<span class="redup kecil">—</span>'; } }],
        klik: function (r) { if (r.capa) location.hash = '#/capa/' + r.capa; } });
    });
  } });
function zonaTerdekat(lat, lng) { var z = Sesi.boot.zona || [], best = null; z.forEach(function (x) { var d = jarakM(lat, lng, x.lat, x.lng); if (d <= x.radius * 2 && (!best || d < best.d)) best = { id: x.id, d: d }; }); return best && best.id; }
function formStop(ctx) {
  var st = { jenis: 'Unsafe Condition', kategori: '', zona: (Sesi.me.zona || [])[0] || ((Sesi.boot.zona || [])[0] || {}).id || '', lat: '', lng: '' };
  ctx.el.innerHTML = '<form class="tumpuk l" id="fStop" style="max-width:680px;margin:0 auto"><div class="baris antara"><div class="baris"><a class="btn hantu ikon" href="#/beranda" aria-label="Tutup">' + ik('x') + '</a><h1 style="font-size:24px">STOP Card Baru</h1></div><a href="#/stop" class="tebal">Laporan Saya</a></div>' +
    '<div class="seg besar" id="segJenis">' + CC.PILIHAN.jenis_obs.map(function (j) { return '<button type="button" data-v="' + j + '" class="' + (j === st.jenis ? 'on' : '') + '">' + ({ 'Unsafe Act': 'Unsafe Act', 'Unsafe Condition': 'Unsafe Condition', Positive: 'Positif' }[j]) + '</button>'; }).join('') + '</div>' +
    '<div class="fld" data-f="kategori"><h3>Kategori Bahaya</h3><div class="chip-pilih" id="chipKat">' + CC.PILIHAN.kategori_bahaya.map(function (k) { return '<button type="button" class="chip" data-v="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') + '</div></div>' +
    '<div class="fld" data-f="zona"><h3>Lokasi / Zona</h3><div class="kartu ps tumpuk r"><div class="baris antara wrap"><span class="chip lembut" style="height:36px;font-size:14px;max-width:100%" id="lblZona">' + ik('map-pin') + '<span class="potong">' + esc(UI.namaZona(st.zona)) + '</span></span><label for="selZona" class="tebal" style="color:var(--pri);cursor:pointer">Ubah</label></div><select id="selZona" class="inp">' + UI.zonaOpsi(st.zona) + '</select></div><input name="lokasi" class="inp" placeholder="Detail lokasi (opsional), mis. Tank 3 sisi utara"></div>' +
    '<div class="fld" data-f="deskripsi"><h3>Deskripsi</h3><textarea name="deskripsi" placeholder="Jelaskan apa yang Anda amati…"></textarea></div>' +
    '<div class="fld"><h3>Tindakan Langsung</h3><textarea name="tindakan" placeholder="Apa yang langsung Anda lakukan?"></textarea></div>' +
    '<div class="fld"><h3>Foto Bukti</h3><div id="fotoStop"></div></div>' +
    '<div class="cekin-btn"><button class="btn pri besar penuh" id="btnKirimStop">' + ik('send', 's') + 'Kirim Laporan</button></div></form>';
  var foto = Foto.widget($('#fotoStop', ctx.el), { folder: 'observasi', maks: 3 });
  ctx.on('click', '#segJenis button', function () { st.jenis = this.getAttribute('data-v'); $$('#segJenis button', ctx.el).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === st.jenis); }); });
  ctx.on('click', '#chipKat .chip', function () { st.kategori = this.getAttribute('data-v'); $$('#chipKat .chip', ctx.el).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === st.kategori); }); });
  $('#selZona', ctx.el).onchange = function () { st.zona = this.value; $('#lblZona span', ctx.el).textContent = UI.namaZona(st.zona); };
  Lokasi.ambil().then(function (p) { if (ctx.basi()) return; st.lat = p.lat; st.lng = p.lng; var z = zonaTerdekat(p.lat, p.lng); if (z) { st.zona = z; $('#selZona', ctx.el).value = z; $('#lblZona span', ctx.el).textContent = UI.namaZona(z) + ' (GPS)'; } }).catch(function () { });
  $('#fStop', ctx.el).onsubmit = function (e) {
    e.preventDefault(); var f = this, v = UI.ambilForm(f);
    var p = { jenis: st.jenis, kategori: st.kategori, zona: st.zona, lokasi: v.lokasi, deskripsi: v.deskripsi, tindakan: v.tindakan, lat: st.lat, lng: st.lng };
    if (!p.kategori || !p.deskripsi) { UI.galatForm(f, { fields: Object.assign(!p.kategori ? { kategori: 'Pilih kategori bahaya.' } : {}, !p.deskripsi ? { deskripsi: 'Deskripsi wajib diisi.' } : {}) }); return; }
    UI.proses($('#btnKirimStop', ctx.el), function () {
      return foto.ids().then(function (ids) { p.foto = ids.join(','); return T('obs.buat', p); }).then(function (r) {
        ctx.el.innerHTML = layarSukses('Laporan terkirim', 'Terima kasih! ' + esc(r.id) + (r.capa ? ' tercatat dan tiket <b>' + esc(r.capa) + '</b> masuk antrean validasi HSE.' : ' tercatat sebagai observasi positif.'), '#/beranda', '<a class="btn garis" href="#/stop/baru" onclick="setTimeout(function(){Router.tampilkan()},0)">Lapor lagi</a>');
      }, function (er) {
        if (er.code !== 'JARINGAN') throw er;
        Antrean.tambah('obs.buat', p, foto.offline(), 'STOP Card ' + st.kategori);
        ctx.el.innerHTML = layarSukses('Disimpan offline', 'Tidak ada sinyal. Laporan disimpan di HP dan akan terkirim otomatis saat online.', '#/beranda');
      });
    }, f);
  };
}

/* ================================ CAPA ================================ */
var KOLOM_CAPA = [['Reported', 'Reported', '#747686'], ['Open Validation', 'Open Validation', '#7C3AED'], ['In Progress', 'In Progress', '#1D4ED8'], ['Pending Close Validation', 'Pending Close Validation', '#DC2626'], ['Closed', 'Closed', '#16A34A']];
Router.daftar('capa', { judul: function (r) { return r.p[0] ? r.p[0] : 'CAPA Management'; }, menu: 'capa', modul: 'capa', kerangka: 'kartu',
  muat: function (q) { return q && q.id ? [['capa.detail', { id: q.id }]] : [['capa.list', {}]]; },
  tanpaSegarDiam: false,
  render: function (ctx) {
    if (ctx.p[0]) return renderCapaDetail(ctx, ctx.p[0]);
    var st = ctx.st; st.tampil = st.tampil || (window.innerWidth < 700 ? 'tabel' : 'papan'); st.f = st.f || {};
    return Q('capa.list', {}).then(function (rows) {
      if (ctx.basi()) return;
      var pic = {}; rows.forEach(function (r) { if (r.pic) pic[r.pic] = r.pic_nama; });
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>CAPA Management</h1><p>Corrective & Preventive Action — alur 5 tahap dengan validasi buka & tutup.</p></div>' + (Sesi.izin('capa', 'c') || Sesi.izin('capa', 'a') ? '<button class="btn pri" id="btnCapaBaru">' + ik('plus', 's') + 'CAPA Baru</button>' : '') + '</div>' +
        '<div class="kartu" style="margin-bottom:18px"><div class="tbl-alat"><div class="cari-kecil">' + ik('search', 's') + '<input type="search" id="qCapa" placeholder="Cari ID, judul, PIC…" value="' + esc(st.q || '') + '"></div>' +
        '<select id="fZona">' + UI.opsi((Sesi.boot.zona || []).map(function (z) { return { v: z.id, l: z.nama }; }), st.f.zona, 'Zona') + '</select><select id="fRisiko">' + UI.opsi(CC.PILIHAN.risiko, st.f.risiko, 'Risiko') + '</select>' +
        '<select id="fPic">' + UI.opsi(Object.keys(pic).map(function (k) { return { v: k, l: pic[k] }; }), st.f.pic, 'PIC') + '</select><select id="fSumber">' + UI.opsi(['STOP Card', 'Inspeksi', 'Insiden', 'Manual'], st.f.sumber, 'Sumber') + '</select>' +
        '<span class="isi-penuh"></span><div class="seg"><button data-t="papan" class="' + (st.tampil === 'papan' ? 'on' : '') + '">' + ik('kanban', 's') + 'Papan</button><button data-t="tabel" class="' + (st.tampil === 'tabel' ? 'on' : '') + '">' + ik('table', 's') + 'Tabel</button></div>' +
        '<button class="btn garis kecil" id="xCapa">' + ik('file-spreadsheet', 's') + 'Excel</button><button class="btn garis kecil" id="pCapa">' + ik('printer', 's') + 'PDF</button></div></div><div id="wadahCapa"></div>';
      var saring = function () { var q = (st.q || '').toLowerCase(); return rows.filter(function (r) { return (!q || (r.id + ' ' + r.judul + ' ' + r.pic_nama).toLowerCase().indexOf(q) > -1) && (!st.f.zona || r.zona === st.f.zona) && (!st.f.risiko || r.risiko === st.f.risiko) && (!st.f.pic || r.pic === st.f.pic) && (!st.f.sumber || r.sumber === st.f.sumber); }); };
      var gambar = function () {
        var d = saring(), w = $('#wadahCapa', ctx.el);
        if (st.tampil === 'tabel') {
          w.innerHTML = '<div class="kartu" id="tblCapa"></div>';
          UI.tabel($('#tblCapa', w), { tanpaAlat: true, baris: d, kolom: [{ k: 'id', label: 'CAPA', render: function (r) { return '<b class="id">' + r.id + '</b><br><span class="redup kecil">' + F.tgl(r.dibuat) + ' · ' + esc(r.sumber) + '</span>'; } }, { k: 'judul', label: 'Judul', render: function (r) { return '<b>' + esc(r.judul) + '</b><br><span class="redup kecil">' + esc(r.zona_nama) + '</span>'; } }, { k: 'risiko', label: 'Risiko', render: function (r) { return UI.bdg(r.risiko); } }, { k: 'pic_nama', label: 'PIC' }, { k: 'due', label: 'Due', render: function (r) { return r.due ? (r.overdue ? '<b class="turun">' + F.tgl(r.due) + '</b>' : F.tgl(r.due)) : '-'; } }, { k: 'status', label: 'Status', render: function (r) { return UI.bdg(r.status) + (r.overdue ? ' <span class="bdg mer">Overdue</span>' : ''); } }], klik: function (r) { location.hash = '#/capa/' + r.id; } });
        } else {
          var batas = F.iso(new Date(Date.now() - 30 * 864e5));
          w.innerHTML = '<div class="kanban">' + KOLOM_CAPA.map(function (k) { var isi = d.filter(function (r) { return r.status === k[0] && (k[0] !== 'Closed' || String(r.tgl_close).slice(0, 10) >= batas); }); return '<div class="kolom" style="border-top-color:' + k[2] + '"><div class="kolom-h"><span class="potong">' + k[1] + '</span><span class="bdg abu">' + isi.length + '</span></div><div class="kolom-isi">' + (isi.length ? isi.map(kartuCapa).join('') : '<p class="redup kecil" style="text-align:center;padding:14px">Kosong</p>') + '</div></div>'; }).join('') + '</div>';
        }
        Gbr.hidrasi(w); st._d = d;
      };
      gambar();
      $('#qCapa', ctx.el).addEventListener('input', debounce(function () { st.q = this.value; gambar(); }, 150));
      [['#fZona', 'zona'], ['#fRisiko', 'risiko'], ['#fPic', 'pic'], ['#fSumber', 'sumber']].forEach(function (x) { $(x[0], ctx.el).onchange = function () { st.f[x[1]] = this.value; gambar(); }; });
      ctx.on('click', '[data-t]', function () { st.tampil = this.getAttribute('data-t'); $$('[data-t]', ctx.el).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === st.tampil); }); gambar(); });
      var ek = function () { return { k: ['ID', 'Judul', 'Sumber', 'Zona', 'Kategori', 'Risiko', 'PIC', 'Due', 'Status', 'Overdue', 'Dibuat', 'Closed'], b: (st._d || []).map(function (r) { return [r.id, r.judul, r.sumber, r.zona_nama, r.kategori, r.risiko, r.pic_nama, r.due, r.status, r.overdue ? 'Ya' : '', r.dibuat, r.tgl_close]; }) }; };
      $('#xCapa', ctx.el).onclick = function () { var e = ek(); Ekspor.xlsx('CAPA', e.k, e.b); }; $('#pCapa', ctx.el).onclick = function () { var e = ek(); Ekspor.cetakTabel('Daftar CAPA', e.k, e.b); };
      var bb = $('#btnCapaBaru', ctx.el); if (bb) bb.onclick = formCapaBaru;
    });
  } });
function kartuCapa(r) {
  return '<a class="kartu-capa" href="#/capa/' + r.id + '"><div class="baris antara"><b class="kecil" style="color:var(--pri)">' + r.id + '</b>' + UI.bdg(r.risiko) + '</div><b style="font-size:14px;line-height:1.35">' + esc(r.judul) + '</b>' +
    '<div class="foto">' + (r.foto_before ? Gbr.tag(r.foto_before, 'kecil', r.judul) : ik('image', 'xl')) + '</div>' +
    '<div class="baris wrap" style="gap:6px"><span class="chip lembut">' + ik('map-pin') + esc(r.zona_nama.split('—')[0]) + '</span><span class="chip lembut">' + ik(r.sumber === 'Inspeksi' ? 'search' : r.sumber === 'Insiden' ? 'siren' : 'triangle-alert') + esc(r.sumber) + '</span></div>' +
    '<div class="bawah">' + (r.pic ? UI.avatar(r.pic_nama, 's') + '<span class="isi-penuh potong">' + esc(r.pic_nama) + '</span>' : '<span class="isi-penuh redup">Belum ada PIC</span>') + (r.overdue ? '<span class="bdg mer">Overdue</span>' : '') + '<span class="redup">' + (r.due ? F.tgl(r.due).replace(/ \d{4}$/, '') : F.relatif(r.dibuat)) + '</span></div></a>';
}
function formCapaBaru() {
  var bisaTetap = Sesi.izin('capa', 'a');
  Q('ref.users', {}).then(function (users) {
    var m = Modal.buka({ judul: 'CAPA baru (manual)', isi: '<form class="tumpuk" id="fCapa">' + UI.fld('Judul', '<input name="judul" placeholder="mis. Guardrail platform B hilang">', { nama: 'judul', wajib: true }) + UI.fld('Deskripsi temuan', '<textarea name="deskripsi"></textarea>', { nama: 'deskripsi', wajib: true }) +
      '<div class="grid2">' + UI.fld('Zona', '<select name="zona">' + UI.zonaOpsi('', 'Pilih zona…') + '</select>', { nama: 'zona', wajib: true }) + UI.fld('Kategori', '<select name="kategori">' + UI.opsi(CC.PILIHAN.kategori_bahaya, '', 'Pilih…') + '</select>') + '</div>' +
      (bisaTetap ? '<div class="catatan info">' + ik('info') + '<span>Isi risiko & PIC untuk langsung menugaskan (In Progress). Kosongkan untuk masuk antrean validasi.</span></div><div class="grid3">' + UI.fld('Risiko', '<select name="risiko">' + UI.opsi(CC.PILIHAN.risiko, '', '—') + '</select>') + UI.fld('Due date', '<input type="date" name="due">') + '</div>' + UI.fld('PIC', UI.pilihUser('pic', users)) : '') +
      UI.fld('Foto before', '<div id="fotoCapa"></div>') + '</form>', kaki: '<button class="btn garis" data-tutup>Batal</button><button class="btn pri" id="btnSimpanCapa">Simpan CAPA</button>' });
    UI.ikatPilihUser(m.el, users);
    var foto = Foto.widget($('#fotoCapa', m.el), { folder: 'capa', maks: 1 }), f = $('#fCapa', m.el);
    var rs = $('[name=risiko]', f); if (rs) rs.onchange = function () { if (this.value && !$('[name=due]', f).value) $('[name=due]', f).value = dueDefault(this.value); };
    $('#btnSimpanCapa', m.el).onclick = function () { UI.proses(this, function () { return foto.ids().then(function (ids) { var v = UI.ambilForm(f); v.foto_before = ids[0] || ''; return T('capa.buat', v); }).then(function (r) { m.tutup(); Toast.ok(r.id + ' dibuat.'); location.hash = '#/capa/' + r.id; }); }, f); };
  });
}
function renderCapaDetail(ctx, id) {
  return Promise.all([Q('capa.detail', { id: id }), Sesi.izin('capa', 'a') ? Q('ref.users', {}) : Promise.resolve([])]).then(function (h) {
    if (ctx.basi()) return;
    var c = h[0], users = h[1], me = Sesi.me.id, iA = Sesi.izin('capa', 'a'), iE = Sesi.izin('capa', 'e');
    var idx = { 'Reported': 0, 'Open Validation': 1, 'In Progress': 2, 'Pending Close Validation': 3, 'Closed': 4, 'Invalid': 1 }[c.status];
    var tahap = '<div class="langkah">' + ['Reported', 'Open Validation', 'In Progress', 'Close Validation', 'Closed'].map(function (t, i) { return '<div class="' + (i < idx || c.status === 'Closed' ? 'ok' : i === idx ? 'on' : '') + '"><b>' + (i < idx || c.status === 'Closed' ? '✓' : i + 1) + '</b>' + t + '</div>'; }).join('') + '</div>';
    var sumberLink = c.sumber === 'Insiden' ? '#/insiden/' + c.sumber_id : c.sumber === 'Inspeksi' ? '#/inspeksi?id=' + c.sumber_id : c.sumber === 'STOP Card' ? '#/stop' : '';
    var aksi = '';
    if ((c.status === 'Reported' || c.status === 'Open Validation') && iA) aksi = '<section class="kartu p" id="aksiCapa"><h2>Validasi Pembukaan</h2><p class="redup kecil" style="margin:4px 0 14px">Tetapkan tingkat risiko, tunjuk PIC, dan kunci due date.</p><form class="tumpuk" id="fVal"><div class="grid2">' + UI.fld('Tingkat risiko', '<select name="risiko">' + UI.opsi(CC.PILIHAN.risiko, c.risiko || '', 'Pilih…') + '</select>', { nama: 'risiko', wajib: true }) + UI.fld('Due date', '<input type="date" name="due" value="' + esc(c.due || '') + '" min="' + hariIniISO() + '">', { nama: 'due', wajib: true }) + '</div>' + UI.fld('PIC', UI.pilihUser('pic', users, c.pic, 'Ketik nama PIC…'), { nama: 'pic', wajib: true }) + UI.fld('Catatan (opsional)', '<input name="catatan">') +
      '<div class="baris wrap"><button type="button" class="btn pri" id="btnTetap">' + ik('check', 's') + 'Validasi & Tugaskan</button>' + (c.status === 'Reported' ? '<button type="button" class="btn garis" id="btnTinjau">Sedang diverifikasi</button>' : '') + '<button type="button" class="btn garis-mer" id="btnInvalid">Tidak valid</button></div></form></section>';
    else if (c.status === 'In Progress' && (c.pic === me || iE === 'ALL')) aksi = '<section class="kartu p" id="aksiCapa"><h2>Kirim Tindak Lanjut</h2><p class="redup kecil" style="margin:4px 0 14px">Unggah foto <b>After</b> langsung dari lokasi setelah perbaikan selesai.</p>' + (c.n_reject ? '<div class="catatan bahaya" style="margin-bottom:12px">' + ik('circle-alert') + '<span>Ditolak ' + c.n_reject + 'x. Catatan validator: <b>' + esc(c.catatan) + '</b></span></div>' : '') + '<form class="tumpuk" id="fTL">' + UI.fld('Tindakan perbaikan', '<textarea name="tindakan" placeholder="Jelaskan perbaikan yang dilakukan…">' + esc(c.tindakan || '') + '</textarea>', { nama: 'tindakan', wajib: true }) + UI.fld('Foto After', '<div id="fotoAfter"></div>', { nama: 'foto_after', wajib: true }) + '<div><button class="btn pri" id="btnTL">' + ik('send', 's') + 'Kirim untuk validasi penutupan</button></div></form></section>';
    else if (c.status === 'Pending Close Validation' && iA && c.pic !== me) aksi = '<section class="kartu p" id="aksiCapa"><h2>Validasi Penutupan</h2><p class="redup kecil" style="margin:4px 0 14px">Bandingkan foto Before-After dan verifikasi fisik di lapangan.</p><div class="baris wrap"><button class="btn hij" id="btnTutup">' + ik('circle-check', 's') + 'Setujui & Tutup</button><button class="btn garis-mer" id="btnTolak">' + ik('circle-x', 's') + 'Tolak (kembali ke In Progress)</button></div></section>';
    ctx.el.innerHTML = '<div class="hal-h"><div><a class="btn hantu kecil" href="#/capa" style="margin-bottom:8px">' + ik('arrow-left', 's') + 'Semua CAPA</a><div class="baris wrap"><h1>' + esc(c.id) + '</h1>' + UI.bdg(c.status) + UI.bdg(c.risiko) + (c.overdue ? '<span class="bdg mer">Overdue</span>' : '') + '</div><p>' + esc(c.judul) + '</p></div><button class="btn garis" id="btnCetakCapa">' + ik('printer', 's') + 'Cetak</button></div>' +
      '<div class="dua-kolom"><div class="tumpuk"><section class="kartu p">' + tahap + '</section>' +
      '<section class="kartu p"><div class="grid3">' + [['Zona', c.zona_nama], ['Kategori', c.kategori || '-'], ['Sumber', c.sumber + (c.sumber_id ? ' · ' + c.sumber_id : '')], ['Pelapor', c.pelapor_nama], ['PIC', c.pic_nama || '-'], ['Due date', c.due ? F.tgl(c.due) : '-']].map(function (x, i) { return '<div><span class="redup kecil">' + x[0] + '</span><p class="tebal">' + (i === 2 && sumberLink ? '<a href="' + sumberLink + '">' + esc(x[1]) + '</a>' : esc(x[1])) + '</p></div>'; }).join('') + '</div><div style="margin-top:14px"><span class="redup kecil">Deskripsi</span><p style="white-space:pre-line">' + esc(c.deskripsi) + '</p></div>' + (c.tindakan ? '<div style="margin-top:12px"><span class="redup kecil">Tindakan perbaikan</span><p style="white-space:pre-line">' + esc(c.tindakan) + '</p></div>' : '') + '</section>' +
      '<section class="kartu p"><h2 style="margin-bottom:12px">Before / After</h2><div class="ba"><figure><div class="gbr">' + (c.foto_before ? Gbr.tag(c.foto_before, 'besar', 'Before') : ik('image', 'xl')) + '</div><figcaption><b>Before</b><span class="redup">' + F.tgl(c.dibuat) + '</span></figcaption></figure><figure><div class="gbr">' + (c.foto_after ? Gbr.tag(c.foto_after, 'besar', 'After') : '<span class="redup kecil">Menunggu perbaikan</span>') + '</div><figcaption><b>After</b><span class="redup">' + (c.tgl_selesai ? F.tgl(c.tgl_selesai) : '-') + '</span></figcaption></figure></div></section></div>' +
      '<div class="tumpuk">' + aksi + '<section class="kartu p"><h2 style="margin-bottom:14px">Riwayat</h2><div class="timeline">' + c.log.map(function (l) { return '<div class="t"><i></i><div><b>' + esc(l.ke) + '</b> <span class="redup kecil">· ' + esc(l.oleh_nama) + ' · ' + F.tglJam(l.waktu) + '</span>' + (l.catatan ? '<p class="kecil" style="margin-top:2px">' + esc(l.catatan) + '</p>' : '') + '</div></div>'; }).join('') + '</div></section></div></div>';
    ctx.on('click', '.ba img', function () { Gbr.buka(this.getAttribute('data-berkas')); });
    $('#btnCetakCapa', ctx.el).onclick = function () { var imgs = $$('.ba img', ctx.el); Ekspor.cetak('CAPA ' + c.id, '<p><b>' + esc(c.judul) + '</b></p><table><tr><td>Status</td><td>' + esc(c.status) + '</td><td>Risiko</td><td>' + esc(c.risiko) + '</td></tr><tr><td>Zona</td><td>' + esc(c.zona_nama) + '</td><td>PIC</td><td>' + esc(c.pic_nama) + '</td></tr><tr><td>Due</td><td>' + esc(c.due) + '</td><td>Closed</td><td>' + esc(c.tgl_close || '-') + '</td></tr></table><p>' + esc(c.deskripsi) + '</p><p><b>Tindakan:</b> ' + esc(c.tindakan || '-') + '</p><table><tr><th>Before</th><th>After</th></tr><tr><td>' + (imgs[0] && imgs[0].src ? '<img src="' + imgs[0].src + '">' : '-') + '</td><td>' + (imgs[1] && imgs[1].src ? '<img src="' + imgs[1].src + '">' : '-') + '</td></tr></table><h3>Riwayat</h3><table>' + c.log.map(function (l) { return '<tr><td>' + esc(l.waktu) + '</td><td>' + esc(l.ke) + '</td><td>' + esc(l.oleh_nama) + '</td><td>' + esc(l.catatan) + '</td></tr>'; }).join('') + '</table>'); };
    var fv = $('#fVal', ctx.el);
    if (fv) {
      UI.ikatPilihUser(fv, users);
      $('[name=risiko]', fv).onchange = function () { if (this.value) $('[name=due]', fv).value = dueDefault(this.value); };
      $('#btnTetap', ctx.el).onclick = function () { UI.proses(this, function () { return T('capa.validasiBuka', Object.assign({ id: c.id, tahap: 'tetapkan' }, UI.ambilForm(fv))).then(function () { Toast.ok('CAPA divalidasi & ditugaskan.'); Router.muatUlang(); }); }, fv); };
      var bt = $('#btnTinjau', ctx.el); if (bt) bt.onclick = function () { UI.proses(bt, function () { return T('capa.validasiBuka', { id: c.id, tahap: 'tinjau' }).then(function () { Router.muatUlang(); }); }); };
      $('#btnInvalid', ctx.el).onclick = function () { Modal.konfirmasi('Tandai tidak valid?', 'Laporan akan ditutup sebagai <b>Invalid</b> dan tidak dihitung sebagai temuan.', { alasan: 'Alasan', tombol: 'Tandai Invalid', bahaya: true }).then(function (a) { if (a) T('capa.validasiBuka', { id: c.id, tahap: 'invalid', catatan: a }).then(function () { Toast.ok('Ditandai Invalid.'); Router.muatUlang(); }, function (e) { Toast.gagal(e.message); }); }); };
    }
    var ft = $('#fTL', ctx.el);
    if (ft) { var fa = Foto.widget($('#fotoAfter', ctx.el), { folder: 'capa', maks: 1, label: 'Ambil Foto After' });
      ft.onsubmit = function (e) { e.preventDefault(); UI.proses($('#btnTL', ctx.el), function () { if (!fa.jumlah()) throw new ApiError('VALIDATION', 'Foto After wajib.', { foto_after: 'Ambil foto After.' }); return fa.ids().then(function (ids) { return T('capa.tindakLanjut', { id: c.id, tindakan: UI.ambilForm(ft).tindakan, foto_after: ids[0] }); }).then(function () { Toast.ok('Bukti perbaikan terkirim. Menunggu validasi HSE.'); Router.muatUlang(); }); }, ft); }; }
    var bTt = $('#btnTutup', ctx.el); if (bTt) bTt.onclick = function () { UI.proses(bTt, function () { return T('capa.validasiTutup', { id: c.id, setuju: true }).then(function () { Toast.ok(c.id + ' Closed.'); Router.muatUlang(); }); }); };
    var bTo = $('#btnTolak', ctx.el); if (bTo) bTo.onclick = function () { Modal.konfirmasi('Tolak penutupan?', 'CAPA kembali ke <b>In Progress</b> dan PIC menerima notifikasi.', { alasan: 'Alasan penolakan', tombol: 'Tolak', bahaya: true }).then(function (a) { if (a) T('capa.validasiTutup', { id: c.id, setuju: false, catatan: a }).then(function () { Toast.ok('Penutupan ditolak.'); Router.muatUlang(); }, function (e) { Toast.gagal(e.message); }); }); };
  });
}

/* ================================ E-PTW & JSA ================================ */
var WARNA_PTW = { 'Hot Work': 'ora', 'Working at Height': 'bir', 'Confined Space': 'ung', 'Lifting': 'kun', 'Umum': 'abu' };
function ptwKelola() { return Sesi.izin('ptw', 'c') || Sesi.izin('ptw', 'a'); }
Router.daftar('ptw', { judul: function (r) { return r.p[0] === 'baru' ? 'PTW Baru' : r.p[0] || 'Permit to Work & JSA'; }, menu: 'ptw', modul: 'ptw',
  muat: function () { return ptwKelola() ? [['ptw.list', {}]] : [['ptw.area', {}]]; },
  tanpaSegarDiam: false,
  render: function (ctx) {
    if (ctx.p[0] === 'baru') return wizardPtw(ctx);
    if (ctx.p[0]) return detailPtw(ctx, ctx.p[0]);
    if (!ptwKelola()) return areaPtw(ctx);
    var st = ctx.st; st.tab = ctx.q.tab || st.tab || 'ptw'; st.jenis = st.jenis || ''; st.status = st.status || '';
    var kepala = '<div class="hal-h"><div><h1>E-PTW & JSA</h1><p>Kelola izin kerja aktif, keterkaitan JSA, dan kelayakan sertifikat pekerja secara real-time.</p></div><div class="baris">' + (Sesi.izin('ptw', 'c') ? (st.tab === 'jsa' ? '<button class="btn pri" id="btnJsaBaru">' + ik('plus', 's') + 'JSA Baru</button>' : '<a class="btn pri" href="#/ptw/baru">' + ik('plus', 's') + 'PTW Baru</a>') : '') + '</div></div>' +
      '<div class="tab"><button data-tab="ptw" class="' + (st.tab === 'ptw' ? 'on' : '') + '">' + ik('file-check', 's') + 'Permit to Work</button><button data-tab="jsa" class="' + (st.tab === 'jsa' ? 'on' : '') + '">' + ik('list-checks', 's') + 'Job Safety Analysis</button></div>';
    ctx.on('click', '[data-tab]', function () { st.tab = this.getAttribute('data-tab'); Router.muatUlang(); });
    if (st.tab === 'jsa') return Q('jsa.list', {}).then(function (rows) { if (ctx.basi()) return; ctx.el.innerHTML = kepala + '<div class="kartu" id="tblJsa"></div>'; tabelJsa(ctx, rows); });
    return Q('ptw.list', {}).then(function (rows) {
      if (ctx.basi()) return;
      var saring = function () { return rows.filter(function (r) { return (!st.jenis || r.jenis === st.jenis) && (!st.status || r.status_tampil === st.status); }); };
      ctx.el.innerHTML = kepala + '<div class="kartu ps baris wrap antara" style="margin-bottom:18px"><div class="baris wrap" id="chipJenis">' + [''].concat(CC.PILIHAN.jenis_ptw).map(function (j) { return '<button class="chip ' + (st.jenis === j ? 'on' : '') + '" data-j="' + esc(j) + '">' + (j || 'Semua') + '</button>'; }).join('') + '</div><label class="baris kecil">Status: <select class="inp" id="selSt" style="width:auto;height:38px">' + UI.opsi(['Diajukan', 'Disetujui', 'Aktif', 'Ditangguhkan', 'Ditolak', 'Ditutup', 'Kedaluwarsa'], st.status, 'Semua status') + '</select></label></div>' +
        '<div class="dua-kolom"><section class="kartu"><div class="kartu-h" style="padding:18px 20px 0"><h2>PTW Aktif & Terbaru</h2><span class="redup kecil" id="nPtw"></span></div><div id="tblPtw"></div></section><section class="kartu p" id="pratinjauPtw"></section></div>';
      var gambar = function () { var d = saring(); $('#nPtw', ctx.el).textContent = d.length + ' izin'; UI.tabel($('#tblPtw', ctx.el), { tanpaAlat: true, baris: d, perHal: 8,
        kolom: [{ k: 'id', label: 'ID & Lingkup', render: function (r) { return '<b class="id" style="font-size:15px">' + r.id + '</b><br><span class="redup kecil">' + esc(r.jenis) + ' — ' + esc(r.deskripsi).slice(0, 40) + '</span>'; } },
          { k: 'zona_nama', label: 'Lokasi & Waktu', render: function (r) { return esc(r.zona_nama.split('—')[0]) + '<br><span class="redup kecil">' + F.jam(r.mulai) + '–' + F.jam(r.berakhir) + ' · ' + r.n_pekerja + ' pekerja</span>'; } },
          { k: 'status_tampil', label: 'Status', render: function (r) { return UI.bdg(r.status_tampil); } }, { k: '', label: 'QR', urut: false, render: function (r) { return r.kode_verif ? ik('qr-code') : ''; } }],
        klik: function (r, tr) { $$('#tblPtw tr', ctx.el).forEach(function (x) { x.classList.remove('pilih'); }); tr.classList.add('pilih'); pratinjau(r.id); } });
        if (d[0]) { pratinjau(st.pilih && d.some(function (x) { return x.id === st.pilih; }) ? st.pilih : d[0].id); } else $('#pratinjauPtw', ctx.el).innerHTML = UI.kosong('file-check', 'Belum ada PTW', 'Ajukan PTW baru untuk pekerjaan berisiko tinggi.');
      };
      var pratinjau = function (id) { st.pilih = id; var w = $('#pratinjauPtw', ctx.el); Q('ptw.detail', { id: id }).then(function (x) { if (ctx.basi() || st.pilih !== id) return;
        var tahap = ['Diajukan', 'Disetujui', 'Aktif', 'Ditutup'], idx = { Diajukan: 0, Disetujui: 1, Aktif: 2, Ditangguhkan: 2, Ditutup: 3, Kedaluwarsa: 3, Ditolak: 0 }[x.status_tampil];
        w.innerHTML = '<div class="baris antara atas"><div><span class="kecil" style="color:var(--pri);font-weight:600;letter-spacing:.04em">RINGKASAN IZIN</span><h2>' + x.id + ' · ' + esc(x.jenis) + '</h2></div>' + UI.bdg(x.status_tampil) + '</div>' +
          '<div class="langkah" style="margin:18px 0">' + tahap.map(function (t, i) { return '<div class="' + (i < idx ? 'ok' : i === idx ? 'on' : '') + '"><b>' + (i < idx ? '✓' : i + 1) + '</b>' + t + '</div>'; }).join('') + '</div>' +
          '<div class="baris antara" style="margin-bottom:10px"><h3>Kelayakan Sertifikat Pekerja</h3><span class="redup kecil">Diverifikasi otomatis</span></div><div class="daftar">' + x.pekerja.map(function (w) { return '<div class="item" style="padding:10px 12px"><span class="isi-penuh"><b>' + esc(w.nama) + '</b><br><span class="redup kecil">' + esc(w.peran + ' · ' + w.nik) + '</span></span><span class="bdg hij">' + ik('circle-check', 's') + 'Layak</span></div>'; }).join('') + '</div>' +
          '<div class="baris" style="margin-top:16px;justify-content:flex-end"><a class="btn pri" href="#/ptw/' + x.id + '">Buka detail ' + ik('arrow-right', 's') + '</a></div>'; }); };
      gambar();
      ctx.on('click', '#chipJenis .chip', function () { st.jenis = this.getAttribute('data-j'); $$('#chipJenis .chip', ctx.el).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-j') === st.jenis); }); gambar(); });
      $('#selSt', ctx.el).onchange = function () { st.status = this.value; gambar(); };
    });
  } });
function areaPtw(ctx) {
  return Q('ptw.area', {}, { ttl: 15000 }).then(function (rows) {
    if (ctx.basi()) return;
    ctx.el.innerHTML = '<div class="tumpuk" style="max-width:720px;margin:0 auto"><div><h1>Status PTW Area</h1><p class="redup">Izin kerja yang berlaku di zona Anda hari ini.</p></div>' +
      (rows.length ? rows.map(function (x) { return '<a class="kartu p" href="#/ptw/' + x.id + '" style="display:grid;gap:10px;color:var(--teks);border-left:5px solid ' + (x.status_tampil === 'Aktif' ? 'var(--hij-2)' : x.status_tampil === 'Ditangguhkan' ? 'var(--ora-2)' : 'var(--pri)') + '"><div class="baris antara"><span class="bdg ' + (WARNA_PTW[x.jenis] || 'abu') + '">' + esc(x.jenis) + '</span>' + UI.bdg(x.status_tampil) + '</div><h3>' + x.id + ' — ' + esc(x.deskripsi) + '</h3><div class="baris wrap kecil redup"><span>' + ik('map-pin', 's') + esc(x.zona_nama) + '</span><span>' + ik('clock', 's') + F.jam(x.mulai) + '–' + F.jam(x.berakhir) + '</span></div>' + (x.peran_saya ? '<div class="catatan ok">' + ik('user-check') + '<span>Anda terdaftar sebagai <b>' + esc(x.peran_saya) + '</b></span></div>' : '') + '</a>'; }).join('')
        : '<div class="kartu p">' + UI.kosong('file-check', 'Tidak ada PTW aktif', 'Belum ada izin kerja berisiko tinggi yang aktif di zona Anda.') + '</div>') + '</div>';
  });
}
function tabelJsa(ctx, rows) {
  UI.tabel($('#tblJsa', ctx.el), { st: ctx.st.jsa = ctx.st.jsa || {}, baris: rows, cari: ['id', 'judul'], ekspor: 'JSA',
    kolom: [{ k: 'id', label: 'JSA', render: function (r) { return '<b class="id">' + r.id + '</b><br><span class="redup kecil">Rev. ' + r.revisi + ' · ' + F.tgl(r.diubah) + '</span>'; } }, { k: 'judul', label: 'Pekerjaan', render: function (r) { return '<b>' + esc(r.judul) + '</b><br><span class="redup kecil">' + r.langkah.length + ' langkah · ' + esc(r.oleh_nama) + '</span>'; } }, { k: 'zona_nama', label: 'Zona' }, { k: 'status', label: 'Status', render: function (r) { return UI.bdg(r.status); } }],
    klik: function (r) { formJsa(r); } });
  var b = $('#btnJsaBaru', ctx.el); if (b) b.onclick = function () { formJsa(null); };
}
function formJsa(j) {
  Q('hira.list', {}).catch(function () { return []; }).then(function (hira) {
    var langkah = j ? j.langkah.slice() : [{ langkah: '', bahaya: '', l: 2, s: 3, kontrol: '', pic: '' }], bisaUbah = !j || Sesi.izin('ptw', 'a') || j.oleh === Sesi.me.id;
    var m = Modal.buka({ judul: j ? j.id + ' — ' + j.judul : 'JSA baru', kelas: 'lebar', isi: '<form class="tumpuk" id="fJsa"><div class="grid2">' + UI.fld('Judul pekerjaan', '<input name="judul" value="' + esc(j ? j.judul : '') + '">', { nama: 'judul', wajib: true }) + UI.fld('Zona', '<select name="zona">' + UI.zonaOpsi(j ? j.zona : '', 'Pilih zona…', 'ptw') + '</select>', { nama: 'zona', wajib: true }) + '</div>' +
      '<div class="baris antara"><h3>Langkah kerja, bahaya & pengendalian</h3>' + (hira.length ? '<select class="inp" id="tarikHira" style="width:auto;height:36px"><option value="">+ Tarik dari HIRA…</option>' + hira.map(function (h) { return '<option value="' + h.id + '">' + esc(h.id + ' · ' + h.aktivitas) + '</option>'; }).join('') + '</select>' : '') + '</div><div id="daftarLangkah" class="tumpuk r"></div><div><button type="button" class="btn garis kecil" id="tambahLk">' + ik('plus', 's') + 'Tambah langkah</button></div></form>',
      kaki: (j && j.status === 'Draft' && Sesi.izin('ptw', 'a') ? '<button class="btn hij" id="btnSetujuiJsa">' + ik('badge-check', 's') + 'Setujui JSA</button>' : '') + '<button class="btn garis" data-tutup>Tutup</button>' + (bisaUbah ? '<button class="btn pri" id="btnSimpanJsa">Simpan' + (j && j.status === 'Disetujui' ? ' revisi' : '') + '</button>' : '') });
    var w = $('#daftarLangkah', m.el);
    var gambar = function () { w.innerHTML = langkah.map(function (l, i) { var sk = (+l.l || 1) * (+l.s || 1), lv = sk >= 15 ? 'Extreme' : sk >= 10 ? 'High' : sk >= 5 ? 'Medium' : 'Low';
      return '<div class="kartu ps" data-i="' + i + '"><div class="baris antara" style="margin-bottom:8px"><b>Langkah ' + (i + 1) + '</b><span class="baris"><span class="bdg ' + warnaRisiko(lv) + '">' + sk + ' · ' + lv + '</span><button type="button" class="btn hantu kecil ikon" data-hapus="' + i + '" aria-label="Hapus">' + ik('trash-2', 's') + '</button></span></div><div class="grid2"><input class="inp" data-k="langkah" placeholder="Langkah kerja" value="' + esc(l.langkah) + '"><input class="inp" data-k="bahaya" placeholder="Bahaya" value="' + esc(l.bahaya) + '"></div><div class="grid3" style="margin-top:8px"><select class="inp" data-k="l">' + UI.opsi([1, 2, 3, 4, 5].map(function (n) { return { v: n, l: 'L ' + n }; }), l.l) + '</select><select class="inp" data-k="s">' + UI.opsi([1, 2, 3, 4, 5].map(function (n) { return { v: n, l: 'S ' + n }; }), l.s) + '</select><input class="inp" data-k="pic" placeholder="PIC" value="' + esc(l.pic || '') + '"></div><input class="inp" style="margin-top:8px" data-k="kontrol" placeholder="Pengendalian" value="' + esc(l.kontrol) + '"></div>'; }).join(''); };
    gambar();
    w.addEventListener('input', function (e) { var k = e.target.getAttribute('data-k'), box = e.target.closest('[data-i]'); if (k && box) { langkah[+box.getAttribute('data-i')][k] = e.target.value; if (k === 'l' || k === 's') gambar(); } });
    w.addEventListener('change', function (e) { var k = e.target.getAttribute('data-k'); if (k === 'l' || k === 's') { langkah[+e.target.closest('[data-i]').getAttribute('data-i')][k] = e.target.value; gambar(); } });
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-hapus]'); if (b) { langkah.splice(+b.getAttribute('data-hapus'), 1); if (!langkah.length) langkah.push({ langkah: '', bahaya: '', l: 2, s: 3, kontrol: '' }); gambar(); } });
    $('#tambahLk', m.el).onclick = function () { langkah.push({ langkah: '', bahaya: '', l: 2, s: 3, kontrol: '', pic: '' }); gambar(); };
    var th = $('#tarikHira', m.el); if (th) th.onchange = function () { var h = hira.filter(function (x) { return x.id === th.value; })[0]; if (h) { var k = h.kontrol || {}; langkah.push({ langkah: h.aktivitas, bahaya: h.bahaya, l: h.l, s: h.s, kontrol: Object.keys(k).map(function (x) { return x + ': ' + k[x]; }).join('; '), pic: '', hira: h.id }); gambar(); } th.value = ''; };
    var bs = $('#btnSimpanJsa', m.el); if (bs) bs.onclick = function () { var f = $('#fJsa', m.el), v = UI.ambilForm(f); UI.proses(bs, function () { return T('jsa.simpan', { id: j ? j.id : '', judul: v.judul, zona: v.zona, langkah: langkah, hira: langkah.map(function (l) { return l.hira; }).filter(Boolean) }).then(function (r) { m.tutup(); Toast.ok(r.id + ' disimpan sebagai Draft — perlu persetujuan HSE.'); Router.muatUlang(); }); }, f); };
    var ba = $('#btnSetujuiJsa', m.el); if (ba) ba.onclick = function () { UI.proses(ba, function () { return T('jsa.setujui', { id: j.id }).then(function () { m.tutup(); Toast.ok('JSA disetujui.'); Router.muatUlang(); }); }); };
  });
}
function wizardPtw(ctx) {
  if (!Sesi.izin('ptw', 'c')) { ctx.el.innerHTML = '<div class="kartu p">' + UI.kosong('lock', 'Tidak ada akses', 'Peran Anda tidak dapat mengajukan PTW.') + '</div>'; return; }
  var st = ctx.st.wiz = ctx.st.wiz || { langkah: 0, d: { jenis: 'Hot Work', zona: (Sesi.me.zona || [])[0] || '', prasyarat: {}, gas: {}, pekerja: [] } };
  return Promise.all([Q('jsa.list', { disetujui: true }), Q('ref.users', {})]).then(function (h) {
    if (ctx.basi()) return;
    var jsa = h[0], users = h[1], d = st.d, wajibGas = (Sesi.boot.setting.gas_test_wajib || '').split(',').map(function (x) { return x.trim(); });
    var LANGKAH = ['Detail Pekerjaan', 'Tautkan JSA', 'Pekerja', 'Prasyarat & Gas Test', 'Tanda Tangan & Ajukan'];
    var ttd = null, cek = {};
    var gambar = function () {
      var L = st.langkah, isi = '';
      if (L === 0) isi = '<div class="fld" data-f="jenis"><label>Jenis izin</label><div class="chip-pilih">' + CC.PILIHAN.jenis_ptw.map(function (j) { return '<button type="button" class="chip ' + (d.jenis === j ? 'on' : '') + '" data-jenis="' + j + '">' + j + '</button>'; }).join('') + '</div></div>' +
        '<div class="grid2">' + UI.fld('Zona kerja', '<select name="zona">' + UI.zonaOpsi(d.zona, 'Pilih zona…', 'ptw') + '</select>', { nama: 'zona', wajib: true }) + UI.fld('Supervisor', UI.pilihUser('supervisor', users.filter(function (u) { return u.role !== 'PEKERJA' && u.role !== 'VIEWER'; }), d.supervisor), { nama: 'supervisor' }) + '</div>' +
        UI.fld('Deskripsi pekerjaan', '<textarea name="deskripsi" placeholder="mis. Pengelasan pipa 6&quot; di Tank 3">' + esc(d.deskripsi || '') + '</textarea>', { nama: 'deskripsi', wajib: true }) +
        '<div class="grid2">' + UI.fld('Mulai', '<input type="datetime-local" name="mulai" value="' + esc(d.mulai || F.isoJam(new Date(Date.now() + 3600e3)).replace(' ', 'T')) + '">', { nama: 'mulai', wajib: true }) + UI.fld('Berakhir', '<input type="datetime-local" name="berakhir" value="' + esc(d.berakhir || F.isoJam(new Date(Date.now() + 9 * 3600e3)).replace(' ', 'T')) + '">', { nama: 'berakhir', wajib: true, bantu: 'Maksimal 24 jam (satu hari kerja).' }) + '</div>';
      else if (L === 1) { var opsi = jsa.filter(function (j) { return !d.zona || j.zona === d.zona; }); isi = (opsi.length ? '<div class="daftar">' + opsi.map(function (j) { return '<label class="item klik" style="' + (d.jsa === j.id ? 'border-color:var(--pri);background:var(--pri-s)' : '') + '"><input type="radio" name="jsa" value="' + j.id + '"' + (d.jsa === j.id ? ' checked' : '') + ' style="accent-color:var(--pri);width:18px;height:18px"><span class="isi-penuh"><b>' + j.id + ' — ' + esc(j.judul) + '</b><br><span class="redup kecil">' + j.langkah.length + ' langkah · Rev. ' + j.revisi + ' · ' + esc(j.zona_nama) + '</span></span><span class="bdg hij">Disetujui</span></label>'; }).join('') + '</div>' : UI.kosong('list-checks', 'Belum ada JSA disetujui untuk zona ini', 'Buat JSA di tab Job Safety Analysis lalu minta persetujuan HSE.', '<a class="btn garis" href="#/ptw?tab=jsa">Buka JSA</a>')); }
      else if (L === 2) isi = '<div class="catatan info">' + ik('info') + '<span>Kelayakan dicek otomatis: <b>MCU berlaku</b> + sertifikat sesuai peran, berlaku sampai PTW berakhir. Pekerja dengan SIO/MCU mati tidak dapat ditambahkan.</span></div>' +
        '<div class="grid2" style="align-items:end">' + UI.fld('Tambah pekerja', UI.pilihUser('pk_user', users.filter(function (u) { return u.role === 'PEKERJA' || u.role === 'AREA'; }))) + '<div class="baris">' + '<select class="inp" id="pkPeran">' + UI.opsi(Object.keys(CC.PERAN_PTW)) + '</select><button type="button" class="btn pri" id="pkTambah">' + ik('user-plus', 's') + 'Tambah</button></div></div><div class="daftar" id="daftarPk"></div>';
      else if (L === 3) isi = '<h3>Prasyarat keselamatan — ' + esc(d.jenis) + '</h3><div class="tumpuk r" data-f="prasyarat">' + (CC.PRASYARAT_PTW[d.jenis] || []).map(function (p) { return '<label class="cek ' + (d.prasyarat[p] ? 'on' : '') + '"><input type="checkbox" data-pr="' + esc(p) + '"' + (d.prasyarat[p] ? ' checked' : '') + '><span>' + esc(p) + '</span></label>'; }).join('') + '</div>' +
        (wajibGas.indexOf(d.jenis) > -1 ? '<h3 style="margin-top:8px">Hasil gas test <span class="bdg mer">Wajib</span></h3><div class="grid4">' + [['o2', 'O₂ (%)', '19,5–23,5'], ['lel', 'LEL (%)', '< 10'], ['h2s', 'H₂S (ppm)', '≤ 1'], ['co', 'CO (ppm)', '≤ 25']].map(function (g) { return UI.fld(g[1], '<input type="number" step="0.1" data-gas="' + g[0] + '" value="' + esc(d.gas[g[0]] === undefined ? '' : d.gas[g[0]]) + '">', { nama: g[0], bantu: 'Aman: ' + g[2] }); }).join('') + '</div><div class="grid2">' + UI.fld('Jam pengujian', '<input type="time" data-gas="waktu" value="' + esc(d.gas.waktu || F.isoJam().slice(11)) + '">') + UI.fld('Penguji', '<input data-gas="penguji" value="' + esc(d.gas.penguji || '') + '">') + '</div>' : '');
      else isi = '<div class="kartu ps tumpuk r"><b>' + esc(d.jenis) + ' — ' + esc(UI.namaZona(d.zona)) + '</b><span class="redup kecil">' + esc(d.deskripsi || '') + '</span><span class="kecil">' + F.tglJam((d.mulai || '').replace('T', ' ')) + ' — ' + F.tglJam((d.berakhir || '').replace('T', ' ')) + ' · JSA ' + esc(d.jsa || '-') + ' · ' + d.pekerja.length + ' pekerja</span></div>' + UI.fld('Tanda tangan pemohon', '<div id="ttdPemohon"></div>', { nama: 'ttd_pemohon' }) + '<p class="redup kecil">Dengan menandatangani, saya menyatakan JSA telah dibahas dengan seluruh pekerja dan prasyarat telah dipenuhi.</p>';
      ctx.el.innerHTML = '<div class="tumpuk" style="max-width:820px;margin:0 auto"><div class="baris antara"><a class="btn hantu" href="#/ptw">' + ik('arrow-left', 's') + 'Batal</a><span class="redup kecil">Langkah ' + (L + 1) + ' dari 5</span></div><div class="kartu p"><span class="kecil" style="color:var(--pri);font-weight:600;letter-spacing:.04em">PERMIT TO WORK BARU</span><h2 style="margin:4px 0 18px">' + LANGKAH[L] + '</h2>' +
        '<div class="langkah" style="margin-bottom:22px">' + LANGKAH.map(function (t, i) { return '<div class="' + (i < L ? 'ok' : i === L ? 'on' : '') + '"><b>' + (i < L ? '✓' : i + 1) + '</b>' + t + '</div>'; }).join('') + '</div><form class="tumpuk" id="fWiz">' + isi + '</form>' +
        '<div class="baris antara" style="margin-top:22px;border-top:1px solid var(--garis);padding-top:16px"><button class="btn garis" id="wzPrev"' + (L ? '' : ' disabled') + '>Sebelumnya</button><button class="btn pri" id="wzNext">' + (L === 4 ? ik('send', 's') + 'Ajukan PTW' : 'Lanjut: ' + LANGKAH[L + 1]) + '</button></div></div></div>';
      var f = $('#fWiz', ctx.el); UI.ikatPilihUser(f, users);
      if (L === 2) gambarPk();
      if (L === 4) ttd = TTD.widget($('#ttdPemohon', ctx.el));
    };
    var gambarPk = function () {
      var w = $('#daftarPk', ctx.el); if (!w) return;
      if (!d.pekerja.length) { w.innerHTML = '<p class="redup kecil">Belum ada pekerja.</p>'; return; }
      w.innerHTML = d.pekerja.map(function (p, i) { var c = cek[p.user + '|' + p.peran]; return '<div class="item" style="' + (c && !c.layak ? 'border-color:var(--mer-b);background:#FFF5F4' : '') + '"><span class="isi-penuh"><b>' + esc(p.nama) + '</b><br><span class="kecil ' + (c && !c.layak ? 'turun' : 'redup') + '">' + esc(p.peran) + (c ? ' · ' + (c.layak ? 'MCU & sertifikat berlaku' : c.alasan) : ' · memeriksa…') + '</span></span>' + (c ? (c.layak ? '<span class="bdg hij">' + ik('circle-check', 's') + 'Layak</span>' : '<span class="bdg mer">' + ik('ban', 's') + 'Diblokir</span>') : '<span class="putar" style="width:16px;height:16px;border:2px solid var(--pri);border-right-color:transparent;border-radius:50%;animation:putar .7s linear infinite"></span>') + '<button type="button" class="btn hantu kecil ikon" data-hps="' + i + '" aria-label="Hapus">' + ik('x', 's') + '</button></div>'; }).join('');
      var belum = d.pekerja.filter(function (p) { return !cek[p.user + '|' + p.peran]; });
      if (belum.length) T('ptw.cekPekerja', { pekerja: belum.map(function (p) { return { user: p.user, peran: p.peran }; }), berakhir: (d.berakhir || '').replace('T', ' ') }, { diam: true }).then(function (r) { r.forEach(function (x) { cek[x.user + '|' + x.peran] = x; }); gambarPk(); });
    };
    var simpan = function () {
      var f = $('#fWiz', ctx.el), v = UI.ambilForm(f), L = st.langkah, er = {};
      if (L === 0) { Object.assign(d, { zona: v.zona, supervisor: v.supervisor, deskripsi: v.deskripsi, mulai: v.mulai, berakhir: v.berakhir }); if (!d.zona) er.zona = 'Pilih zona.'; if (!d.deskripsi) er.deskripsi = 'Isi deskripsi.'; if (!d.mulai || !d.berakhir || d.berakhir <= d.mulai) er.berakhir = 'Waktu berakhir harus setelah mulai.'; else if (F.parse(d.berakhir.replace('T', ' ')) - F.parse(d.mulai.replace('T', ' ')) > 24 * 3600e3) er.berakhir = 'Maksimal 24 jam.'; }
      if (L === 1) { d.jsa = v.jsa; if (!d.jsa) { Toast.peringatan('Pilih JSA yang sudah disetujui.'); return false; } }
      if (L === 2) { if (!d.pekerja.length) { Toast.peringatan('Tambahkan minimal satu pekerja.'); return false; } if (d.pekerja.some(function (p) { var c = cek[p.user + '|' + p.peran]; return !c || !c.layak; })) { Toast.peringatan('Hapus/ganti pekerja yang diblokir atau tunggu pemeriksaan selesai.'); return false; } }
      if (L === 3) { $$('[data-pr]', f).forEach(function (c) { d.prasyarat[c.getAttribute('data-pr')] = c.checked; }); $$('[data-gas]', f).forEach(function (g) { d.gas[g.getAttribute('data-gas')] = g.value; }); if ((CC.PRASYARAT_PTW[d.jenis] || []).some(function (p) { return !d.prasyarat[p]; })) er.prasyarat = 'Semua prasyarat wajib dicentang.';
        if (wajibGas.indexOf(d.jenis) > -1) { var g = d.gas; if (!(+g.o2 >= 19.5 && +g.o2 <= 23.5)) er.o2 = 'Tidak aman'; if (g.lel === '' || +g.lel >= 10) er.lel = 'Tidak aman'; if (g.h2s === '' || +g.h2s > 1) er.h2s = 'Tidak aman'; if (g.co === '' || +g.co > 25) er.co = 'Tidak aman'; } }
      if (Object.keys(er).length) { UI.galatForm(f, { fields: er }); Toast.peringatan('Periksa isian yang ditandai.'); return false; }
      return true;
    };
    ctx.on('click', '[data-jenis]', function () { d.jenis = this.getAttribute('data-jenis'); d.prasyarat = {}; $$('[data-jenis]', ctx.el).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-jenis') === d.jenis); }); });
    ctx.on('change', '[data-pr]', function () { this.closest('.cek').classList.toggle('on', this.checked); });
    ctx.on('click', '#pkTambah', function () { var f = $('#fWiz', ctx.el), uid = $('[name=pk_user]', f).value, peran = $('#pkPeran', ctx.el).value; if (!uid) { Toast.peringatan('Pilih pekerja dari daftar.'); return; } if (d.pekerja.some(function (p) { return p.user === uid; })) { Toast.info('Pekerja sudah ada.'); return; } var u = users.filter(function (x) { return x.id === uid; })[0]; d.pekerja.push({ user: uid, peran: peran, nama: u.nama }); $('[data-pu]', f).value = ''; $('[name=pk_user]', f).value = ''; gambarPk(); });
    ctx.on('click', '[data-hps]', function () { d.pekerja.splice(+this.getAttribute('data-hps'), 1); gambarPk(); });
    ctx.on('click', '#wzPrev', function () { simpan(); st.langkah = Math.max(0, st.langkah - 1); gambar(); });
    ctx.on('click', '#wzNext', function () {
      if (!simpan()) return;
      if (st.langkah < 4) { st.langkah++; gambar(); window.scrollTo(0, 0); return; }
      UI.proses(this, function () {
        if (ttd.kosong()) throw new ApiError('VALIDATION', 'Tanda tangan pemohon wajib.', { ttd_pemohon: 'Tanda tangan di kotak.' });
        return ttd.unggah('ptw').then(function (idTtd) { return T('ptw.ajukan', { jenis: d.jenis, jsa: d.jsa, zona: d.zona, deskripsi: d.deskripsi, supervisor: d.supervisor, mulai: d.mulai.replace('T', ' '), berakhir: d.berakhir.replace('T', ' '), prasyarat: d.prasyarat, gas: wajibGas.indexOf(d.jenis) > -1 ? d.gas : null, pekerja: d.pekerja.map(function (p) { return { user: p.user, peran: p.peran }; }), ttd_pemohon: idTtd }); })
          .then(function (r) { delete ctx.st.wiz; Toast.ok(r.id + ' diajukan. HSE telah diberi notifikasi.'); location.hash = '#/ptw/' + r.id; });
      }, $('#fWiz', ctx.el));
    });
    gambar();
  });
}
function detailPtw(ctx, id) {
  return Q('ptw.detail', { id: id }).then(function (x) {
    if (ctx.basi()) return;
    var iA = Sesi.izin('ptw', 'a'), me = Sesi.me.id, st = x.status_tampil, verif = x.url_verif || x.kode_verif;
    var aksi = [];
    if (x.status === 'Diajukan' && iA && (x.pemohon !== me || Sesi.me.role === 'SUPERADMIN')) aksi.push('<button class="btn hij" id="btnSetuju">' + ik('badge-check', 's') + 'Setujui</button><button class="btn garis-mer" id="btnTolakPtw">Tolak</button>');
    if ((st === 'Aktif' || st === 'Disetujui') && iA) aksi.push('<button class="btn garis" id="btnTangguh">' + ik('hourglass', 's') + 'Tangguhkan</button>');
    if (x.status === 'Ditangguhkan' && iA) aksi.push('<button class="btn pri" id="btnLanjut">Aktifkan kembali</button>');
    if (['Aktif', 'Disetujui', 'Ditangguhkan'].indexOf(st) > -1 && (x.pemohon === me || x.supervisor === me || iA)) aksi.push('<button class="btn garis" id="btnTutupPtw">' + ik('lock', 's') + 'Tutup PTW</button>');
    ctx.el.innerHTML = '<div class="hal-h"><div><a class="btn hantu kecil" href="#/ptw" style="margin-bottom:8px">' + ik('arrow-left', 's') + 'Semua PTW</a><div class="baris wrap"><h1>' + x.id + '</h1><span class="bdg ' + (WARNA_PTW[x.jenis] || 'abu') + '">' + esc(x.jenis) + '</span>' + UI.bdg(st) + '</div><p>' + esc(x.deskripsi) + '</p></div><div class="baris wrap">' + aksi.join('') + '<button class="btn garis" id="btnCetakPtw">' + ik('printer', 's') + 'Cetak</button>' + (!DEMO && x.kode_verif ? '<button class="btn pri" id="btnPdfPtw">' + ik('download', 's') + 'PDF resmi</button>' : '') + '</div></div>' +
      '<div class="dua-kolom"><div class="tumpuk"><section class="kartu p"><div class="grid3">' + [['Zona', x.zona_nama], ['Mulai', F.tglJam(x.mulai)], ['Berakhir', F.tglJam(x.berakhir)], ['Pemohon', x.pemohon_nama], ['Supervisor', x.supervisor_nama || '-'], ['Disetujui', x.approver_nama ? x.approver_nama + ' · ' + F.tglJam(x.tgl_approve) : '-']].map(function (k) { return '<div><span class="redup kecil">' + k[0] + '</span><p class="tebal">' + esc(k[1]) + '</p></div>'; }).join('') + '</div>' + (x.catatan ? '<div class="catatan ' + (x.status === 'Ditolak' || x.status === 'Ditangguhkan' ? 'bahaya' : 'info') + '" style="margin-top:14px">' + ik('info') + '<span>' + esc(x.catatan) + '</span></div>' : '') + '</section>' +
      '<section class="kartu p"><h2 style="margin-bottom:12px">Pekerja yang diizinkan</h2><div class="daftar">' + x.pekerja.map(function (w) { return '<div class="item">' + UI.avatar(w.nama, 's') + '<span class="isi-penuh"><b>' + esc(w.nama) + '</b><br><span class="redup kecil">' + esc(w.nik + ' · ' + w.peran) + '</span></span><span class="bdg hij">' + ik('circle-check', 's') + esc(w.cek) + '</span></div>'; }).join('') + '</div></section>' +
      '<section class="kartu p"><h2 style="margin-bottom:12px">Prasyarat & Gas Test</h2><div class="tumpuk r">' + x.daftar_prasyarat.map(function (p) { return '<div class="baris">' + (x.prasyarat[p] ? '<span style="color:var(--hij)">' + ik('square-check-big') + '</span>' : ik('x')) + '<span>' + esc(p) + '</span></div>'; }).join('') + '</div>' + (x.gas ? '<div class="grid4" style="margin-top:14px">' + [['O₂', x.gas.o2, '%'], ['LEL', x.gas.lel, '%'], ['H₂S', x.gas.h2s, 'ppm'], ['CO', x.gas.co, 'ppm']].map(function (g) { return '<div class="stat"><span class="lbl">' + g[0] + '</span><span class="nilai" style="font-size:20px">' + esc(g[1]) + ' <span class="kecil redup">' + g[2] + '</span></span></div>'; }).join('') + '</div><p class="redup kecil" style="margin-top:8px">Diuji ' + esc(x.gas.waktu || '') + ' oleh ' + esc(x.gas.penguji || '-') + '</p>' : '') + '</section>' +
      (x.jsa_data ? '<section class="kartu"><div class="kartu-h" style="padding:18px 20px 0"><h2>JSA ' + x.jsa_data.id + '</h2><span class="redup kecil">' + esc(x.jsa_data.judul) + '</span></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Langkah</th><th>Bahaya</th><th>Risiko</th><th>Pengendalian</th></tr></thead><tbody>' + x.jsa_data.langkah.map(function (l, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(l.langkah) + '</td><td>' + esc(l.bahaya) + '</td><td>' + UI.bdg(l.level, l.skor + ' ' + l.level) + '</td><td>' + esc(l.kontrol) + '</td></tr>'; }).join('') + '</tbody></table></div></section>' : '') + '</div>' +
      '<div class="tumpuk"><section class="kartu p" style="text-align:center"><h2 style="margin-bottom:12px">Verifikasi keaslian</h2>' + (x.kode_verif ? '<div class="qr-kotak" id="qrPtw" style="margin:0 auto"></div><p class="kecil" style="margin-top:10px">Kode <b class="mono">' + esc(x.kode_verif) + '</b></p>' + (x.url_verif ? '<a class="kecil" href="' + esc(x.url_verif) + '" target="_blank" rel="noopener">Buka halaman verifikasi</a>' : '<a class="kecil" href="#/v/' + esc(x.kode_verif) + '">Buka halaman verifikasi</a>') : '<p class="redup">QR terbit setelah PTW disetujui HSE.</p>') + '</section>' +
      '<section class="kartu p"><h2 style="margin-bottom:12px">Tanda tangan</h2><div class="grid2"><div><span class="redup kecil">Pemohon</span><div style="height:90px;border:1px solid var(--garis);border-radius:10px;display:grid;place-items:center;overflow:hidden;margin-top:6px">' + (x.ttd_pemohon ? Gbr.tag(x.ttd_pemohon, 'besar', 'TTD pemohon') : '<span class="redup kecil">—</span>') + '</div><p class="kecil">' + esc(x.pemohon_nama) + '</p></div><div><span class="redup kecil">HSE</span><div style="height:90px;border:1px solid var(--garis);border-radius:10px;display:grid;place-items:center;overflow:hidden;margin-top:6px">' + (x.ttd_approver ? Gbr.tag(x.ttd_approver, 'besar', 'TTD HSE') : '<span class="redup kecil">—</span>') + '</div><p class="kecil">' + esc(x.approver_nama || '-') + '</p></div></div></section></div></div>';
    if (x.kode_verif) QR.svg(x.url_verif || (location.href.split('#')[0] + '#/v/' + x.kode_verif)).then(function (s) { var q = $('#qrPtw', ctx.el); if (q) q.innerHTML = s; });
    var ubah = function (aksi, opsiKonf) { Modal.konfirmasi(opsiKonf[0], opsiKonf[1], { alasan: opsiKonf[2], tombol: opsiKonf[3], bahaya: opsiKonf[4] }).then(function (a) { if (a) T('ptw.ubahStatus', { id: x.id, aksi: aksi, catatan: a === true ? '' : a }).then(function () { Toast.ok('Status PTW diperbarui.'); Router.muatUlang(); }, function (e) { Toast.gagal(e.message); }); }); };
    var b;
    if ((b = $('#btnSetuju', ctx.el))) b.onclick = function () {
      var m = Modal.buka({ judul: 'Setujui ' + x.id, isi: '<div class="tumpuk"><div class="catatan info">' + ik('info') + '<span>Kelayakan sertifikat semua pekerja akan diperiksa ulang saat disetujui.</span></div>' + UI.fld('Catatan (opsional)', '<input id="apCat">') + UI.fld('Tanda tangan approver', '<div id="ttdAp"></div>') + '</div>', kaki: '<button class="btn garis" data-tutup>Batal</button><button class="btn hij" id="btnAp">' + ik('badge-check', 's') + 'Setujui & Terbitkan</button>' });
      var t = TTD.widget($('#ttdAp', m.el));
      $('#btnAp', m.el).onclick = function () { UI.proses(this, function () { return t.unggah('ptw').then(function (idT) { return T('ptw.putuskan', { id: x.id, setuju: true, ttd: idT, catatan: $('#apCat', m.el).value }); }).then(function () { m.tutup(); Toast.ok('PTW disetujui. PDF resmi ber-QR sedang dibuat.'); Router.muatUlang(); }); }); };
    };
    if ((b = $('#btnTolakPtw', ctx.el))) b.onclick = function () { Modal.konfirmasi('Tolak ' + x.id + '?', 'Pemohon akan menerima notifikasi penolakan.', { alasan: 'Alasan penolakan', tombol: 'Tolak', bahaya: true }).then(function (a) { if (a) T('ptw.putuskan', { id: x.id, setuju: false, catatan: a }).then(function () { Toast.ok('PTW ditolak.'); Router.muatUlang(); }, function (e) { Toast.gagal(e.message); }); }); };
    if ((b = $('#btnTangguh', ctx.el))) b.onclick = function () { ubah('tangguhkan', ['Tangguhkan PTW?', 'Pekerjaan harus dihentikan sampai PTW diaktifkan kembali.', 'Alasan', 'Tangguhkan', true]); };
    if ((b = $('#btnLanjut', ctx.el))) b.onclick = function () { ubah('lanjutkan', ['Aktifkan kembali?', 'Pastikan kondisi sudah aman.', '', 'Aktifkan', false]); };
    if ((b = $('#btnTutupPtw', ctx.el))) b.onclick = function () { ubah('tutup', ['Tutup PTW?', 'Konfirmasi pekerjaan selesai, area sudah aman & bersih.', 'Catatan penutupan', 'Tutup PTW', false]); };
    if ((b = $('#btnPdfPtw', ctx.el))) b.onclick = function () { var bt = this; UI.proses(bt, function () { return T('dok.buat', { jenis: 'ptw', id: x.id }).then(function (r) { return Ekspor.berkas(r.id, x.id + '.pdf'); }); }); };
    $('#btnCetakPtw', ctx.el).onclick = function () { var q = $('#qrPtw', ctx.el); Ekspor.cetak('Permit to Work ' + x.id + ' — ' + x.jenis, '<table><tr><td>Status</td><td><b>' + esc(st) + '</b></td><td>Zona</td><td>' + esc(x.zona_nama) + '</td></tr><tr><td>Mulai</td><td>' + esc(x.mulai) + '</td><td>Berakhir</td><td>' + esc(x.berakhir) + '</td></tr><tr><td>Pemohon</td><td>' + esc(x.pemohon_nama) + '</td><td>Disetujui</td><td>' + esc(x.approver_nama || '-') + '</td></tr></table><p>' + esc(x.deskripsi) + '</p><h3>Prasyarat</h3><p>' + x.daftar_prasyarat.map(function (p) { return (x.prasyarat[p] ? '☑ ' : '☐ ') + esc(p); }).join('<br>') + '</p>' + (x.gas ? '<p>Gas test: O₂ ' + esc(x.gas.o2) + '% · LEL ' + esc(x.gas.lel) + '% · H₂S ' + esc(x.gas.h2s) + ' ppm · CO ' + esc(x.gas.co) + ' ppm</p>' : '') + '<h3>Pekerja</h3><table><tr><th>Nama</th><th>NIK</th><th>Peran</th></tr>' + x.pekerja.map(function (w) { return '<tr><td>' + esc(w.nama) + '</td><td>' + esc(w.nik) + '</td><td>' + esc(w.peran) + '</td></tr>'; }).join('') + '</table>' + (q ? '<div style="width:130px;margin-top:14px">' + q.innerHTML + '</div><p>Kode verifikasi: ' + esc(x.kode_verif) + '</p>' : '')); };
  });
}

/* ================================ INSPEKSI ================================ */
Router.daftar('inspeksi', { judul: function (r) { return r.p[0] === 'baru' ? 'Inspeksi Baru' : 'Inspeksi Digital'; }, menu: 'inspeksi', modul: 'insp',
  muat: function () { return [['insp.template', {}], ['insp.list', {}]]; },
  render: function (ctx) {
    if (ctx.p[0] === 'baru') return formInspeksi(ctx, ctx.p[1]);
    return Promise.all([Q('insp.template', {}), Q('insp.list', {})]).then(function (h) {
      if (ctx.basi()) return;
      var tpl = h[0], rows = h[1], bisa = Sesi.izin('insp', 'c');
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>Inspeksi Digital</h1><p>Checklist alat berat, scaffolding, APAR, mesin las, lifting gear & housekeeping. Item <b>Not OK</b> otomatis membuat tiket CAPA.</p></div>' + (Sesi.izin('insp', 'a') ? '<button class="btn garis" id="btnTpl">' + ik('settings', 's') + 'Kelola template</button>' : '') + '</div>' +
        '<div class="grid3" style="margin-bottom:22px">' + tpl.map(function (t) { return '<a class="kartu p hover" ' + (bisa ? 'href="#/inspeksi/baru/' + t.id + '"' : '') + ' style="display:flex;gap:14px;align-items:center;color:var(--teks)"><span class="kotak-ik bir" style="width:52px;height:52px;border-radius:14px">' + ik(t.ikon || 'list-checks', 'l') + '</span><span class="isi-penuh"><b style="font-family:var(--f-j);font-size:16px">' + esc(t.nama) + '</b><br><span class="redup kecil">' + t.item.length + ' item checklist</span></span>' + (bisa ? '<span class="btn pri kecil">Mulai</span>' : '') + '</a>'; }).join('') + '</div>' +
        '<h2 style="margin-bottom:12px">Riwayat inspeksi</h2><div class="kartu" id="tblInsp"></div>';
      UI.tabel($('#tblInsp', ctx.el), { st: ctx.st, baris: rows, cari: ['id', 'objek', 'template_nama', 'inspektor_nama'], ekspor: 'Inspeksi',
        filter: [{ k: 'template', label: 'Semua template', opsi: tpl.map(function (t) { return { v: t.id, l: t.nama }; }) }, { k: 'tag', label: 'Semua hasil', opsi: ['Layak', 'Tidak Layak'] }],
        kolom: [{ k: 'id', label: 'ID & Tanggal', render: function (r) { return '<b class="id">' + r.id + '</b><br><span class="redup kecil">' + F.tglJam(r.tanggal) + '</span>'; } }, { k: 'template_nama', label: 'Template / Objek', render: function (r) { return '<b>' + esc(r.template_nama) + '</b><br><span class="redup kecil">' + esc(r.objek) + '</span>'; } }, { k: 'zona_nama', label: 'Zona' }, { k: 'inspektor_nama', label: 'Inspektor' },
          { k: 'skor', label: 'Skor', render: function (r) { return '<b>' + r.skor + '%</b>' + (+r.n_nc ? ' <span class="bdg mer">' + r.n_nc + ' NC</span>' : ''); } }, { k: 'tag', label: 'Hasil', render: function (r) { return UI.bdg(r.tag); } }],
        klik: function (r) { detailInspeksi(r.id); } });
      if (ctx.q.id) detailInspeksi(ctx.q.id);
      var bt = $('#btnTpl', ctx.el); if (bt) bt.onclick = function () { kelolaTemplate(tpl); };
    });
  } });
function detailInspeksi(id) {
  var m = Modal.buka({ judul: id, laci: true, isi: '<div class="skel b"></div>' });
  Q('insp.detail', { id: id }).then(function (r) {
    $('.modal-b', m.el).innerHTML = '<div class="tumpuk"><div class="baris antara"><div><h2>' + esc(r.template_nama) + ' — ' + esc(r.objek) + '</h2><p class="redup">' + esc(r.zona_nama) + ' · ' + esc(r.inspektor_nama) + ' · ' + F.tglJam(r.tanggal) + '</p></div>' + UI.bdg(r.tag) + '</div><div class="grid2">' + UI.stat('gauge', 'bir', r.skor + '%', 'Skor kepatuhan') + UI.stat('circle-alert', 'mer', r.n_nc, 'Item Not OK') + '</div><div class="daftar">' +
      r.hasil.map(function (x, i) { return '<div class="item atas" style="' + (x.jawab === 'NOK' ? 'border-left:4px solid var(--mer-2)' : '') + '"><b>' + (i + 1) + '</b><span class="isi-penuh">' + esc(x.item) + (x.catatan ? '<br><span class="kecil turun">' + esc(x.catatan) + '</span>' : '') + (x.capa ? '<br><a class="kecil" href="#/capa/' + x.capa + '">' + x.capa + '</a>' : '') + (x.foto ? '<div class="foto-mini" style="margin-top:8px">' + Gbr.tag(x.foto) + '</div>' : '') + '</span><span class="bdg ' + (x.jawab === 'OK' ? 'hij' : x.jawab === 'NOK' ? 'mer' : 'abu') + '">' + (x.jawab === 'NOK' ? 'Not OK' : x.jawab === 'NA' ? 'N/A' : 'OK') + '</span></div>'; }).join('') + '</div></div>';
    Gbr.hidrasi(m.el);
  });
}
function kelolaTemplate(tpl) {
  var m = Modal.buka({ judul: 'Template inspeksi', kelas: 'lebar', isi: '<div class="tumpuk"><select class="inp" id="pilTpl">' + UI.opsi(tpl.map(function (t) { return { v: t.id, l: t.nama }; }).concat([{ v: '', l: '+ Template baru' }]), tpl[0] && tpl[0].id) + '</select><div id="edTpl"></div></div>', kaki: '<button class="btn garis" data-tutup>Tutup</button><button class="btn pri" id="btnSimpanTpl">Simpan template</button>' });
  var isi = function () { var id = $('#pilTpl', m.el).value, t = tpl.filter(function (x) { return x.id === id; })[0] || { nama: '', ikon: 'list-checks', item: [] }; $('#edTpl', m.el).innerHTML = '<div class="tumpuk">' + UI.fld('Nama template', '<input id="tNama" class="inp" value="' + esc(t.nama) + '">') + UI.fld('Item checklist (satu per baris)', '<textarea id="tItem" rows="10" class="inp" style="height:auto;padding:10px">' + esc(t.item.join('\n')) + '</textarea>') + '</div>'; };
  isi(); $('#pilTpl', m.el).onchange = isi;
  $('#btnSimpanTpl', m.el).onclick = function () { UI.proses(this, function () { return T('insp.template.simpan', { id: $('#pilTpl', m.el).value, nama: $('#tNama', m.el).value, ikon: 'list-checks', item: $('#tItem', m.el).value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) }).then(function () { m.tutup(); Toast.ok('Template disimpan.'); Router.muatUlang(); }); }); };
}
function formInspeksi(ctx, tplId) {
  return Q('insp.template', {}).then(function (tpl) {
    if (ctx.basi()) return;
    var t = tpl.filter(function (x) { return x.id === tplId; })[0];
    if (!t) { ctx.el.innerHTML = '<div class="kartu p">' + UI.kosong('search', 'Template tidak ditemukan', '', '<a class="btn pri" href="#/inspeksi">Kembali</a>') + '</div>'; return; }
    var jawab = t.item.map(function () { return { jawab: '', catatan: '' }; }), foto = {};
    ctx.el.innerHTML = '<form class="tumpuk" id="fInsp" style="max-width:720px;margin:0 auto"><div class="baris"><a class="btn hantu ikon" href="#/inspeksi" aria-label="Kembali">' + ik('arrow-left') + '</a><div><h1 style="font-size:22px">Inspeksi ' + esc(t.nama) + '</h1><p class="redup kecil">' + t.item.length + ' item · Not OK wajib foto & catatan</p></div></div>' +
      '<div class="kartu p tumpuk"><div class="grid2">' + UI.fld('Objek / No. alat', '<input name="objek" placeholder="mis. SCF-A-012">', { nama: 'objek', wajib: true }) + UI.fld('Zona', '<select name="zona">' + UI.zonaOpsi((Sesi.me.zona || [])[0], 'Pilih zona…', 'insp') + '</select>', { nama: 'zona', wajib: true }) + '</div><div><div class="baris antara kecil"><span>Kemajuan</span><b id="progTeks">0 / ' + t.item.length + ' item</b></div><div class="progres" style="margin-top:6px"><i id="progBar" style="width:0"></i></div></div></div>' +
      t.item.map(function (it, i) { return '<div class="kartu p" data-item="' + i + '" data-f="item' + i + '"><div class="baris atas" style="gap:12px"><b style="color:var(--pri)">' + (i + 1) + '</b><b class="isi-penuh" style="font-size:15px">' + esc(it) + '</b></div><div class="seg" style="width:100%;margin-top:12px">' + [['OK', 'OK'], ['NOK', 'Not OK'], ['NA', 'N/A']].map(function (o) { return '<button type="button" data-j="' + o[0] + '" style="flex:1;justify-content:center;height:40px">' + o[1] + '</button>'; }).join('') + '</div><div class="nok sembunyi tumpuk r" style="margin-top:12px;border-left:3px solid var(--mer-2);padding-left:12px"><div class="catatan bahaya">' + ik('triangle-alert') + '<span>Tiket CAPA akan dibuat otomatis untuk item ini.</span></div><div class="foto-nok"></div><textarea class="inp" style="height:72px;padding:10px" data-cat placeholder="Catatan ketidaksesuaian…"></textarea></div></div>'; }).join('') +
      '<div class="cekin-btn"><button class="btn pri besar penuh" id="btnInsp">' + ik('send', 's') + 'Simpan Inspeksi</button></div></form>';
    var prog = function () { var n = jawab.filter(function (j) { return j.jawab; }).length; $('#progTeks', ctx.el).textContent = n + ' / ' + t.item.length + ' item'; $('#progBar', ctx.el).style.width = (n / t.item.length * 100) + '%'; };
    ctx.on('click', '[data-j]', function () {
      var box = this.closest('[data-item]'), i = +box.getAttribute('data-item'), j = this.getAttribute('data-j'); jawab[i].jawab = j;
      $$('[data-j]', box).forEach(function (b) { var on = b.getAttribute('data-j') === j; b.classList.toggle('on', on); b.style.background = on ? (j === 'OK' ? '#DCFCE7' : j === 'NOK' ? '#FEE2E2' : '#F1F5F9') : ''; b.style.color = on ? (j === 'OK' ? '#166534' : j === 'NOK' ? '#991B1B' : '#475569') : ''; });
      var nok = $('.nok', box); nok.classList.toggle('sembunyi', j !== 'NOK');
      if (j === 'NOK' && !foto[i]) foto[i] = Foto.widget($('.foto-nok', box), { folder: 'inspeksi', maks: 1 });
      box.classList.remove('salah'); prog();
    });
    ctx.on('input', '[data-cat]', function () { jawab[+this.closest('[data-item]').getAttribute('data-item')].catatan = this.value; });
    $('#fInsp', ctx.el).onsubmit = function (e) {
      e.preventDefault(); var f = this, v = UI.ambilForm(f);
      UI.proses($('#btnInsp', ctx.el), function () {
        return Promise.all(jawab.map(function (j, i) { return j.jawab === 'NOK' && foto[i] ? foto[i].ids().then(function (ids) { return ids[0] || ''; }) : Promise.resolve(''); })).then(function (fotoIds) {
          return T('insp.buat', { template: t.id, objek: v.objek, zona: v.zona, hasil: jawab.map(function (j, i) { return { jawab: j.jawab, catatan: j.catatan, foto: fotoIds[i] }; }) });
        }).then(function (r) {
          ctx.el.innerHTML = '<div class="kartu" style="max-width:560px;margin:0 auto"><div class="layar-sukses"><div class="lingkar" style="background:' + (r.n_nc ? '#FEE2E2;color:var(--mer)' : '#DCFCE7;color:var(--hij)') + ';font-family:var(--f-j);font-size:30px;font-weight:700">' + r.skor + '%</div><h2>' + (r.n_nc ? 'Tidak Layak Pakai' : 'Layak Pakai') + '</h2><p class="redup">' + esc(t.nama + ' ' + r.objek) + ' · ' + r.id + (r.n_nc ? '<br><b>' + r.n_nc + ' tiket CAPA</b> dibuat otomatis.' : '') + '</p><div class="baris" style="justify-content:center"><a class="btn garis" href="#/inspeksi">Riwayat</a><a class="btn pri" href="#/beranda">Selesai</a></div></div></div>';
        });
      }, f);
    };
  });
}

/* ================================ INSIDEN ================================ */
var WARNA_INS = { 'Near-Miss': 'bir', 'First Aid': 'hij', 'Medical Treatment': 'kun', 'Lost Time Injury': 'mer', 'Fatality': 'mer', 'Property Damage': 'ora', 'Environmental': 'ung' };
Router.daftar('insiden', { judul: function (r) { return r.p[0] === 'baru' ? 'Lapor Insiden' : r.p[0] || 'Insiden & Near-Miss'; }, menu: 'insiden', modul: 'ins',
  muat: function () { return [['ins.list', {}]]; },
  render: function (ctx) {
    if (ctx.p[0] === 'baru') return formInsiden(ctx);
    if (ctx.p[0]) return detailInsiden(ctx, ctx.p[0]);
    return Q('ins.list', {}).then(function (rows) {
      if (ctx.basi()) return;
      var n = function (j) { return rows.filter(function (r) { return r.jenis === j; }).length; };
      ctx.el.innerHTML = '<div class="hal-h"><div><h1>Insiden & Near-Miss</h1><p>Pelaporan cepat, investigasi akar masalah (5 Why & Fishbone), dan tindakan perbaikan terintegrasi CAPA.</p></div>' + (Sesi.izin('ins', 'c') ? '<a class="btn mer" href="#/insiden/baru">' + ik('siren', 's') + 'Lapor Insiden</a>' : '') + '</div>' +
        '<div class="grid4" style="margin-bottom:18px">' + UI.stat('eye', 'bir', n('Near-Miss'), 'Near-Miss') + UI.stat('activity', 'hij', n('First Aid') + n('Medical Treatment'), 'First Aid / Medis') + UI.stat('octagon-alert', 'mer', n('Lost Time Injury') + n('Fatality'), 'LTI / Fatality') + UI.stat('search', 'ung', rows.filter(function (r) { return r.status !== 'Ditutup'; }).length, 'Dalam proses') + '</div><div class="kartu" id="tblIns"></div>';
      UI.tabel($('#tblIns', ctx.el), { st: ctx.st, baris: rows, cari: ['id', 'judul', 'pelapor_nama'], ekspor: 'Insiden',
        filter: [{ k: 'jenis', label: 'Semua jenis', opsi: CC.PILIHAN.jenis_insiden }, { k: 'status', label: 'Semua status', opsi: ['Dilaporkan', 'Investigasi', 'CAPA', 'Ditutup'] }],
        kolom: [{ k: 'id', label: 'ID & Waktu', render: function (r) { return '<b class="id">' + r.id + '</b><br><span class="redup kecil">' + F.tglJam(r.waktu) + '</span>'; } }, { k: 'jenis', label: 'Jenis', render: function (r) { return '<span class="bdg ' + (WARNA_INS[r.jenis] || 'abu') + '">' + esc(r.jenis) + '</span>'; } },
          { k: 'judul', label: 'Uraian', render: function (r) { return '<b>' + esc(r.judul) + '</b><br><span class="redup kecil">' + esc(r.zona_nama) + ' · ' + esc(r.pelapor_nama) + '</span>'; } }, { k: 'status', label: 'Status', render: function (r) { return UI.bdg(r.status); } }],
        klik: function (r) { location.hash = '#/insiden/' + r.id; } });
    });
  } });
function formInsiden(ctx) {
  var st = { jenis: 'Near-Miss', korban: [] };
  ctx.el.innerHTML = '<form class="tumpuk l" id="fIns" style="max-width:720px;margin:0 auto"><div class="baris"><a class="btn hantu ikon" href="#/insiden" aria-label="Kembali">' + ik('arrow-left') + '</a><h1 style="font-size:24px">Lapor Insiden</h1></div>' +
    '<div class="catatan bahaya">' + ik('siren') + '<span><b>HSE Manager akan diberi notifikasi segera.</b> Utamakan pertolongan pertama & amankan area sebelum melapor.</span></div>' +
    '<div class="fld" data-f="jenis"><h3>Jenis kejadian</h3><div class="chip-pilih" id="chipIns">' + CC.PILIHAN.jenis_insiden.map(function (j) { return '<button type="button" class="chip ' + (j === st.jenis ? 'on' : '') + '" data-v="' + j + '">' + j + '</button>'; }).join('') + '</div></div>' +
    '<div class="grid2">' + UI.fld('Waktu kejadian', '<input type="datetime-local" name="waktu" value="' + F.isoJam().replace(' ', 'T') + '">', { nama: 'waktu', wajib: true }) + UI.fld('Zona', '<select name="zona">' + UI.zonaOpsi((Sesi.me.zona || [])[0], 'Pilih zona…') + '</select>', { nama: 'zona', wajib: true }) + '</div>' +
    UI.fld('Judul singkat', '<input name="judul" placeholder="mis. Kunci pas jatuh dari scaffolding">', { nama: 'judul', wajib: true }) + UI.fld('Kronologi awal', '<textarea name="kronologi" rows="5" placeholder="Apa yang terjadi, siapa yang terlibat, tindakan yang sudah dilakukan…"></textarea>', { nama: 'kronologi', wajib: true }) +
    '<div class="fld"><div class="baris antara"><h3>Korban</h3><button type="button" class="btn garis kecil" id="tambahKorban">' + ik('user-plus', 's') + 'Tambah korban</button></div><div id="daftarKorban" class="tumpuk r"></div></div>' +
    '<div class="fld"><h3>Foto</h3><div id="fotoIns"></div></div><div class="cekin-btn"><button class="btn mer besar penuh" id="btnIns">' + ik('send', 's') + 'Kirim Laporan Insiden</button></div></form>';
  var foto = Foto.widget($('#fotoIns', ctx.el), { folder: 'insiden', maks: 3 });
  var gk = function () { $('#daftarKorban', ctx.el).innerHTML = st.korban.map(function (k, i) { return '<div class="kartu ps grid3" data-k="' + i + '"><input class="inp" data-kf="nama" placeholder="Nama" value="' + esc(k.nama) + '"><input class="inp" data-kf="cedera" placeholder="Jenis cedera" value="' + esc(k.cedera) + '"><div class="baris"><input class="inp" data-kf="bagian" placeholder="Bagian tubuh" value="' + esc(k.bagian) + '"><button type="button" class="btn hantu ikon" data-hk="' + i + '" aria-label="Hapus">' + ik('x', 's') + '</button></div></div>'; }).join(''); };
  ctx.on('click', '#chipIns .chip', function () { st.jenis = this.getAttribute('data-v'); $$('#chipIns .chip', ctx.el).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === st.jenis); }); });
  ctx.on('click', '#tambahKorban', function () { st.korban.push({ nama: '', cedera: '', bagian: '' }); gk(); });
  ctx.on('click', '[data-hk]', function () { st.korban.splice(+this.getAttribute('data-hk'), 1); gk(); });
  ctx.on('input', '[data-kf]', function () { st.korban[+this.closest('[data-k]').getAttribute('data-k')][this.getAttribute('data-kf')] = this.value; });
  $('#fIns', ctx.el).onsubmit = function (e) {
    e.preventDefault(); var f = this, v = UI.ambilForm(f), p = { jenis: st.jenis, waktu: v.waktu.replace('T', ' '), zona: v.zona, judul: v.judul, kronologi: v.kronologi, korban: st.korban.filter(function (k) { return k.nama; }) };
    UI.proses($('#btnIns', ctx.el), function () {
      return foto.ids().then(function (ids) { p.foto = ids.join(','); return T('ins.buat', p); }).then(function (r) { ctx.el.innerHTML = layarSukses('Insiden dilaporkan', esc(r.id) + ' tercatat. Tim HSE telah diberi notifikasi untuk investigasi.', '#/insiden/' + r.id); },
        function (er) { if (er.code !== 'JARINGAN') throw er; Antrean.tambah('ins.buat', p, foto.offline(), 'Insiden ' + p.judul); ctx.el.innerHTML = layarSukses('Disimpan offline', 'Laporan akan terkirim otomatis saat sinyal kembali. Hubungi HSE via telepon bila darurat.', '#/beranda'); });
    }, f);
  };
}
function detailInsiden(ctx, id) {
  return Promise.all([Q('ins.detail', { id: id }), Sesi.izin('ins', 'a') ? Q('ref.users', {}) : Promise.resolve([])]).then(function (h) {
    if (ctx.basi()) return;
    var r = h[0], users = h[1], iA = Sesi.izin('ins', 'a'), st = ctx.st; st.tab = st.tab || 'ringkas';
    var rca = r.rca || { why: ['', '', '', '', ''], fishbone: {}, akar: '' }, fb = rca.fishbone || {}, KAT = ['Man', 'Machine', 'Method', 'Material', 'Environment', 'Management'];
    var isiTab = '';
    if (st.tab === 'ringkas') isiTab = '<div class="dua-kolom"><div class="tumpuk"><section class="kartu p"><div class="grid3">' + [['Jenis', r.jenis], ['Waktu', F.tglJam(r.waktu)], ['Zona', r.zona_nama], ['Pelapor', r.pelapor_nama], ['Recordable', r.recordable], ['Hari hilang', r.hari_hilang]].map(function (k) { return '<div><span class="redup kecil">' + k[0] + '</span><p class="tebal">' + esc(k[1]) + '</p></div>'; }).join('') + '</div><div style="margin-top:14px"><span class="redup kecil">Kronologi</span><p style="white-space:pre-line">' + esc(r.kronologi) + '</p></div></section>' +
      (r.korban.length ? '<section class="kartu p"><h3 style="margin-bottom:10px">Korban</h3><div class="daftar">' + r.korban.map(function (k) { return '<div class="item"><span class="kotak-ik mer">' + ik('user') + '</span><span><b>' + esc(k.nama) + '</b><br><span class="redup kecil">' + esc(k.cedera + ' · ' + k.bagian) + '</span></span></div>'; }).join('') + '</div></section>' : '') +
      (r.foto ? '<section class="kartu p"><h3 style="margin-bottom:10px">Foto</h3><div class="foto-deret">' + r.foto.split(',').map(function (f) { return '<div class="foto-mini" style="width:140px;height:110px;cursor:pointer" data-buka="' + f + '">' + Gbr.tag(f) + '</div>'; }).join('') + '</div></section>' : '') + '</div>' +
      '<div class="tumpuk">' + (iA ? '<section class="kartu p"><h3 style="margin-bottom:12px">Klasifikasi</h3><form id="fKlas" class="tumpuk">' + UI.fld('Jenis', '<select name="jenis">' + UI.opsi(CC.PILIHAN.jenis_insiden, r.jenis) + '</select>') + '<div class="grid2">' + UI.fld('Recordable', '<select name="recordable">' + UI.opsi(['Ya', 'Tidak'], r.recordable) + '</select>') + UI.fld('Hari kerja hilang', '<input type="number" min="0" name="hari_hilang" value="' + esc(r.hari_hilang) + '">') + '</div><button class="btn pri" id="btnKlas">Simpan klasifikasi</button></form></section>' : '') +
      '<section class="kartu p"><h3>Tim investigasi</h3><p class="redup">' + (r.tim_nama.length ? r.tim_nama.map(esc).join(', ') : 'Belum ditetapkan') + '</p></section></div></div>';
    else if (st.tab === 'akar') isiTab = '<div class="dua-kolom"><section class="kartu p"><h2 style="margin-bottom:12px">5 Why</h2><form id="fRca" class="tumpuk r">' + [0, 1, 2, 3, 4].map(function (i) { return '<div class="baris"><b style="width:56px;color:var(--pri)">Why ' + (i + 1) + '</b><input class="inp" data-why="' + i + '" value="' + esc((rca.why || [])[i] || '') + '"' + (iA ? '' : ' readonly') + '></div>'; }).join('') +
      '<h3 style="margin-top:14px">Fishbone (satu sebab per baris)</h3><div class="grid2">' + KAT.map(function (k) { return UI.fld(k, '<textarea data-fb="' + k + '" rows="2"' + (iA ? '' : ' readonly') + '>' + esc((fb[k] || []).join('\n')) + '</textarea>'); }).join('') + '</div>' + UI.fld('Akar masalah', '<textarea data-akar rows="3"' + (iA ? '' : ' readonly') + '>' + esc(rca.akar || '') + '</textarea>') + (iA ? UI.fld('Tim investigasi', '<select multiple data-tim style="height:120px">' + users.filter(function (u) { return u.role !== 'PEKERJA' && u.role !== 'VIEWER'; }).map(function (u) { return '<option value="' + u.id + '"' + (r.tim.indexOf(u.id) > -1 ? ' selected' : '') + '>' + esc(u.nama + ' — ' + u.jabatan) + '</option>'; }).join('') + '</select>', { bantu: 'Ctrl/⌘ + klik untuk memilih beberapa.' }) + '<div><button class="btn pri" id="btnRca">Simpan investigasi</button></div>' : '') + '</form></section><section class="kartu p"><h2 style="margin-bottom:12px">Diagram Fishbone</h2><div class="grafik" id="gbrFb"></div></section></div>';
    else isiTab = '<section class="kartu p">' + (iA ? '<form id="fTindak" class="tumpuk" style="margin-bottom:18px"><h3>Tambah tindakan perbaikan (CAPA)</h3><div class="grid2">' + UI.fld('Tindakan', '<input name="judul" placeholder="mis. Wajibkan tool lanyard untuk pekerjaan > 1,8 m">', { nama: 'judul', wajib: true }) + UI.fld('PIC', UI.pilihUser('pic', users), { nama: 'pic', wajib: true }) + '</div><div class="grid3">' + UI.fld('Risiko', '<select name="risiko">' + UI.opsi(CC.PILIHAN.risiko, 'Medium') + '</select>') + UI.fld('Due date', '<input type="date" name="due" value="' + dueDefault('Medium') + '">', { nama: 'due' }) + UI.fld('Kategori', '<select name="kategori">' + UI.opsi(CC.PILIHAN.kategori_bahaya, 'Lainnya') + '</select>') + '</div><div><button class="btn pri" id="btnTindak">' + ik('plus', 's') + 'Buat CAPA</button></div></form>' : '') +
      '<h3 style="margin-bottom:10px">CAPA terkait (' + r.capa.length + ')</h3><div class="daftar">' + (r.capa.length ? r.capa.map(function (c) { return '<a class="item" href="#/capa/' + c.id + '"><span class="kotak-ik bir">' + ik('clipboard-list') + '</span><span class="isi-penuh"><b>' + esc(c.judul) + '</b><br><span class="redup kecil">' + c.id + ' · PIC ' + esc(c.pic_nama) + ' · due ' + F.tgl(c.due) + '</span></span>' + UI.bdg(c.status) + '</a>'; }).join('') : '<p class="redup kecil">Belum ada tindakan perbaikan.</p>') + '</div></section>';
    ctx.el.innerHTML = '<div class="hal-h"><div><a class="btn hantu kecil" href="#/insiden" style="margin-bottom:8px">' + ik('arrow-left', 's') + 'Semua insiden</a><div class="baris wrap"><h1>' + r.id + '</h1><span class="bdg ' + (WARNA_INS[r.jenis] || 'abu') + '">' + esc(r.jenis) + '</span>' + UI.bdg(r.status) + '</div><p>' + esc(r.judul) + '</p></div>' + (iA && r.status !== 'Ditutup' ? '<button class="btn garis" id="btnTutupIns">' + ik('lock', 's') + 'Tutup insiden</button>' : '') + '</div>' +
      '<div class="tab"><button data-tab="ringkas" class="' + (st.tab === 'ringkas' ? 'on' : '') + '">Ringkasan</button><button data-tab="akar" class="' + (st.tab === 'akar' ? 'on' : '') + '">Akar Masalah (RCA)</button><button data-tab="tindak" class="' + (st.tab === 'tindak' ? 'on' : '') + '">Tindakan / CAPA</button></div>' + isiTab;
    ctx.on('click', '[data-tab]', function () { st.tab = this.getAttribute('data-tab'); Router.muatUlang(); });
    ctx.on('click', '[data-buka]', function () { Gbr.buka(this.getAttribute('data-buka')); });
    if (st.tab === 'akar') { var g = $('#gbrFb', ctx.el); if (g) g.innerHTML = fishbone(fb, rca.akar || r.judul); }
    var simpanInv = function (btn, p) { UI.proses(btn, function () { return T('ins.investigasi', Object.assign({ id: r.id }, p)).then(function () { Toast.ok('Investigasi disimpan.'); Router.muatUlang(); }); }); };
    var b;
    if ((b = $('#btnKlas', ctx.el))) b.onclick = function (e) { e.preventDefault(); simpanInv(b, UI.ambilForm($('#fKlas', ctx.el))); };
    if ((b = $('#btnRca', ctx.el))) b.onclick = function (e) { e.preventDefault(); var f = $('#fRca', ctx.el), fbx = {}; $$('[data-fb]', f).forEach(function (t) { fbx[t.getAttribute('data-fb')] = t.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }); simpanInv(b, { rca: { why: $$('[data-why]', f).map(function (x) { return x.value.trim(); }), fishbone: fbx, akar: $('[data-akar]', f).value.trim() }, tim: $$('[data-tim] option', f).filter(function (o) { return o.selected; }).map(function (o) { return o.value; }) }); };
    if ((b = $('#fTindak', ctx.el))) { UI.ikatPilihUser(b, users); $('#btnTindak', ctx.el).onclick = function (e) { e.preventDefault(); var f = $('#fTindak', ctx.el); UI.proses(this, function () { return T('ins.capa', Object.assign({ id: r.id }, UI.ambilForm(f))).then(function (c) { Toast.ok(c.id + ' dibuat & PIC diberi notifikasi.'); Router.muatUlang(); }); }, f); }; }
    if ((b = $('#btnTutupIns', ctx.el))) b.onclick = function () { Modal.konfirmasi('Tutup insiden?', 'Pastikan semua CAPA terkait sudah Closed.', { tombol: 'Tutup' }).then(function (y) { if (y) T('ins.investigasi', { id: r.id, status: 'Ditutup' }).then(function () { Toast.ok('Insiden ditutup.'); Router.muatUlang(); }, function (e) { Toast.gagal(e.message); }); }); };
  });
}
function fishbone(fb, kepala) {
  var KAT = ['Man', 'Machine', 'Method', 'Material', 'Environment', 'Management'], W = 640, H = 300, y0 = 150, x1 = 500, out = '';
  out += '<line x1="30" y1="' + y0 + '" x2="' + x1 + '" y2="' + y0 + '" stroke="#1D4ED8" stroke-width="3"/><rect x="' + x1 + '" y="' + (y0 - 34) + '" width="132" height="68" rx="10" fill="#1D4ED8"/><foreignObject x="' + (x1 + 6) + '" y="' + (y0 - 30) + '" width="120" height="60"><div xmlns="http://www.w3.org/1999/xhtml" style="color:#fff;font:600 11px Inter,sans-serif;line-height:1.25;overflow:hidden;height:60px;display:flex;align-items:center">' + esc(String(kepala).slice(0, 90)) + '</div></foreignObject>';
  KAT.forEach(function (k, i) {
    var atas = i < 3, x = 80 + (i % 3) * 140, yU = atas ? 30 : H - 30;
    out += '<line x1="' + x + '" y1="' + yU + '" x2="' + (x + 70) + '" y2="' + y0 + '" stroke="#7C3AED" stroke-width="2"/><text x="' + x + '" y="' + (atas ? yU - 8 : yU + 18) + '" font-size="12" font-weight="700" fill="#5700C0">' + k + '</text>';
    (fb[k] || []).slice(0, 3).forEach(function (c, j) { var t = (j + 1) / 4, cx = x + 70 * t, cy = yU + (y0 - yU) * t; out += '<line x1="' + (cx - 46) + '" y1="' + cy + '" x2="' + cx + '" y2="' + cy + '" stroke="#C4C5D7"/><text x="' + (cx - 48) + '" y="' + (cy - 3) + '" font-size="10" fill="#434655">' + esc(String(c).slice(0, 22)) + '</text>'; });
  });
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagram fishbone">' + out + '</svg>';
}
