/* ============================================================================
   ALLSAFE HSE — ui.js : Shell (sidebar, header, nav bawah), komponen UI, tabel,
   grafik SVG, ilustrasi, foto (kompres + unggah), tanda tangan, GPS, peta (Leaflet),
   QR, ekspor Excel (.xlsx asli) & cetak PDF, PWA.
   ========================================================================== */

/* ================================ SHELL ================================ */
var Shell = {
  terpasang: false,
  pasang: function () {
    var b = Sesi.boot, me = b.me, st = b.setting || {};
    $('#app').innerHTML =
      '<div class="shell"><aside class="sb" id="sb"><a class="logo" href="#/beranda"><span class="lg">' + ik('shield-check', 'l') + '</span><span><b>Allsafe</b><small>' + esc(st.slogan || 'Safe Work, Zero Harm') + '</small></span></a>' +
      '<nav class="nav" id="nav" aria-label="Menu utama"></nav>' +
      '<div class="sb-promo">' + Ilus.helm() + '<b>Safe Work. Zero Harm.</b><span>Keselamatan adalah prioritas setiap orang.</span></div>' +
      '<div class="nav sb-keluar"><a href="#/profil">' + ik('circle-user') + '<span>Profil & PIN</span></a><a href="#" data-keluar>' + ik('log-out') + '<span>Keluar</span></a></div></aside>' +
      '<div class="utama"><header class="hdr"><button class="ik-btn menu-btn" style="display:none" id="btnMenu" aria-label="Buka menu">' + ik('menu') + '</button>' +
      '<div class="judul" id="hdrJudul"></div>' +
      '<div class="cari" id="cari"><input id="cariInp" type="search" placeholder="Cari ID, pekerja, dokumen…" autocomplete="off" aria-label="Pencarian global">' + ik('search') + '<div class="cari-hasil sembunyi" id="cariHasil"></div></div>' +
      '<button class="ik-btn" id="btnNotif" aria-label="Notifikasi">' + ik('bell') + '<span class="bd sembunyi" id="bdNotif"></span></button>' +
      '<button class="ik-btn" id="btnInfo" aria-label="Pengumuman">' + ik('mail') + '<span class="bd sembunyi" id="bdInfo"></span></button>' +
      '<button class="akun" id="btnAkun"><span class="ava">' + esc(F.inisial(me.nama)) + '</span><span><b>Hai, ' + esc(me.nama.split(' ')[0]) + ' 👋</b><span>' + esc(me.jabatan || me.role_nama) + '</span></span></button></header>' +
      '<main class="isi" id="isi" tabindex="-1"></main>' +
      '<footer class="kaki"><span>' + ik('globe', 's') + esc(st.website || '') + '</span><span>' + ik('phone', 's') + esc(st.telepon || '') + '</span><span>' + ik('map-pin', 's') + esc(st.alamat || '') + '</span><span class="hak">© ' + new Date().getFullYear() + ' ' + esc(st.nama_perusahaan || 'Allsafe') + ' · Allsafe HSE</span></footer></div>' +
      '<nav class="bnav" id="bnav" aria-label="Navigasi bawah"></nav></div>';
    this.terpasang = true;
    this.gambarMenu(); this.badge(b.badge); this.ikat(); this.badgeAntrean();
  },
  copot: function () { if (this.terpasang) { $('#app').innerHTML = ''; this.terpasang = false; } },
  gambarMenu: function () {
    if (!this.terpasang || !Sesi.boot) return;
    var b = Sesi.boot, cur = this._aktif;
    $('#nav').innerHTML = b.menu.map(function (m) { return '<a href="#/' + m.href + '" data-m="' + m.k + '">' + ik(m.ikon) + '<span>' + esc(m.label) + '</span><span class="bd sembunyi" data-bd="' + m.k + '"></span></a>'; }).join('');
    var tbt = Sesi.izin('tbt'), lapor = Sesi.izin('obs', 'c') || Sesi.izin('ins', 'c');
    $('#bnav').innerHTML = '<a href="#/beranda" data-b="beranda">' + ik('house') + 'Beranda</a>' +
      (tbt ? '<a href="#/tbt" data-b="tbt">' + ik('scan-line') + 'Absen</a>' : '<a href="#/ptw" data-b="ptw">' + ik('file-check') + 'PTW</a>') +
      (lapor ? '<a href="#" class="tengah" data-lapor><span class="bulat">' + ik('plus') + '</span>Lapor</a>' : '<a href="#/dokumen" data-b="dokumen">' + ik('folder') + 'Dokumen</a>') +
      '<a href="#/tugas" data-b="tugas">' + ik('clipboard-check') + 'Tugas</a><a href="#/profil" data-b="profil">' + ik('user') + 'Profil</a>';
    if (cur) this.aktif(cur);
    this.badge(b.badge);
  },
  aktif: function (m, judul) {
    this._aktif = m;
    $$('#nav a').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-m') === m || (m === 'beranda' && a.getAttribute('data-m') === 'dash')); });
    $$('#bnav a[data-b]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-b') === m); });
    var st = (Sesi.boot && Sesi.boot.setting) || {};
    var h = $('#hdrJudul'); if (!h) return;
    h.innerHTML = !judul || m === 'beranda' ? '<b>Allsafe</b><span>' + esc(st.nama_proyek || st.slogan || '') + '</span>' : '<div class="remah"><b>Allsafe</b><span>/</span><span>' + esc(judul) + '</span></div>';
    document.title = (judul ? judul + ' · ' : '') + 'Allsafe HSE';
    $('#sb').classList.remove('buka');
  },
  badge: function (b) {
    if (!b || !this.terpasang) return;
    if (Sesi.boot) Sesi.boot.badge = b;
    var set = function (el, n) { if (!el) return; el.textContent = n > 99 ? '99+' : n; el.classList.toggle('sembunyi', !n); };
    set($('#bdNotif'), b.notif); set($('[data-bd="capa"]'), b.capa); set($('[data-bd="ptw"]'), b.ptw);
    set($('#bdInfo'), ((Sesi.boot && Sesi.boot.pengumuman) || []).filter(function (p) { return !Shell.sudahBaca(p.id); }).length);
  },
  sudahBaca: function (id) { try { return (localStorage.getItem('as_info') || '').indexOf(id) > -1; } catch (e) { return true; } },
  badgeAntrean: function () {
    var n = Antrean.daftar().length, el = $('#bdAntre');
    if (!this.terpasang) return;
    if (!n) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'bdAntre'; el.className = 'chip'; el.style.cssText = 'height:30px;border-color:#FDDCA8;background:#FFF5E6;color:#92400E'; el.onclick = function () { Antrean.kirim(); Toast.info('Mencoba mengirim laporan tertunda…'); }; $('.hdr').insertBefore(el, $('#btnNotif')); }
    el.innerHTML = ik('wifi-off', 's') + n + ' tertunda';
  },
  ikat: function () {
    var self = this;
    $('#btnMenu').onclick = function () { $('#sb').classList.toggle('buka'); };
    document.addEventListener('click', function (e) {
      if (window.innerWidth <= 900 && $('#sb') && $('#sb').classList.contains('buka') && !e.target.closest('#sb') && !e.target.closest('#btnMenu')) $('#sb').classList.remove('buka');
      if (e.target.closest('[data-keluar]')) { e.preventDefault(); Modal.konfirmasi('Keluar dari Allsafe?', 'Laporan offline yang belum terkirim tetap tersimpan di perangkat ini.', { tombol: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); }
      if (e.target.closest('[data-lapor]')) { e.preventDefault(); self.menuLapor(); }
      if (!e.target.closest('#cari')) $('#cariHasil') && $('#cariHasil').classList.add('sembunyi');
    });
    $('#btnAkun').onclick = function () { location.hash = '#/profil'; };
    $('#btnNotif').onclick = function () { location.hash = '#/notifikasi'; };
    $('#btnInfo').onclick = function () { self.pengumuman(); };
    /* niat (prefetch saat kursor/jari mendekat) */
    ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
        var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
        if (!d || !d.muat) return; var now = Date.now(); self._niat = self._niat || {};
        if (now - (self._niat[id] || 0) < 30000) return; self._niat[id] = now;
        try { Data.prefetch(d.muat({}), true); } catch (x) { }
      }, { passive: true });
    });
    /* pencarian global */
    var inp = $('#cariInp'), hasil = $('#cariHasil'), users = null;
    inp.addEventListener('focus', function () { if (!users) Q('ref.users', {}).then(function (u) { users = u; }).catch(function () { }); });
    inp.addEventListener('input', debounce(function () {
      var q = inp.value.trim().toLowerCase(); if (!q) { hasil.classList.add('sembunyi'); return; }
      var out = [];
      var m = q.toUpperCase().match(/^(CAPA|PTW|INC|INSP|OBS|JSA|TBT|LAP|HIRA)-[\d-]+$/);
      if (m) { var peta = { CAPA: 'capa', PTW: 'ptw', INC: 'insiden', INSP: 'inspeksi', OBS: 'stop', JSA: 'ptw', TBT: 'tbt', LAP: 'laporan', HIRA: 'hira' }; out.push('<a href="#/' + peta[m[1]] + (['CAPA', 'PTW', 'INC', 'LAP'].indexOf(m[1]) > -1 ? '/' + q.toUpperCase() : '') + '">' + ik('arrow-right', 's') + 'Buka <b>' + esc(q.toUpperCase()) + '</b></a>'); }
      (Sesi.boot.menu || []).filter(function (x) { return x.label.toLowerCase().indexOf(q) > -1; }).forEach(function (x) { out.push('<a href="#/' + x.href + '">' + ik(x.ikon, 's') + esc(x.label) + '</a>'); });
      if (users && Sesi.izin('mp')) users.filter(function (u) { return (u.nama + ' ' + u.nik).toLowerCase().indexOf(q) > -1; }).slice(0, 6).forEach(function (u) { out.push('<a href="#/manpower/' + u.id + '"><span class="ava s">' + esc(F.inisial(u.nama)) + '</span><span>' + esc(u.nama) + ' <span class="redup kecil">' + esc(u.nik + ' · ' + u.jabatan) + '</span></span></a>'); });
      hasil.innerHTML = out.length ? out.join('') : '<div class="redup kecil" style="padding:10px">Tidak ada hasil. Coba ID seperti CAPA-2026-00001.</div>';
      hasil.classList.remove('sembunyi');
    }, 120));
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var a = $('a', hasil); if (a) { location.hash = a.getAttribute('href'); inp.value = ''; hasil.classList.add('sembunyi'); } } });
    hasil.addEventListener('click', function () { inp.value = ''; hasil.classList.add('sembunyi'); });
  },
  menuLapor: function () {
    var it = [];
    if (Sesi.izin('obs', 'c')) it.push(['#/stop/baru', 'triangle-alert', 'hij', 'STOP Card', 'Unsafe act / condition / positif']);
    if (Sesi.izin('ins', 'c')) it.push(['#/insiden/baru', 'siren', 'mer', 'Lapor Insiden', 'Near-miss, cedera, kerusakan']);
    if (Sesi.izin('insp', 'c')) it.push(['#/inspeksi', 'search', 'bir', 'Inspeksi', 'Checklist alat & area']);
    if (Sesi.izin('apd', 'e')) it.push(['#/apd/serah', 'shield', 'ung', 'Serah Terima APD', 'Dengan tanda tangan penerima']);
    var m = Modal.buka({ judul: 'Lapor cepat', kelas: 'sempit', isi: '<div class="daftar">' + it.map(function (x) { return '<a class="item" href="' + x[0] + '" data-tutup><span class="kotak-ik ' + x[2] + '">' + ik(x[1]) + '</span><span class="isi-penuh"><b>' + x[3] + '</b><br><span class="redup kecil">' + x[4] + '</span></span>' + ik('chevron-right', 's') + '</a>'; }).join('') + '</div>' });
    $$('a', m.el).forEach(function (a) { a.addEventListener('click', function () { m.tutup(); }); });
  },
  pengumuman: function () {
    var p = (Sesi.boot && Sesi.boot.pengumuman) || [];
    try { localStorage.setItem('as_info', p.map(function (x) { return x.id; }).join(',')); } catch (e) { }
    this.badge(Sesi.boot.badge);
    Modal.buka({ judul: 'Pengumuman', isi: p.length ? '<div class="tumpuk r">' + p.map(function (x) { return '<div class="pengumuman"><span class="kotak-ik bir" style="width:36px;height:36px;border-radius:10px;background:#fff">' + ik('megaphone', 's') + '</span><div><b>' + esc(x.judul) + '</b><p class="redup kecil" style="margin-top:4px">' + esc(x.isi) + '</p><span class="redup kecil">' + F.relatif(x.dibuat) + '</span></div></div>'; }).join('') + '</div>' : UI.kosong('megaphone', 'Belum ada pengumuman', 'Pengumuman dari tim HSE akan tampil di sini.'),
      kaki: Sesi.level() <= 2 ? '<a class="btn garis" href="#/admin?tab=pengumuman" data-tutup>Kelola pengumuman</a>' : '' });
  }
};

/* ================================ UI ================================ */
var UI = {
  kosong: function (ikon, judul, pesan, aksi) { return '<div class="kosong">' + Ilus.kosong(ikon) + '<b>' + esc(judul) + '</b>' + (pesan ? '<p>' + pesan + '</p>' : '') + (aksi || '') + '</div>'; },
  WARNA: {
    'Reported': 'abu', 'Open Validation': 'ung', 'In Progress': 'bir', 'Pending Close Validation': 'kun', 'Closed': 'hij', 'Invalid': 'abu',
    'Draft': 'abu', 'Diajukan': 'ung', 'Disetujui': 'hij', 'Aktif': 'hij', 'Ditolak': 'mer', 'Ditangguhkan': 'kun', 'Ditutup': 'abu', 'Kedaluwarsa': 'mer',
    'Dibuka': 'hij', 'Valid': 'hij', 'Ditandai': 'kun', 'Berlaku': 'hij', 'Akan Habis': 'kun', 'Terbit': 'hij', 'Review': 'ung', 'Obsolete': 'abu',
    'Dilaporkan': 'mer', 'Investigasi': 'ung', 'CAPA': 'bir', 'Layak': 'hij', 'Tidak Layak': 'mer', 'Diminta': 'ung', 'Diserahkan': 'hij', 'Selesai': 'hij',
    'Antri': 'ung', 'Terkirim': 'hij', 'Gagal': 'mer', 'Batal': 'abu', 'Berjalan': 'bir', 'Nonaktif': 'abu', 'Low': 'hij', 'Medium': 'kun', 'High': 'mer', 'Extreme': 'mer'
  },
  LABEL: { 'Reported': 'Reported', 'Open Validation': 'Open Validation', 'In Progress': 'In Progress', 'Pending Close Validation': 'Pending Close', 'Closed': 'Closed', 'Akan Habis': 'Akan habis' },
  bdg: function (s, label) { return s ? '<span class="bdg ' + (UI.WARNA[s] || 'abu') + '">' + esc(label || UI.LABEL[s] || s) + '</span>' : ''; },
  opsi: function (list, pilih, kosong) { return (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + list.map(function (x) { var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return '<option value="' + esc(v) + '"' + (String(v) === String(pilih) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); },
  fld: function (label, input, opsi) { opsi = opsi || {}; return '<div class="fld ' + (opsi.kelas || '') + '" data-f="' + (opsi.nama || '') + '"><label>' + esc(label) + (opsi.wajib ? ' <span style="color:var(--mer)">*</span>' : '') + '</label>' + input + (opsi.bantu ? '<span class="bantu">' + opsi.bantu + '</span>' : '') + '</div>'; },
  inp: function (nama, nilai, atr) { return '<input name="' + nama + '" value="' + esc(nilai === undefined ? '' : nilai) + '" ' + (atr || '') + '>'; },
  zonaOpsi: function (pilih, kosong, hanyaSaya) {
    var z = (Sesi.boot.zona || []), saya = Sesi.me.zona || [];
    if (hanyaSaya && saya.length && Sesi.izin(hanyaSaya, 'c') !== 'ALL') z = z.filter(function (x) { return saya.indexOf(x.id) > -1; });
    return UI.opsi(z.map(function (x) { return { v: x.id, l: x.nama }; }), pilih, kosong);
  },
  namaZona: function (id) { var z = (Sesi.boot.zona || []).filter(function (x) { return x.id === id; })[0]; return z ? z.nama : (id || '-'); },
  ambilForm: function (el) {
    var o = {};
    $$('[name]', el).forEach(function (i) {
      if (i.type === 'checkbox') { if (i.hasAttribute('data-multi')) { o[i.name] = o[i.name] || []; if (i.checked) o[i.name].push(i.value); } else o[i.name] = i.checked; }
      else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; }
      else if (i.multiple) o[i.name] = $$('option', i).filter(function (x) { return x.selected; }).map(function (x) { return x.value; });
      else o[i.name] = i.value.trim();
    });
    return o;
  },
  galatForm: function (el, er) {
    $$('.fld.salah', el).forEach(function (f) { f.classList.remove('salah'); var g = $('.galat', f); if (g) g.remove(); });
    var f = er && er.fields; if (!f) return;
    Object.keys(f).forEach(function (k) { var box = $('[data-f="' + k + '"]', el) || ($('[name="' + k + '"]', el) && $('[name="' + k + '"]', el).closest('.fld')); if (!box) return; box.classList.add('salah'); var g = document.createElement('span'); g.className = 'galat'; g.textContent = f[k]; box.appendChild(g); });
    var pertama = $('.fld.salah', el); if (pertama) pertama.scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
  /* Jalankan aksi dengan tombol berputar; tampilkan galat di toast/form */
  proses: function (btn, fn, formEl) {
    if (btn.disabled) return Promise.resolve();
    var asli = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="putar"></span> Memproses…';
    if (formEl) UI.galatForm(formEl, null);
    return Promise.resolve().then(fn).then(function (r) { btn.disabled = false; btn.innerHTML = asli; return r; }, function (e) {
      btn.disabled = false; btn.innerHTML = asli;
      if (formEl) UI.galatForm(formEl, e);
      Toast.gagal(e.message || String(e)); throw e;
    }).catch(function () { });
  },
  avatar: function (nama, k) { return '<span class="ava ' + (k || '') + '">' + esc(F.inisial(nama)) + '</span>'; },
  tren: function (d, terbalik) { if (d === undefined || d === null || isNaN(d)) return ''; var baik = terbalik ? d <= 0 : d >= 0; return '<span class="tren-n"><b class="' + (baik ? 'naik' : 'turun') + '">' + (d >= 0 ? '↑' : '↓') + ' ' + Math.abs(d) + '%</b> vs periode lalu</span>'; },
  stat: function (ikon, warna, nilai, label, tren) { return '<div class="stat"><div class="atas"><span class="kotak-ik ' + warna + '">' + ik(ikon) + '</span><span class="nilai">' + nilai + '</span></div><span class="lbl">' + esc(label) + '</span>' + (tren || '') + '</div>'; },
  /* Tabel lengkap: cari, filter, urut, halaman, ekspor Excel/PDF. st = state per halaman (HST) */
  tabel: function (wadah, o) {
    var st = o.st || {}; st.q = st.q || ''; st.hal = st.hal || 1; st.f = st.f || {};
    var per = o.perHal || 12;
    var gambar = function () {
      var rows = o.baris.slice();
      if (st.q) { var q = st.q.toLowerCase(); rows = rows.filter(function (r) { return (o.cari || []).some(function (k) { return String(r[k] || '').toLowerCase().indexOf(q) > -1; }); }); }
      (o.filter || []).forEach(function (f) { var v = st.f[f.k]; if (v) rows = rows.filter(function (r) { return f.cocok ? f.cocok(r, v) : String(r[f.k]) === v; }); });
      if (st.urut) { var k = st.urut, arah = st.arah || 1; rows.sort(function (a, b) { return (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * arah; }); }
      var tot = rows.length, nHal = Math.max(1, Math.ceil(tot / per)); if (st.hal > nHal) st.hal = nHal;
      var tampil = rows.slice((st.hal - 1) * per, st.hal * per);
      $('tbody', wadah).innerHTML = tampil.length ? tampil.map(function (r, i) { return '<tr class="' + (o.klik ? 'klik' : '') + '" data-i="' + o.baris.indexOf(r) + '">' + o.kolom.map(function (c) { return '<td' + (c.kelas ? ' class="' + c.kelas + '"' : '') + '>' + (c.render ? c.render(r) : esc(r[c.k])) + '</td>'; }).join('') + '</tr>'; }).join('')
        : '<tr><td colspan="' + o.kolom.length + '">' + UI.kosong(o.kosongIkon || 'search', o.kosongJudul || 'Tidak ada data', o.kosongPesan || (st.q || Object.keys(st.f).some(function (k) { return st.f[k]; }) ? 'Coba ubah kata kunci atau filter.' : '')) + '</td></tr>';
      var pg = ''; for (var h = 1; h <= nHal && nHal > 1; h++) if (h === 1 || h === nHal || Math.abs(h - st.hal) <= 1) pg += '<button data-h="' + h + '" class="' + (h === st.hal ? 'on' : '') + '">' + h + '</button>'; else if (Math.abs(h - st.hal) === 2) pg += '<span>…</span>';
      $('.halaman-nav', wadah).innerHTML = '<span>' + tot + ' data</span><div class="pg">' + pg + '</div>';
      Gbr.hidrasi(wadah);
      wadah._tampil = rows;
    };
    wadah.innerHTML = (o.tanpaAlat ? '' : '<div class="tbl-alat">' + (o.cari ? '<div class="cari-kecil">' + ik('search', 's') + '<input type="search" placeholder="' + esc(o.cariPh || 'Cari…') + '" value="' + esc(st.q) + '" data-cari></div>' : '') +
      (o.filter || []).map(function (f) { return '<select data-filter="' + f.k + '" aria-label="' + esc(f.label) + '">' + UI.opsi(f.opsi, st.f[f.k], f.label) + '</select>'; }).join('') +
      '<span class="isi-penuh"></span>' + (o.alat || '') + (o.ekspor ? '<button class="btn garis kecil" data-xlsx>' + ik('file-spreadsheet', 's') + 'Excel</button><button class="btn garis kecil" data-pdf>' + ik('printer', 's') + 'PDF</button>' : '') + '</div>') +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + o.kolom.map(function (c) { return '<th' + (c.urut !== false && c.k ? ' class="urut" data-urut="' + c.k + '"' : '') + (c.lebar ? ' style="width:' + c.lebar + '"' : '') + '>' + esc(c.label) + (st.urut === c.k ? (st.arah > 0 ? ' ↑' : ' ↓') : '') + '</th>'; }).join('') + '</tr></thead><tbody></tbody></table></div><div class="halaman-nav"></div>';
    var cari = $('[data-cari]', wadah); if (cari) cari.addEventListener('input', debounce(function () { st.q = cari.value.trim(); st.hal = 1; gambar(); }, 150));
    $$('[data-filter]', wadah).forEach(function (s) { s.onchange = function () { st.f[s.getAttribute('data-filter')] = s.value; st.hal = 1; gambar(); }; });
    $$('[data-urut]', wadah).forEach(function (th) { th.onclick = function () { var k = th.getAttribute('data-urut'); st.arah = st.urut === k ? -(st.arah || 1) : 1; st.urut = k; UI.tabel(wadah, o); }; });
    wadah.addEventListener('click', function (e) {
      var b = e.target.closest('[data-h]'); if (b) { st.hal = +b.getAttribute('data-h'); gambar(); return; }
      var tr = e.target.closest('tr[data-i]'); if (tr && o.klik && !e.target.closest('a,button,input,select')) o.klik(o.baris[+tr.getAttribute('data-i')], tr);
    });
    var data = function () { var rows = wadah._tampil || o.baris, kol = o.kolom.filter(function (c) { return c.k && c.ekspor !== false; }); return { kepala: kol.map(function (c) { return c.label; }), isi: rows.map(function (r) { return kol.map(function (c) { return c.teks ? c.teks(r) : r[c.k]; }); }) }; };
    if (o.ekspor) { $('[data-xlsx]', wadah).onclick = function () { var d = data(); Ekspor.xlsx(o.ekspor, d.kepala, d.isi); }; $('[data-pdf]', wadah).onclick = function () { var d = data(); Ekspor.cetakTabel(o.ekspor, d.kepala, d.isi); }; }
    gambar();
  },
  /* Pemilih pengguna (combobox ringan) */
  pilihUser: function (nama, users, nilai, ph) {
    var u = users.filter(function (x) { return x.id === nilai; })[0];
    return '<div class="pilih-user" style="position:relative"><input type="hidden" name="' + nama + '" value="' + esc(nilai || '') + '"><input class="inp" data-pu placeholder="' + esc(ph || 'Ketik nama atau NIK…') + '" value="' + esc(u ? u.nama + ' — ' + u.nik : '') + '" autocomplete="off"><div class="cari-hasil sembunyi" style="top:46px"></div></div>';
  },
  ikatPilihUser: function (root, users) {
    $$('.pilih-user', root).forEach(function (w) {
      var inp = $('[data-pu]', w), hid = $('input[type=hidden]', w), daf = $('.cari-hasil', w);
      var tampil = function () { var q = inp.value.toLowerCase(); var r = users.filter(function (x) { return !q || (x.nama + ' ' + x.nik + ' ' + x.jabatan).toLowerCase().indexOf(q) > -1; }).slice(0, 30);
        daf.innerHTML = r.map(function (x) { return '<a href="#" data-id="' + x.id + '"><span class="ava s">' + esc(F.inisial(x.nama)) + '</span><span>' + esc(x.nama) + ' <span class="redup kecil">' + esc(x.nik + ' · ' + x.jabatan) + '</span></span></a>'; }).join('') || '<div class="redup kecil" style="padding:8px">Tidak ditemukan</div>'; daf.classList.remove('sembunyi'); };
      inp.addEventListener('focus', tampil); inp.addEventListener('input', function () { hid.value = ''; tampil(); });
      daf.addEventListener('mousedown', function (e) { var a = e.target.closest('[data-id]'); if (!a) return; e.preventDefault(); var x = users.filter(function (u) { return u.id === a.getAttribute('data-id'); })[0]; hid.value = x.id; inp.value = x.nama + ' — ' + x.nik; daf.classList.add('sembunyi'); hid.dispatchEvent(new Event('change', { bubbles: true })); });
      inp.addEventListener('blur', function () { setTimeout(function () { daf.classList.add('sembunyi'); }, 150); });
    });
  }
};

/* ================================ GRAFIK SVG ================================ */
var WARNA_G = ['#1D4ED8', '#16A34A', '#7C3AED', '#DC2626', '#F59E0B', '#0EA5E9', '#DB2777', '#64748B', '#14B8A6'];
var Grafik = {
  kurva: function (pts) { if (pts.length < 2) return pts.length ? 'M' + pts[0][0] + ',' + pts[0][1] : ''; var d = 'M' + pts[0][0] + ',' + pts[0][1]; for (var i = 0; i < pts.length - 1; i++) { var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2; d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ',' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ',' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1); } return d; },
  area: function (data, o) {
    o = o || {}; var W = 520, H = o.tinggi || 230, pl = 46, pr = 14, pt = 18, pb = 30, maks = Math.max.apply(null, data.map(function (d) { return d.y; }).concat([1]));
    var skala = Math.pow(10, Math.floor(Math.log10(maks))), atas = Math.ceil(maks / skala) * skala || 1, w = W - pl - pr, h = H - pt - pb;
    var pts = data.map(function (d, i) { return [pl + (data.length > 1 ? i * w / (data.length - 1) : w / 2), pt + h - d.y / atas * h]; });
    var grid = ''; for (var g = 0; g <= 4; g++) { var y = pt + h - g * h / 4; grid += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#E5EEFF" stroke-dasharray="4 4"/><text x="' + (pl - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="12" fill="#64748B">' + Grafik.ringkas(atas * g / 4) + '</text>'; }
    var langkah = Math.max(1, Math.ceil(data.length / 6)), lbl = data.map(function (d, i) { return i % langkah === 0 || i === data.length - 1 ? '<text x="' + pts[i][0] + '" y="' + (H - 6) + '" text-anchor="middle" font-size="12" fill="#64748B">' + esc(o.labelX ? o.labelX(d.x) : d.x) + '</text>' : ''; }).join('');
    var c = o.warna || '#1D4ED8', id = 'g' + Math.random().toString(36).slice(2, 7), kurva = Grafik.kurva(pts);
    var titik = pts.map(function (p, i) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (i === o.sorot ? 5 : 3.5) + '" fill="' + (i === o.sorot ? c : '#fff') + '" stroke="' + c + '" stroke-width="2"><title>' + esc((o.labelX ? o.labelX(data[i].x) : data[i].x) + ': ' + F.angka(data[i].y) + (o.satuan || '')) + '</title></circle>'; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik tren') + '"><defs><linearGradient id="' + id + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + c + '" stop-opacity=".22"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient></defs>' + grid +
      (pts.length > 1 ? '<path d="' + kurva + ' L' + pts[pts.length - 1][0] + ',' + (pt + h) + ' L' + pts[0][0] + ',' + (pt + h) + ' Z" fill="url(#' + id + ')"/><path d="' + kurva + '" fill="none" stroke="' + c + '" stroke-width="2.5" stroke-linecap="round"/>' : '') + titik + lbl + '</svg>';
  },
  garis: function (labels, seri, o) {
    o = o || {}; var W = 560, H = 230, pl = 40, pr = 12, pt = 16, pb = 28, w = W - pl - pr, h = H - pt - pb;
    var maks = Math.max.apply(null, [1].concat.apply([], seri.map(function (s) { return s.data; }))), atas = Math.ceil(maks * 1.15 * 10) / 10 || 1;
    var x = function (i) { return pl + (labels.length > 1 ? i * w / (labels.length - 1) : w / 2); }, y = function (v) { return pt + h - v / atas * h; };
    var grid = ''; for (var g = 0; g <= 4; g++) grid += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(atas * g / 4) + '" y2="' + y(atas * g / 4) + '" stroke="#E5EEFF" stroke-dasharray="4 4"/><text x="' + (pl - 6) + '" y="' + (y(atas * g / 4) + 4) + '" text-anchor="end" font-size="11" fill="#64748B">' + (atas * g / 4).toFixed(atas < 4 ? 1 : 0) + '</text>';
    var lbl = labels.map(function (l, i) { return '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#64748B">' + esc(l) + '</text>'; }).join('');
    var g2 = seri.map(function (s, k) { var pts = s.data.map(function (v, i) { return [x(i), y(v)]; }); return '<path d="' + Grafik.kurva(pts) + '" fill="none" stroke="' + (s.warna || WARNA_G[k]) + '" stroke-width="2.5"/>' + pts.map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="' + (s.warna || WARNA_G[k]) + '"><title>' + esc(s.nama + ' ' + labels[i] + ': ' + s.data[i]) + '</title></circle>'; }).join(''); }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik garis') + '">' + grid + g2 + lbl + '</svg>';
  },
  donut: function (entri, o) {
    o = o || {}; var tot = entri.reduce(function (a, e) { return a + e.n; }, 0), R = 70, r = 46, C = 2 * Math.PI * 58, off = 0;
    var seg = tot ? entri.map(function (e, i) { var p = e.n / tot, s = '<circle cx="90" cy="90" r="58" fill="none" stroke="' + (e.warna || WARNA_G[i % WARNA_G.length]) + '" stroke-width="24" stroke-dasharray="' + (p * C).toFixed(2) + ' ' + C.toFixed(2) + '" stroke-dashoffset="' + (-off * C).toFixed(2) + '" transform="rotate(-90 90 90)"><title>' + esc(e.l + ': ' + e.n) + '</title></circle>'; off += p; return s; }).join('') : '<circle cx="90" cy="90" r="58" fill="none" stroke="#E5EEFF" stroke-width="24"/>';
    var svg = '<svg viewBox="0 0 180 180" width="170" height="170" role="img" aria-label="' + esc(o.label || 'Diagram donat') + '">' + seg + '<text x="90" y="88" text-anchor="middle" font-family="Poppins" font-weight="700" font-size="24" fill="#0B1C30">' + F.angka(tot) + '</text><text x="90" y="108" text-anchor="middle" font-size="12" fill="#64748B">' + esc(o.pusat || 'total') + '</text></svg>';
    var leg = '<div class="legenda">' + entri.map(function (e, i) { return '<div><i style="background:' + (e.warna || WARNA_G[i % WARNA_G.length]) + '"></i><span>' + esc(e.l) + '</span><b>' + (tot ? Math.round(e.n / tot * 100) : 0) + '%</b></div>'; }).join('') + '</div>';
    return '<div class="donut-wrap">' + svg + leg + '</div>';
  },
  batang: function (entri, o) { o = o || {}; var maks = Math.max.apply(null, entri.map(function (e) { return e.n; }).concat([1])); return '<div class="tumpuk r">' + (entri.length ? entri.map(function (e, i) { return '<div><div class="baris antara kecil"><span>' + esc(e.l) + '</span><b>' + F.angka(e.n) + '</b></div><div class="progres" style="margin-top:4px"><i style="width:' + (e.n / maks * 100) + '%;background:' + (e.warna || o.warna || WARNA_G[i % WARNA_G.length]) + '"></i></div></div>'; }).join('') : '<p class="redup kecil">Belum ada data.</p>') + '</div>'; },
  piramida: function (lapis) {
    var W = 360, H = 230, n = lapis.length, tinggi = H / n, out = '';
    lapis.forEach(function (l, i) { var y0 = i * tinggi, y1 = y0 + tinggi - 3, wa = 60 + (W - 60) * i / n, wb = 60 + (W - 60) * (i + 1) / n, c = W / 2;
      out += '<path d="M' + (c - wa / 2) + ',' + y0 + ' L' + (c + wa / 2) + ',' + y0 + ' L' + (c + wb / 2) + ',' + y1 + ' L' + (c - wb / 2) + ',' + y1 + ' Z" fill="' + l.warna + '"><title>' + esc(l.l + ': ' + l.n) + '</title></path><text x="' + c + '" y="' + (y0 + tinggi / 2 + 4) + '" text-anchor="middle" font-size="12" font-weight="600" fill="#fff">' + esc(l.l) + ' · ' + l.n + '</text>'; });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Piramida insiden">' + out + '</svg>';
  },
  spark: function (vals, warna) { if (!vals.length) return ''; var maks = Math.max.apply(null, vals.concat([1])), min = Math.min.apply(null, vals); var pts = vals.map(function (v, i) { return (i * 64 / Math.max(1, vals.length - 1)).toFixed(1) + ',' + (28 - (v - min) / Math.max(1, maks - min) * 24).toFixed(1); }); return '<svg width="64" height="32" viewBox="0 0 64 32"><polyline points="' + pts.join(' ') + '" fill="none" stroke="' + (warna || '#16A34A') + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'; },
  ringkas: function (n) { return n >= 1e6 ? (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'jt' : n >= 1e3 ? (n / 1e3).toFixed(n % 1e3 ? 1 : 0) + 'rb' : String(Math.round(n * 10) / 10); }
};

/* ================================ ILUSTRASI (SVG orisinal) ================================ */
var Ilus = {
  pekerja: function (lebar) {
    var orang = function (x, helm, rompi, kulit, celana, tangan) {
      return '<g transform="translate(' + x + ',0)"><rect x="-17" y="150" width="14" height="48" rx="6" fill="' + celana + '"/><rect x="3" y="150" width="14" height="48" rx="6" fill="' + celana + '"/><rect x="-21" y="194" width="20" height="9" rx="4" fill="#3B2F2F"/><rect x="1" y="194" width="20" height="9" rx="4" fill="#3B2F2F"/>' +
        '<rect x="-24" y="86" width="48" height="70" rx="16" fill="' + rompi + '"/><rect x="-24" y="112" width="48" height="6" fill="#E9EEF6"/><rect x="-24" y="128" width="48" height="6" fill="#E9EEF6"/><rect x="-4" y="86" width="8" height="70" fill="#1F3A8A" opacity=".25"/>' +
        '<rect x="-33" y="92" width="12" height="46" rx="6" fill="' + rompi + '" transform="rotate(' + (tangan || 8) + ' -27 92)"/><rect x="21" y="92" width="12" height="46" rx="6" fill="' + rompi + '" transform="rotate(-8 27 92)"/>' +
        '<rect x="-6" y="72" width="12" height="16" rx="5" fill="' + kulit + '"/><circle cx="0" cy="58" r="20" fill="' + kulit + '"/><circle cx="-7" cy="58" r="2" fill="#2B2B2B"/><circle cx="7" cy="58" r="2" fill="#2B2B2B"/><path d="M-6 67 Q0 72 6 67" stroke="#2B2B2B" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<path d="M-24 50 Q-23 26 0 25 Q23 26 24 50 Z" fill="' + helm + '"/><rect x="-27" y="47" width="54" height="7" rx="3.5" fill="' + helm + '"/><rect x="-3" y="27" width="6" height="21" rx="3" fill="#fff" opacity=".45"/></g>';
    };
    return '<svg class="ilus" viewBox="0 0 320 220" width="' + (lebar || 320) + '" role="img" aria-label="Ilustrasi pekerja K3"><rect width="320" height="220" rx="18" fill="#EAF1FF"/><rect x="0" y="176" width="320" height="44" fill="#D6E2F8"/>' +
      '<g opacity=".55"><rect x="230" y="40" width="8" height="140" fill="#F59E0B"/><rect x="180" y="40" width="110" height="7" fill="#F59E0B"/><path d="M238 47 L290 47 L238 90 Z" fill="none" stroke="#F59E0B" stroke-width="3"/><line x1="270" y1="47" x2="270" y2="100" stroke="#64748B" stroke-width="2"/><rect x="262" y="100" width="16" height="10" fill="#64748B"/></g>' +
      '<g opacity=".5"><rect x="22" y="110" width="58" height="70" fill="#C7D7F3"/><rect x="30" y="120" width="12" height="12" fill="#fff"/><rect x="50" y="120" width="12" height="12" fill="#fff"/><rect x="30" y="140" width="12" height="12" fill="#fff"/></g>' +
      orang(122, '#FACC15', '#16A34A', '#E8B48A', '#1E3A8A', 18) + orang(200, '#FFFFFF', '#F97316', '#8D5A3B', '#334155', 8) +
      '<rect x="136" y="110" width="30" height="38" rx="4" fill="#fff" stroke="#94A3B8" stroke-width="2" transform="rotate(-10 150 128)"/><line x1="142" y1="122" x2="160" y2="119" stroke="#94A3B8" stroke-width="2" transform="rotate(-10 150 128)"/><line x1="142" y1="130" x2="158" y2="127" stroke="#94A3B8" stroke-width="2" transform="rotate(-10 150 128)"/></svg>';
  },
  helm: function () { return '<svg class="ilus" viewBox="0 0 120 80" role="img" aria-label="Helm keselamatan dan piala"><ellipse cx="60" cy="72" rx="50" ry="6" fill="#DCE9FF"/><path d="M20 60 Q20 28 52 26 Q84 28 84 60 Z" fill="#FACC15"/><rect x="14" y="56" width="76" height="10" rx="5" fill="#EAB308"/><rect x="48" y="28" width="8" height="30" rx="4" fill="#FDE68A"/><path d="M92 30 h18 v8 q0 14 -9 16 q-9 -2 -9 -16 z" fill="#F59E0B"/><rect x="97" y="54" width="8" height="8" fill="#F59E0B"/><rect x="92" y="62" width="18" height="5" rx="2" fill="#B45309"/></svg>'; },
  kosong: function (ikon) { return '<svg class="ilus" viewBox="0 0 120 90" role="img" aria-hidden="true"><ellipse cx="60" cy="82" rx="44" ry="6" fill="#E5EEFF"/><rect x="30" y="12" width="60" height="68" rx="10" fill="#fff" stroke="#C4D3F2" stroke-width="2"/><rect x="45" y="6" width="30" height="12" rx="5" fill="#DCE9FF" stroke="#C4D3F2" stroke-width="2"/><rect x="40" y="32" width="40" height="5" rx="2.5" fill="#E5EEFF"/><rect x="40" y="44" width="30" height="5" rx="2.5" fill="#E5EEFF"/><rect x="40" y="56" width="36" height="5" rx="2.5" fill="#E5EEFF"/><circle cx="86" cy="64" r="15" fill="#1D4ED8"/><path d="M80 64 l4 4 l8 -8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
};

/* ================================ FOTO & BERKAS ================================ */
var Foto = {
  kompres: function (file, maks, mutu) {
    maks = maks || 1280; mutu = mutu || 0.7;
    return new Promise(function (ok, gagal) {
      if (file.type === 'application/pdf') { var fr = new FileReader(); fr.onload = function () { ok({ data: fr.result.split(',')[1], mime: 'application/pdf', url: '', nama: file.name }); }; fr.onerror = gagal; fr.readAsDataURL(file); return; }
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var du = c.toDataURL('image/jpeg', mutu); URL.revokeObjectURL(url);
        ok({ data: du.split(',')[1], mime: 'image/jpeg', url: du, nama: (file.name || 'foto').replace(/\.\w+$/, '') + '.jpg' });
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Berkas bukan gambar yang valid.')); };
      img.src = url;
    });
  },
  /* widget foto: el kosong → mengelola pilih/kompres/unggah. o: {folder, maks, kamera, pdf, label} */
  widget: function (el, o) {
    o = o || {}; var item = [], maks = o.maks || 3;
    var gambar = function () {
      el.innerHTML = '<div class="foto-deret">' + item.map(function (x, i) { return '<div class="foto-mini">' + (x.url ? '<img src="' + x.url + '" alt="Foto ' + (i + 1) + '">' : '<div style="display:grid;place-items:center;height:100%">' + ik('file-text', 'l') + '</div>') + '<button type="button" class="x" data-x="' + i + '" aria-label="Hapus foto">' + ik('x', 's') + '</button>' + (x.st ? '<span class="st">' + x.st + '</span>' : '') + '</div>'; }).join('') +
        (item.length < maks ? '<label class="unggah isi-penuh" style="min-width:150px">' + ik('camera', 'l') + '<span>' + esc(o.label || 'Ambil Foto') + '</span><input type="file" accept="' + (o.pdf ? 'image/*,application/pdf' : 'image/*') + '"' + (o.kamera !== false ? ' capture="environment"' : '') + ' hidden></label>' : '') + '</div>';
      var inp = $('input[type=file]', el); if (inp) inp.onchange = function () { var f = inp.files[0]; if (!f) return; Foto.kompres(f).then(function (k) { var x = { url: k.url, data: k.data, mime: k.mime, nama: k.nama, st: 'Mengunggah…' }; item.push(x); gambar(); unggah(x); }, function (e) { Toast.gagal(e.message); }); };
      $$('[data-x]', el).forEach(function (b) { b.onclick = function () { item.splice(+b.getAttribute('data-x'), 1); gambar(); }; });
    };
    var unggah = function (x) {
      x.janji = T('berkas.unggah', { nama: x.nama, mime: x.mime, data: x.data, folder: o.folder || 'lain' }, { diam: true })
        .then(function (r) { x.id = r.id; x.st = ''; if (x.url) Gbr.daftar(r.id, x.url); gambar(); return r.id; }, function (e) { x.st = e.code === 'JARINGAN' ? 'Offline' : 'Gagal'; x.galat = e; gambar(); return null; });
    };
    gambar();
    return {
      /* tunggu unggahan; kembalikan daftar id. Bila offline → lempar JARINGAN (form bisa memakai antrean) */
      ids: function () { return Promise.all(item.map(function (x) { return x.id ? x.id : (x.janji || Promise.resolve(null)).then(function (id) { if (id) return id; return T('berkas.unggah', { nama: x.nama, mime: x.mime, data: x.data, folder: o.folder || 'lain' }, { diam: true }).then(function (r) { x.id = r.id; x.st = ''; gambar(); return r.id; }); }); })); },
      offline: function () { return item.map(function (x) { return x.id ? { id: x.id } : { nama: x.nama, mime: x.mime, data: x.data, folder: o.folder || 'lain' }; }); },
      jumlah: function () { return item.length; },
      kosongkan: function () { item = []; gambar(); }
    };
  }
};
/* Tanda tangan di layar (canvas) → unggah PNG ke Drive */
var TTD = {
  widget: function (el) {
    el.innerHTML = '<div class="ttd-kotak"><canvas></canvas><div class="ph">Tanda tangan di sini</div><button type="button" class="btn garis kecil hapus">' + ik('refresh-cw', 's') + 'Ulangi</button></div>';
    var cv = $('canvas', el), ph = $('.ph', el), ctx = cv.getContext('2d'), gores = false, ada = false, last = null;
    var ukur = function () { var r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; ctx.scale(d, d); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0B1C30'; };
    setTimeout(ukur, 30);
    var pos = function (e) { var r = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [t.clientX - r.left, t.clientY - r.top]; };
    var mulai = function (e) { e.preventDefault(); gores = true; last = pos(e); ph.style.display = 'none'; };
    var gerak = function (e) { if (!gores) return; e.preventDefault(); var p = pos(e); ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); last = p; ada = true; };
    var akhir = function () { gores = false; };
    cv.addEventListener('pointerdown', mulai); cv.addEventListener('pointermove', gerak); window.addEventListener('pointerup', akhir);
    $('.hapus', el).onclick = function () { ctx.clearRect(0, 0, cv.width, cv.height); ada = false; ph.style.display = ''; };
    return { kosong: function () { return !ada; }, data: function () { return cv.toDataURL('image/png').split(',')[1]; },
      unggah: function (folder) { if (!ada) return Promise.reject(new ApiError('VALIDATION', 'Tanda tangan masih kosong.')); return T('berkas.unggah', { nama: 'ttd.png', mime: 'image/png', data: cv.toDataURL('image/png').split(',')[1], folder: folder || 'ptw' }, { diam: true }).then(function (r) { return r.id; }); } };
  }
};

/* ================================ GPS ================================ */
var Lokasi = {
  simulasi: null,
  ambil: function () {
    var self = this;
    if (this.simulasi) return Promise.resolve(this._sim());
    return new Promise(function (ok, gagal) {
      if (!navigator.geolocation) return gagal(new Error('Perangkat tidak mendukung GPS.'));
      navigator.geolocation.getCurrentPosition(function (p) { ok({ lat: p.coords.latitude, lng: p.coords.longitude, akurasi: p.coords.accuracy }); },
        function (e) { gagal(new Error(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan izin lokasi untuk aplikasi ini di pengaturan browser.' : e.code === 3 ? 'GPS tidak merespons. Pastikan GPS aktif lalu coba lagi.' : 'Lokasi tidak dapat diperoleh.')); },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 });
    });
  },
  pantau: function (cb, galat) {
    var self = this;
    if (this.simulasi) { cb(this._sim()); var t = setInterval(function () { cb(self._sim()); }, 3000); return function () { clearInterval(t); }; }
    if (!navigator.geolocation) { galat(new Error('Perangkat tidak mendukung GPS.')); return function () { }; }
    var id = navigator.geolocation.watchPosition(function (p) { cb({ lat: p.coords.latitude, lng: p.coords.longitude, akurasi: p.coords.accuracy }); }, function (e) { galat(new Error(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan browser.' : 'Mencari sinyal GPS…')); }, { enableHighAccuracy: true, timeout: 25000, maximumAge: 3000 });
    return function () { navigator.geolocation.clearWatch(id); };
  },
  _sim: function () { var s = this.simulasi, j = function () { return (Math.random() - 0.5) * 0.00018; }; return { lat: s.lat + j(), lng: s.lng + j(), akurasi: 6 + Math.round(Math.random() * 6), sim: true }; }
};

/* ================================ PETA (Leaflet, dimuat saat perlu) ================================ */
var Peta = {
  _janji: null,
  muat: function () {
    if (window.L) return Promise.resolve(window.L);
    if (!this._janji) this._janji = new Promise(function (ok, gagal) {
      var c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(c);
      var s = document.createElement('script'); s.src = 'vendor/leaflet/leaflet.js'; s.onload = function () { L.Icon.Default.imagePath = 'vendor/leaflet/images/'; ok(window.L); }; s.onerror = function () { gagal(new Error('Peta gagal dimuat')); }; document.head.appendChild(s);
    });
    return this._janji;
  },
  buat: function (el, pusat, zoom) {
    return this.muat().then(function (L) {
      var m = L.map(el, { zoomControl: true, attributionControl: true }).setView(pusat, zoom || 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
      setTimeout(function () { m.invalidateSize(); }, 120);
      return m;
    });
  },
  zona: function (m, z, opsi) { opsi = opsi || {}; var L = window.L; var c = L.circle([z.lat, z.lng], { radius: z.radius, color: opsi.warna || '#1D4ED8', weight: 2, dashArray: '6 6', fillColor: opsi.warna || '#1D4ED8', fillOpacity: .14 }).addTo(m); if (opsi.label !== false) c.bindTooltip(esc(z.nama) + (opsi.info ? '<br>' + opsi.info : ''), { permanent: !!opsi.tetap, direction: 'top', className: 'tip-peta' }); return c; }
};

/* ================================ QR ================================ */
var QR = {
  _janji: null,
  muat: function () { if (window.qrcode) return Promise.resolve(); if (!this._janji) this._janji = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = 'vendor/qrcode.js'; s.onload = ok; s.onerror = gagal; document.head.appendChild(s); }); return this._janji; },
  svg: function (teks) { return this.muat().then(function () { var q = qrcode(0, 'M'); q.addData(String(teks)); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }); }
};

/* ================================ EKSPOR ================================ */
var Ekspor = {
  /* .xlsx asli (Office Open XML) tanpa pustaka: zip STORE + CRC32 */
  xlsx: function (nama, kepala, baris) {
    var xe = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ''); };
    var kol = function (i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    var sel = function (v, r, c, gaya) { var ref = kol(c) + r; if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + (gaya ? ' s="1"' : '') + '><v>' + v + '</v></c>'; return '<c r="' + ref + '" t="inlineStr"' + (gaya ? ' s="1"' : '') + '><is><t xml:space="preserve">' + xe(v) + '</t></is></c>'; };
    var rows = [kepala].concat(baris).map(function (b, i) { return '<row r="' + (i + 1) + '">' + b.map(function (v, j) { return sel(v, i + 1, j, i === 0); }).join('') + '</row>'; }).join('');
    var lebar = '<cols>' + kepala.map(function (k, i) { var m = Math.max(String(k).length, ...baris.slice(0, 200).map(function (b) { return String(b[i] === undefined ? '' : b[i]).length; })); return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + Math.min(60, Math.max(10, m + 2)) + '" customWidth="1"/>'; }).join('') + '</cols>';
    var f = {
      '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
      '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + xe(String(nama).slice(0, 30)) + '" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      'xl/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1D4ED8"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>',
      'xl/worksheets/sheet1.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' + lebar + '<sheetData>' + rows + '</sheetData></worksheet>'
    };
    this.unduh(this.zip(f), (nama || 'ekspor').replace(/[^\w\- ]+/g, '_') + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  },
  zip: function (files) {
    var enc = new TextEncoder(), crcT = this._crcT || (this._crcT = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })());
    var crc = function (b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    var bag = [], pusat = [], off = 0;
    var u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
    Object.keys(files).forEach(function (n) {
      var nm = enc.encode(n), d = enc.encode(files[n]), c = crc(d);
      var lh = [].concat([0x50, 0x4b, 3, 4], u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(nm.length), u16(0));
      bag.push(new Uint8Array(lh), nm, d);
      pusat.push(new Uint8Array([].concat([0x50, 0x4b, 1, 2], u16(20), u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += lh.length + nm.length + d.length;
    });
    var ukPusat = pusat.reduce(function (a, b) { return a + b.length; }, 0), n = Object.keys(files).length;
    return new Blob(bag.concat(pusat, [new Uint8Array([].concat([0x50, 0x4b, 5, 6], u16(0), u16(0), u16(n), u16(n), u32(ukPusat), u32(off), u16(0)))]));
  },
  unduh: function (blob, nama, mime) { if (!(blob instanceof Blob)) blob = new Blob([blob], { type: mime }); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); Toast.ok('Mengunduh ' + nama); },
  cetak: function (judul, html) {
    var st = (Sesi.boot && Sesi.boot.setting) || {}, ifr = document.createElement('iframe'); ifr.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.appendChild(ifr);
    var d = ifr.contentWindow.document; d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(judul) + '</title><style>body{font-family:Arial,sans-serif;color:#0B1C30;margin:24px;font-size:12px}h1{font-size:18px;color:#1D4ED8;margin:0 0 4px}.sub{color:#64748B;margin-bottom:14px}table{width:100%;border-collapse:collapse}th{background:#1D4ED8;color:#fff;text-align:left;padding:6px 8px;font-size:11px}td{border-bottom:1px solid #DDE3EE;padding:6px 8px;vertical-align:top}img{max-width:100%}.kp{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}.kp div{border:1px solid #DDE3EE;border-radius:8px;padding:8px}.kp b{display:block;font-size:16px}</style></head><body><h1>' + esc(judul) + '</h1><div class="sub">' + esc((st.nama_perusahaan || '') + ' — ' + (st.nama_proyek || '')) + ' · Dicetak ' + F.tglJam(F.isoJam()) + ' · Allsafe HSE</div>' + html + '</body></html>');
    d.close(); setTimeout(function () { ifr.contentWindow.focus(); ifr.contentWindow.print(); setTimeout(function () { ifr.remove(); }, 3000); }, 350);
  },
  cetakTabel: function (judul, kepala, baris) { this.cetak(judul, '<table><thead><tr>' + kepala.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' + baris.map(function (b) { return '<tr>' + b.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'); },
  berkas: function (id, nama) { Toast.info('Menyiapkan berkas…'); return T('berkas.ambil', { id: id }).then(function (b) { var bin = atob(b.data), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); Ekspor.unduh(new Blob([arr], { type: b.mime }), nama || b.nama || 'berkas'); }, function (e) { Toast.gagal(e.message); }); }
};

/* ================================ PWA ================================ */
var PWA = {
  prompt: null,
  pasang: function () {
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () { });
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PWA.prompt = e; });
  },
  instal: function () { if (!this.prompt) { Toast.info('Gunakan menu browser → "Instal aplikasi" / "Tambahkan ke Layar Utama".'); return; } this.prompt.prompt(); this.prompt.userChoice.then(function () { PWA.prompt = null; }); }
};
