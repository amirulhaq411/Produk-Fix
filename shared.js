import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Konfigurasi Firebase Anda
const firebaseConfig = {
  apiKey: "AIzaSyAL1iu7Thu1-NMYHjv6Zy1oZvKjSq_TgpY",
  authDomain: "geoceria-a929b.firebaseapp.com",
  projectId: "geoceria-a929b",
  storageBucket: "geoceria-a929b.firebasestorage.app",
  messagingSenderId: "220003216678",
  appId: "1:220003216678:web:307b2fc463968d050365e7"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Fungsi pembantu untuk kirim data online ke Firebase
window.simpanDataOnline = async function(namaKoleksi, dataObjek) {
  try {
    dataObjek.waktuKirim = new Date().toLocaleString('id-ID');
    dataObjek.modul = getModuleId();
    const docRef = await addDoc(collection(db, namaKoleksi), dataObjek);
    console.log("Berhasil kirim ke Firebase:", docRef.id);
  } catch (e) {
    console.error("Gagal kirim ke Firebase:", e);
  }
};

function getModuleId() {
  return document.body.dataset.module || 'default';
}

function loadState() {
var dasar = { step: 1, attempts: 0, journal: '', hintsOpened: [], completed: false, wrongAttempts: {} };
try {
var s = JSON.parse(localStorage.getItem('pbl_' + getModuleId()) || 'null');
if (!s || typeof s !== 'object') return dasar;
for (var k in dasar) if (s[k] === undefined) s[k] = dasar[k];
return s;
} catch (e) { return dasar; }
}

function saveState(state) {
  localStorage.setItem('pbl_' + getModuleId(), JSON.stringify(state));
}

var state = loadState();
window.state = state;
window.saveState = saveState;

// Navigasi antar fase
function goToStep(stepNumber) {
  document.querySelectorAll('.phase').forEach(function (el) {
    el.hidden = Number(el.dataset.step) !== stepNumber;
  });
  document.querySelectorAll('.rail-step').forEach(function (el) {
    var n = Number(el.dataset.step);
    el.classList.toggle('active', n === stepNumber);
    el.classList.toggle('done', n < stepNumber);
  });
  state.step = stepNumber;
  saveState(state);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function nextStep(current) { goToStep(current + 1); }
function prevStep(current) { goToStep(current - 1); }

function revealHint(hintId, level) {
  var el = document.getElementById(hintId + '-level-' + level);
  if (el) el.hidden = false;
  var key = hintId + '-' + level;
  if (state.hintsOpened.indexOf(key) === -1) {
    state.hintsOpened.push(key);
    saveState(state);
  }
}

function checkAnswer(inputId, correctValues, feedbackId, hintId, reasoningBoxId, wrongMessage) {
  var input = document.getElementById(inputId);
  var feedback = document.getElementById(feedbackId);
  var userAnswer = input.value.trim().toLowerCase();
  var isCorrect = correctValues.map(function (v) { return v.toLowerCase(); }).indexOf(userAnswer) !== -1;

  state.attempts += 1;

  if (!state.wrongAttempts) state.wrongAttempts = {};
  if (isCorrect && hintId) {
    state.wrongAttempts[hintId] = 0;
  } else if (!isCorrect && hintId) {
    state.wrongAttempts[hintId] = (state.wrongAttempts[hintId] || 0) + 1;
    var salah = state.wrongAttempts[hintId];
    if (salah === 2) {
      revealHint(hintId, 1);
    } else if (salah >= 4) {
      revealHint(hintId, 1);
      revealHint(hintId, 2);
    }
  }

  saveState(state);
  updateEffortNote();

  feedback.hidden = false;
  if (isCorrect) {
    feedback.className = 'feedback feedback-success';
    feedback.textContent = 'Tepat! Pemahamanmu tentang bagian ini sudah kuat.';
    if (reasoningBoxId) {
      var rb = document.getElementById(reasoningBoxId);
      if (rb) rb.hidden = false;
    }
  } else {
    feedback.className = 'feedback feedback-retry';
    feedback.textContent = wrongMessage || 'Belum tepat — dan itu bagian biasa dari proses belajar. Coba amati lagi bentuknya di kotak putar 3D di atas, atau buka petunjuk di bawah.';
  }
}
  /* Soal pilihan mini (Aktivitas 1b dan sejenisnya) */
  function jawabMini(qId, pilih, benar, pesanBenar) {
  var fb = document.getElementById('fb-' + qId);
  var hint = document.getElementById('hint-' + qId);
  if (!state.mini) state.mini = {};
  var rec = state.mini[qId] || { salah: 0, benar: false };
  var tepat = (pilih === benar);

  state.attempts += 1;
  if (tepat) { rec.benar = true; } else { rec.salah += 1; }
  state.mini[qId] = rec;
  saveState(state);
  updateEffortNote();

  fb.hidden = false;
  if (tepat) {
    fb.className = 'feedback feedback-success';
    fb.textContent = pesanBenar || 'Tepat! Pemahamanmu tentang bagian ini sudah kuat.';
  } else {
    fb.className = 'feedback feedback-retry';
    fb.textContent = 'Belum tepat — dan itu bagian biasa dari proses belajar. Coba bayangkan lagi, tidak ada batas percobaan.';
    if (rec.salah >= 2 && hint) hint.hidden = false;
  }

  document.querySelectorAll('#' + qId + ' .opsi-mini').forEach(function (b) {
    b.className = 'opsi-mini ' + ((tepat && b.dataset.v === pilih) ? 'btn-primary' : 'btn-ghost');
  });
}

var PETA_TITIK = {
  A: [0, 0, 0], B: [1, 0, 0], C: [1, 1, 0], D: [0, 1, 0],
  E: [0, 0, 1], F: [1, 0, 1], G: [1, 1, 1], H: [0, 1, 1]
};

function petaCari(k) {
  for (var n in PETA_TITIK) {
    var p = PETA_TITIK[n];
    if (p[0] === k[0] && p[1] === k[1] && p[2] === k[2]) return n;
  }
}

function soalPetaAcak() {
  var wadah = document.getElementById('mini-peta-acak');
  if (!wadah) return;

  var JENIS = [
    { ax: 2, dari: 0, t: function (x) { return 'Titik yang berada <b>tepat di atas</b> titik ' + x + ' adalah ...'; }, h: 'Petunjuk: ikuti rusuk yang tegak dari titik itu.' },
    { ax: 2, dari: 1, t: function (x) { return 'Titik yang berada <b>tepat di bawah</b> titik ' + x + ' adalah ...'; }, h: 'Petunjuk: ikuti rusuk yang tegak ke arah bawah.' },
    { ax: 1, dari: 0, t: function (x) { return 'Dari titik ' + x + ', bergeser satu rusuk ke arah <b>belakang</b> (menjauhi kita). Kamu sampai di titik ...'; }, h: 'Petunjuk: rusuk ke belakang digambar miring ke kanan-atas.' },
    { ax: 1, dari: 1, t: function (x) { return 'Dari titik ' + x + ', bergeser satu rusuk ke arah <b>depan</b> (mendekati kita). Kamu sampai di titik ...'; }, h: 'Petunjuk: rusuk ke depan digambar miring ke kiri-bawah.' },
    { ax: 0, dari: 0, t: function (x) { return 'Dari titik ' + x + ', bergeser satu rusuk ke arah <b>kanan</b>. Kamu sampai di titik ...'; }, h: 'Petunjuk: rusuk ke kanan sejajar dengan rusuk AB.' },
    { ax: 0, dari: 1, t: function (x) { return 'Dari titik ' + x + ', bergeser satu rusuk ke arah <b>kiri</b>. Kamu sampai di titik ...'; }, h: 'Petunjuk: rusuk ke kiri sejajar dengan rusuk AB, arahnya berlawanan.' },
    { ax: -1, t: function (x) { return 'Titik yang letaknya <b>paling jauh</b> dari titik ' + x + ', yaitu berseberangan melalui bagian dalam kotak, adalah ...'; }, h: 'Petunjuk: titik itu berbeda posisi dalam tiga arah sekaligus: kanan-kiri, depan-belakang, dan atas-bawah.' }
  ];

  var j = JENIS[Math.floor(Math.random() * JENIS.length)];
  var nama = Object.keys(PETA_TITIK);
  var kandidat = nama.filter(function (n) { return j.ax < 0 || PETA_TITIK[n][j.ax] === j.dari; });
  var X = kandidat[Math.floor(Math.random() * kandidat.length)];

  var p = PETA_TITIK[X].slice();
  if (j.ax < 0) { p = [1 - p[0], 1 - p[1], 1 - p[2]]; } else { p[j.ax] = 1 - p[j.ax]; }
  var benar = petaCari(p);

  var lain = nama.filter(function (n) { return n !== X && n !== benar; });
  lain.sort(function () { return Math.random() - 0.5; });
  var opsi = [benar].concat(lain.slice(0, 3));
  opsi.sort(function () { return Math.random() - 0.5; });

  var h = '<p>' + j.t(X) + '</p><div style="display:flex; gap:.5rem; flex-wrap:wrap;">';
  opsi.forEach(function (o) {
    h += '<button class="opsi-mini btn-ghost" data-v="' + o + '">' + o + '</button>';
  });
  h += '</div><p class="feedback" id="fb-mini-peta-acak" role="status" aria-live="polite" hidden></p>';
  h += '<p class="hint-level" id="hint-mini-peta-acak" hidden>' + j.h + '</p>';
  wadah.innerHTML = h;

  if (!state.mini) state.mini = {};
  state.mini['mini-peta-acak'] = { salah: 0, benar: false };

  wadah.querySelectorAll('.opsi-mini').forEach(function (b) {
    b.addEventListener('click', function () {
      jawabMini('mini-peta-acak', b.dataset.v, benar);
    });
  });
}

/* ===== Jalan Rusuk: kubus, semut, dan soal (Aktivitas 1b) ===== */
var ARAH_KIRI = { '1,0': [0, 1], '0,1': [-1, 0], '-1,0': [0, -1], '0,-1': [1, 0] };
var kubusAnim = {};

function jalanKiri(h) { return ARAH_KIRI[h[0] + ',' + h[1]]; }
function jalanKanan(h) { var k = jalanKiri(h); return [-k[0], -k[1]]; }
function jalanAda(x, y, z) { return x >= 0 && x <= 1 && y >= 0 && y <= 1 && z >= 0 && z <= 1; }
function titikLayar(k) { return [60 + 120 * k[0] + 60 * k[1], 190 - 45 * k[1] - 120 * k[2]]; }

function kubusSVG(id) {
  var P = function (n) { return titikLayar(PETA_TITIK[n]); };
  var ln = function (a, b, putus) {
    var p = P(a), q = P(b);
    return '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="currentColor" stroke-width="1.6"' + (putus ? ' stroke-dasharray="5 4" opacity=".6"' : '') + '/>';
  };
  var s = '<svg viewBox="0 0 300 215" width="100%" role="img" aria-label="Kotak dengan titik sudut A sampai H dan seekor semut">';
  ['AB', 'BF', 'FE', 'EA', 'BC', 'CG', 'GF', 'EH', 'HG'].forEach(function (e) { s += ln(e[0], e[1], false); });
  ['AD', 'DC', 'DH'].forEach(function (e) { s += ln(e[0], e[1], true); });
  var off = { A: [-14, 14], B: [8, 16], C: [10, 8], D: [-14, 6], E: [-14, -2], F: [-14, -4], G: [8, -4], H: [-14, -4] };
  Object.keys(PETA_TITIK).forEach(function (n) {
    var p = P(n);
    s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="currentColor"/>';
    s += '<text x="' + (p[0] + off[n][0]) + '" y="' + (p[1] + off[n][1]) + '" font-size="14" font-weight="700" fill="currentColor">' + n + '</text>';
  });
  s += '<polyline id="jejak-' + id + '" points="" fill="none" stroke="#1D9E75" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>';
  s += '<polygon id="semut-' + id + '" points="0,-10 -7,7 7,7" fill="#E8A33D" stroke="currentColor" stroke-width="1.2" transform="translate(-100,-100)"/>';
  return s + '</svg>';
}

function semutKe(id, titik, arah) {
  var el = document.getElementById('semut-' + id);
  if (!el) return;
  var d = Math.atan2(arah[0], -arah[1]) * 180 / Math.PI;
  el.setAttribute('transform', 'translate(' + titik[0].toFixed(1) + ',' + titik[1].toFixed(1) + ') rotate(' + d.toFixed(1) + ')');
}

function semutAwal(id, mulai, hadap) {
  var a = titikLayar(PETA_TITIK[mulai]), b = titikLayar(PETA_TITIK[hadap]);
  var jejak = document.getElementById('jejak-' + id);
  if (jejak) jejak.setAttribute('points', '');
  semutKe(id, a, [b[0] - a[0], b[1] - a[1]]);
}

function mainkanSemut(id, jalur) {
  var jejak = document.getElementById('jejak-' + id);
  if (!jejak) return;
  var titik = jalur.map(function (n) { return titikLayar(PETA_TITIK[n]); });
  var token = (kubusAnim[id] || 0) + 1;
  kubusAnim[id] = token;
  var seg = 0, t0 = null, DUR = 750;
  function frame(ts) {
    if (kubusAnim[id] !== token) return;
    if (t0 === null) t0 = ts;
    var t = Math.min((ts - t0) / DUR, 1);
    var a = titik[seg], b = titik[seg + 1];
    var x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    semutKe(id, [x, y], [b[0] - a[0], b[1] - a[1]]);
    var pts = titik.slice(0, seg + 1).map(function (p) { return p.join(','); });
    pts.push(x.toFixed(1) + ',' + y.toFixed(1));
    jejak.setAttribute('points', pts.join(' '));
    if (t < 1) { requestAnimationFrame(frame); }
    else if (seg + 2 < titik.length) { seg += 1; t0 = null; requestAnimationFrame(frame); }
  }
  requestAnimationFrame(frame);
}

function jalanSimulasi(mulai, h, aksi) {
  var pos = PETA_TITIK[mulai].slice(), jalur = [mulai], teks = [];
  aksi.forEach(function (a) {
    if (a === 'kiri') h = jalanKiri(h);
    if (a === 'kanan') h = jalanKanan(h);
    if (a === 'naik') { pos[2] = 1; }
    else if (a === 'turun') { pos[2] = 0; }
    else { pos = [pos[0] + h[0], pos[1] + h[1], pos[2]]; }
    teks.push({ maju: 'Maju satu rusuk.', kiri: 'Belok kiri, lalu maju satu rusuk.', kanan: 'Belok kanan, lalu maju satu rusuk.', naik: 'Naik satu rusuk.', turun: 'Turun satu rusuk.' }[a]);
    jalur.push(petaCari(pos));
  });
  return { jalur: jalur, teks: teks, akhir: petaCari(pos) };
}

function jalanAksiAcak(mulai, h) {
  var pos = PETA_TITIK[mulai].slice(), aksi = [], terakhir = '';
  for (var i = 0; i < 4; i++) {
    var kl = jalanKiri(h), kn = jalanKanan(h), pilih = [];
    if (jalanAda(pos[0] + h[0], pos[1] + h[1], pos[2])) pilih.push('maju');
    if (jalanAda(pos[0] + kl[0], pos[1] + kl[1], pos[2])) pilih.push('kiri');
    if (jalanAda(pos[0] + kn[0], pos[1] + kn[1], pos[2])) pilih.push('kanan');
    if (pos[2] === 0 && terakhir !== 'turun') pilih.push('naik');
    if (pos[2] === 1 && terakhir !== 'naik') pilih.push('turun');
    var a = pilih[Math.floor(Math.random() * pilih.length)];
    if (a === 'kiri') h = kl; else if (a === 'kanan') h = kn;
    if (a === 'naik') pos[2] = 1;
    else if (a === 'turun') pos[2] = 0;
    else pos = [pos[0] + h[0], pos[1] + h[1], pos[2]];
    aksi.push(a); terakhir = a;
  }
  return aksi;
}

function jalanRender(qId, mulai, h, aksi) {
  var wadah = document.getElementById(qId);
  if (!wadah) return;
  var q = PETA_TITIK[mulai];
  var hadap = petaCari([q[0] + h[0], q[1] + h[1], q[2]]);
  var sim = jalanSimulasi(mulai, h, aksi);
  var benar = sim.akhir;

  var lain = Object.keys(PETA_TITIK).filter(function (n) { return n !== benar; });
  lain.sort(function () { return Math.random() - 0.5; });
  var opsi = [benar].concat(lain.slice(0, 3));
  opsi.sort(function () { return Math.random() - 0.5; });

  var html = '<div style="max-width:340px; margin:0 auto 1rem;">' + kubusSVG(qId) + '</div>';
  html += '<p>Semut (segitiga, puncaknya menunjuk arah hadap) berdiri di titik <b>' + mulai + '</b> menghadap titik <b>' + hadap + '</b>. Ia berjalan menyusuri rusuk kotak:</p><ol>';
  sim.teks.forEach(function (s) { html += '<li>' + s + '</li>'; });
  html += '</ol><p>Di titik manakah semut berhenti?</p><div style="display:flex; gap:.5rem; flex-wrap:wrap;">';
  opsi.forEach(function (o) {
    html += '<button class="opsi-mini btn-ghost" data-v="' + o + '">' + o + '</button>';
  });
  html += '</div><p class="feedback" id="fb-' + qId + '" role="status" aria-live="polite" hidden></p>';
  html += '<p class="hint-level" id="hint-' + qId + '" hidden>Petunjuk: tandai titik di gambar setiap kali selesai satu langkah. Belok dilihat dari atas, dan naik atau turun tidak mengubah arah hadap.</p>';
  html += '<button class="btn-ghost" id="ulang-' + qId + '" style="margin-top:.5rem;" hidden>Putar ulang gerakan semut</button>';
  wadah.innerHTML = html;
  semutAwal(qId, mulai, hadap);

  if (!state.mini) state.mini = {};
  state.mini[qId] = { salah: 0, benar: false };

  var pesan = 'Tepat! Jalur semut: ' + sim.jalur.join(' → ') + '.';
  var ulang = document.getElementById('ulang-' + qId);
  ulang.addEventListener('click', function () {
    semutAwal(qId, mulai, hadap);
    mainkanSemut(qId, sim.jalur);
  });
  wadah.querySelectorAll('.opsi-mini').forEach(function (b) {
    b.addEventListener('click', function () {
      jawabMini(qId, b.dataset.v, benar, pesan);
      if (b.dataset.v === benar) {
        ulang.hidden = false;
        semutAwal(qId, mulai, hadap);
        mainkanSemut(qId, sim.jalur);
      }
    });
  });
}

function soalJalanAcak() {
  var nama = Object.keys(PETA_TITIK);
  var mulai = nama[Math.floor(Math.random() * nama.length)];
  var q = PETA_TITIK[mulai];
  var arah = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(function (a) {
    return jalanAda(q[0] + a[0], q[1] + a[1], q[2]);
  });
  var h = arah[Math.floor(Math.random() * arah.length)];
  jalanRender('mini-jalan-acak', mulai, h, jalanAksiAcak(mulai, h));
}

function soalJalanTetap() {
  jalanRender('mini-jalan1', 'A', [1, 0], ['maju', 'kiri', 'naik', 'kiri']);
}

/* ===== Sudut Pandang: bangun di atas meja (Aktivitas 1b) ===== */
var SISI_MEJA = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
var NAMA_BANGUN = { K: 'Kubus', B: 'Balok', L: 'Limas' };

function sudutUrutan(obs, tata) {
  var o = SISI_MEJA[obs], d = [-o[0], -o[1]], kiri = [d[1], -d[0]];
  var daftar = Object.keys(tata).map(function (s) {
    var p = SISI_MEJA[s];
    return { b: tata[s], n: p[0] * kiri[0] + p[1] * kiri[1] };
  });
  daftar.sort(function (a, b) { return b.n - a.n; });
  return daftar.map(function (x) { return x.b; });
}

function ikonTampak(k, cx, dasar) {
  var st = ' stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"';
  if (k === 'K') return '<rect x="' + (cx - 13) + '" y="' + (dasar - 26) + '" width="26" height="26" fill="#378ADD"' + st + '/>';
  if (k === 'B') return '<rect x="' + (cx - 23) + '" y="' + (dasar - 26) + '" width="46" height="26" fill="#EF9F27"' + st + '/>';
  return '<polygon points="' + (cx - 15) + ',' + dasar + ' ' + (cx + 15) + ',' + dasar + ' ' + cx + ',' + (dasar - 30) + '" fill="#639922"' + st + '/>';
}

function ikonDenah(k, cx, cy) {
  var st = ' stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"';
  if (k === 'K') return '<rect x="' + (cx - 15) + '" y="' + (cy - 15) + '" width="30" height="30" fill="#378ADD"' + st + '/>';
  if (k === 'B') return '<rect x="' + (cx - 23) + '" y="' + (cy - 13) + '" width="46" height="26" fill="#EF9F27"' + st + '/>';
  return '<rect x="' + (cx - 15) + '" y="' + (cy - 15) + '" width="30" height="30" fill="#639922"' + st + '/>' +
    '<line x1="' + (cx - 15) + '" y1="' + (cy - 15) + '" x2="' + (cx + 15) + '" y2="' + (cy + 15) + '"' + st + '/>' +
    '<line x1="' + (cx + 15) + '" y1="' + (cy - 15) + '" x2="' + (cx - 15) + '" y2="' + (cy + 15) + '"' + st + '/>';
}

function denahMeja(obs, tata) {
  var pos = { N: [200, 72], S: [200, 178], E: [265, 125], W: [135, 125] };
  var peng = { N: [200, 16], S: [200, 238], E: [352, 125], W: [48, 125] };
  var o = SISI_MEJA[obs];
  var sudut = Math.atan2(-o[0], o[1]) * 180 / Math.PI;
  var s = '<svg viewBox="0 0 400 252" width="100%" role="img" aria-label="Denah meja dilihat dari atas dengan tiga bangun dan seorang pengamat">';
  s += '<rect x="100" y="35" width="200" height="180" rx="6" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="5 4" opacity=".6"/>';
  Object.keys(tata).forEach(function (sisi) {
    var p = pos[sisi], k = tata[sisi];
    s += ikonDenah(k, p[0], p[1]);
    s += '<text x="' + p[0] + '" y="' + (p[1] + 32) + '" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">' + NAMA_BANGUN[k] + '</text>';
  });
  var q = peng[obs];
  s += '<polygon points="0,-12 -9,9 9,9" fill="#E8A33D" stroke="currentColor" stroke-width="1.2" transform="translate(' + q[0] + ',' + q[1] + ') rotate(' + sudut.toFixed(1) + ')"/>';
  var lx = (obs === 'N' || obs === 'S') ? q[0] + 18 : q[0];
  var ly = (obs === 'N' || obs === 'S') ? q[1] + 4 : q[1] + 30;
  var an = (obs === 'N' || obs === 'S') ? 'start' : 'middle';
  s += '<text x="' + lx + '" y="' + ly + '" text-anchor="' + an + '" font-size="12" font-weight="700" fill="currentColor">Pengamat</text>';
  return s + '</svg>';
}

function stripTampak(urut) {
  var s = '<svg viewBox="0 0 170 52" width="150" role="img" aria-label="Susunan dari kiri ke kanan: ' + urut.map(function (k) { return NAMA_BANGUN[k]; }).join(', ') + '">';
  urut.forEach(function (k, i) { s += ikonTampak(k, 30 + i * 55, 44); });
  s += '<line x1="4" y1="44" x2="166" y2="44" stroke="currentColor" stroke-width="1" opacity=".5"/>';
  return s + '</svg>';
}

function sudutRender(qId, obs, tata) {
  var wadah = document.getElementById(qId);
  if (!wadah) return;
  var urut = sudutUrutan(obs, tata);
  var benar = urut.join('');
  var semua = ['KBL', 'KLB', 'BKL', 'BLK', 'LKB', 'LBK'];
  var balik = urut.slice().reverse().join('');
  var lain = semua.filter(function (x) { return x !== benar && x !== balik; });
  lain.sort(function () { return Math.random() - 0.5; });
  var opsi = [benar, balik, lain[0], lain[1]];
  opsi.sort(function () { return Math.random() - 0.5; });

  var html = '<div style="max-width:380px; margin:0 auto 1rem;">' + denahMeja(obs, tata) + '</div>';
  html += '<p>Seorang pengamat (segitiga, puncaknya menunjuk arah hadapnya) berdiri di tepi meja dan menghadap meja. Dari posisi pengamat, bagaimana susunan ketiga bangun dari <b>kiri ke kanan</b>?</p>';
  html += '<div style="display:flex; gap:.6rem; flex-wrap:wrap;">';
  opsi.forEach(function (o) {
    html += '<button class="opsi-mini btn-ghost" data-v="' + o + '" style="padding:.4rem .8rem;">' + stripTampak(o.split('')) + '</button>';
  });
  html += '</div><p class="feedback" id="fb-' + qId + '" role="status" aria-live="polite" hidden></p>';
  html += '<p class="hint-level" id="hint-' + qId + '" hidden>Petunjuk: bayangkan kamu berdiri di tempat pengamat dan menghadap meja. Bangun yang ada di sisi tangan kirimu tampak di kiri.</p>';
  wadah.innerHTML = html;

  if (!state.mini) state.mini = {};
  state.mini[qId] = { salah: 0, benar: false };

  var pesan = 'Tepat! Dari posisi pengamat, susunan dari kiri ke kanan: ' + urut.map(function (k) { return NAMA_BANGUN[k]; }).join(', ') + '.';
  wadah.querySelectorAll('.opsi-mini').forEach(function (b) {
    b.addEventListener('click', function () { jawabMini(qId, b.dataset.v, benar, pesan); });
  });
}

function soalSudutAcak() {
  var sisi = ['N', 'E', 'S', 'W'];
  var obs = sisi[Math.floor(Math.random() * 4)];
  var tempat = sisi.filter(function (s) { return s !== obs; });
  var bang = ['K', 'B', 'L'];
  bang.sort(function () { return Math.random() - 0.5; });
  var tata = {};
  tempat.forEach(function (s, i) { tata[s] = bang[i]; });
  sudutRender('mini-sudut-acak', obs, tata);
}

function soalSudutTetap() {
  sudutRender('mini-sudut1', 'S', { W: 'L', N: 'K', E: 'B' });
}

/* ===== Kubus Warna (Aktivitas 2b) ===== */
var WARNA_SISI = {
  M: ['#E24B4A', '#fff', 'Merah'], K: ['#EF9F27', '#222', 'Kuning'],
  B: ['#378ADD', '#fff', 'Biru'], A: ['#B4B2A9', '#222', 'Abu-abu'],
  H: ['#639922', '#fff', 'Hijau'], U: ['#7F77DD', '#fff', 'Ungu']
};
var WARNA_LAWAN = { M: 'K', K: 'M', B: 'A', A: 'B', H: 'U', U: 'H' };

function warnaTitik(cx, cy, a, i, j, k) {
  return [cx + a * 0.866 * (i - j), cy + a * ((i + j) * 0.5 - k)];
}

function kubusWarna(tri, besar) {
  var a = besar ? 44 : 32, cx = besar ? 80 : 60, cy = besar ? 72 : 56, fs = besar ? 16 : 13;
  var vb = besar ? '0 0 160 144' : '0 0 120 112';
  var P = function (i, j, k) { return warnaTitik(cx, cy, a, i, j, k); };
  var muka = [
    [[P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], tri[0]],
    [[P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)], tri[1]],
    [[P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)], tri[2]]
  ];
  var s = '<svg viewBox="' + vb + '" width="' + (besar ? 170 : 120) + '" role="img" aria-label="Kubus dengan sisi atas ' + WARNA_SISI[tri[0]][2] + ', depan ' + WARNA_SISI[tri[1]][2] + ', kanan ' + WARNA_SISI[tri[2]][2] + '">';
  muka.forEach(function (m) {
    var pts = m[0].map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var c = [0, 0];
    m[0].forEach(function (p) { c[0] += p[0] / 4; c[1] += p[1] / 4; });
    s += '<polygon points="' + pts + '" fill="' + WARNA_SISI[m[1]][0] + '" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>';
    s += '<text x="' + c[0].toFixed(1) + '" y="' + (c[1] + fs / 3).toFixed(1) + '" text-anchor="middle" font-size="' + fs + '" font-weight="700" fill="' + WARNA_SISI[m[1]][1] + '">' + m[1] + '</text>';
  });
  return s + '</svg>';
}

function warnaFlip(tri, idx) { var t = tri.slice(); idx.forEach(function (i) { t[i] = WARNA_LAWAN[t[i]]; }); return t; }
function warnaGeser(tri, n) { var t = tri.slice(); for (var i = 0; i < n; i++) t = [t[1], t[2], t[0]]; return t; }
function warnaAcak(n) { return Math.floor(Math.random() * n); }

function warnaOpsi(ref) {
  var benar, coba = 0;
  do {
    var idx = [[], [0, 1], [0, 2], [1, 2]][warnaAcak(4)];
    benar = warnaGeser(warnaFlip(ref, idx), warnaAcak(3));
    coba++;
  } while (benar.join('') === ref.join('') && coba < 60);
  var cermin1 = warnaGeser([ref[0], ref[2], ref[1]], warnaAcak(3));
  var cermin2 = warnaGeser(warnaFlip(ref, [warnaAcak(3)]), warnaAcak(3));
  var mustahil = ref.slice();
  mustahil[1 + warnaAcak(2)] = WARNA_LAWAN[ref[0]];
  return { benar: benar, salah: [cermin1, cermin2, mustahil] };
}

function warnaRender(qId, ref) {
  var wadah = document.getElementById(qId);
  if (!wadah) return;
  var o = warnaOpsi(ref);
  var semua = [o.benar].concat(o.salah);
  for (var i = semua.length - 1; i > 0; i--) {
    var j = warnaAcak(i + 1), t = semua[i]; semua[i] = semua[j]; semua[j] = t;
  }
  var benar = o.benar.join('');

  var legenda = '';
  [['M', 'K'], ['B', 'A'], ['H', 'U']].forEach(function (p) {
    legenda += '<span style="margin-right:.9rem; white-space:nowrap;">' +
      '<span style="display:inline-block; width:.8rem; height:.8rem; border-radius:2px; vertical-align:-1px; background:' + WARNA_SISI[p[0]][0] + ';"></span> ' + WARNA_SISI[p[0]][2] + ' (' + p[0] + ') ↔ ' +
      '<span style="display:inline-block; width:.8rem; height:.8rem; border-radius:2px; vertical-align:-1px; background:' + WARNA_SISI[p[1]][0] + ';"></span> ' + WARNA_SISI[p[1]][2] + ' (' + p[1] + ')</span>';
  });

  var html = '<p style="font-size:.9rem;">Sisi yang saling berhadapan: ' + legenda + '</p>';
  html += '<div style="text-align:center; margin:.5rem 0;"><div style="font-weight:700; margin-bottom:.25rem;">Kubus acuan</div>' + kubusWarna(ref, true) + '</div>';
  html += '<p>Kubus acuan diputar ke berbagai posisi. Gambar manakah yang <b>mungkin</b> menunjukkan kubus yang sama dengan acuan (hanya diputar, tidak dicerminkan)?</p>';
  html += '<div style="display:flex; gap:.6rem; flex-wrap:wrap; justify-content:center;">';
  semua.forEach(function (tri, n) {
    html += '<button class="opsi-mini btn-ghost" data-v="' + tri.join('') + '" style="padding:.3rem .6rem;" aria-label="Pilihan ' + 'ABCD'.charAt(n) + '"><div style="font-weight:700;">' + 'ABCD'.charAt(n) + '.</div>' + kubusWarna(tri, false) + '</button>';
  });
  html += '</div><p class="feedback" id="fb-' + qId + '" role="status" aria-live="polite" hidden></p>';
  html += '<p class="hint-level" id="hint-' + qId + '" hidden>Petunjuk: dua sisi yang berhadapan tidak mungkin terlihat bersamaan. Lalu periksa urutan tiga warna (atas, depan, kanan): arah putarannya harus sama dengan acuan.</p>';
  wadah.innerHTML = html;

  if (!state.mini) state.mini = {};
  state.mini[qId] = { salah: 0, benar: false };

  var pesan = 'Tepat! Ketiga warna bertemu di satu sudut dengan arah putar yang sama seperti acuan; posisinya berpindah karena kubus diputar.';
  wadah.querySelectorAll('.opsi-mini').forEach(function (b) {
    b.addEventListener('click', function () { jawabMini(qId, b.dataset.v, benar, pesan); });
  });
}

function soalWarnaAcak() {
  var pas = [['M', 'K'], ['B', 'A'], ['H', 'U']];
  var tri = pas.map(function (p) { return p[warnaAcak(2)]; });
  tri.sort(function () { return Math.random() - 0.5; });
  warnaRender('mini-warna-acak', tri);
}

function soalWarnaTetap() {
  warnaRender('mini-warna1', ['B', 'H', 'K']);
}

/* ===== Irisan Kubus (Bagian C, Langkah 1b) ===== */
var IRIS_SISI = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
var IRIS_RUSUK = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
var IRIS_NAMA = { P: 'Persegi', PP: 'Persegi panjang', S: 'Segitiga sama sisi', H: 'Segi enam beraturan' };

function irisanTitik(n, d) {
  var eps = 1e-9, hasil = [];
  function tambah(p) {
    for (var i = 0; i < hasil.length; i++) {
      if (Math.abs(hasil[i][0] - p[0]) + Math.abs(hasil[i][1] - p[1]) + Math.abs(hasil[i][2] - p[2]) < 1e-6) return;
    }
    hasil.push(p);
  }
  function f(p) { return n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - d; }
  IRIS_RUSUK.forEach(function (r) {
    var a = IRIS_SISI[r[0]], b = IRIS_SISI[r[1]], fa = f(a), fb = f(b);
    if (Math.abs(fa) < eps) tambah(a.slice());
    if (Math.abs(fb) < eps) tambah(b.slice());
    if (fa * fb < -eps) {
      var t = fa / (fa - fb);
      tambah([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  });
  if (hasil.length < 3) return hasil;
  var c = [0, 0, 0];
  hasil.forEach(function (p) { c[0] += p[0] / hasil.length; c[1] += p[1] / hasil.length; c[2] += p[2] / hasil.length; });
  var nl = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
  var z = [n[0] / nl, n[1] / nl, n[2] / nl];
  var e = (Math.abs(z[0]) < 0.6) ? [1, 0, 0] : [0, 1, 0];
  var u = [z[1] * e[2] - z[2] * e[1], z[2] * e[0] - z[0] * e[2], z[0] * e[1] - z[1] * e[0]];
  var ul = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]);
  u = [u[0] / ul, u[1] / ul, u[2] / ul];
  var v = [z[1] * u[2] - z[2] * u[1], z[2] * u[0] - z[0] * u[2], z[0] * u[1] - z[1] * u[0]];
  hasil.sort(function (p, q) {
    var dp = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], dq = [q[0] - c[0], q[1] - c[1], q[2] - c[2]];
    return Math.atan2(dp[0] * v[0] + dp[1] * v[1] + dp[2] * v[2], dp[0] * u[0] + dp[1] * u[1] + dp[2] * u[2]) -
           Math.atan2(dq[0] * v[0] + dq[1] * v[1] + dq[2] * v[2], dq[0] * u[0] + dq[1] * u[1] + dq[2] * u[2]);
  });
  return hasil;
}

function irisanBentuk(pts) {
  var m = pts.length;
  function jar(a, b) { return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2)); }
  var sisi = pts.map(function (p, i) { return jar(p, pts[(i + 1) % m]); });
  function sama(x, y) { return Math.abs(x - y) < 1e-6; }
  if (m === 3) return sisi.every(function (s) { return sama(s, sisi[0]); }) ? 'S' : null;
  if (m === 6) return sisi.every(function (s) { return sama(s, sisi[0]); }) ? 'H' : null;
  if (m === 4) {
    var a = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]];
    var b = [pts[3][0] - pts[0][0], pts[3][1] - pts[0][1], pts[3][2] - pts[0][2]];
    var siku = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) < 1e-6;
    if (siku && sama(sisi[0], sisi[2]) && sama(sisi[1], sisi[3])) return sama(sisi[0], sisi[1]) ? 'P' : 'PP';
  }
  return null;
}

function irisanPilihBidang() {
  var jenis = Math.floor(Math.random() * 4);
  var pecah = [[1, 3], [1, 2], [2, 3]];
  if (jenis === 0) {
    var ax = Math.floor(Math.random() * 3), n = [0, 0, 0]; n[ax] = 1;
    var fr = pecah[Math.floor(Math.random() * 3)];
    return { n: n, d: fr[0] / fr[1], ax: ax, fr: fr };
  }
  if (jenis === 1) {
    var psg = [[[1, -1, 0], 0], [[1, 1, 0], 1], [[1, 0, -1], 0], [[1, 0, 1], 1], [[0, 1, -1], 0], [[0, 1, 1], 1]];
    var q = psg[Math.floor(Math.random() * psg.length)];
    return { n: q[0], d: q[1] };
  }
  var s = [0, 0, 0].map(function () { return Math.random() < 0.5 ? 1 : -1; });
  var mn = 0, mx = 0;
  s.forEach(function (x) { if (x < 0) mn += x; else mx += x; });
  if (jenis === 2) return { n: s, d: Math.random() < 0.5 ? mn + 1 : mx - 1 };
  return { n: s, d: (mn + mx) / 2 };
}

function irisanTeks(b, pts) {
  var semuaTitik = pts.every(function (p) { return p.every(function (x) { return Math.abs(x) < 1e-6 || Math.abs(x - 1) < 1e-6; }); });
  if (b.fr) {
    var f = b.fr[0] === 1 && b.fr[1] === 2 ? 'setengah' : (b.fr[0] === 1 ? 'sepertiga' : 'dua pertiga');
    if (b.ax === 2) return 'Sekat dipasang <b>mendatar</b> (sejajar alas) pada ketinggian ' + f + ' dari tinggi kotak.';
    if (b.ax === 1) return 'Sekat dipasang <b>sejajar sisi depan</b>, pada jarak ' + f + ' rusuk dari sisi depan.';
    return 'Sekat dipasang <b>sejajar sisi samping kiri</b>, pada jarak ' + f + ' rusuk dari sisi itu.';
  }
  if (semuaTitik) {
    var nm = pts.map(function (p) { return petaCari([Math.round(p[0]), Math.round(p[1]), Math.round(p[2])]); });
    if (pts.length === 3) return 'Pak Tono ingin menyekat satu pojok kotak sebagai tempat kartu ucapan. Sekat dipasang melalui titik <b>' + nm.join(', ') + '</b>.';
    return 'Sekat dipasang <b>diagonal</b> melalui titik <b>' + nm.join(', ') + '</b>, sehingga kotak terbagi menjadi dua ruang untuk dua rasa bakpia.';
  }
  return 'Sekat dipasang miring melalui <b>titik tengah enam rusuk</b> kotak (lihat gambar), membagi kotak menjadi dua ruang yang sama besar untuk dua rasa bakpia.';
}

function kubusPotongSVG(pts) {
  var P = function (n) { return titikLayar(PETA_TITIK[n]); };
  var ln = function (a, b, putus) {
    var p = P(a), q = P(b);
    return '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="currentColor" stroke-width="1.6"' + (putus ? ' stroke-dasharray="5 4" opacity=".6"' : '') + '/>';
  };
  var s = '<svg viewBox="0 0 300 215" width="100%" role="img" aria-label="Kubus dengan bidang potong berwarna oranye">';
  ['AB', 'BF', 'FE', 'EA', 'BC', 'CG', 'GF', 'EH', 'HG'].forEach(function (e) { s += ln(e[0], e[1], false); });
  ['AD', 'DC', 'DH'].forEach(function (e) { s += ln(e[0], e[1], true); });
  var poly = pts.map(function (p) { var q = titikLayar(p); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
  s += '<polygon points="' + poly + '" fill="#E8A33D" fill-opacity=".45" stroke="#E8A33D" stroke-width="2.5" stroke-linejoin="round"/>';
  var off = { A: [-14, 14], B: [8, 16], C: [10, 8], D: [-14, 6], E: [-14, -2], F: [-14, -4], G: [8, -4], H: [-14, -4] };
  Object.keys(PETA_TITIK).forEach(function (n) {
    var p = P(n);
    s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="currentColor"/>';
    s += '<text x="' + (p[0] + off[n][0]) + '" y="' + (p[1] + off[n][1]) + '" font-size="14" font-weight="700" fill="currentColor">' + n + '</text>';
  });
  return s + '</svg>';
}

function ikonIrisan(k) {
  var st = ' fill="#E8A33D" fill-opacity=".55" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"';
  var bentuk = {
    P: '<rect x="22" y="6" width="36" height="36"' + st + '/>',
    PP: '<rect x="12" y="12" width="56" height="26"' + st + '/>',
    S: '<polygon points="40,6 64,44 16,44"' + st + '/>',
    H: '<polygon points="22,25 31,9 49,9 58,25 49,41 31,41"' + st + '/>'
  };
  return '<svg viewBox="0 0 80 50" width="72" aria-hidden="true">' + bentuk[k] + '</svg>';
}

function irisanRender(qId, bidang) {
  var wadah = document.getElementById(qId);
  if (!wadah) return;
  var pts = irisanTitik(bidang.n, bidang.d);
  var benar = irisanBentuk(pts);
  var kode = ['P', 'PP', 'S', 'H'].sort(function () { return Math.random() - 0.5; });

  var html = '<p>' + irisanTeks(bidang, pts) + '</p>';
  html += '<div style="max-width:340px; margin:0 auto 1rem;">' + kubusPotongSVG(pts) + '</div>';
  html += '<p>Bagian oranye pada gambar menunjukkan letak sekat. Lembar karton yang harus digunting Pak Tono berbentuk ...</p>';
  html += '<div style="display:flex; gap:.6rem; flex-wrap:wrap; justify-content:center;">';
  kode.forEach(function (k) {
    html += '<button class="opsi-mini btn-ghost" data-v="' + k + '" style="padding:.3rem .6rem;">' + ikonIrisan(k) + '<div style="font-size:.85rem;">' + IRIS_NAMA[k] + '</div></button>';
  });
  html += '</div><p class="feedback" id="fb-' + qId + '" role="status" aria-live="polite" hidden></p>';
  html += '<p class="hint-level" id="hint-' + qId + '" hidden>Petunjuk: lihat titik-titik yang dilalui bidang potong, lalu bandingkan panjang tiap sisi irisan. Sisi yang membentang melintasi sebuah sisi kubus lebih panjang daripada rusuk.</p>';
  wadah.innerHTML = html;

  if (!state.mini) state.mini = {};
  state.mini[qId] = { salah: 0, benar: false };

  var alasan = {
    P: 'keempat sisinya sama panjang dengan rusuk kubus.',
    PP: 'dua sisinya sepanjang rusuk, dua sisi lainnya sepanjang diagonal sisi kubus (lebih panjang).',
    S: 'ketiga sisinya adalah diagonal sisi kubus, sehingga sama panjang.',
    H: 'keenam sisinya sama panjang, masing-masing setengah diagonal sisi kubus.'
  };
  var pesan = 'Tepat! Lembar sekatnya berbentuk ' + IRIS_NAMA[benar].toLowerCase() + ': ' + alasan[benar] + ' Bentuk sekat ini disebut irisan (penampang) kubus.';
  wadah.querySelectorAll('.opsi-mini').forEach(function (b) {
    b.addEventListener('click', function () { jawabMini(qId, b.dataset.v, benar, pesan); });
  });
}

function soalIrisanAcak() {
  irisanRender('mini-iris-acak', irisanPilihBidang());
}

function soalIrisanTetap() {
  irisanRender('mini-iris1', { n: [1, -1, 0], d: 0 });
}

function updateEffortNote() {
  var el = document.getElementById('effort-note');
  if (el) el.textContent = 'Percobaan sejauh ini: ' + state.attempts + ' — bukan ukuran gagal, tapi bukti kamu terus mencoba.';
}

function simpanAlasan(fieldId, textareaId, statusId) {
  var el = document.getElementById(textareaId);
  if (!state.reasoning) state.reasoning = {};
  state.reasoning[fieldId] = el.value;
  saveState(state);
  var status = document.getElementById(statusId);
  if (status) {
    status.hidden = false;
    status.textContent = 'Alasan tersimpan.';
  }
}

function simpanPrediksi(fieldId, textareaId) {
  var el = document.getElementById(textareaId);
  if (!state.predictions) state.predictions = {};
  state.predictions[fieldId] = el.value.trim();
  saveState(state);
}

function tampilkanCallback(fieldId, targetId) {
  var target = document.getElementById(targetId);
  if (!target) return;
  var prediksi = state.predictions && state.predictions[fieldId];
  if (!prediksi && fieldId === 'unsur-elemen') prediksi = localStorage.getItem('kubus_prediksi');
  if (prediksi) {
    target.textContent = 'Tadi kamu menebak: "' + prediksi + '" — sekarang amati baik-baik, apakah dugaanmu tepat?';
  } else {
    target.textContent = 'Amati baik-baik bentuknya sekarang.';
  }
}

function isModuleCompleted(moduleId) {
  var raw = localStorage.getItem('pbl_' + moduleId);
  if (!raw) return false;
  var s = JSON.parse(raw);
  return !!s.completed;
}

document.addEventListener('DOMContentLoaded', function () {
  state.wrongAttempts = {};
  goToStep(state.step || 1);
  var journalEl = document.getElementById('journal-text');
  if (journalEl && state.journal) journalEl.value = state.journal;
  updateEffortNote();
  tampilkanCallback('unsur-elemen', 'callback-prediksi-unsur');
  tampilkanCallback('luasjaring-bentuk', 'callback-prediksi-luasjaring');
  tampilkanCallback('volume-isi', 'callback-prediksi-volume');
  // aksesibilitas global
  document.querySelectorAll('.feedback').forEach(function (el) {
    el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  });
  var navEl = document.querySelector('header nav'); if (navEl) navEl.setAttribute('aria-label', 'Navigasi utama');
  var wrapEl = document.querySelector('.wrap');
  if (wrapEl) { wrapEl.id = wrapEl.id || 'konten'; wrapEl.setAttribute('role', 'main'); }
  if (!document.querySelector('.skip-link')) {
    var sl = document.createElement('a');
    sl.className = 'skip-link'; sl.href = '#konten'; sl.textContent = 'Lewati ke konten';
    document.body.insertBefore(sl, document.body.firstChild);
  }
  document.querySelectorAll('input[id^="label-titik-"]').forEach(function (el) {
    el.setAttribute('aria-label', 'Label titik ' + el.id.replace('label-titik-', ''));
  });
});


function toggleAudio(audioId, btnId) {
  var audio = document.getElementById(audioId);
  var btn = document.getElementById(btnId);
  var textSpan = btn.querySelectorAll('span')[1];

  if (audio.paused) {
    audio.play();
    textSpan.textContent = 'Jeda Cerita';
    btn.style.backgroundColor = 'var(--warn-bg)';
  } else {
    audio.pause();
    textSpan.textContent = 'Dengarkan Cerita';
    btn.style.backgroundColor = 'transparent';
  }
  audio.onended = function() {
    textSpan.textContent = 'Dengarkan Ulang';
    btn.style.backgroundColor = 'transparent';
  };
}

function unduhJurnalKubus() {
  var unsur = JSON.parse(localStorage.getItem('pbl_kubus-unsur') || '{}');
  var luas = JSON.parse(localStorage.getItem('pbl_kubus-luas-jaring') || '{}');
  var vol = JSON.parse(localStorage.getItem('pbl_kubus-volume') || '{}');

  var teks = "JURNAL BELAJAR BANGUN RUANG: KUBUS\n";
  teks += "===================================\n\n";
  teks += "MODUL 1: UNSUR-UNSUR KUBUS\nTotal Percobaan: " + (unsur.attempts || 0) + "\n\n";
  
  var blob = new Blob([teks], { type: "text/plain;charset=utf-8" });
  var link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "Jurnal_Kubus_Saya.txt";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function resetModulKubus() {
  var konfirmasi = confirm("Apakah kamu yakin ingin menghapus semua progres modul kubus?");
  if (konfirmasi) {
    localStorage.removeItem('pbl_kubus-utama');
    localStorage.removeItem('pbl_kubus-penyelidikan');
    localStorage.removeItem('pbl_kubus-hasil');
    localStorage.removeItem('pbl_kubus-kuis');
    window.location.reload();
  }
}

function konfirmasiRumus(fieldId, benar, feedbackId, pesan, revealId) {
  if (!state.rumus) state.rumus = {};
  if (benar) state.rumus[fieldId] = true;
  else if (!state.rumus[fieldId]) state.rumus[fieldId] = false;
  state.attempts += 1;
  saveState(state);
  updateEffortNote();

  var feedback = document.getElementById(feedbackId);
  feedback.hidden = false;
  feedback.className = benar ? 'feedback feedback-success' : 'feedback feedback-retry';
  feedback.textContent = pesan;

  if (benar && revealId) {
    var rv = document.getElementById(revealId);
    if (rv) rv.hidden = false;
  }
}

function prosesLanjutPenyelidikan() {
  var kodeKelompok = document.getElementById('input-kelompok-kode');
  var prediksi = document.getElementById('input-prediksi-utama');
  
  var dataKelompok = {
    kodeKelompok: kodeKelompok ? kodeKelompok.value.trim() : '',
    prediksiAwal: prediksi ? prediksi.value.trim() : ''
  };

  if (dataKelompok.kodeKelompok || dataKelompok.prediksiAwal) {
    if (typeof window.simpanDataOnline === 'function') {
      window.simpanDataOnline('data_kelompok', dataKelompok);
    }
  }

  if (kodeKelompok) localStorage.setItem('kubus_kelompok', dataKelompok.kodeKelompok);
  if (prediksi) localStorage.setItem('kubus_prediksi', dataKelompok.prediksiAwal);

  try {
    if (typeof simpanPrediksi === 'function') simpanPrediksi('unsur-elemen', 'input-prediksi-utama');
  } catch (e) {
    console.warn("Fungsi opsional tidak ditemukan:", e);
  }

    window.location.href = document.body.dataset.next || 'kubus-penyelidikan.html';
}

// Fungsi Simpan Kelompok & Prediksi (Fase 2)
function simpanKelompok() {
  var kodeKelompok = document.getElementById('input-kelompok-kode');
  var prediksi = document.getElementById('input-prediksi-utama');
  
  var dataKelompok = {
    kodeKelompok: kodeKelompok ? kodeKelompok.value.trim() : '',
    prediksiAwal: prediksi ? prediksi.value.trim() : ''
  };

  if (typeof window.simpanDataOnline === 'function') {
    window.simpanDataOnline('data_kelompok', dataKelompok);
  }

  if (kodeKelompok) localStorage.setItem('kubus_kelompok', dataKelompok.kodeKelompok);
  if (prediksi) localStorage.setItem('kubus_prediksi', dataKelompok.prediksiAwal);
}

// Fungsi Simpan Jurnal Refleksi Akhir (Hanya satu, tidak duplikat)
function saveJournal(textareaId) {
  var el = document.getElementById(textareaId);
  state.journal = el ? el.value : '';
  state.completed = true;
  saveState(state);

  var dataRefleksi = {
    kodeKelompok: localStorage.getItem('kubus_kelompok') || 'Tanpa Kelompok',
    refleksiSiswa: el ? el.value : ''
  };

  if (typeof window.simpanDataOnline === 'function') {
    window.simpanDataOnline('jurnal_refleksi', dataRefleksi);
  }

  var status = document.getElementById('journal-status');
  if (status) {
    status.hidden = false;
    status.textContent = 'Refleksi berhasil disimpan secara online dan lokal!';
  }
}

/* ==========================================================================
   Eksport Fungsi ke Global Window (Wajib agar tombol HTML bisa membacanya)
   ========================================================================== */
window.goToStep = goToStep;
window.nextStep = nextStep;
window.prevStep = prevStep;
window.simpanKelompok = simpanKelompok;
window.saveJournal = saveJournal;
window.prosesLanjutPenyelidikan = prosesLanjutPenyelidikan;
window.checkAnswer = checkAnswer;
window.revealHint = revealHint;
window.toggleAudio = toggleAudio;
window.unduhJurnalKubus = unduhJurnalKubus;
window.resetModulKubus = resetModulKubus;
window.konfirmasiRumus = konfirmasiRumus;
window.simpanAlasan = simpanAlasan;
window.simpanPrediksi = simpanPrediksi;
window.jawabMini = jawabMini;
window.soalPetaAcak = soalPetaAcak;
window.soalJalanAcak = soalJalanAcak;
window.soalSudutAcak = soalSudutAcak;
window.soalWarnaAcak = soalWarnaAcak;
window.soalIrisanAcak = soalIrisanAcak;
if (document.getElementById('mini-jalan1')) soalJalanTetap();
if (document.getElementById('mini-sudut1')) soalSudutTetap();
if (document.getElementById('mini-warna1')) soalWarnaTetap();
if (document.getElementById('mini-iris1')) soalIrisanTetap();
