/* shell.js — kerangka navigasi GeoCeria (sidebar laptop, tab bar HP, bar atas) + pembaca progres belajar.
   Mode penuh : halaman dengan <main class="shell-main"> dan <body data-shell-aktif="...">.
   Mode ringan: halaman modul (body punya data-module); tidak ada elemen halaman yang dipindah.
   Progres dibaca dari localStorage yang sudah disimpan tiap modul (pbl_<modul>-<fase>). */
(function () {
  var MODUL = [
    { id: 'kubus',  nama: 'Kubus',  ikon: '🧊', href: 'kubus.html',  warna: 'var(--m-kubus)',  cerita: 'Bakpia Pak Tono' },
    { id: 'balok',  nama: 'Balok',  ikon: '📦', href: 'balok.html',  warna: 'var(--m-balok)',  cerita: 'Kardus Bu Sari' },
    { id: 'prisma', nama: 'Prisma', ikon: '⛺', href: 'prisma.html', warna: 'var(--m-prisma)', cerita: 'Tenda Pak Joko' },
    { id: 'limas',  nama: 'Limas',  ikon: '🔺', href: 'limas.html',  warna: 'var(--m-limas)',  cerita: 'Atap gazebo Pak Budi' }
  ];
  var FASE = [
    { k: 'utama',        nama: 'Orientasi',    file: function (m) { return m + '.html'; } },
    { k: 'penyelidikan', nama: 'Penyelidikan', file: function (m) { return m + '-penyelidikan.html'; } },
    { k: 'hasil',        nama: 'Hasil',        file: function (m) { return m + '-hasil.html'; } },
    { k: 'kuis',         nama: 'Kuis',         file: function (m) { return m + '-kuis.html'; } }
  ];
  var NAV = [
    { id: 'beranda', ikon: '🏠', teks: 'Beranda',      href: 'index.html' },
    { id: 'bangun',  ikon: '🧊', teks: 'Bangun Ruang', href: 'pilih-bangun.html' },
    { id: 'progres', ikon: '📈', teks: 'Progres',      href: 'progres.html' },
    { id: 'bantuan', ikon: '❓', teks: 'Bantuan',      href: 'bantuan.html' }
  ];

  function baca(kunci) { try { var r = localStorage.getItem(kunci); return r ? JSON.parse(r) : null; } catch (e) { return null; } }

  function skorKuis(s) {
    var qa = (s && s.quizAnswers) || {}, n = 0;
    ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].forEach(function (k) { if (qa[k] === true) n++; });
    if (qa['q7-luas'] === true && qa['q7-volume'] === true) n++;
    return n;
  }

  // Status satu fase: { st: 'belum'|'jalan'|'selesai', frac: 0..1, ket: teks pendek }
    // Ada Check-Point yang sudah dicapai di Penyelidikan = Orientasi pasti sudah dilewati
  function adaKemajuan(modul) {
    var p = baca('pbl_' + modul + '-penyelidikan'), c = (p && p.checkpoints) || {};
    return !!(c.cp1 || c.cp2 || c.cp3);
  }
  function hitungFase(modul, fase) {
    var s = baca('pbl_' + modul + '-' + fase.k);
        if (!s && fase.k === 'utama' && adaKemajuan(modul)) return { st: 'selesai', frac: 1, ket: 'Selesai' };
    if (!s) return { st: 'belum', frac: 0, ket: 'Belum mulai' };
    if (fase.k === 'utama') {
      return (s.completed || Number(s.step) >= 2 || adaKemajuan(modul)) ? { st: 'selesai', frac: 1, ket: 'Selesai' } : { st: 'jalan', frac: 0.4, ket: 'Dikerjakan' };
    }
    if (fase.k === 'penyelidikan') {
      var c = s.checkpoints || {}, n = (c.cp1 ? 1 : 0) + (c.cp2 ? 1 : 0) + (c.cp3 ? 1 : 0);
      if (c.cp3) return { st: 'selesai', frac: 1, ket: 'Selesai' };
      return { st: 'jalan', frac: Math.max(0.1, n / 3 * 0.95), ket: 'Check-Point ' + n + '/3' };
    }
    if (fase.k === 'hasil') {
      var a = s.answers || {}, adaProposal = Object.keys(a).some(function (k) { return /^proposal/.test(k) && String(a[k]).trim() !== ''; });
      return adaProposal ? { st: 'selesai', frac: 1, ket: 'Selesai' } : { st: 'jalan', frac: 0.5, ket: 'Dikerjakan' };
    }
    if (s.completed) return { st: 'selesai', frac: 1, ket: 'Skor ' + skorKuis(s) + '/7' };
    return { st: 'jalan', frac: 0.3, ket: 'Dikerjakan' };
  }

    // Sekali selesai tetap selesai (kubus.html mengembalikan fasenya ke 1 setiap dibuka)
  function statusFase(modul, fase) {
    var x = hitungFase(modul, fase), kunci = 'geoceria_sel_' + modul + '_' + fase.k;
    try {
      if (x.st === 'selesai') localStorage.setItem(kunci, '1');
      else if (localStorage.getItem(kunci) === '1') return { st: 'selesai', frac: 1, ket: 'Selesai' };
    } catch (e) {}
    return x;
  }

  var KUNCI_KERAS = false;   // false = semua langkah boleh dibuka bebas
  // Mode guru: buka halaman mana pun dengan ?guru=1 untuk membuka semua kunci di perangkat itu (?guru=0 untuk mematikan)
  function guru() {
    try {
      if (/[?&]guru=1/.test(location.search)) localStorage.setItem('geoceria_guru', '1');
      if (/[?&]guru=0/.test(location.search)) localStorage.removeItem('geoceria_guru');
      return localStorage.getItem('geoceria_guru') === '1';
    } catch (e) { return false; }
  }
  function batasBuka(r) { return r.berikut < 0 ? FASE.length - 1 : r.berikut; }       // indeks langkah terjauh yang boleh dibuka
  function terkunci(r, i) { return KUNCI_KERAS && !guru() && i > batasBuka(r); }

    // Sekali selesai tetap selesai (kubus.html mengembalikan fasenya ke 1 setiap dibuka)
  function statusFase(modul, fase) {
    var x = hitungFase(modul, fase), kunci = 'geoceria_sel_' + modul + '_' + fase.k;
    try {
      if (x.st === 'selesai') localStorage.setItem(kunci, '1');
      else if (localStorage.getItem(kunci) === '1') return { st: 'selesai', frac: 1, ket: 'Selesai' };
    } catch (e) {}
    return x;
  }

  var KUNCI_KERAS = true;   // false = semua langkah boleh dibuka bebas
  // Mode guru: buka halaman mana pun dengan ?guru=1 untuk membuka semua kunci di perangkat itu (?guru=0 untuk mematikan)
  function guru() {
    try {
      if (/[?&]guru=1/.test(location.search)) localStorage.setItem('geoceria_guru', '1');
      if (/[?&]guru=0/.test(location.search)) localStorage.removeItem('geoceria_guru');
      return localStorage.getItem('geoceria_guru') === '1';
    } catch (e) { return false; }
  }
  function batasBuka(r) { return r.berikut < 0 ? FASE.length - 1 : r.berikut; }       // indeks langkah terjauh yang boleh dibuka
  function terkunci(r, i) { return KUNCI_KERAS && !guru() && i > batasBuka(r); }

    // Sekali selesai tetap selesai (kubus.html mengembalikan fasenya ke 1 setiap dibuka)
  function statusFase(modul, fase) {
    var x = hitungFase(modul, fase), kunci = 'geoceria_sel_' + modul + '_' + fase.k;
    try {
      if (x.st === 'selesai') localStorage.setItem(kunci, '1');
      else if (localStorage.getItem(kunci) === '1') return { st: 'selesai', frac: 1, ket: 'Selesai' };
    } catch (e) {}
    return x;
  }

  var KUNCI_KERAS = true;   // false = semua langkah boleh dibuka bebas
  // Mode guru: buka halaman mana pun dengan ?guru=1 untuk membuka semua kunci di perangkat itu (?guru=0 untuk mematikan)
  function guru() {
    try {
      if (/[?&]guru=1/.test(location.search)) localStorage.setItem('geoceria_guru', '1');
      if (/[?&]guru=0/.test(location.search)) localStorage.removeItem('geoceria_guru');
      return localStorage.getItem('geoceria_guru') === '1';
    } catch (e) { return false; }
  }
  function batasBuka(r) { return r.berikut < 0 ? FASE.length - 1 : r.berikut; }       // indeks langkah terjauh yang boleh dibuka
  function terkunci(r, i) { return KUNCI_KERAS && !guru() && i > batasBuka(r); }

    // Sekali selesai tetap selesai (kubus.html mengembalikan fasenya ke 1 setiap dibuka)
  function statusFase(modul, fase) {
    var x = hitungFase(modul, fase), kunci = 'geoceria_sel_' + modul + '_' + fase.k;
    try {
      if (x.st === 'selesai') localStorage.setItem(kunci, '1');
      else if (localStorage.getItem(kunci) === '1') return { st: 'selesai', frac: 1, ket: 'Selesai' };
    } catch (e) {}
    return x;
  }

  var KUNCI_KERAS = true;   // false = semua langkah boleh dibuka bebas
  // Mode guru: buka halaman mana pun dengan ?guru=1 untuk membuka semua kunci di perangkat itu (?guru=0 untuk mematikan)
  function guru() {
    try {
      if (/[?&]guru=1/.test(location.search)) localStorage.setItem('geoceria_guru', '1');
      if (/[?&]guru=0/.test(location.search)) localStorage.removeItem('geoceria_guru');
      return localStorage.getItem('geoceria_guru') === '1';
    } catch (e) { return false; }
  }
  function batasBuka(r) { return r.berikut < 0 ? FASE.length - 1 : r.berikut; }       // indeks langkah terjauh yang boleh dibuka
  function terkunci(r, i) { return KUNCI_KERAS && !guru() && i > batasBuka(r); }

  // Sekali selesai tetap selesai (kubus.html mengembalikan fasenya ke 1 setiap dibuka)
  function statusFase(modul, fase) {
    var x = hitungFase(modul, fase), kunci = 'geoceria_sel_' + modul + '_' + fase.k;
    try {
      if (x.st === 'selesai') localStorage.setItem(kunci, '1');
      else if (localStorage.getItem(kunci) === '1') return { st: 'selesai', frac: 1, ket: 'Selesai' };
    } catch (e) {}
    return x;
  }

  var KUNCI_KERAS = true;   // false = semua langkah boleh dibuka bebas
  // Mode guru: buka halaman mana pun dengan ?guru=1 untuk membuka semua kunci di perangkat itu (?guru=0 untuk mematikan)
  function guru() {
    try {
      if (/[?&]guru=1/.test(location.search)) localStorage.setItem('geoceria_guru', '1');
      if (/[?&]guru=0/.test(location.search)) localStorage.removeItem('geoceria_guru');
      return localStorage.getItem('geoceria_guru') === '1';
    } catch (e) { return false; }
  }
  function batasBuka(r) { return r.berikut < 0 ? FASE.length - 1 : r.berikut; }       // indeks langkah terjauh yang boleh dibuka
  function terkunci(r, i) { return KUNCI_KERAS && !guru() && i > batasBuka(r); }

  function ringkasModul(m) {
    var f = FASE.map(function (fs) { var x = statusFase(m.id, fs); x.fase = fs; x.href = fs.file(m.id); return x; });
    var jumlah = 0, mulai = false, pertama = -1;
    f.forEach(function (x, i) { jumlah += x.frac; if (x.st !== 'belum') mulai = true; if (pertama < 0 && x.st !== 'selesai') pertama = i; });
    return { modul: m, fase: f, frac: jumlah / FASE.length, mulai: mulai, selesai: pertama < 0, berikut: pertama };
  }

  function semuaProgres() {
    var daftar = MODUL.map(ringkasModul), total = 0;
    daftar.forEach(function (r) { total += r.frac; });
    return { modul: daftar, persen: Math.round(total / MODUL.length * 100) };
  }

  // Tujuan tombol "Lanjutkan": modul terakhir yang sudah dimulai tetapi belum tuntas
  function lanjut(P) {
    var pilih = null;
    P.modul.forEach(function (r) { if (r.mulai && !r.selesai) pilih = r; });
    if (pilih) {
      var f = pilih.fase[pilih.berikut];
      return { href: f.href, teks: 'Lanjutkan Belajar', detail: pilih.modul.nama + ' · ' + f.fase.nama + (f.st === 'jalan' ? ' (' + f.ket + ')' : ''), modul: pilih.modul.id };
    }
    var adaMulai = P.modul.some(function (r) { return r.mulai; });
    if (!adaMulai) return { href: MODUL[0].href, teks: 'Mulai Belajar', detail: 'Mulai dari ' + MODUL[0].nama, modul: MODUL[0].id };
    var belum = P.modul.filter(function (r) { return !r.selesai; })[0];
    if (belum) return { href: belum.modul.href, teks: 'Lanjutkan Belajar', detail: belum.modul.nama, modul: belum.modul.id };
    return { href: 'pilih-bangun.html', teks: 'Semua Modul Selesai 🎉', detail: 'Ulangi modul mana pun', modul: MODUL[0].id };
  }

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tanda(r) { return r.selesai ? '✔' : (r.mulai ? '●' : '○'); }

  function aktifId() {
    var a = document.body.getAttribute('data-shell-aktif') || (document.body.hasAttribute('data-module') ? 'bangun' : '');
    if (a === 'beranda') { var h = location.hash; if (h === '#progres') return 'progres'; if (h === '#panduan') return 'bantuan'; }
    return a;
  }
  function tandaiAktif() {
    var id = aktifId();
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

    function pesan(teks) {
    var t = document.querySelector('.toast-kunci');
    if (!t) { t = el('div', { class: 'toast-kunci', role: 'status' }); document.body.appendChild(t); }
    t.textContent = teks; t.classList.add('tampil');
    clearTimeout(t._w); t._w = setTimeout(function () { t.classList.remove('tampil'); }, 2800);
  }
  function tutupHalaman(r, info) {
    var f = r.fase[batasBuka(r)];
    document.body.appendChild(el('div', { class: 'kunci-layar', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'kunci-judul' },
      '<div class="kunci-kartu"><div class="kunci-ikon" aria-hidden="true">🔒</div><h2 id="kunci-judul">Langkah ini belum bisa dibuka</h2>' +
      '<p>Selesaikan dulu <strong>' + esc(f.fase.nama) + '</strong> pada modul ' + esc(info.modul.nama) + ', lalu lanjut ke sini.</p>' +
      '<a class="btn-utama" href="' + f.href + '">Ke ' + esc(f.fase.nama) + ' →</a></div>'));
    document.body.classList.add('kunci-aktif');
    var isi = document.querySelector('.wrap'); if (isi) isi.setAttribute('inert', '');
  }

  // Halaman modul: id seperti "kubus-utama" -> { modul, fase }
  function infoModulHalaman() {
    var id = document.body.getAttribute('data-module') || '', p = id.split('-'), m = null, f = null;
    MODUL.forEach(function (x) { if (x.id === p[0]) m = x; });
    FASE.forEach(function (x) { if (x.k === p[1]) f = x; });
    return (m && f) ? { modul: m, fase: f } : null;
  }

  function bangunSidebar(P, idModul) {
    var side = el('aside', { class: 'sidebar', 'aria-label': 'Navigasi utama' });
    side.appendChild(el('a', { class: 'logo', href: 'index.html' }, 'GeoCeria<small>Bangun Ruang Sisi Datar</small>'));
    var ul = el('ul', { class: 'menu' });
    NAV.forEach(function (n) {
      var li = el('li'), a = el('a', { href: n.href, 'data-nav': n.id }, '<span class="ikon" aria-hidden="true">' + n.ikon + '</span>' + n.teks);
      li.appendChild(a);
      if (n.id === 'bangun') {
        var sub = el('ul', { class: 'submenu' });
        P.modul.forEach(function (r) {
          sub.appendChild(el('li', null, '<a href="' + r.modul.href + '"' + (r.modul.id === idModul ? ' class="sedang"' : '') + '>' + r.modul.nama + '<span class="titik" aria-label="' + (r.selesai ? 'selesai' : r.mulai ? 'sedang dikerjakan' : 'belum dimulai') + '">' + tanda(r) + '</span></a>'));
        });
        li.appendChild(sub);
      }
      ul.appendChild(li);
    });
    side.appendChild(ul);
    side.appendChild(el('p', { class: 'sidebar-foot' }, 'Progres tersimpan di perangkat ini.'));
    return side;
  }

  function bangunTopbar(crumb) {
    var cr = el('ol', { class: 'crumb', 'aria-label': 'Jejak halaman' });
    crumb.forEach(function (x, i) {
      var akhir = i === crumb.length - 1;
      cr.appendChild(el('li', akhir ? { 'aria-current': 'page' } : null, (x[1] && !akhir) ? '<a href="' + esc(x[1]) + '">' + esc(x[0]) + '</a>' : esc(x[0])));
    });
    var nav = el('nav', { 'aria-label': 'Bar atas' });
    nav.appendChild(el('a', { class: 'logo-mini', href: 'index.html' }, 'GeoCeria'));
    nav.appendChild(cr);
    nav.appendChild(el('span', { class: 'spacer' }));
    var kel = ''; try { kel = localStorage.getItem('kubus_kelompok') || ''; } catch (e) {}
    if (kel) nav.appendChild(el('span', { class: 'chip', title: 'Kode kelompok' }, '👥 ' + esc(kel)));
    var head = el('header', { class: 'topbar' }); head.appendChild(nav);
    return head;
  }

  function bangunBawah() {
    var bn = el('nav', { class: 'bottomnav', 'aria-label': 'Menu bawah' }), bul = el('ul');
    NAV.forEach(function (n) { bul.appendChild(el('li', null, '<a href="' + n.href + '" data-nav="' + n.id + '"><span class="ikon" aria-hidden="true">' + n.ikon + '</span>' + n.teks + '</a>')); });
    bn.appendChild(bul);
    return bn;
  }

  function bangun() {
    if (document.querySelector('.shell, body.shell-lite')) return;
    var P = semuaProgres(), main = document.querySelector('main.shell-main');

    if (main) {                                   // Mode penuh: beranda, Bangun Ruang, Progres, Bantuan
      var crumb = [['Beranda', 'index.html']];
      try { var c = JSON.parse(document.body.getAttribute('data-crumb') || 'null'); if (c && c.length) crumb = c; } catch (e) {}
      var wrap = el('div', { class: 'shell' }), col = el('div', { class: 'shell-col' });
      main.parentNode.insertBefore(wrap, main);
      col.appendChild(bangunTopbar(crumb)); col.appendChild(main);
      wrap.appendChild(bangunSidebar(P, null)); wrap.appendChild(col);
      document.body.appendChild(bangunBawah());
    } else {                                      // Mode ringan: halaman modul (tidak ada elemen halaman yang dipindah)
      var info = infoModulHalaman(), b = document.body;
      if (!info) return;
      b.classList.add('shell-lite');
      var lama = document.querySelector('header.topbar'); if (lama) lama.parentNode.removeChild(lama);
      var cr = [['Beranda', 'index.html'], ['Bangun Ruang', 'pilih-bangun.html'], [info.modul.nama, info.modul.href], [info.fase.nama]];
      try { var c2 = JSON.parse(b.getAttribute('data-crumb') || 'null'); if (c2 && c2.length) cr = c2; } catch (e) {}
      var pita = el('nav', { class: 'pita-mini', 'aria-label': 'Langkah modul ' + info.modul.nama }), ol = el('ol');
      var ringkas = ringkasModul(info.modul), halamanTerkunci = false;
      FASE.forEach(function (f, i) {
        var st = ringkas.fase[i].st, ini = f.k === info.fase.k, kunci = terkunci(ringkas, i);
        var li = el('li', { class: (ini ? 'ini ' : '') + (kunci ? 'terkunci ' : '') + st }, '<a href="' + (kunci ? '#' : f.file(info.modul.id)) + '"' + (ini ? ' aria-current="step"' : '') + (kunci ? ' aria-disabled="true"' : '') + '><span class="no">' + (kunci ? '🔒' : (st === 'selesai' && !ini ? '✔' : (i + 1))) + '</span><span class="nama">' + f.nama + '</span></a>');
        if (kunci) li.firstChild.addEventListener('click', function (ev) { ev.preventDefault(); pesan('Selesaikan ' + FASE[batasBuka(ringkas)].nama + ' dulu untuk membuka ' + f.nama + '.'); });
        ol.appendChild(li);
        if (ini && kunci) halamanTerkunci = true;
      });
      if (halamanTerkunci) tutupHalaman(ringkas, info);
      pita.appendChild(ol);
      b.insertBefore(pita, b.firstChild);
      b.insertBefore(bangunTopbar(cr), b.firstChild);
      b.insertBefore(bangunSidebar(P, info.modul.id), b.firstChild);
      b.appendChild(bangunBawah());
    }
    tandaiAktif();
    window.addEventListener('hashchange', tandaiAktif);
  }

  window.GeoShell = { MODUL: MODUL, FASE: FASE, progres: semuaProgres, lanjut: lanjut, esc: esc, tanda: tanda };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bangun); else bangun();
})();