/* ============================================================================
   ALLSAFE HSE — klien.js : inti peramban (gas-scale-turbo2 §4)
   API (POST text/plain, tanpa preflight) · Data SWR + dedupe + epoch + batch per tik
   + prefetch (peran & niat) + sessionStorage · Sesi (login 1 panggilan, F5 0 tunggu)
   · Router instan (skeleton > 90 ms, seq, segarkan diam) · Shell · Antrean offline.
   ========================================================================== */
var CFG = window.CONFIG || {};
var DEMO = !CFG.GAS_API_URL || /TEMPEL|XXXX/.test(CFG.GAS_API_URL) || CFG.MODE === 'demo' || /[?&]demo\b/.test(location.search);
var VERSI_KLIEN = '1.0.0';

/* ---------------- utilitas DOM & format ---------------- */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ik(n, k) { return '<svg class="i ' + (k || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var F = {
  pad: function (n) { return (n < 10 ? '0' : '') + n; },
  iso: function (d) { d = d || new Date(); return d.getFullYear() + '-' + F.pad(d.getMonth() + 1) + '-' + F.pad(d.getDate()); },
  isoJam: function (d) { d = d || new Date(); return F.iso(d) + ' ' + F.pad(d.getHours()) + ':' + F.pad(d.getMinutes()); },
  parse: function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null; },
  tgl: function (s) { var d = F.parse(s); return d ? d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear() : (s || '-'); },
  tglJam: function (s) { var d = F.parse(s); return d ? F.tgl(s) + (String(s).length > 10 ? ', ' + F.pad(d.getHours()) + ':' + F.pad(d.getMinutes()) : '') : (s || '-'); },
  jam: function (s) { return String(s || '').slice(11, 16); },
  angka: function (n) { n = Math.round(+n || 0); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
  relatif: function (s) {
    var d = F.parse(s); if (!d) return s || '';
    var h = Math.round((new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    return h === 0 ? 'Hari ini' : h === 1 ? 'Kemarin' : h === -1 ? 'Besok' : h > 1 ? h + ' hari lalu' : 'Dalam ' + (-h) + ' hari';
  },
  inisial: function (n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }
};

/* ---------------- bilah muat, toast, modal, laci ---------------- */
var Muat = { n: 0, el: null,
  mulai: function () { if (!this.el) { this.el = document.createElement('div'); this.el.className = 'bilah-muat'; document.body.appendChild(this.el); } this.n++; var e = this.el; e.classList.add('on'); e.style.width = '30%'; clearTimeout(this.t); this.t = setTimeout(function () { e.style.width = '75%'; }, 400); },
  selesai: function () { var self = this; this.n = Math.max(0, this.n - 1); if (!this.n && this.el) { this.el.style.width = '100%'; setTimeout(function () { if (!self.n) { self.el.classList.remove('on'); self.el.style.width = '0'; } }, 220); } } };
var Toast = {
  tampil: function (pesan, jenis, ms) {
    var w = $('.toast-wadah'); if (!w) { w = document.createElement('div'); w.className = 'toast-wadah'; w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
    var t = document.createElement('div'); t.className = 'toast ' + (jenis || 'info');
    t.innerHTML = ik(jenis === 'ok' ? 'circle-check' : jenis === 'gagal' ? 'circle-alert' : jenis === 'peringatan' ? 'triangle-alert' : 'info') + '<div class="isi-penuh">' + esc(pesan) + '</div>';
    w.appendChild(t); setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 300); }, ms || (jenis === 'gagal' ? 6000 : 3200));
  },
  ok: function (m) { this.tampil(m, 'ok'); }, gagal: function (m) { this.tampil(m, 'gagal'); }, info: function (m) { this.tampil(m, 'info'); }, peringatan: function (m) { this.tampil(m, 'peringatan'); }
};
/* Modal.buka({judul, isi(html), kaki(html), kelas, onBuka(el), laci}) → {el, tutup} */
var Modal = {
  tumpuk: [],
  buka: function (o) {
    var lt = document.createElement('div'); lt.className = 'latar';
    var box = document.createElement('div'); box.className = (o.laci ? 'laci' : 'modal') + ' ' + (o.kelas || ''); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<div class="modal-h"><h2>' + esc(o.judul || '') + '</h2><button class="btn hantu ikon" data-tutup aria-label="Tutup">' + ik('x') + '</button></div><div class="modal-b">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="modal-f">' + o.kaki + '</div>' : '');
    lt.appendChild(box); document.body.appendChild(lt); document.body.style.overflow = 'hidden';
    var self = this, api = { el: box, wajib: !!o.wajib, tutup: function () { lt.remove(); self.tumpuk = self.tumpuk.filter(function (x) { return x !== api; }); if (!self.tumpuk.length) document.body.style.overflow = ''; if (o.onTutup) o.onTutup(); } };
    lt.addEventListener('mousedown', function (e) { if (e.target === lt && !o.wajib) api.tutup(); });
    box.addEventListener('click', function (e) { if (e.target.closest('[data-tutup]')) api.tutup(); });
    this.tumpuk.push(api);
    if (o.onBuka) o.onBuka(box, api);
    var f = box.querySelector('input:not([type=hidden]),select,textarea'); if (f && !o.tanpaFokus && window.innerWidth > 900) setTimeout(function () { f.focus(); }, 50);
    return api;
  },
  konfirmasi: function (judul, pesan, opsi) {
    opsi = opsi || {};
    return new Promise(function (ok) {
      var m = Modal.buka({ judul: judul, kelas: 'sempit', isi: '<p>' + pesan + '</p>' + (opsi.alasan ? '<div class="fld" style="margin-top:14px"><label>' + esc(opsi.alasan) + '</label><textarea id="kfAlasan" rows="3"></textarea></div>' : ''),
        kaki: '<button class="btn garis" data-tutup>Batal</button><button class="btn ' + (opsi.bahaya ? 'mer' : 'pri') + '" id="kfYa">' + esc(opsi.tombol || 'Ya, lanjutkan') + '</button>', onTutup: function () { ok(null); } });
      $('#kfYa', m.el).onclick = function () { var a = opsi.alasan ? $('#kfAlasan', m.el).value.trim() : true; if (opsi.alasan && !a) { $('#kfAlasan', m.el).focus(); return; } var cb = ok; ok = function () { }; m.tutup(); cb(a); };
    });
  },
  tutupSemua: function (paksa) { this.tumpuk.slice().forEach(function (m) { if (paksa || !m.wajib) m.tutup(); }); }   /* popup wajib (mis. PIN baru) bertahan saat halaman dimuat ulang */
};

/* ---------------- API (turbo2 §4.1) ---------------- */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.boot dash.data beranda.data ref.users notif.inapp tbt.list tbt.aktif tbt.detail capa.list capa.detail obs.list jsa.list ptw.list ptw.detail ptw.area ptw.cekPekerja ' +
  'insp.template insp.list insp.detail ins.list ins.detail mp.list mp.detail apd.stok apd.riwayat hira.list doc.list lap.list lap.detail lap.pratinjau verif.cek berkas.ambil ' +
  'admin.users admin.roles admin.zona admin.setting admin.pengumuman admin.audit admin.antrean admin.rahasia admin.template');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var API = {
  token: '', putus: false, lastMs: 0, versiServer: '', server: null,
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0 && !DEMO) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch' && action !== 'berkas.unggah') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this;
    if (DEMO) return new Promise(function (ok) { setTimeout(function () { ok(self.server.panggil(JSON.parse(JSON.stringify(req)))); }, 84 + Math.random() * 56); });
    var ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false; Jaringan.ok();
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; Jaringan.putus();                          // TULIS tidak pernah diulang otomatis
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server.');
      });
  },
  hangatkan: function (lingkup) {
    if (DEMO) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);
var Jaringan = { el: null,
  putus: function () { if (this.el) return; this.el = document.createElement('div'); this.el.className = 'offline'; this.el.innerHTML = ik('wifi-off', 's') + ' Offline — laporan disimpan & dikirim otomatis saat online'; document.body.appendChild(this.el); },
  ok: function () { if (this.el) { this.el.remove(); this.el = null; Antrean.kirim(); } } };
window.addEventListener('online', function () { Jaringan.ok(); });
window.addEventListener('offline', function () { Jaringan.putus(); });

/* ---------------- Data: SWR + dedupe + epoch + batch + prefetch (turbo2 §4.2) ---------------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return e && !e.tulis ? e.d : undefined; },
  _jaringan: function (a, p, k, latar, segarServer) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pp = segarServer ? Object.assign({}, p, { _fresh: true }) : p;
    var pr = this._antre(a, pp, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    var boot = (hasil || []).filter(function (r, i) { return minta && minta[i] && minta[i][0] === 'auth.boot' && r && r.ok; })[0];
    if (boot) Sesi.terapkanBoot(boot.data);
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).filter(function (k) { return k.indexOf('berkas.') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ---------------- Sesi ---------------- */
var Sesi = {
  uid: '', me: null, boot: null,
  simpanToken: function (t) { API.token = t; try { (localStorage.getItem('as_ingat') === '0' ? sessionStorage : localStorage).setItem('as_token', t); } catch (e) { } },
  simpan: function (t, me, ingat) { try { localStorage.setItem('as_ingat', ingat === false ? '0' : '1'); } catch (e) { } this.simpanToken(t); this.me = me; this.uid = me.id; try { localStorage.setItem('as_uid', me.id); } catch (e) { } },
  muatLokal: function () { try { API.token = localStorage.getItem('as_token') || sessionStorage.getItem('as_token') || ''; this.uid = localStorage.getItem('as_uid') || ''; } catch (e) { } return !!API.token; },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  terapkanBoot: function (b) {
    this.boot = b; this.me = b.me; this.uid = b.me.id;
    try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { }
    if (Shell.terpasang) { Shell.gambarMenu(); Shell.badge(b.badge); }
  },
  muatBoot: function () { return API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; }); },
  masuk: function (nik, pin, ingat) {
    Data.hapusSemua();
    return T('auth.login', { nik: nik, pin: pin }, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', { periode: 'bulan' }], ['beranda.data', {}]] }).then(function (res) {   /* login → halaman awal dalam 1 panggilan (aksi yang tidak diizinkan peran diabaikan) */
      Sesi.simpan(res.data.token, res.data.me, ingat);
      var boot = res.sesudah && res.sesudah[0];
      if (!boot || !boot.ok) return Sesi.muatBoot();
      Sesi.terapkanBoot(boot.data); return boot.data;
    });
  },
  izin: function (modul, aksi) { var z = this.boot && this.boot.izin && this.boot.izin[modul]; return z && z[aksi || 'v'] ? z.scope : null; },
  level: function () { return this.me ? this.me.level : 9; },
  hapus: function () {
    try { localStorage.removeItem('as_token'); sessionStorage.removeItem('as_token'); sessionStorage.removeItem('boot_' + this.uid); localStorage.removeItem('as_uid'); } catch (e) { }
    Data.hapusSemua(); API.token = ''; this.me = null; this.boot = null; this.uid = ''; HST = {};
  },
  keluar: function () { this.hapus(); Shell.copot(); location.hash = '#/masuk'; },
  berakhir: function (pesan) { if (!this.me && !API.token) return; this.hapus(); Shell.copot(); Toast.peringatan(pesan || 'Sesi berakhir. Silakan masuk kembali.'); location.hash = '#/masuk'; }
};

/* ---------------- Router instan ---------------- */
var Halaman = {}, HST = {};
var Router = {
  seq: 0, cur: null,
  daftar: function (id, def) { Halaman[id] = def; },
  urai: function () {
    var h = location.hash.replace(/^#\/?/, ''), qi = h.indexOf('?'), q = {}, jalur = qi > -1 ? h.slice(0, qi) : h;
    if (qi > -1) h.slice(qi + 1).split('&').forEach(function (x) { var p = x.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    var bag = jalur.split('/').filter(Boolean).map(decodeURIComponent);
    return { id: bag[0] || '', p: bag.slice(1), q: q, jalur: jalur };
  },
  pergi: function (h) { if (location.hash === h) this.tampilkan(); else location.hash = h; },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var r = this.urai(), self = this;
    if (r.id === 'v') return this._jalankan(Halaman.verifikasi, r, opsi);
    if (!API.token || !Sesi.boot) { if (r.id !== 'masuk') { location.hash = '#/masuk'; return; } return this._jalankan(Halaman.masuk, r, opsi); }
    if (!r.id || r.id === 'masuk') { location.hash = '#/beranda'; return; }
    var hal = Halaman[r.id];
    if (!hal) { hal = Halaman.tidakada; }
    if (hal.modul && !Sesi.izin(hal.modul, 'v') && !(hal.bolehTanpaIzin && hal.bolehTanpaIzin())) hal = Halaman.dilarang;
    if (!Shell.terpasang) Shell.pasang();
    return this._jalankan(hal, r, opsi);
  },
  _jalankan: function (hal, r, opsi) {
    var seq = ++this.seq, self = this, polos = !!hal.polos;
    if (polos) Shell.copot();
    var wadah = polos ? $('#app') : $('#isi');
    if (!opsi.diam) Modal.tutupSemua();
    if (this.cur && this.cur.ctx._bersih) { this.cur.ctx._bersih.forEach(function (f) { try { f(); } catch (e) { } }); this.cur.ctx._bersih = []; }
    HST[r.id] = HST[r.id] || {};
    var el = document.createElement('div'); el.className = 'isi-hal';
    var ctx = { el: el, q: r.q, p: r.p, id: r.id, st: HST[r.id], seq: seq, _nanti: [],
      basi: function () { return seq !== self.seq; },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn.call(t, e, t); }); },
      nanti: function (fn) { this._nanti.push(fn); }, _bersih: [], bersih: function (fn) { this._bersih.push(fn); },
      muatUlang: function () { self.muatUlang(); } };
    this.cur = { hal: hal, r: r, ctx: ctx };
    if (!polos) { Shell.aktif(hal.menu || r.id, hal.judul ? (typeof hal.judul === 'function' ? hal.judul(r) : hal.judul) : ''); }
    var kerangka = null;
    if (!opsi.diam) kerangka = setTimeout(function () { if (seq === self.seq && !opsi.pertahankan) wadah.innerHTML = '<div class="isi-hal">' + Kerangka[hal.kerangka || 'tabel']() + '</div>'; }, 90);
    var scrollY = window.scrollY;
    return Promise.resolve().then(function () { return hal.render(ctx); }).then(function () {
      clearTimeout(kerangka);
      if (seq !== self.seq) return;
      wadah.innerHTML = ''; wadah.appendChild(el); wadah.classList.remove('memuat-ulang');
      if (opsi.diam || opsi.pertahankan) window.scrollTo(0, scrollY); else window.scrollTo(0, 0);
      ctx._nanti.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
      Gbr.hidrasi(el);
    }).catch(function (er) {
      clearTimeout(kerangka);
      if (seq !== self.seq) return;
      wadah.classList.remove('memuat-ulang');
      if (er && er.code === 'AUTH_REQUIRED') return;
      wadah.innerHTML = '<div class="isi-hal"><div class="kartu p">' + UI.kosong('circle-alert', 'Gagal memuat halaman', esc(er && er.message || er), '<button class="btn pri" onclick="Router.muatUlang(true)">' + ik('refresh-cw', 's') + ' Coba lagi</button>') + '</div></div>';
      console.error(er);
    });
  },
  segarkanDiam: debounce(function () { var c = Router.cur; if (!c || c.hal.polos || c.hal.tanpaSegarDiam || Modal.tumpuk.length) return; if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && c.ctx.el.contains(document.activeElement)) return; Router.tampilkan({ diam: true }); }, 120),
  muatUlang: function (paksa) { var w = $('#isi'); if (w) w.classList.add('memuat-ulang'); if (paksa) Object.keys(Data.c).forEach(function (k) { Data.c[k].tulis = true; }); this.tampilkan({ pertahankan: true }); }
};
window.addEventListener('hashchange', function () { Router.tampilkan(); });

var Kerangka = {
  tabel: function () { return '<div class="hal-h"><div class="tumpuk r"><div class="skel h" style="width:220px;height:28px"></div><div class="skel h" style="width:320px"></div></div></div><div class="kartu p tumpuk">' + '<div class="skel t"></div>'.repeat(6) + '</div>'; },
  dash: function () { return '<div class="dash"><div class="dash-kiri"><div class="skel b" style="height:230px"></div><div class="grid4">' + '<div class="skel b"></div>'.repeat(4) + '</div><div class="skel b" style="height:200px"></div></div><div class="dash-kanan">' + '<div class="skel b"></div>'.repeat(3) + '</div></div>'; },
  form: function () { return '<div class="tumpuk" style="max-width:640px">' + '<div class="skel t"></div><div class="skel b"></div>'.repeat(3) + '</div>'; },
  kartu: function () { return '<div class="grid3">' + '<div class="skel b"></div>'.repeat(6) + '</div>'; }
};

/* ---------------- Gambar berkas (Drive privat → blob URL, cache memori) ---------------- */
var Gbr = {
  c: {}, io: null,
  muat: function (id, ukuran) {
    var k = id + '|' + (ukuran || 'b');
    if (!this.c[k]) this.c[k] = T('berkas.ambil', { id: id, ukuran: ukuran }, { diam: true }).then(function (b) {
      var bin = atob(b.data), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return URL.createObjectURL(new Blob([arr], { type: b.mime }));
    }).catch(function (e) { delete Gbr.c[k]; throw e; });
    return this.c[k];
  },
  daftar: function (id, url) { this.c[id + '|k'] = this.c[id + '|b'] = Promise.resolve(url); },
  hidrasi: function (root) {
    var self = this, el = $$('img[data-berkas]:not([src])', root);
    if (!el.length) return;
    if (!this.io && window.IntersectionObserver) this.io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { self.io.unobserve(e.target); self._isi(e.target); } }); }, { rootMargin: '200px' });
    el.forEach(function (img) { if (self.io) self.io.observe(img); else self._isi(img); });
  },
  _isi: function (img) { var id = img.getAttribute('data-berkas'); if (!id) return; this.muat(id, img.getAttribute('data-ukuran') || 'kecil').then(function (u) { img.src = u; img.classList.add('ok'); }, function () { img.alt = 'Gambar tidak tersedia'; img.replaceWith(Object.assign(document.createElement('span'), { className: 'redup kecil', textContent: 'Gambar tidak tersedia' })); }); },
  tag: function (id, ukuran, alt) { return id ? '<img data-berkas="' + esc(id) + '" data-ukuran="' + (ukuran || 'kecil') + '" alt="' + esc(alt || 'Foto') + '" loading="lazy">' : ''; },
  buka: function (id) { this.muat(id, 'besar').then(function (u) { Modal.buka({ judul: 'Lampiran', kelas: 'lebar', isi: '<img src="' + u + '" style="width:100%;border-radius:12px">' }); }, function (e) { Toast.gagal(e.message); }); }
};

/* ---------------- Antrean offline (STOP Card / Insiden / Inspeksi) ---------------- */
var Antrean = {
  KEY: 'as_antrean',
  daftar: function () { try { return JSON.parse(localStorage.getItem(this.KEY) || '[]'); } catch (e) { return []; } },
  simpan: function (d) { try { localStorage.setItem(this.KEY, JSON.stringify(d)); return true; } catch (e) { return false; } },
  tambah: function (aksi, payload, foto, ket) { var d = this.daftar(); d.push({ id: Date.now() + '' + Math.random().toString(36).slice(2, 6), aksi: aksi, payload: payload, foto: foto || [], ket: ket, t: F.isoJam() }); if (!this.simpan(d)) throw new Error('Penyimpanan HP penuh. Hapus beberapa foto lalu coba lagi.'); Shell.badgeAntrean(); },
  kirim: function () {
    var self = this, d = this.daftar(); if (!d.length || this._jalan || !API.token) return;
    this._jalan = true;
    var berikut = function () {
      var x = self.daftar()[0]; if (!x) { self._jalan = false; Shell.badgeAntrean(); return; }
      Promise.all((x.foto || []).map(function (f) { return f.id ? f.id : T('berkas.unggah', { nama: f.nama, mime: f.mime, data: f.data, folder: f.folder }, { diam: true }).then(function (r) { return r.id; }); }))
        .then(function (ids) { var p = Object.assign({}, x.payload); if (x.foto && x.foto.length) p[x.fotoKey || 'foto'] = ids.join(','); return T(x.aksi, p, { diam: true }); })
        .then(function () { self.simpan(self.daftar().filter(function (y) { return y.id !== x.id; })); Toast.ok('Terkirim: ' + (x.ket || x.aksi)); berikut(); },
          function (e) { if (e.code === 'JARINGAN') { self._jalan = false; return; } self.simpan(self.daftar().filter(function (y) { return y.id !== x.id; })); Toast.gagal('Gagal mengirim ' + (x.ket || '') + ': ' + e.message); berikut(); });
    };
    berikut();
  }
};

/* ---------------- Polling adaptif notifikasi (§4.6) ---------------- */
var Polling = { t: null, aktif: Date.now(),
  mulai: function () { var self = this; ['click', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, function () { self.aktif = Date.now(); }, { passive: true }); }); this.jadwal(); document.addEventListener('visibilitychange', function () { if (!document.hidden) self.cek(); }); },
  jadwal: function () { var self = this; clearTimeout(this.t); this.t = setTimeout(function () { self.cek(); }, Date.now() - this.aktif > 120000 ? 180000 : 60000); },
  cek: function () { var self = this; if (document.hidden || !API.token || !Sesi.boot) return this.jadwal(); Q('notif.inapp', {}, { ttl: 20000 }).then(function (n) { if (n) Shell.badge(n.badge); }).catch(function () { }).then(function () { self.jadwal(); }); }
};
