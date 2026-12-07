/* ============================================================================
   ALLSAFE HSE — app.js : boot aplikasi.
   F5 dengan sesi aktif → shell & halaman digambar dari boot tersimpan (0 menunggu),
   lalu auth.boot diam-diam di latar. Mode demo memuat logika bersama + DB lokal.
   ========================================================================== */
(function () {
  PWA.pasang();
  function muatSkrip(src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src + '?v=' + VERSI_KLIEN; s.onload = ok; s.onerror = function () { gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); }
  function muatDemo() {
    var urut = ['js/logika/inti.js', 'js/logika/lapangan.js', 'js/logika/office.js', 'js/logika/admin.js', 'js/logika/contoh.js', 'js/demo.js'];
    return urut.reduce(function (p, s) { return p.then(function () { return muatSkrip(s); }); }, Promise.resolve()).then(function () {
      var KF = 'allsafe_demo_files', berkas = function () { try { return JSON.parse(localStorage.getItem(KF) || '{}'); } catch (e) { return {}; } };
      var env = CC.buatEnvDemo({
        simpan: function (t) { try { localStorage.setItem('allsafe_demo_db', t); } catch (e) { console.warn('Penyimpanan demo penuh'); } },
        muat: function () { try { return localStorage.getItem('allsafe_demo_db'); } catch (e) { return null; } },
        simpanBerkas: function (id, b) { try { var o = berkas(); o[id] = b; localStorage.setItem(KF, JSON.stringify(o)); } catch (e) { } },
        muatBerkas: function (id) { return berkas()[id] || null; }
      });
      CC.env = env;
      if (!env.muat()) env.isi();
      API.server = CC.buatServerDemo(env);
    });
  }
  function prefetchPeran() {
    var menu = (Sesi.boot && Sesi.boot.menu) || [], daftar = [];
    menu.slice(0, 6).forEach(function (m) { var h = Halaman[m.href]; if (h && h.muat) try { daftar = daftar.concat(h.muat({})); } catch (e) { } });
    if (Halaman.beranda && Halaman.beranda.muat) daftar = daftar.concat(Halaman.beranda.muat({}));
    Data.prefetch(daftar);
  }
  window.prefetchPeran = prefetchPeran;
  function layarAwal(pesan, galat) {
    $('#app').innerHTML = '<div class="verif"><div style="text-align:center;display:grid;gap:12px;justify-items:center"><span class="logo"><span class="lg">' + ik('shield-check', 'l') + '</span><span style="text-align:left"><b>Allsafe</b><small>Safe Work, Zero Harm</small></span></span>' +
      (galat ? '<p class="redup">' + esc(pesan) + '</p><button class="btn pri" onclick="location.reload()">' + ik('refresh-cw', 's') + 'Coba lagi</button>' : '<span class="putar" style="width:28px;height:28px;border:3px solid var(--pri);border-right-color:transparent;border-radius:50%;animation:putar .7s linear infinite"></span><p class="redup">' + esc(pesan) + '</p>') + '</div></div>';
  }
  function mulai() {
    var ada = Sesi.muatLokal(), bootLama = ada ? Sesi.bootTersimpan() : null;
    if (ada && bootLama) {
      Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Router.tampilkan();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); Router.segarkanDiam(); } })
        .catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
      Polling.mulai(); Antrean.kirim(); setTimeout(prefetchPeran, 600);
    } else if (ada) {
      if (!/^#\/v\//.test(location.hash)) layarAwal('Menyiapkan ruang kerja…');
      Sesi.muatBoot().then(function () { Router.tampilkan(); Polling.mulai(); Antrean.kirim(); setTimeout(prefetchPeran, 600); }, function (er) {
        if (er.code === 'AUTH_REQUIRED' || er.code === 'AUTH_FAILED') { Sesi.hapus(); location.hash = '#/masuk'; Router.tampilkan(); }
        else layarAwal(er.message || 'Tidak dapat terhubung ke server.', true);
      });
    } else Router.tampilkan();
  }
  var tunggu = DEMO ? muatDemo() : Promise.resolve();
  tunggu.then(mulai, function (e) { layarAwal(e.message, true); });
  /* setelah login: prefetch menu peran saat idle */
  var asliMasuk = Sesi.masuk; Sesi.masuk = function () { return asliMasuk.apply(Sesi, arguments).then(function (b) { setTimeout(prefetchPeran, 800); return b; }); };
})();
