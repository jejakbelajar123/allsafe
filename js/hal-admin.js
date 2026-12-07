/* ============================================================================
   ALLSAFE HSE — Panel Superadmin: Pengguna (impor Excel), Peran & Matriks Izin
   dinamis, Zona (geofencing di peta), Pengaturan, Notifikasi (Fonnte/email,
   matriks kejadian, blast WA, antrean), Template Dokumen, Pengumuman, Audit Log.
   ========================================================================== */
var TAB_ADMIN = [['pengguna', 'users', 'Pengguna', 1], ['peran', 'key-round', 'Peran & Izin', 1], ['zona', 'map', 'Zona Kerja', 1], ['pengaturan', 'settings', 'Pengaturan', 1], ['notifikasi', 'send', 'Notifikasi & Blast', 2], ['template', 'file-text', 'Template Dokumen', 2], ['pengumuman', 'megaphone', 'Pengumuman', 2], ['audit', 'history', 'Audit Log', 1]];
Router.daftar('admin', { judul: 'Pengaturan', menu: 'admin', kerangka: 'tabel', bolehTanpaIzin: function () { return Sesi.level() <= 2; }, tanpaSegarDiam: true,
  muat: function () { return [['admin.users', {}]]; },
  render: function (ctx) {
    if (Sesi.level() > 2) { ctx.el.innerHTML = '<div class="kartu p">' + UI.kosong('lock', 'Khusus administrator', '') + '</div>'; return; }
    var lvl = Sesi.level(), tabs = TAB_ADMIN.filter(function (t) { return lvl <= t[3]; }), st = ctx.st;
    st.tab = ctx.q.tab && tabs.some(function (t) { return t[0] === ctx.q.tab; }) ? ctx.q.tab : (st.tab && tabs.some(function (t) { return t[0] === st.tab; }) ? st.tab : tabs[0][0]);
    var kepala = '<div class="hal-h"><div><h1>' + (lvl === 1 ? 'Panel Superadmin' : 'Pengaturan HSE') + '</h1><p>Kelola pengguna, peran & izin, zona geofencing, notifikasi, template dokumen, dan audit.</p></div></div><div class="tab">' + tabs.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '">' + ik(t[1], 's') + t[2] + '</button>'; }).join('') + '</div><div id="isiAdmin"></div>';
    ctx.on('click', '[data-tab]', function () { st.tab = this.getAttribute('data-tab'); location.hash = '#/admin?tab=' + st.tab; });
    var f = { pengguna: admPengguna, peran: admPeran, zona: admZona, pengaturan: admPengaturan, notifikasi: admNotif, template: admTemplate, pengumuman: admPengumuman, audit: admAudit }[st.tab];
    var w = document.createElement('div');
    return f(ctx, w).then(function () { if (ctx.basi()) return; ctx.el.innerHTML = kepala; $('#isiAdmin', ctx.el).appendChild(w); });
  } });

function admPengguna(ctx, w) {
  return Promise.all([Q('admin.users', {}), Q('admin.roles', {})]).then(function (h) {
    var rows = h[0], roles = h[1].roles;
    w.innerHTML = '<div class="kartu" id="tblUser"></div>';
    UI.tabel($('#tblUser', w), { st: ctx.st.u = ctx.st.u || {}, baris: rows, cari: ['nama', 'nik', 'jabatan', 'email'], ekspor: 'Pengguna',
      alat: '<button class="btn garis kecil" id="btnImpor">' + ik('upload', 's') + 'Impor dari Excel</button><button class="btn pri kecil" id="btnUserBaru">' + ik('user-plus', 's') + 'Pengguna baru</button>',
      filter: [{ k: 'role', label: 'Semua peran', opsi: [{ v: 'SUPERADMIN', l: 'Superadmin' }].concat(roles.map(function (r) { return { v: r.id, l: r.nama }; })) }, { k: 'status', label: 'Semua status', opsi: ['Aktif', 'Nonaktif'] }],
      kolom: [{ k: 'nama', label: 'Pengguna', render: function (u) { return '<span class="baris">' + UI.avatar(u.nama, 's') + '<span><b>' + esc(u.nama) + '</b><br><span class="redup kecil">' + esc(u.nik) + ' · ' + esc(u.jabatan) + '</span></span></span>'; } }, { k: 'role_nama', label: 'Peran' }, { k: 'zona', label: 'Zona', render: function (u) { return '<span class="kecil">' + (u.zona ? u.zona.split(',').map(UI.namaZona).map(esc).join(', ') : '-') + '</span>'; } },
        { k: 'hp', label: 'Kontak', render: function (u) { return '<span class="kecil">' + esc(u.hp || '-') + '<br>' + esc(u.email || '') + '</span>'; } }, { k: 'status', label: 'Status', render: function (u) { return UI.bdg(u.status === 'Aktif' ? 'Aktif' : 'Nonaktif', u.status) + (u.terkunci ? ' <span class="bdg mer">Terkunci</span>' : ''); } },
        { k: '', label: '', urut: false, render: function (u) { return '<button class="btn garis kecil" data-reset="' + u.id + '">' + ik('key-round', 's') + 'Reset PIN</button>'; } }],
      klik: function (u) { formUserAdmin(u, roles); } });
    w.addEventListener('click', function (e) {
      var b = e.target.closest('[data-reset]');
      if (b) { var u = rows.filter(function (x) { return x.id === b.getAttribute('data-reset'); })[0]; Modal.konfirmasi('Reset PIN ' + u.nama + '?', 'PIN baru dibuat acak dan semua sesi pengguna ini berakhir.', { tombol: 'Reset PIN' }).then(function (y) { if (y) T('admin.users.resetPin', { id: u.id }).then(function (r) { tampilPin('PIN baru', r.nama, r.nik, r.pin); Router.muatUlang(); }, function (er) { Toast.gagal(er.message); }); }); }
      if (e.target.closest('#btnUserBaru')) formUserAdmin(null, roles);
      if (e.target.closest('#btnImpor')) formImpor(roles);
    });
  });
}
function formUserAdmin(u, roles) {
  var m = Modal.buka({ judul: u ? 'Ubah pengguna' : 'Pengguna baru', isi: '<form class="tumpuk" id="fUser"><div class="grid2">' + UI.fld('NIK / Username', UI.inp('nik', u && u.nik), { nama: 'nik', wajib: true }) + UI.fld('Nama', UI.inp('nama', u && u.nama), { nama: 'nama', wajib: true }) + UI.fld('Jabatan', UI.inp('jabatan', u && u.jabatan)) + UI.fld('Peran', '<select name="role">' + UI.opsi(roles.map(function (r) { return { v: r.id, l: r.nama + ' (L' + r.level + ')' }; }).concat(u && u.role === 'SUPERADMIN' ? [{ v: 'SUPERADMIN', l: 'Superadmin' }] : []), u ? u.role : 'PEKERJA') + '</select>', { nama: 'role' }) +
    UI.fld('Perusahaan', UI.inp('perusahaan', u && u.perusahaan)) + UI.fld('No. HP / WA', UI.inp('hp', u && u.hp, 'inputmode="tel"')) + UI.fld('Email', UI.inp('email', u && u.email, 'type="email"')) + UI.fld('Induction', UI.inp('induksi', u && u.induksi, 'type="date"')) + '</div>' +
    '<div class="fld"><label>Zona tugas</label><div class="chip-pilih">' + (Sesi.boot.zona || []).map(function (z) { var on = u && String(u.zona).split(',').indexOf(z.id) > -1; return '<label class="cek' + (on ? ' on' : '') + '" style="padding:8px 12px"><input type="checkbox" name="zona" data-multi value="' + z.id + '"' + (on ? ' checked' : '') + '>' + esc(z.nama) + '</label>'; }).join('') + '</div></div>' + (u ? UI.fld('Status', '<select name="status">' + UI.opsi(['Aktif', 'Nonaktif'], u.status) + '</select>', { bantu: 'Menonaktifkan akan mengakhiri semua sesi pengguna ini.' }) : '<div class="catatan info">' + ik('info') + '<span>PIN acak 6 digit dibuat otomatis dan ditampilkan sekali setelah disimpan.</span></div>') + '</form>',
    kaki: '<button class="btn garis" data-tutup>Batal</button><button class="btn pri" id="btnSimpanUser">Simpan</button>' });
  $('#btnSimpanUser', m.el).onclick = function () { var f = $('#fUser', m.el), v = UI.ambilForm(f); if (u) v.id = u.id; UI.proses(this, function () { return T('admin.users.simpan', v).then(function (r) { m.tutup(); Toast.ok('Pengguna disimpan.'); if (r.pin) tampilPin('Akun dibuat', v.nama, v.nik, r.pin); Router.muatUlang(); }); }, f); };
}
function formImpor(roles) {
  var m = Modal.buka({ judul: 'Impor pengguna dari Excel', kelas: 'lebar', isi: '<div class="tumpuk"><div class="catatan info">' + ik('info') + '<span>Di Excel/Google Sheets, blok tabel <b>termasuk baris judul</b> lalu salin (Ctrl+C) dan tempel di bawah. Kolom yang dikenali: <b>NIK, Nama, Jabatan, Peran, Perusahaan, Zona, HP, Email</b>. NIK yang sudah ada akan diperbarui (aman diulang).</span></div><textarea class="inp" id="tsv" rows="10" style="height:220px;padding:12px;font-family:ui-monospace,monospace;font-size:12px" placeholder="NIK&#9;Nama&#9;Jabatan&#9;Peran&#9;Perusahaan&#9;Zona&#9;HP&#9;Email"></textarea><div id="hasilImpor"></div></div>',
    kaki: '<button class="btn garis" data-tutup>Tutup</button><button class="btn garis" id="btnPindai">' + ik('search', 's') + 'Pindai (uji coba)</button><button class="btn pri" id="btnImporJalan" disabled>Impor sekarang</button>' });
  var urai = function () {
    var baris = $('#tsv', m.el).value.replace(/\r/g, '').split('\n').filter(function (x) { return x.trim(); }); if (baris.length < 2) return [];
    var pem = baris[0].indexOf('\t') > -1 ? '\t' : (baris[0].indexOf(';') > -1 ? ';' : ','), kepala = baris[0].split(pem).map(function (k) { return k.trim().toLowerCase().replace(/[^a-z]/g, ''); });
    var peta = { nik: 'nik', username: 'nik', nama: 'nama', namalengkap: 'nama', jabatan: 'jabatan', peran: 'role', role: 'role', perusahaan: 'perusahaan', subkon: 'perusahaan', zona: 'zona', hp: 'hp', nohp: 'hp', wa: 'hp', email: 'email' };
    return baris.slice(1).map(function (b) { var o = {}; b.split(pem).forEach(function (v, i) { var k = peta[kepala[i]]; if (k) o[k] = v.trim(); }); return o; });
  };
  var jalan = function (dry, btn) { var rows = urai(); if (!rows.length) { Toast.peringatan('Tempel tabel beserta baris judulnya.'); return; }
    UI.proses(btn, function () { return T('admin.users.impor', { rows: rows, dryRun: dry }).then(function (r) {
      $('#hasilImpor', m.el).innerHTML = '<div class="catatan ' + (r.galat.length ? 'peringatan' : 'ok') + '">' + ik(dry ? 'search' : 'circle-check') + '<span>' + (dry ? 'Hasil pindai: ' : 'Selesai: ') + '<b>' + r.tambah + '</b> baru, <b>' + r.ubah + '</b> diperbarui, ' + r.lewati + ' dilewati.' + (r.galat.length ? '<br>' + r.galat.slice(0, 8).map(esc).join('<br>') : '') + '</span></div>' +
        (r.pinBaru && r.pinBaru.length ? '<div class="kartu ps" style="margin-top:10px"><div class="baris antara"><b>PIN akun baru (tampil sekali)</b><button class="btn garis kecil" id="xPin">' + ik('file-spreadsheet', 's') + 'Unduh Excel</button></div><div class="tbl-wrap" style="max-height:220px;overflow:auto"><table class="tbl"><tr><th>NIK</th><th>Nama</th><th>PIN</th></tr>' + r.pinBaru.map(function (p) { return '<tr><td>' + esc(p.nik) + '</td><td>' + esc(p.nama) + '</td><td class="mono">' + esc(p.pin) + '</td></tr>'; }).join('') + '</table></div></div>' : '');
      $('#btnImporJalan', m.el).disabled = !dry || !(r.tambah + r.ubah);
      var x = $('#xPin', m.el); if (x) x.onclick = function () { Ekspor.xlsx('PIN Pengguna Baru', ['NIK', 'Nama', 'PIN'], r.pinBaru.map(function (p) { return [p.nik, p.nama, p.pin]; })); };
      if (!dry) Data.hapusSemua();
    }); }); };
  $('#btnPindai', m.el).onclick = function () { jalan(true, this); };
  $('#btnImporJalan', m.el).onclick = function () { jalan(false, this); };
}

function admPeran(ctx, w) {
  return Q('admin.roles', {}).then(function (d) {
    var st = ctx.st; st.role = st.role || (d.roles[1] || d.roles[0]).id;
    var r = d.roles.filter(function (x) { return x.id === st.role; })[0] || d.roles[0], modul = d.modul.filter(function (m) { return m.k !== 'admin'; }), A = ['V', 'C', 'E', 'A', 'D'];
    w.innerHTML = '<div class="baris wrap" style="margin-bottom:14px">' + d.roles.map(function (x) { return '<button class="chip ' + (x.id === r.id ? 'on' : '') + '" data-role="' + x.id + '">' + esc(x.nama) + ' <span class="kecil" style="opacity:.7">' + x.pengguna + '</span></button>'; }).join('') + '<button class="chip" id="btnPeranBaru">' + ik('plus', 's') + 'Peran baru</button></div>' +
      '<div class="kartu"><div class="tbl-alat"><div class="isi-penuh"><b>' + esc(r.nama) + '</b> <span class="redup kecil">Level ' + r.level + ' · ' + esc(r.deskripsi || '') + '</span></div><span class="redup kecil">V=Lihat · C=Buat · E=Ubah · A=Setujui/Validasi · D=Hapus</span><button class="btn pri kecil" id="btnSimpanIzin">' + ik('check', 's') + 'Simpan izin</button></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Modul</th>' + A.map(function (a) { return '<th style="text-align:center">' + a + '</th>'; }).join('') + '<th>Cakupan data</th></tr></thead><tbody>' + modul.map(function (m) { var t = r.izin[m.k] || '', a = t.split('@')[0], s = t.split('@')[1] || 'OWN'; return '<tr data-mod="' + m.k + '"><td><span class="baris">' + ik(m.ikon, 's') + '<b>' + esc(m.label) + '</b></span></td>' + A.map(function (x) { return '<td style="text-align:center"><input type="checkbox" data-a="' + x + '"' + (a.indexOf(x) > -1 ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--pri)"></td>'; }).join('') + '<td><select class="inp" data-scope style="height:34px;width:auto">' + UI.opsi([{ v: 'ALL', l: 'Semua data' }, { v: 'ZONE', l: 'Zona tugas' }, { v: 'OWN', l: 'Milik sendiri' }], s) + '</select></td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<p class="redup kecil" style="margin-top:10px">Perubahan berlaku pada permintaan berikutnya (paling lambat ±5 menit karena cache). Superadmin selalu memiliki akses penuh; Panel Admin hanya untuk Superadmin.</p>';
    w.addEventListener('click', function (e) {
      var b = e.target.closest('[data-role]'); if (b) { st.role = b.getAttribute('data-role'); Router.muatUlang(); return; }
      if (e.target.closest('#btnSimpanIzin')) { var izin = {}; $$('tr[data-mod]', w).forEach(function (tr) { var a = $$('[data-a]', tr).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-a'); }).join(''); izin[tr.getAttribute('data-mod')] = a ? a + '@' + $('[data-scope]', tr).value : ''; });
        UI.proses(e.target.closest('#btnSimpanIzin'), function () { return T('admin.roles.simpan', { id: r.id, nama: r.nama, level: r.level, deskripsi: r.deskripsi, izin: izin }).then(function () { Toast.ok('Matriks izin ' + r.nama + ' disimpan.'); Router.muatUlang(); }); }); }
      if (e.target.closest('#btnPeranBaru')) { var m = Modal.buka({ judul: 'Peran / jabatan baru', isi: '<form class="tumpuk" id="fPeran">' + UI.fld('Kode', '<input name="id" placeholder="mis. FOREMAN">', { nama: 'id', wajib: true, bantu: 'Huruf besar & garis bawah.' }) + UI.fld('Nama peran', '<input name="nama" placeholder="mis. Foreman">', { nama: 'nama', wajib: true }) + UI.fld('Level', '<select name="level">' + UI.opsi([{ v: 2, l: '2 — HSE Management' }, { v: 3, l: '3 — Area / Construction' }, { v: 4, l: '4 — Pekerja' }, { v: 5, l: '5 — Viewer' }], 3) + '</select>') + UI.fld('Deskripsi', '<input name="deskripsi">') + UI.fld('Salin izin dari', '<select name="salin">' + UI.opsi(d.roles.map(function (x) { return { v: x.id, l: x.nama }; }), 'AREA') + '</select>') + '</form>', kaki: '<button class="btn garis" data-tutup>Batal</button><button class="btn pri" id="btnBuatPeran">Buat peran</button>' });
        $('#btnBuatPeran', m.el).onclick = function () { var v = UI.ambilForm($('#fPeran', m.el)), sumber = d.roles.filter(function (x) { return x.id === v.salin; })[0]; UI.proses(this, function () { return T('admin.roles.simpan', { id: v.id, nama: v.nama, level: v.level, deskripsi: v.deskripsi, izin: sumber ? sumber.izin : {} }).then(function (res) { m.tutup(); st.role = res.id; Toast.ok('Peran dibuat.'); Router.muatUlang(); }); }, $('#fPeran', m.el)); }; }
    });
  });
}

function admZona(ctx, w) {
  return Q('admin.zona', {}).then(function (rows) {
    var st = ctx.st, z = rows.filter(function (x) { return x.id === st.zona; })[0] || null, cur = z ? Object.assign({}, z) : { id: '', nama: '', area: '', lat: rows[0] ? rows[0].lat : -6.2, lng: rows[0] ? rows[0].lng : 106.8166, radius: 50, aktif: true };
    w.innerHTML = '<div class="dua-kolom"><div class="kartu ps"><div class="peta tinggi" id="petaZona"></div><p class="redup kecil" style="margin-top:8px">' + ik('info', 's') + ' Klik peta untuk memindahkan titik pusat zona. Lingkaran = radius absen TBT.</p></div><div class="tumpuk"><section class="kartu p"><div class="kartu-h"><h2>' + (z ? 'Ubah ' + esc(z.nama) : 'Zona baru') + '</h2>' + (z ? '<button class="btn hantu kecil" id="zBaru">' + ik('plus', 's') + 'Baru</button>' : '') + '</div><form class="tumpuk" id="fZona">' + UI.fld('Nama zona', UI.inp('nama', cur.nama, 'placeholder="Zona A — Pipe Rack"'), { nama: 'nama', wajib: true }) + UI.fld('Area / proyek', UI.inp('area', cur.area)) +
      '<div class="grid2">' + UI.fld('Latitude', UI.inp('lat', cur.lat, 'inputmode="decimal"'), { nama: 'lat' }) + UI.fld('Longitude', UI.inp('lng', cur.lng, 'inputmode="decimal"')) + '</div>' + '<div class="fld" data-f="radius"><label>Radius absen: <b id="lblRad">' + cur.radius + ' m</b></label><input type="range" name="radius" min="10" max="500" step="5" value="' + cur.radius + '" style="width:100%;accent-color:var(--pri)"><span class="bantu">Disarankan 30–80 m. Terlalu kecil membuat absen sulit karena akurasi GPS.</span></div>' +
      '<label class="cek"><input type="checkbox" name="aktif"' + (cur.aktif ? ' checked' : '') + '><span>Zona aktif</span></label><div class="baris"><button class="btn pri" id="btnSimpanZona">' + ik('check', 's') + 'Simpan zona</button><button type="button" class="btn garis" id="btnLokSaya">' + ik('crosshair', 's') + 'Lokasi saya</button></div></form></section>' +
      '<section class="kartu p"><h3 style="margin-bottom:10px">Daftar zona</h3><div class="daftar">' + rows.map(function (x) { return '<button class="item klik" data-zona="' + x.id + '" style="text-align:left;' + (z && z.id === x.id ? 'border-color:var(--pri)' : '') + '"><span class="kotak-ik ' + (x.aktif ? 'bir' : 'abu') + '">' + ik('map-pin') + '</span><span class="isi-penuh"><b>' + esc(x.nama) + '</b><br><span class="redup kecil">' + x.id + ' · r ' + x.radius + ' m · ' + x.pekerja + ' pekerja</span></span>' + (x.aktif ? '' : '<span class="bdg abu">Nonaktif</span>') + '</button>'; }).join('') + '</div></section></div></div>';
    var f = $('#fZona', w), peta = null, lingkar = null, pin = null;
    var sinkron = function () { var v = UI.ambilForm(f); cur.lat = +v.lat; cur.lng = +v.lng; cur.radius = +v.radius; $('#lblRad', w).textContent = cur.radius + ' m'; if (peta && lingkar) { lingkar.setLatLng([cur.lat, cur.lng]).setRadius(cur.radius); pin.setLatLng([cur.lat, cur.lng]); } };
    f.addEventListener('input', sinkron);
    ctx.nanti(function () { Peta.buat($('#petaZona'), [cur.lat, cur.lng], 17).then(function (m) {
      peta = m; rows.forEach(function (x) { if (!z || x.id !== z.id) Peta.zona(m, x, { warna: '#64748B' }); });
      lingkar = L.circle([cur.lat, cur.lng], { radius: cur.radius, color: '#1D4ED8', weight: 2, dashArray: '6 6', fillOpacity: .15 }).addTo(m); pin = L.marker([cur.lat, cur.lng]).addTo(m);
      m.on('click', function (e) { $('[name=lat]', f).value = e.latlng.lat.toFixed(6); $('[name=lng]', f).value = e.latlng.lng.toFixed(6); sinkron(); });
    }).catch(function () { $('#petaZona').innerHTML = '<div class="kosong">Peta tidak dapat dimuat. Isi koordinat secara manual.</div>'; }); });
    w.addEventListener('click', function (e) {
      var b = e.target.closest('[data-zona]'); if (b) { st.zona = b.getAttribute('data-zona'); Router.muatUlang(); return; }
      if (e.target.closest('#zBaru')) { st.zona = ''; Router.muatUlang(); }
      if (e.target.closest('#btnLokSaya')) Lokasi.ambil().then(function (p) { $('[name=lat]', f).value = p.lat.toFixed(6); $('[name=lng]', f).value = p.lng.toFixed(6); sinkron(); if (peta) peta.setView([p.lat, p.lng], 17); }, function (er) { Toast.gagal(er.message); });
    });
    f.onsubmit = function (e) { e.preventDefault(); var v = UI.ambilForm(f); if (z) v.id = z.id; UI.proses($('#btnSimpanZona', w), function () { return T('admin.zona.simpan', v).then(function (r) { st.zona = r.id; Toast.ok('Zona disimpan.'); return Sesi.muatBoot().then(function () { Router.muatUlang(); }); }); }, f); };
  });
}

function admPengaturan(ctx, w) {
  return Q('admin.setting', {}).then(function (rows) {
    var v = {}; rows.forEach(function (r) { v[r.id] = r; });
    var grup = [['Identitas', ['nama_perusahaan', 'nama_proyek', 'slogan', 'alamat', 'telepon', 'website', 'app_url']], ['Lapangan & GPS', ['gps_akurasi_maks', 'jam_kerja_default', 'gas_test_wajib']], ['CAPA (due date default, hari)', ['due_high', 'due_medium', 'due_low']], ['KPI & man-hours', ['ltifr_basis', 'trir_basis', 'mh_awal', 'tgl_mulai_proyek']], ['Pengingat & ringkasan', ['sertifikat_alert', 'email_ringkasan']]];
    w.innerHTML = '<form class="tumpuk" id="fSet">' + grup.map(function (g) { return '<section class="kartu p"><h2 style="margin-bottom:14px">' + g[0] + '</h2><div class="grid2">' + g[1].map(function (k) { var r = v[k] || { value: '', ket: k }; return UI.fld(r.ket, '<input name="' + k + '" value="' + esc(r.value) + '"' + (k === 'tgl_mulai_proyek' ? ' type="date"' : '') + '>', { bantu: k }); }).join('') + '</div></section>'; }).join('') +
      '<div class="catatan info">' + ik('info') + '<span><b>app_url</b> wajib diisi dengan alamat frontend (GitHub Pages) agar QR verifikasi PTW dan tautan di WhatsApp/email dapat dibuka.</span></div><div><button class="btn pri" id="btnSimpanSet">' + ik('check', 's') + 'Simpan pengaturan</button></div></form>';
    var f = $('#fSet', w);
    f.onsubmit = function (e) { e.preventDefault(); UI.proses($('#btnSimpanSet', w), function () { return T('admin.setting.simpan', { values: UI.ambilForm(f) }).then(function () { Toast.ok('Pengaturan disimpan.'); return Sesi.muatBoot(); }); }, f); };
  });
}

function admNotif(ctx, w) {
  var lvl = Sesi.level();
  return Promise.all([Q('admin.antrean', {}, { ttl: 5000 }), lvl === 1 ? Q('admin.setting', {}) : Promise.resolve([]), lvl === 1 ? Q('admin.rahasia', {}).catch(function () { return { tersedia: false }; }) : Promise.resolve(null), Q('admin.roles', {}).catch(function () { return { roles: [] }; })]).then(function (h) {
    var a = h[0], set = {}, rh = h[2], roles = h[3].roles; h[1].forEach(function (r) { set[r.id] = r.value; });
    var mat = lvl === 1 ? JSON.parse(set.__events || '{}') : {};
    var html = '';
    if (lvl === 1) {
      var tok = rh && rh.kunci ? rh.kunci.FONNTE_TOKEN : null;
      html += '<div class="dua-kolom" style="margin-bottom:20px"><section class="kartu p"><h2 style="margin-bottom:6px">Saluran notifikasi</h2><p class="redup kecil" style="margin-bottom:14px">Dua lapis saklar: saluran utama + matriks per kejadian. Pengiriman diproses antrean tiap menit (tidak memperlambat aplikasi).</p>' +
        '<div class="tumpuk r"><label class="cek' + (set.notif_wa_aktif === 'on' ? ' on' : '') + '"><input type="checkbox" id="swWa"' + (set.notif_wa_aktif === 'on' ? ' checked' : '') + '><span><b>WhatsApp (Fonnte)</b><br><span class="redup kecil">Batch ' + esc(set.wa_batch) + ' pesan/menit · jeda ' + esc(set.wa_jeda) + ' dtk</span></span></label><label class="cek' + (set.notif_email_aktif === 'on' ? ' on' : '') + '"><input type="checkbox" id="swEm"' + (set.notif_email_aktif === 'on' ? ' checked' : '') + '><span><b>Email (Gmail)</b><br><span class="redup kecil">Sisa kuota hari ini: ' + (rh && rh.kuota_email !== undefined ? rh.kuota_email : '—') + '</span></span></label></div>' +
        '<div class="grid2" style="margin-top:12px">' + UI.fld('Batch WA per menit', '<input id="waBatch" class="inp" type="number" min="5" max="50" value="' + esc(set.wa_batch) + '">') + UI.fld('Jeda antar pesan (dtk)', '<input id="waJeda" class="inp" type="number" min="2" max="15" value="' + esc(set.wa_jeda) + '">') + '</div></section>' +
        '<section class="kartu p"><h2 style="margin-bottom:6px">Token Fonnte</h2><p class="redup kecil" style="margin-bottom:12px">Disimpan di <b>Script Properties</b> server — tidak pernah dikirim utuh ke browser.</p>' + (rh && rh.tersedia ? '<div class="catatan ' + (tok && tok.ada ? 'ok' : 'peringatan') + '" style="margin-bottom:12px">' + ik(tok && tok.ada ? 'lock' : 'triangle-alert') + '<span>' + (tok && tok.ada ? 'Tersimpan: <b class="mono">' + esc(tok.samaran) + '</b>' : 'Belum diisi — WA tidak akan terkirim.') + '</span></div>' + UI.fld('Token baru', '<input id="inTok" class="inp" type="password" autocomplete="off" placeholder="Tempel token dari fonnte.com → Device">', { bantu: 'Kosongkan = tidak berubah. Ketik __HAPUS__ untuk menghapus.' }) + '<div style="margin-top:10px"><button class="btn pri" id="btnTok">' + ik('key-round', 's') + 'Simpan token</button></div>' : '<p class="redup">Tersedia setelah backend Google Apps Script terhubung (bukan mode demo).</p>') + '</section></div>' +
        '<section class="kartu" style="margin-bottom:20px"><div class="kartu-h" style="padding:18px 20px 0"><h2>Matriks kejadian</h2><button class="btn pri kecil" id="btnMat">Simpan matriks</button></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kejadian</th><th style="text-align:center">WhatsApp</th><th style="text-align:center">Email</th></tr></thead><tbody>' + Object.keys(mat).filter(function (k) { return k !== 'BLAST'; }).map(function (k) { return '<tr data-ev="' + k + '"><td><b>' + esc(mat[k].label) + '</b><br><span class="redup kecil mono">' + k + '</span></td><td style="text-align:center"><input type="checkbox" data-c="wa"' + (mat[k].wa ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--hij-2)"></td><td style="text-align:center"><input type="checkbox" data-c="email"' + (mat[k].email ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--pri)"></td></tr>'; }).join('') + '</tbody></table></div></section>';
    }
    html += '<div class="dua-kolom"><section class="kartu p"><h2 style="margin-bottom:6px">Blast WhatsApp</h2><p class="redup kecil" style="margin-bottom:14px">Pengumuman keselamatan massal. Dikirim bertahap per batch dengan jeda acak (anti-banned).</p><form class="tumpuk" id="fBlast">' + UI.fld('Judul', '<input name="judul" placeholder="mis. Peringatan cuaca ekstrem">', { nama: 'judul', wajib: true }) + UI.fld('Pesan', '<textarea name="pesan" rows="5" placeholder="Halo {nama}, …"></textarea>', { nama: 'pesan', wajib: true, bantu: '{nama} diganti nama penerima.' }) +
      '<div class="grid2">' + UI.fld('Peran', '<select name="role" multiple style="height:110px">' + roles.map(function (r) { return '<option value="' + r.id + '">' + esc(r.nama) + '</option>'; }).join('') + '</select>', { bantu: 'Kosong = semua.' }) + UI.fld('Zona', '<select name="zona" multiple style="height:110px">' + (Sesi.boot.zona || []).map(function (z) { return '<option value="' + z.id + '">' + esc(z.nama) + '</option>'; }).join('') + '</select>', { bantu: 'Kosong = semua.' }) + '</div>' +
      '<div class="baris"><button type="button" class="btn garis" id="btnHitung">Hitung penerima</button><button class="btn hij" id="btnBlast">' + ik('send', 's') + 'Kirim blast</button><span id="nBlast" class="redup kecil"></span></div></form></section>' +
      '<section class="kartu p"><div class="kartu-h"><h2>Antrean pengiriman</h2><button class="btn hantu kecil" id="btnSegarAntre">' + ik('refresh-cw', 's') + '</button></div><div class="grid4" style="grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px">' + ['Antri', 'Terkirim', 'Gagal', 'Batal'].map(function (s) { return '<div class="stat" style="padding:10px"><span class="lbl">' + s + '</span><span class="nilai" style="font-size:20px">' + (a.status[s] || 0) + '</span></div>'; }).join('') + '</div>' +
      '<div class="daftar" style="max-height:360px;overflow:auto">' + (a.terbaru.length ? a.terbaru.slice(0, 30).map(function (r) { return '<div class="item" style="padding:8px 10px"><span class="kotak-ik ' + (r.kanal === 'WA' ? 'hij' : 'bir') + '" style="width:32px;height:32px">' + ik(r.kanal === 'WA' ? 'phone' : 'mail', 's') + '</span><span class="isi-penuh kecil"><b>' + esc(r.nama || r.tujuan) + '</b> · ' + esc(r.event) + '<br><span class="redup">' + esc(r.tujuan) + ' · ' + F.tglJam(r.dibuat) + (r.respon ? ' · ' + esc(r.respon) : '') + '</span></span>' + UI.bdg(r.status) + '</div>'; }).join('') : '<p class="redup kecil">Antrean kosong.</p>') + '</div></section></div>';
    w.innerHTML = html;
    var simpanSet = function (btn, values) { return UI.proses(btn, function () { return T('admin.setting.simpan', { values: values }).then(function () { Toast.ok('Disimpan.'); Router.muatUlang(); }); }); };
    w.addEventListener('change', function (e) { if (e.target.id === 'swWa' || e.target.id === 'swEm') simpanSet(e.target, e.target.id === 'swWa' ? { notif_wa_aktif: e.target.checked ? 'on' : 'off' } : { notif_email_aktif: e.target.checked ? 'on' : 'off' }); if (e.target.id === 'waBatch' || e.target.id === 'waJeda') simpanSet(e.target, { wa_batch: $('#waBatch', w).value, wa_jeda: $('#waJeda', w).value }); });
    w.addEventListener('click', function (e) {
      if (e.target.closest('#btnTok')) { var b = e.target.closest('#btnTok'); UI.proses(b, function () { return T('admin.rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: $('#inTok', w).value }).then(function () { Toast.ok('Token disimpan di Script Properties.'); Data.hapusSemua(); Router.muatUlang(); }); }); }
      if (e.target.closest('#btnMat')) { var o = {}; $$('tr[data-ev]', w).forEach(function (tr) { o[tr.getAttribute('data-ev')] = { wa: $('[data-c=wa]', tr).checked, email: $('[data-c=email]', tr).checked }; }); simpanSet(e.target.closest('#btnMat'), { notif_matriks: JSON.stringify(o) }); }
      if (e.target.closest('#btnSegarAntre')) { Data.hapusSemua(); Router.muatUlang(); }
      if (e.target.closest('#btnHitung')) { var v = UI.ambilForm($('#fBlast', w)); T('admin.blast', { judul: v.judul || 'x', pesan: v.pesan || 'x', role: v.role, zona: v.zona, dryRun: true }).then(function (r) { $('#nBlast', w).textContent = r.total + ' penerima dengan nomor WA valid'; }, function (er) { $('#nBlast', w).textContent = er.message; }); }
    });
    $('#fBlast', w).onsubmit = function (e) { e.preventDefault(); var f = this, v = UI.ambilForm(f); Modal.konfirmasi('Kirim blast WhatsApp?', 'Pesan masuk antrean dan dikirim bertahap. Pastikan isi pesan sudah benar.', { tombol: 'Kirim' }).then(function (y) { if (y) UI.proses($('#btnBlast', w), function () { return T('admin.blast', { judul: v.judul, pesan: v.pesan, role: v.role, zona: v.zona }).then(function (r) { Toast.ok(r.total + ' pesan masuk antrean.'); f.reset(); Router.muatUlang(); }); }, f); }); };
  });
}

function admTemplate(ctx, w) {
  return Q('admin.template', {}).catch(function () { return []; }).then(function (rows) {
    w.innerHTML = '<div class="catatan info" style="margin-bottom:16px">' + ik('info') + '<span><b>Mesin dokumen.</b> Desain PDF resmi (PTW ber-QR & laporan) diambil dari Google Docs. Salin template, ubah tampilannya sesuka Anda (logo, kop, warna), pertahankan placeholder <code>{{KUNCI}}</code>, lalu tempel URL Docs baru dan tekan <b>Pindai</b>. Pengubah: <code>|kapital</code> <code>|tanggal:dd/MM/yyyy</code> <code>|bawaan:teks</code>.</span></div>' +
      (rows.length ? '<div class="grid2">' + rows.map(function (t) { return '<section class="kartu p tumpuk"><div class="baris antara"><div><h2>' + esc(t.nama) + '</h2><p class="redup kecil">' + esc(t.kode) + ' · versi ' + t.versi + ' · ' + t.bidang.length + ' placeholder</p></div><a class="btn garis kecil" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + ik('external-link', 's') + 'Buka Docs</a></div>' +
        UI.fld('Ganti dengan Google Docs lain (URL)', '<input class="inp" data-url="' + t.kode + '" placeholder="https://docs.google.com/document/d/…/edit">') + '<div class="baris"><button class="btn pri kecil" data-pindai="' + t.kode + '">' + ik('scan-line', 's') + 'Pindai</button></div>' +
        '<details><summary class="kecil tebal" style="cursor:pointer">Placeholder yang tersedia</summary><div class="baris wrap" style="gap:6px;margin-top:8px">' + t.kunci_tersedia.map(function (k) { var ada = t.bidang.some(function (b) { return b.kunci === k; }); return '<span class="chip lembut mono" style="' + (ada ? '' : 'opacity:.55') + '">{{' + k + '}}</span>'; }).join('') + '</div></details></section>'; }).join('') + '</div>'
        : '<div class="kartu p">' + UI.kosong('file-text', 'Template tersedia di server', 'Mesin dokumen Google Docs aktif setelah backend Apps Script terhubung. Di mode demo, gunakan tombol Cetak.') + '</div>');
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-pindai]'); if (!b) return; var k = b.getAttribute('data-pindai'); UI.proses(b, function () { return T('admin.template.pindai', { kode: k, fileId: $('[data-url="' + k + '"]', w).value.trim() }).then(function (r) { Toast.ok(r.bidang.length + ' placeholder terbaca.' + (r.peringatan ? ' ' + r.peringatan : '')); Data.hapusSemua(); Router.muatUlang(); }); }); });
  });
}

function admPengumuman(ctx, w) {
  return Q('admin.pengumuman', {}).then(function (rows) {
    w.innerHTML = '<div class="dua-kolom"><section class="kartu p"><h2 style="margin-bottom:14px">Pengumuman baru</h2><form class="tumpuk" id="fPg">' + UI.fld('Judul', '<input name="judul">', { nama: 'judul', wajib: true }) + UI.fld('Isi', '<textarea name="isi" rows="4"></textarea>', { nama: 'isi', wajib: true }) + '<div class="grid2">' + UI.fld('Tampil mulai', '<input type="date" name="mulai" value="' + F.iso() + '">') + UI.fld('Sampai', '<input type="date" name="selesai">') + '</div><div><button class="btn pri" id="btnPg">' + ik('megaphone', 's') + 'Terbitkan</button></div></form></section>' +
      '<section class="kartu p"><h2 style="margin-bottom:14px">Daftar pengumuman</h2><div class="daftar">' + (rows.length ? rows.map(function (p) { return '<div class="pengumuman"><div class="isi-penuh"><b>' + esc(p.judul) + '</b><p class="redup kecil">' + esc(p.isi) + '</p><span class="redup kecil">' + F.tgl(p.mulai) + (p.selesai ? ' – ' + F.tgl(p.selesai) : '') + '</span></div><button class="btn hantu kecil ikon" data-hpg="' + p.id + '" aria-label="Hapus">' + ik('trash-2', 's') + '</button></div>'; }).join('') : '<p class="redup kecil">Belum ada.</p>') + '</div></section></div>';
    $('#fPg', w).onsubmit = function (e) { e.preventDefault(); var f = this; UI.proses($('#btnPg', w), function () { return T('admin.pengumuman.simpan', UI.ambilForm(f)).then(function () { Toast.ok('Pengumuman terbit.'); return Sesi.muatBoot().then(function () { Router.muatUlang(); }); }); }, f); };
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-hpg]'); if (b) UI.proses(b, function () { return T('admin.pengumuman.simpan', { id: b.getAttribute('data-hpg'), hapus: true }).then(function () { return Sesi.muatBoot().then(function () { Router.muatUlang(); }); }); }); });
  });
}

function admAudit(ctx, w) {
  return Q('admin.audit', {}).then(function (rows) {
    w.innerHTML = '<div class="kartu" id="tblAudit"></div>';
    UI.tabel($('#tblAudit', w), { st: ctx.st.a = ctx.st.a || {}, baris: rows, cari: ['user_nama', 'aksi', 'ref', 'ringkasan'], ekspor: 'Audit Log', perHal: 20,
      filter: [{ k: 'modul', label: 'Semua modul', opsi: rows.map(function (r) { return r.modul; }).filter(function (v, i, a) { return a.indexOf(v) === i; }) }],
      kolom: [{ k: 'waktu', label: 'Waktu', render: function (r) { return '<span class="kecil">' + F.tglJam(r.waktu) + '</span>'; } }, { k: 'user_nama', label: 'Pengguna' }, { k: 'modul', label: 'Modul', render: function (r) { return '<span class="bdg abu">' + esc(r.modul) + '</span>'; } }, { k: 'aksi', label: 'Aksi', render: function (r) { return '<b>' + esc(r.aksi) + '</b> <span class="redup kecil">' + esc(r.ref) + '</span>'; } }, { k: 'ringkasan', label: 'Ringkasan', render: function (r) { return '<span class="kecil">' + esc(r.ringkasan) + '</span>'; } }] });
  });
}
