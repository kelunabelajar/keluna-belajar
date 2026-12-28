// Tampilan aplikasi: alur orang tua, layar anak, laporan, profil, dan pembuat soal AI.
import { muatMentah, segarkan, susunBank, idTopik } from './data.js';
import { bentuk, opsi, pasangan, periksa, kunciTampil, faseDari, TIPE } from './soal.js';
import { pecah } from './csv.js';
import * as M from './mesin.js';
import * as S from './simpanan.js';
import { esc, tangga, gambarSoal, kebun, gambarMapel, gambarTopik, tunas } from './gambar.js';
import { lembar, lembarMenu } from './cetak.js';
import { buatPdf, siapkanPdf } from './laporan-pdf.js';
import * as R from './rencana.js';
import { halamanHome } from './home.js';
import { siapkanPola, buatPermintaan, bacaBalasanAI, mintaServer, APLIKASI_AI, JUMLAH_SOAL, jatahPerlu } from './ai.js';
import { tafsir, cocokkan } from './cari.js';

const $ = q => document.querySelector(q);
const layar = $('#layar');
const dalamBingkai = (() => { try { return self !== top; } catch { return true; } })();
let db = S.muat(), bank, mentah;
let pilih = { kelas: 1, mapel: null, topikId: null, mode: 'bertahap', jumlah: 10 };
let kerja = null, kertas = null, ai = { hasil: null, pesan: '', sibuk: false }, pasang = null;

const profil = () => db.profil.find(p => p.id === db.aktif) || null;
const profilAda = () => profil() || M.profilBaru('Anakku', pilih.kelas); // belum disimpan
const simpan = () => { if (!S.simpan(db)) kabar('Browser ini tidak dapat menyimpan progres anak. Coba buka aplikasi di luar mode samaran.'); };
const acakSatu = d => d?.[Math.floor(Math.random() * d.length)] || '';
const umpan = k => acakSatu(bank.umpan[k]);
const infoLevel = n => bank.level.find(l => l.level === n);
const bersih = t => t.replace(/\s*\[cek CP resmi\]/i, '');
const tgl = t => { const [y, m, d] = String(t).split('-').map(Number); return d ? new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : t; };
const tanggaTopik = (t, p) => tangga(M.levelTopik(t).map(infoLevel), M.levelAnak(p, t), !!p.penguasaan[t.id]?.tuntas, p.rencana?.target[t.id] || 0);
const pastikanProfil = () => { let p = profil(); if (!p) { p = M.profilBaru('Anakku', pilih.kelas); db.profil.push(p); db.aktif = p.id; } return p; };

let waktuKabar;
function kabar(teks) { const k = $('#kabar'); k.textContent = teks; k.hidden = false; clearTimeout(waktuKabar); waktuKabar = setTimeout(() => { k.hidden = true; }, 5000); }
function tanya(judul, isi, tombol) {
  return new Promise(jawab => {
    const d = $('#dialog');
    d.innerHTML = `<form method="dialog"><h2>${esc(judul)}</h2><p>${esc(isi)}</p><div class="baris"><button value="tidak" class="tb-garis">Batal</button><button value="ya" class="tb-utama">${esc(tombol)}</button></div></form>`;
    d.onclose = () => jawab(d.returnValue === 'ya');
    d.returnValue = ''; d.showModal();
  });
}
const menuju = h => { if (location.hash === '#' + h) gambar(); else location.hash = h; };

/* ---------- Beranda: 3 langkah ---------- */
const topikKelas = (kelas, mapel) => Object.values(bank.topik).filter(t => t.fase === faseDari(kelas) && (!mapel || t.mapel === mapel))
  .sort((a, b) => (b.kelas === kelas) - (a.kelas === kelas) || a.kelas - b.kelas);
function rapikanPilihan() {
  const mapel = bank.mapel.filter(m => topikKelas(pilih.kelas, m.nama).length);
  if (!mapel.some(m => m.nama === pilih.mapel)) pilih.mapel = mapel[0]?.nama;
  const t = topikKelas(pilih.kelas, pilih.mapel);
  if (!t.some(x => x.id === pilih.topikId)) pilih.topikId = t[0]?.id;
  return { mapel, topik: t };
}
const MODE = [['bertahap', 'Latihan bertahap', 'Anak mulai dari levelnya saat ini, lalu naik secara bertahap dengan bantuan petunjuk.'], ['tes', 'Asesmen awal', 'Anak menjawab 3 sampai 5 soal untuk mengetahui level awalnya.'], ['ulangan', 'Ulangan topik', 'Anak mengerjakan soal dari semua level tanpa petunjuk, sehingga Ayah/Bunda tahu materi yang sudah dikuasai.']];
// Latihan yang belum selesai, soal yang siap diulang, dan menu belajar berikutnya
function pengingat() {
  const p = profil(), ulang = p ? M.jatuhTempo(p, bank, M.hariIni()).length : 0, lanjut = db.sesi && p?.id === db.sesi.profilId ? db.sesi : null;
  return `${lanjut ? `<div class="kotak-info"><p>Anak masih memiliki latihan yang belum selesai.</p><button class="tb-garis" data-aksi="lanjutkan">Lanjutkan latihan</button></div>` : ''}
  ${ulang ? `<div class="kotak-info"><p><b>${ulang} soal perlu diulang hari ini.</b> Pengulangan singkat membantu anak mengingat pelajaran lebih lama.</p><button class="tb-garis" data-aksi="ingat">Ulang sekarang</button></div>` : ''}${kartuRencana()}`;
}
function beranda() {
  const { mapel, topik } = rapikanPilihan(), p = profilAda(), t = bank.topik[pilih.topikId];
  if (!t) return '<p class="isi">Belum ada soal aktif. Periksa bank soal di halaman periksa.html.</p>';
  return `<section class="pita"><div class="isi pita-isi"><div><p class="langkah-ket"><a href="#ai">← Halaman latihan</a></p><h1>Atur latihan sendiri</h1><p>${profil() ? `Untuk <b>${esc(p.nama)}</b>. ` : ''}Pilih kelas, topik, dan cara berlatih. Setelah itu, anak dapat mengerjakannya di layar atau di kertas.</p><p class="pita-ket">${p.penguasaan[t.id] ? 'Level anak saat ini' : 'Anak mulai dari level pertama'} pada topik ${esc(t.nama)}</p></div>${tanggaTopik(t, p)}</div></section>
  <div class="isi">
  ${pengingat()}
  <section class="langkah"><h2><span>1</span>Kelas berapa?</h2><div class="kelas" role="group" aria-label="Kelas">${[1, 2, 3, 4, 5, 6].map(k => `<button data-aksi="kelas" data-n="${k}" aria-pressed="${k === pilih.kelas}">${k}</button>`).join('')}</div></section>
  <section class="langkah"><h2><span>2</span>Topik apa yang ingin dilatih?</h2><div class="mapel" role="group" aria-label="Mata pelajaran">${mapel.map(m => `<button data-aksi="mapel" data-n="${esc(m.nama)}" aria-pressed="${m.nama === pilih.mapel}" style="--w:${m.warna}">${esc(m.nama)}</button>`).join('')}</div>
  <div class="daftar" role="group" aria-label="Topik">${topik.map(x => `<button class="kartu" data-aksi="topik" data-n="${esc(x.id)}" aria-pressed="${x.id === pilih.topikId}"><b>${esc(x.nama)}</b><span>${esc(x.deskripsi)}</span><small>Kelas ${x.kelas} · Kemampuan yang dilatih: ${esc(bersih(x.elemen))}</small></button>`).join('')}</div>
  ${topik.some(x => x.kelas === pilih.kelas) ? '' : `<p class="catatan">Topik khusus kelas ${pilih.kelas} belum tersedia. Topik di atas masih berada dalam tahap belajar yang sama. Asesmen awal akan membantu menentukan level yang sesuai.</p>`}</section>
  <section class="langkah"><h2><span>3</span>Bagaimana cara berlatihnya?</h2><div class="daftar tiga" role="group" aria-label="Cara berlatih">${MODE.map(([k, n, d]) => `<button class="kartu" data-aksi="mode" data-n="${k}" aria-pressed="${k === pilih.mode}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>
  ${pilih.mode === 'tes' ? '' : `<h3>Jumlah soal</h3><div class="kelas" role="group" aria-label="Jumlah soal">${bank.aturan.pilihanJumlah.map(j => `<button data-aksi="jumlah" data-n="${j}" aria-pressed="${j === pilih.jumlah}">${j}</button>`).join('')}</div>`}</section>
  <div class="aksi-bawah"><button class="tb-utama" data-aksi="mulai">Kerjakan di layar</button><button class="tb-garis" data-aksi="cetak">Cetak</button></div></div>`;
}

/* ---------- Rencana: target, asesmen awal, jarak, menu ---------- */
const LANGKAH = { target: 1, asesmen: 2, jarak: 3 }; // tiga langkah menyiapkan rencana. Navigasi hanya ada di bawah.
const batangLevel = x => { // hijau: sudah dilewati, kuning: menuju target
  const p = x.posisi ?? 0;
  return `<div class="lv lv-${M.levelTopik(x.topik).length}">${M.levelTopik(x.topik).map(l => `<span class="${l <= p ? 'lv-lewat' : l <= x.target ? 'lv-tuju' : 'lv-nanti'}">${esc(infoLevel(l).nama)}</span>`).join('')}</div>`;
};
const hariBesar = t => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('id-ID', { weekday: 'long' }); };
const tahapan = (kini, isi, judul, ket) => {
  const n = LANGKAH[kini], kembali = { target: ['menu', 'Menu belajar'], asesmen: ['target', 'Target'], jarak: ['asesmen', 'Asesmen awal'] }[kini];
  const adaKembali = kembali && profil()?.rencana;
  return `<section class="pita"><div class="isi">${n ? `<p class="langkah-ket">${adaKembali ? `<a href="#${kembali[0]}">← ${kembali[1]}</a>` : ''}<span>Langkah ${n} dari 3</span></p>` : ''}<h1>${judul}</h1><p>${ket}</p></div></section><div class="isi">${isi}</div>`;
};
const menuItem = m => {
  const p = profil(), t = bank.topik[m.topikId], l = infoLevel(M.levelAnak(p, t));
  const utama = m.mode === 'ulangan' ? `Kerjakan ${bank.aturan.soalMenu} soal campuran untuk mengulang materi` : `Kerjakan ${bank.aturan.soalMenu} soal, mulai dari level ${l.nama}`;
  return { ...m, topik: t, utama, kegiatan: t.saran[M.hariIni().split('-')[2] % Math.max(1, t.saran.length)] || '' };
};
const menuKini = () => { const p = profil(); return R.susunMenu(p, bank, M.hariIni()).filter(m => bank.topik[m.topikId]); };

function kartuRencana() {
  const p = profil();
  if (!p?.rencana) return `<div class="kotak-info"><p><b>Buat rencana belajar anak.</b> Tentukan targetnya, lalu aplikasi akan menyusun menu belajar mingguan.</p><a class="tb-garis" href="#target">Buat rencana</a></div>`;
  const m = menuKini().find(x => !x.selesai);
  if (!m) return `<div class="kotak-info"><p>${R.jarakTopik(p, bank).some(x => x.posisi === null) ? '<b>Anak belum menyelesaikan asesmen awal.</b>' : '<b>Anak sudah menyelesaikan menu minggu ini.</b>'}</p><a class="tb-garis" href="#menu">Lihat menu</a></div>`;
  return `<div class="kotak-info"><p><b>Menu berikutnya: ${esc(bank.topik[m.topikId].nama)}</b><br>${esc(menuItem(m).utama)}</p><button class="tb-utama" data-aksi="mulai-menu" data-n="${esc(m.topikId)}" data-m="${m.mode}">Mulai</button></div>`;
}
function halamanTarget() {
  const p = profilAda(), r = p.rencana || R.rencanaBaru(bank, p.kelas, M.hariIni());
  const pilihan = (nama, id, d, v, teks) => `<label>${nama}<select id="${id}" data-rencana="${id.slice(2)}">${d.map(n => `<option value="${n}" ${n === v ? 'selected' : ''}>${teks(n)}</option>`).join('')}</select></label>`;
  // Satu topik satu baris: nama di kiri, target di kanan. Penjelasan kurikulum dilipat.
  const satu = (t, i) => {
    const v = r.target[t.id] ?? 0;
    return `<li class="${v ? '' : 'lewat'}"><div class="baris-topik"><label for="t-${i}"><b>${esc(t.nama)}</b><span>${esc(t.mapel)}${t.kelas === p.kelas ? '' : ` · kelas ${t.kelas}`}</span></label><select id="t-${i}" data-target="${esc(t.id)}">${M.levelTopik(t).map(l => `<option value="${l}" ${l === v ? 'selected' : ''}>${esc(infoLevel(l).nama)}</option>`).join('')}<option value="0" ${v ? '' : 'selected'}>Lewati</option></select></div>
    <details class="cp"><summary>Apa yang akan dikuasai anak?</summary><p>${esc(t.tujuan || t.deskripsi)}</p>${t.cp ? `<p>Topik ini sesuai dengan CP Fase ${t.fase}, elemen ${esc(bersih(t.elemen))}:</p><blockquote>${esc(t.cp)}</blockquote>` : `<p>${esc(bersih(t.elemen))}</p>`}</details></li>`;
  };
  const semua = R.topikRencana(bank, p.kelas), utama = semua.filter(t => t.kelas === p.kelas || r.target[t.id]), lain = semua.filter(t => !utama.includes(t));
  return tahapan('target', `<ul class="daftar-target">${utama.map(satu).join('') || '<li>Belum ada topik untuk kelas ini.</li>'}</ul>
  <details class="arti"><summary>Arti setiap level</summary><ul>${bank.level.filter(l => l.kelas_minimal <= p.kelas).map(l => `<li><b>${esc(l.nama)}</b>: ${esc(l.arti.toLowerCase())}</li>`).join('')}</ul></details>
  ${lain.length ? `<details class="arti"><summary>Tambah topik dari kelas lain (${lain.length})</summary><ul class="daftar-target">${lain.map((t, i) => satu(t, utama.length + i)).join('')}</ul></details>` : ''}
  <div class="waktu-belajar">${profil() ? '' : pilihan('Kelas', 'r-kelas', [1, 2, 3, 4, 5, 6], pilih.kelas, n => `Kelas ${n}`)}${pilihan('Lama belajar', 'r-minggu', bank.aturan.pilihanMinggu, r.minggu, n => `${n} minggu`)}${pilihan('Setiap minggu', 'r-kali', bank.aturan.pilihanSesi, r.kali, n => `${n} kali`)}</div>
  <button class="tb-utama tb-lanjut" data-aksi="simpan-target" ${Object.values(r.target).some(Boolean) ? '' : 'disabled'}>Lanjut ke asesmen awal</button>`, 'Apa target belajar anak?', `Target ${profil() ? `<b>${esc(p.nama)}</b>, kelas ${p.kelas}, ` : ''}sudah kami siapkan. Ayah/Bunda dapat mengubahnya sesuai dengan kebutuhan.`);
}
function halamanAsesmen() {
  const p = profil(); if (!p?.rencana) return halamanTarget();
  const d = R.jarakTopik(p, bank), sisa = d.filter(x => x.posisi === null).length;
  return tahapan('asesmen', `<ul class="anak-daftar">${d.map(x => `<li class="${x.posisi === null ? '' : 'beres'}"><div><b>${esc(x.topik.nama)}</b><span>${esc(x.topik.mapel)} · ${x.posisi === null ? `${bank.aturan.tesMin} sampai ${bank.aturan.tesMaks} soal` : `mulai dari level ${esc(infoLevel(M.levelAnak(p, x.topik)).nama)}`}</span></div><button class="${x.posisi === null ? 'tb-utama' : 'tb-teks'}" data-aksi="asesmen" data-n="${esc(x.topik.id)}">${x.posisi === null ? 'Mulai' : 'Ulangi'}</button></li>`).join('')}</ul><p class="catatan">Anak tidak perlu menyelesaikan semuanya hari ini. Ia boleh memilih "Belum tahu", dan aplikasi tidak memberi nilai.</p>${sisa < d.length ? '<a class="tb-utama tautan" href="#jarak">Lihat jarak ke target</a>' : ''}`,
  sisa ? `Anak belum mengerjakan asesmen awal untuk ${sisa} topik` : 'Asesmen awal sudah selesai', `Berikan perangkat ini kepada <b>${esc(p.nama)}</b>, lalu biarkan ia mengerjakannya sendiri.`);
}
function halamanJarak() {
  const p = profil(); if (!p?.rencana) return halamanTarget();
  const d = R.jarakTopik(p, bank), f = R.fokus(p, bank), ada = d.filter(x => x.posisi !== null), belum = d.filter(x => x.posisi === null);
  if (!ada.length) return tahapan('jarak', '<a class="tb-utama tautan" href="#asesmen">Mulai asesmen awal</a>', 'Belum ada hasil untuk dibandingkan', 'Anak perlu menyelesaikan asesmen awal untuk setidaknya satu topik.');
  return tahapan('jarak', `${f.length ? `<div class="jarak-utama"><div>${tanggaTopik(f[0].topik, p)}</div><div><h2>${esc(f[0].topik.nama)}</h2><p>Anak perlu naik ${f[0].jarak} level lagi untuk mencapai target pada topik ini. Tunas menunjukkan level anak saat ini, dan bendera menunjukkan targetnya.</p></div></div>` : ''}
  <div class="target-daftar">${ada.map(x => `<section class="target"><h3>${esc(x.topik.nama)}</h3><p>${x.jarak ? `Anak perlu naik ${x.jarak} level lagi untuk mencapai level ${esc(infoLevel(x.target).nama)}.` : 'Anak sudah mencapai target. Ajak ia mengulang materi ini sesekali.'}</p>${batangLevel(x)}</section>`).join('')}</div><p class="catatan">Warna hijau menandai level yang sudah dilewati. Warna kuning menandai level yang akan dilatih.</p>
  ${belum.length ? `<p>Topik yang belum diasesmen: ${belum.map(x => esc(x.topik.nama)).join(', ')}. <a href="#asesmen">Lanjutkan asesmen</a></p>` : ''}<a class="tb-utama tautan tb-lanjut" href="#menu">Lihat menu belajar</a>`,
  f.length ? `${f.length} topik belum mencapai target` : belum.length ? 'Topik yang sudah diasesmen mencapai target' : 'Anak sudah mencapai semua target', `Halaman ini membandingkan kemampuan <b>${esc(p.nama)}</b> saat ini dengan targetnya.`);
}
function halamanMenu() {
  const p = profil(); if (!p?.rencana) return halamanTarget();
  const m = menuKini(), w = R.waktu(p, bank, M.hariIni()), f = R.fokus(p, bank), belum = R.jarakTopik(p, bank).filter(x => x.posisi === null).length;
  const info = !f.length ? '' : `<div class="kotak-info ${w.cukup ? 'cukup' : ''}"><p>${w.cukup ? `<b>Waktunya cukup.</b> Anak memerlukan sekitar ${w.perlu} sesi lagi, dan tersedia ${w.tersedia} sesi.` : w.habis ? '<b>Masa rencana ini sudah berakhir.</b> Mulailah periode baru untuk melanjutkan. Hasil belajar anak tetap tersimpan.' : `<b>Waktunya belum cukup.</b> Anak memerlukan sekitar ${w.perlu} sesi lagi, tetapi hanya tersedia ${w.tersedia} sesi. Ayah/Bunda dapat memilih salah satu cara berikut:`}</p>${w.cukup ? '' : `<div class="baris">${w.habis ? '<button class="tb-garis" data-aksi="periode-baru">Mulai periode baru</button>' : `${w.saranMinggu ? `<button class="tb-garis" data-aksi="tambah-waktu" data-n="${w.saranMinggu}">Jadikan ${w.saranMinggu} minggu</button>` : ''}<button class="tb-garis" data-aksi="turunkan" data-n="${esc(f[0].topik.id)}">Turunkan target ${esc(f[0].topik.nama)}</button>`}</div>`}</div>`;
  const lain = f.filter(x => !m.some(i => i.topikId === x.topik.id));
  return tahapan('menu', `${info}${belum ? `<p>${belum} topik belum masuk ke menu karena anak belum mengerjakan asesmen awalnya. <a href="#asesmen">Lanjutkan asesmen</a></p>` : ''}
  ${m.length ? `<ol class="menu-hari">${m.map(menuItem).map(i => `<li class="${i.selesai ? 'beres' : ''}"><b>${hariBesar(i.hari)}</b><div><h3>${esc(i.topik.nama)}</h3><p>${i.selesai ? 'Selesai. Terima kasih sudah berlatih!' : esc(i.utama) + '.'}</p>${i.kegiatan ? `<p>Kegiatan di rumah: ${esc(i.kegiatan)}</p>` : ''}</div>${i.selesai ? '<span class="cap">Selesai</span>' : `<button class="tb-garis" data-aksi="mulai-menu" data-n="${esc(i.topikId)}" data-m="${i.mode}">Mulai</button>`}</li>`).join('')}</ol><p class="catatan">Ayah/Bunda boleh mengubah harinya sesuai dengan jadwal keluarga. Soal yang belum tepat akan muncul kembali di awal latihan.</p>` : '<p>Menu belajar akan muncul setelah anak menyelesaikan asesmen awal untuk satu topik.</p>'}
  ${lain.length ? `<p>Topik berikutnya: ${lain.map(x => esc(x.topik.nama)).join(', ')}.</p>` : ''}<h2>Atur rencana</h2><ul class="atur"><li><a href="#target">Ubah target</a></li><li><a href="#asesmen">Asesmen awal${belum ? ` (${belum} belum)` : ''}</a></li><li><a href="#jarak">Lihat jarak ke target</a></li>${m.length ? '<li><button data-aksi="cetak-menu">Cetak menu minggu ini</button></li>' : ''}</ul>`,
  f.length || belum ? 'Menu belajar minggu ini' : 'Anak sudah mencapai semua target', w.habis ? `Rencana ${p.rencana.minggu} minggu untuk <b>${esc(p.nama)}</b>.` : `Minggu ke-${w.mingguKe} dari ${p.rencana.minggu} untuk <b>${esc(p.nama)}</b>. Menu ini disusun berdasarkan target dan kemampuan anak.`);
}
function tombolSetelahAsesmen(p) {
  if (db.sesi.mode !== 'tes') return '<button class="tb-utama" data-aksi="selesai" data-n="menu">Selesai</button>';
  const b = R.jarakTopik(p, bank).find(x => x.posisi === null);
  return `${b ? `<button class="tb-utama" data-aksi="asesmen" data-n="${esc(b.topik.id)}">Lanjut: ${esc(b.topik.nama)}</button>` : ''}<button class="${b ? 'tb-garis' : 'tb-utama'}" data-aksi="selesai" data-n="jarak">${b ? 'Cukup dulu' : 'Lihat jarak ke target'}</button>`;
}
function ubahRencana(fn) { const p = pastikanProfil(); p.rencana ??= R.rencanaBaru(bank, p.kelas, M.hariIni()); fn(p.rencana, p); R.susunMenu(p, bank, M.hariIni()); simpan(); gambar(); }

/* ---------- Layar anak ---------- */
function mulai(opsiSesi) {
  const p = pastikanProfil();
  const sesi = M.buatSesi({ bank, profil: p, hari: M.hariIni(), ...opsiSesi });
  sesi.dariRencana = !!opsiSesi.dariRencana;
  if (sesi.selesai) return kabar('Soal untuk pilihan ini belum tersedia.');
  db.sesi = sesi; simpan(); siapkan(); menuju('latihan');
}
function siapkan() {
  const kini = M.sekarang(db.sesi);
  if (!kini) return;
  const s = bank.soal[kini.id], b = bentuk(s);
  let chip = b === 'pilih' ? opsi(s) : b === 'jodoh' ? pasangan(s).map(x => x[1]) : b === 'urut' ? pecah(s.jawaban) : [];
  const asli = chip.join('|');
  if (s.tipe_soal !== 'benar_salah') chip = M.acak(chip);
  if (b === 'urut' && chip.join('|') === asli) chip = [...chip.slice(1), chip[0]];
  const bebas = db.sesi.mode === 'tes' || db.sesi.mode === 'ulangan';
  kerja = { s, b, chip, jenis: kini.jenis, jawab: b === 'pilih' || b === 'isian' ? '' : chip.map(() => null), kunci: chip.map(() => false), coret: [], bantuan: 0, coba: 0, polos: bebas, tahap: 'jawab', pesan: '',
    maks: bebas ? 1 : b === 'pilih' ? Math.min(bank.aturan.maksCoba, Math.max(1, chip.length - 1)) : bank.aturan.maksCoba };
}
const contohUntuk = s => bank.topik[s.topikId]?.contoh[s.level] || '';
function latihan() {
  const x = db.sesi;
  if (kerja?.tahap === 'kejadian') return layarKejadian();
  if (!x || !kerja) return null;
  if (kerja.tahap === 'ringkas') return ringkasan();
  const { s } = kerja, l = infoLevel(s.level), selesai = kerja.tahap === 'hasil';
  const utama = x.hasil.filter(h => h.jenis === 'utama').length, total = x.mode === 'tes' ? bank.aturan.tesMaks : x.mode === 'ingat' ? x.hasil.length + x.ingat.length + (selesai ? 0 : 0) : x.mode === 'ulangan' ? x.set.length : x.jumlah;
  const nomor = x.mode === 'ingat' ? x.hasil.length + (selesai ? 0 : 1) : utama + (selesai || kerja.jenis === 'ingat' ? 0 : 1);
  const bantuan = [s.petunjuk_1, s.petunjuk_2, contohUntuk(s)].filter(Boolean), nama = ['Petunjuk 1', 'Petunjuk 2', 'Contoh serupa'];
  const warm = kerja.jenis === 'ingat' && x.mode !== 'ingat';
  return `<div class="anak"><header class="anak-atas"><button class="tb-ikon" data-aksi="keluar" aria-label="Berhenti dulu">✕</button><div class="maju"><div class="maju-isi" style="width:${Math.min(100, (100 * (utama + (x.mode === 'ingat' ? x.hasil.length : 0))) / Math.max(1, total))}%"></div></div><span class="maju-teks">${warm ? 'Ingat lagi' : `${Math.max(1, nomor)}${x.mode === 'tes' ? '' : ` / ${total}`}`}</span></header>
  <main class="soal" id="soal" tabindex="-1"><p class="soal-level">${warm ? 'Pemanasan ingatan' : x.mode === 'tes' ? 'Asesmen awal' : esc(l.nama)}${'speechSynthesis' in window ? '<button class="tb-suara" data-aksi="bacakan">Bacakan</button>' : ''}</p>
  ${s.cerita ? `<p class="cerita">${esc(s.cerita)}</p>` : ''}${gambarSoal(s.gambar)}<h1 class="tanya">${esc(s.pertanyaan)}</h1>
  ${isianJawaban(selesai)}
  ${!kerja.polos && kerja.bantuan ? `<div class="bantuan">${bantuan.slice(0, kerja.bantuan).map((t, i) => `<p><b>${nama[i]}.</b> ${esc(t)}</p>`).join('')}</div>` : ''}
  </main>
  <footer class="anak-bawah" id="umpan" aria-live="polite">${selesai ? `<div class="hasil ${kerja.polos ? 'netral' : kerja.benar ? 'tepat' : 'belum'}"><p><b>${esc(kerja.pesan)}</b></p>${kerja.polos ? '' : `${kerja.benar ? '' : `<p>Jawaban: <b>${esc(kunciTampil(s))}</b></p>`}<p>${esc(s.pembahasan)}</p>`}</div><button class="tb-utama" data-aksi="lanjut">Lanjut</button>`
    : `${kerja.pesan ? `<div class="hasil belum"><p><b>${esc(kerja.pesan)}</b></p></div>` : ''}<div class="baris">${kerja.polos ? `<button class="tb-garis" data-aksi="belum-tahu">Belum tahu</button>` : kerja.bantuan < bantuan.length ? `<button class="tb-garis" data-aksi="bantu">${['Minta petunjuk', 'Petunjuk lagi', 'Lihat contoh'][kerja.bantuan]}</button>` : `<button class="tb-garis" data-aksi="buka">Lihat pembahasan</button>`}<button class="tb-utama" data-aksi="periksa" ${siapDiperiksa() ? '' : 'disabled'}>${kerja.polos ? 'Simpan jawaban' : 'Periksa'}</button></div>`}</footer></div>`;
}
const siapDiperiksa = () => (Array.isArray(kerja.jawab) ? kerja.jawab.every(Boolean) : kerja.jawab.trim() !== '');
function isianJawaban(selesai) {
  const { s, b, chip } = kerja, mati = selesai ? 'disabled' : '';
  if (b === 'pilih') return `<div class="opsi" role="group" aria-label="Pilihan jawaban">${chip.map((o, i) => {
    const kelas = selesai && !kerja.polos && o === s.jawaban ? 'o-tepat' : kerja.coret.includes(o) ? 'o-coret' : '';
    return `<button data-aksi="opsi" data-n="${i}" class="${kelas}" aria-pressed="${o === kerja.jawab}" ${mati || (kerja.coret.includes(o) ? 'disabled' : '')}>${esc(o)}</button>`;
  }).join('')}</div>`;
  if (b === 'isian') return `<label class="isian">Tulis jawabanmu<input id="jawaban" autocomplete="off" autocapitalize="off" spellcheck="false" ${/^\d+$/.test(pecah(s.jawaban)[0]) ? 'inputmode="numeric"' : ''} value="${esc(kerja.jawab)}" ${mati}></label>`;
  const kiri = b === 'jodoh' ? pasangan(s).map(x => x[0]) : chip.map((_, i) => String(i + 1)), aktif = kerja.jawab.findIndex(x => !x);
  const sisa = chip.filter(c => !kerja.jawab.includes(c));
  return `<p class="cara">${b === 'jodoh' ? 'Ketuk jawaban di bawah untuk mengisi kotak.' : 'Ketuk satu per satu sesuai urutannya.'}</p><ol class="kotak ${b}">${kiri.map((k, i) => `<li class="${i === aktif ? 'aktif' : ''}"><span>${esc(k)}</span><button data-aksi="lepas" data-n="${i}" class="${kerja.kunci[i] ? 'o-tepat' : ''}" ${mati || kerja.kunci[i] || !kerja.jawab[i] ? 'disabled' : ''} aria-label="${kerja.jawab[i] ? `${esc(k)}: ${esc(kerja.jawab[i])}. Ketuk untuk mengeluarkan` : `${esc(k)}: masih kosong`}">${esc(kerja.jawab[i] || '')}</button></li>`).join('')}</ol>
  <div class="chip">${sisa.map(c => `<button data-aksi="isi" data-n="${chip.indexOf(c)}" ${mati}>${esc(c)}</button>`).join('')}</div>`;
}
function selesaikan(benar, dibuka = false) {
  const mandiri = benar && !dibuka && kerja.coba === 1 && kerja.bantuan <= bank.aturan.bantuanMandiri;
  kerja.benar = benar; kerja.tahap = 'hasil';
  kerja.pesan = kerja.polos ? umpan('jawaban_dicatat') : !benar ? umpan('lihat_pembahasan') : kerja.coba === 1 && !kerja.bantuan ? umpan('benar_langsung') : umpan('benar_setelah_mencoba');
  kerja.kejadian = M.catat(db.sesi, { mandiri }, { bank, profil: profil(), hari: M.hariIni() });
  if (db.sesi.selesai) { M.tutupSesi(db.sesi, profil(), bank, M.hariIni()); R.tandaiSelesai(profil(), bank, db.sesi, M.hariIni()); }
  simpan(); gambar(); $('#umpan')?.querySelector('[data-aksi=lanjut]')?.focus({ preventScroll: true });
}
function periksaJawaban() {
  const { s, b } = kerja, benar = periksa(s, kerja.jawab);
  kerja.coba++;
  if (benar || kerja.coba >= kerja.maks) return selesaikan(benar);
  // Belum tepat: coret pilihan, simpan bagian yang sudah tepat, lalu buka petunjuk berikutnya
  if (b === 'pilih') { kerja.coret.push(kerja.jawab); kerja.jawab = ''; }
  if (Array.isArray(kerja.jawab)) {
    const kunci = b === 'jodoh' ? pasangan(s).map(x => x[1]) : pecah(s.jawaban);
    kerja.jawab = kerja.jawab.map((j, i) => { kerja.kunci[i] = j === kunci[i]; return kerja.kunci[i] ? j : null; });
  }
  kerja.bantuan = Math.min(3, kerja.bantuan + 1);
  kerja.pesan = umpan('belum_tepat'); gambar();
}
function layarKejadian() {
  const k = kerja.kejadian, t = bank.topik[db.sesi.topikId];
  const [kunci, judul] = { naik: ['naik_level', `Naik ke ${infoLevel(db.sesi.level).nama}`], penguatan: ['penguatan', 'Yuk, kita kuatkan dulu'], turun: ['kembali_menguatkan', 'Yuk, kita kuatkan dasarnya'], tuntas: ['tuntas', 'Kamu sampai di puncak!'] }[k];
  kerja.pesan ||= umpan(kunci);
  return `<div class="anak jeda"><main class="soal" id="soal" tabindex="-1">${tanggaTopik(t, profil())}<h1>${esc(judul)}</h1><p>${esc(kerja.pesan)}</p><button class="tb-utama" data-aksi="lanjut">${db.sesi.selesai ? 'Lihat hasil' : 'Lanjut'}</button></main></div>`;
}
function lanjut() {
  const x = db.sesi, k = kerja.kejadian;
  if (kerja.tahap === 'hasil' && k) { kerja = { tahap: 'kejadian', kejadian: k, pesan: '' }; return gambar(); }
  if (x.selesai) { kerja = { tahap: 'ringkas', pesan: umpan('selesai') }; return gambar(); }
  siapkan(); gambar(); $('#soal')?.focus({ preventScroll: true });
}
function ringkasan() {
  const x = db.sesi, p = profil(), t = bank.topik[x.topikId], belum = [...new Set(x.hasil.filter(h => !h.mandiri).map(h => h.id))], mandiri = x.hasil.length - x.hasil.filter(h => !h.mandiri).length;
  const saran = t?.saran[0];
  return `<div class="anak jeda"><main class="soal" id="soal" tabindex="-1">${t ? tanggaTopik(t, p) : ''}<h1>${esc(kerja.pesan)}</h1>
  <p>${x.mode === 'tes' ? `Kita mulai dari anak tangga <b>${esc(infoLevel(M.levelAnak(p, t)).nama)}</b>.` : `Kamu mengerjakan <b>${x.hasil.length} soal</b>.${belum.length ? ` ${belum.length} soal akan kita ulangi lain waktu.` : ''}`}</p>
  <div class="baris tengah">${x.dariRencana ? tombolSetelahAsesmen(p) : `<button class="tb-utama" data-aksi="${x.mode === 'tes' ? 'latih-lagi' : 'selesai'}">${x.mode === 'tes' ? 'Mulai latihan' : 'Selesai'}</button>${x.mode === 'tes' ? '<button class="tb-garis" data-aksi="selesai">Nanti saja</button>' : ''}`}</div>
  <details class="untuk-ortu"><summary>Untuk Ayah/Bunda</summary><p>${mandiri} dari ${x.hasil.length} soal dijawab anak dengan tepat pada percobaan pertama.</p>
  ${belum.length && x.mode !== 'tes' ? `<h2>Bahas bersama</h2><ul>${belum.map(id => { const s = bank.soal[id]; return `<li>${s.cerita ? esc(s.cerita) + ' ' : ''}<b>${esc(s.pertanyaan)}</b><br>Jawaban: ${esc(kunciTampil(s))}<br>${esc(s.pembahasan)}</li>`; }).join('')}</ul>` : ''}${saran ? `<h2>Kegiatan di rumah</h2><p>${esc(saran)}</p>` : ''}</details></main></div>`;
}
// Membacakan soal. Kata di antara tanda “ ” pada mapel Bahasa Inggris dibaca dengan suara Inggris.
function bacakan() {
  const { s, b, chip } = kerja, inggris = bank.mapel.find(m => m.nama === s.mapel)?.bahasa_suara === 'en';
  const teks = [s.cerita, s.pertanyaan.replace(/\.\.\./g, ' titik-titik '), ...(b === 'pilih' ? chip : [])].filter(Boolean).join('. ');
  speechSynthesis.cancel();
  for (const bagian of inggris ? teks.split(/(“[^”]*”)/) : [teks]) {
    if (!bagian.replace(/[\s.,“”]/g, '')) continue;
    const u = new SpeechSynthesisUtterance(bagian.replace(/[“”]/g, '')); u.lang = bagian.startsWith('“') && inggris ? 'en-US' : 'id-ID'; u.rate = 0.9; speechSynthesis.speak(u);
  }
}

/* ---------- Lembar cetak ---------- */
function buatKertas() {
  const p = profilAda();
  kertas = { ids: M.susunLembar({ ...pilih, bank, profil: p }), topikId: pilih.topikId, mode: pilih.mode, nama: profil() && p.nama !== 'Anakku' ? p.nama : '', petunjuk: kertas?.petunjuk || false };
  kertas.html = lembar({ ...kertas, bank, topik: bank.topik[kertas.topikId] });
}
const cetak = () => kertas && `<div class="isi alat-cetak"><button class="tb-teks" data-aksi="ke-beranda">← Kembali</button><h1>${kertas.menu ? 'Menu siap cetak' : 'Lembar kerja siap cetak'}</h1><p>${kertas.menu ? '' : 'Kunci jawaban ada di halaman terpisah. '}Untuk menyimpan PDF, pilih <b>Simpan sebagai PDF</b> pada jendela cetak.</p>${dalamBingkai ? '<p class="catatan">Ini versi pratinjau, jadi tombol cetak mungkin tidak berfungsi. Di alamat web Anda sendiri, tombol ini bekerja seperti biasa.</p>' : ''}${kertas.menu ? '' : `<label class="centang"><input type="checkbox" id="pakai-petunjuk" ${kertas.petunjuk ? 'checked' : ''}> Sertakan petunjuk pada setiap soal</label>`}<div class="baris"><button class="tb-utama" data-aksi="print">Cetak atau simpan PDF</button>${kertas.menu ? '' : '<button class="tb-garis" data-aksi="acak-kertas">Ganti soal</button>'}</div></div>${kertas.html}`;

/* ---------- Laporan ---------- */
function halamanLaporan() {
  const p = profil();
  const kosong = `<div class="isi"><h1>Laporan belajar</h1><p>Laporan akan muncul setelah anak menyelesaikan latihan pertamanya.</p><a class="tb-utama tautan" href="#ai">Mulai latihan</a></div>`;
  if (!p) return kosong;
  const l = M.laporan(p, bank), minggu = M.tambahHari(M.hariIni(), -6), baru = p.riwayat.filter(r => r.hari >= minggu);
  if (!l.dikuasai.length && !l.diulang.length && !l.dilatih.length) return kosong.replace('Laporan belajar', `Laporan belajar ${esc(p.nama)}`);
  const kartu = (x, jenis) => {
    const fokus = Object.entries(x.perLevel).sort((a, b) => b[1] - a[1])[0], lv = infoLevel(fokus ? +fokus[0] : x.level);
    return `<article class="lap"><div class="lap-tangga">${tangga(M.levelTopik(x.topik).map(infoLevel), x.level, x.tuntas, x.target)}</div><div><h3>${esc(x.topik.nama)}</h3><p>${esc(x.topik.mapel)} · Kelas ${x.topik.kelas}</p>
    <p>${jenis === 'diulang' ? `Anak belum menjawab ${x.belum} soal dengan tepat, terutama pada level <b>${esc(lv.nama)}</b>.` : x.tuntas ? 'Anak sudah melewati semua level.' : `Anak sedang berlatih di level <b>${esc(infoLevel(x.level).nama)}</b>.${x.target ? ` Targetnya adalah level <b>${esc(infoLevel(x.target)?.nama)}</b>.` : ''}`}${jenis !== 'diulang' && x.belum ? ` ${x.belum} soal akan muncul lagi.` : ''}</p>
    ${jenis === 'dikuasai' ? '' : `<p><b>Saran untuk Ayah/Bunda:</b> ${esc(lv.saran_pendampingan)}</p>`}${x.topik.saran.length ? `<ul>${x.topik.saran.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    <button class="tb-garis" data-aksi="latih" data-n="${esc(x.topik.id)}">Latih topik ini</button></div></article>`;
  };
  siapkanPdf().catch(() => {}); // disiapkan lebih awal supaya tombolnya cepat
  const bagian = (judul, d, jenis, ket) => (d.length ? `<section><h2>${judul}</h2><p>${ket}</p>${d.map(x => kartu(x, jenis)).join('')}</section>` : '');
  return `<div class="isi laporan"><h1>Laporan belajar ${esc(p.nama)}</h1><p>Dalam 7 hari terakhir, ${esc(p.nama)} berlatih ${baru.length} kali dan mengerjakan ${baru.reduce((n, r) => n + r.dijawab, 0)} soal.</p><div class="baris"><button class="tb-utama" data-aksi="unduh-laporan">Unduh laporan PDF</button>${bisaBagikan() ? '<button class="tb-garis" data-aksi="bagikan-laporan">Bagikan laporan</button>' : ''}</div>
  ${bagian('Perlu diulang', l.diulang, 'diulang', 'Soal dalam topik berikut akan muncul kembali secara berkala agar anak makin memahaminya.')}${bagian('Sedang dilatih', l.dilatih, 'dilatih', 'Anak masih berlatih untuk mencapai target pada topik berikut.')}${bagian('Sudah dikuasai', l.dikuasai, 'dikuasai', 'Ajak anak mengulang topik berikut sesekali agar ia tetap ingat.')}
  <p class="catatan">Laporan ini hanya menggambarkan latihan anak di aplikasi. Untuk mengetahui penilaian belajar anak, Ayah/Bunda dapat berdiskusi dengan gurunya.</p></div>`;
}

/* ---------- Profil anak ---------- */
let ubahId = null;
function halamanAnak() {
  const u = db.profil.find(p => p.id === ubahId);
  return `<div class="isi"><h1>Profil anak</h1><p>Setiap anak memiliki level dan laporannya sendiri. Aplikasi menyimpan datanya hanya di perangkat ini.</p>
  <ul class="anak-daftar">${db.profil.map(p => `<li class="${p.id === db.aktif ? 'dipakai' : ''}"><div><b>${esc(p.nama)}</b><span>Kelas ${p.kelas}${p.id === db.aktif ? ' · sedang dipakai' : ''}</span></div><div class="baris">${p.id === db.aktif ? '' : `<button class="tb-garis" data-aksi="pakai" data-n="${esc(p.id)}">Pakai</button>`}<button class="tb-teks" data-aksi="ubah" data-n="${esc(p.id)}">Ubah</button><button class="tb-teks" data-aksi="hapus" data-n="${esc(p.id)}">Hapus</button></div></li>`).join('')}</ul>
  <form id="form-anak" class="form"><h2>${u ? `Ubah profil ${esc(u.nama)}` : 'Tambah anak'}</h2><label>Nama panggilan<input id="nama-anak" required maxlength="30" autocomplete="off" value="${esc(u?.nama || '')}"></label><label>Kelas<select id="kelas-anak">${[1, 2, 3, 4, 5, 6].map(k => `<option ${k === (u?.kelas ?? pilih.kelas) ? 'selected' : ''}>${k}</option>`).join('')}</select></label><button class="tb-utama">${u ? 'Simpan perubahan' : 'Tambah anak'}</button></form>
  <section class="form"><h2>Unduh laporan belajar</h2><p>Laporan PDF memuat kemajuan setiap topik dan riwayat latihan anak. Ayah/Bunda dapat membaca, mencetak, atau membagikannya kepada guru.</p><button class="tb-utama" data-aksi="unduh-laporan" data-n="semua" ${db.profil.length ? '' : 'disabled'}>Unduh laporan PDF</button></section>
  <details class="rincian"><summary>Pindahkan progres ke perangkat lain</summary><section class="form"><p>File pemindahan hanya dapat dibaca oleh aplikasi ini. Unduh filenya di sini, kirim ke perangkat lain, lalu masukkan melalui halaman yang sama di perangkat tersebut. File itu memuat nama panggilan anak, jadi simpanlah dengan baik.</p><div class="baris"><button class="tb-garis" data-aksi="ekspor" ${db.profil.length ? '' : 'disabled'}>Unduh file pemindahan</button><button class="tb-garis" data-aksi="salin-progres" ${db.profil.length ? '' : 'disabled'}>Salin sebagai teks</button></div>
  <label>Masukkan file pemindahan<input type="file" id="file-progres" accept=".json,application/json"></label><label>Atau tempelkan teks progres<textarea id="teks-progres" rows="3"></textarea></label><button class="tb-garis" data-aksi="impor-teks">Masukkan progres</button></section></details></div>`;
}
// Kode langganan dan hitungan gratis tidak ikut dipindahkan bersama progres anak
const dataEkspor = () => ({ ...db, sesi: null, kodeAI: '', perangkat: undefined, jatahAI: undefined });
/* Laporan PDF dibuat di perangkat ini */
const bisaBagikan = () => { try { return !!navigator.canShare?.({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch { return false; } };
async function filePdf(daftar) {
  const blob = await buatPdf({ daftar: daftar.map(p => ({ profil: p, laporan: M.laporan(p, bank) })), bank, tanggal: M.hariIni(), tgl });
  const nama = daftar.length === 1 ? daftar[0].nama.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') : '';
  return new File([blob], `Laporan-belajar-${nama ? `${nama}-` : ''}${M.hariIni()}.pdf`, { type: 'application/pdf' });
}
async function kirimLaporan(a, bagikan) {
  const tb = document.querySelector(`[data-aksi="${a}"]`), label = tb.textContent; tb.disabled = true; tb.textContent = 'Menyiapkan laporan...';
  try {
    const f = await filePdf(tb.dataset.n === 'semua' ? db.profil : [profil()]);
    if (bagikan) { try { await navigator.share({ files: [f], title: 'Laporan belajar' }); } catch (e) { if (e.name !== 'AbortError') unduh(f); } }
    else { unduh(f); kabar('Laporan PDF sudah siap. Buka file unduhan untuk membacanya.'); }
  } catch (e) { console.error(e); kabar('Laporan belum dapat dibuat. Periksa koneksi internet, lalu coba lagi.'); }
  tb.disabled = false; tb.textContent = label;
}
function unduh(f) {
  const u = URL.createObjectURL(f);
  Object.assign(document.createElement('a'), { href: u, download: f.name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
async function impor(teks) {
  let baru; try { baru = S.rapikanData(JSON.parse(teks)); } catch { baru = null; }
  if (!baru?.profil.length) return kabar('File atau teks ini bukan progres dari KELUNA Belajar.');
  const sama = baru.profil.filter(p => db.profil.some(q => q.id === p.id)).map(p => p.nama);
  if (sama.length && !(await tanya('Ganti progres yang ada?', `Progres ${sama.join(' dan ')} di perangkat ini akan diganti dengan data yang baru.`, 'Ganti progres'))) return;
  db = S.gabung(db, baru); kerja = null; bangunBank(); simpan(); gambar(); kabar(`Progres ${baru.profil.map(p => p.nama).join(', ')} berhasil dimasukkan.`);
}

/* ---------- Cari atau buat soal ---------- */
let aiForm = null;
const CONTOH_CARI = ['EYD dan tanda baca kelas 3', 'Soal cerita perkalian kelas 3', 'Bagian tumbuhan kelas 4', 'Simple present kelas 6'];
function formAwal() { return { cari: '', kelas: pilih.kelas, mapel: pilih.mapel, topik: 'lain', lain: '', level: 2, jumlah: 5, balasan: '', dicari: false, saring: '' }; }
function dataAI() {
  const t = bank.topik[aiForm.topik], l = infoLevel(+aiForm.level), kelas = t ? t.kelas : +aiForm.kelas, nama = t ? t.nama : aiForm.lain.trim();
  if (!nama) throw new Error('Tulis dulu topik yang dicari.');
  return { kelas, fase: faseDari(kelas), mapel: aiForm.mapel, topik: nama, elemen: t?.elemen, level: l.level, nama_level: l.nama, arti_level: l.arti.toLowerCase(), bloom: l.tingkat_bloom, jumlah: +aiForm.jumlah, catatan: (aiForm.cari.trim() || nama).slice(0, 200) };
}
function rapikanFormAI() {
  const f = aiForm, mapel = bank.mapel.filter(m => +f.kelas >= +m.kelas_dari && +f.kelas <= +m.kelas_sampai);
  if (!mapel.some(m => m.nama === f.mapel)) f.mapel = mapel[0].nama;
  const topik = topikKelas(+f.kelas, f.mapel);
  if (f.topik !== 'lain' && !topik.some(t => t.id === f.topik)) f.topik = 'lain';
  const level = bank.level.filter(l => l.kelas_minimal <= +f.kelas);
  if (!level.some(l => l.level === +f.level)) f.level = level[0].level;
  const sisa = jatahKini().sisa;
  if (bank.aturan.alamatAI && sisa > 0 && jatahPerlu(f.jumlah) > sisa) f.jumlah = sisa * 10;
  return { mapel, topik, level };
}
// Dijalankan saat tombol Cari ditekan
function cariSoal() {
  const f = aiForm, t = tafsir(f.cari, bank);
  if (!f.cari.trim()) return kabar('Tulis dulu topik yang dicari.');
  Object.assign(f, { dicari: true, topik: 'lain', lain: t.topik || f.cari.trim().slice(0, 80) });
  for (const k of ['kelas', 'mapel', 'level', 'jumlah']) if (t[k]) f[k] = t[k];
  const ada = cocokkan(f.cari, bank, +f.kelas);
  if (!t.mapel && ada[0]) f.mapel = ada[0].mapel;
  ai = { hasil: null, pesan: '', sibuk: false }; gambar();
  $('#ai-hasil-cari')?.scrollIntoView({ block: 'nearest' });
}
// Kartu topik bergambar, dengan kemajuan anak di topik itu. Satu ketukan langsung mulai berlatih.
function kartuTopik(t) {
  const m = bank.mapel.find(x => x.nama === t.mapel), p = profil(), level = M.levelTopik(t), sudah = p && M.posisi(p, t) !== null, lewat = sudah ? level.filter(l => l <= M.posisi(p, t)).length : 0;
  return `<button class="topik" data-aksi="latih" data-n="${esc(t.id)}" style="--c:${m.ceria}"><span class="topik-gambar">${gambarTopik(t.ikon, gambarMapel(m))}<i>Kelas ${t.kelas}</i></span><span class="topik-isi"><small>${esc(t.mapel)}</small><b>${esc(t.nama)}</b><span class="topik-maju" role="img" aria-label="${lewat} dari ${level.length} level sudah dilewati">${level.map((_, i) => `<i class="${i < lewat ? 'ya' : ''}"></i>`).join('')}</span><span class="topik-kaki"><small>${Object.values(t.perLevel).flat().length} soal</small><em>${sudah ? 'Lanjutkan' : 'Mulai'}</em></span></span></button>`;
}
const daftarCocok = () => {
  const ada = aiForm.cari.trim().length > 2 ? cocokkan(aiForm.cari, bank, +aiForm.kelas) : [];
  if (!ada.length) return aiForm.dicari ? '<p>Topik ini belum tersedia di bank soal. Ayah/Bunda dapat membuat soalnya dengan bantuan AI di bawah ini.</p>' : '';
  return `<h2>Topik yang tersedia</h2><div class="rak">${ada.map(kartuTopik).join('')}</div>`;
};
// Jelajah: mata pelajaran dan topik untuk satu kelas
function jelajah() {
  const f = aiForm, k = +f.kelas, semua = Object.values(bank.topik).filter(t => t.kelas === k), mapel = bank.mapel.filter(m => semua.some(t => t.mapel === m.nama));
  if (!mapel.some(m => m.nama === f.saring)) f.saring = '';
  const tampil = mapel.flatMap(m => semua.filter(t => t.mapel === m.nama)).filter(t => !f.saring || t.mapel === f.saring), p = profil(), minggu = M.tambahHari(M.hariIni(), -6), baru = (p?.riwayat || []).filter(x => x.hari >= minggu);
  return `${baru.length ? `<div class="angka"><p><b>${baru.length}</b>latihan minggu ini</p><p><b>${baru.reduce((n, x) => n + x.dijawab, 0)}</b>soal dikerjakan</p><p><b>${M.laporan(p, bank).dikuasai.length}</b>topik dikuasai</p></div>` : ''}
  ${p ? pengingat() : ''}
  <div class="judul-baris"><h2>Jelajahi kelas ${k}</h2><div class="pil" role="group" aria-label="Pilih kelas">${[1, 2, 3, 4, 5, 6].map(n => `<button data-aksi="jelajah-kelas" data-n="${n}" aria-pressed="${n === k}" aria-label="Kelas ${n}">${n}</button>`).join('')}</div></div>
  <div class="ubin" role="group" aria-label="Mata pelajaran">${mapel.map(m => `<button data-aksi="jelajah-mapel" data-n="${esc(m.nama)}" aria-pressed="${m.nama === f.saring}" style="--c:${m.ceria}">${gambarMapel(m)}<b>${esc(m.nama)}</b></button>`).join('')}</div>
  <div class="judul-baris"><h2>${f.saring ? `Topik ${esc(f.saring)}` : 'Pilih topik latihan'}</h2>${f.saring ? '<button class="tb-teks" data-aksi="jelajah-mapel" data-n="">Tampilkan semua</button>' : ''}</div>
  <div class="rak">${tampil.map(kartuTopik).join('')}</div>
  <ul class="atur"><li><a href="#beranda">Cetak lembar kerja atau atur latihan sendiri</a></li><li><a href="#${p?.rencana ? 'menu' : 'target'}">${p?.rencana ? 'Buka menu belajar minggu ini' : 'Buat rencana belajar mingguan'}</a></li></ul>
  <section class="ajakan"><svg viewBox="0 0 90 100" aria-hidden="true"><circle cx="45" cy="54" r="45" fill="#FFF9EB"/>${tunas(45, 94, 1.05)}</svg><div><h2>Belum menemukan topiknya?</h2><p>Tulis topik yang ingin dipelajari. Tunas akan membantu menyiapkan soalnya dengan AI.</p></div><button data-aksi="ke-cari">Tulis topik</button></section>`;
}
function halamanAI() {
  aiForm ??= formAwal();
  siapkanPola().catch(() => {});
  const f = aiForm, { mapel, topik, level } = rapikanFormAI(), server = bank.aturan.alamatAI;
  const pil = (id, d, v) => `<select id="${id}" data-ai="${id.slice(3)}">${d.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  const rincian = `<div class="form dua"><label>Kelas${pil('ai-kelas', [1, 2, 3, 4, 5, 6].map(k => [k, k]), f.kelas)}</label><label>Mata pelajaran${pil('ai-mapel', mapel.map(m => [m.nama, m.nama]), f.mapel)}</label><label>Topik${pil('ai-topik', [['lain', 'Sesuai yang diketik'], ...topik.map(t => [t.id, `${t.nama} (kelas ${t.kelas})`])], f.topik)}</label>${f.topik === 'lain' ? `<label>Nama topik<input id="ai-lain" data-ai="lain" maxlength="80" value="${esc(f.lain)}"></label>` : ''}<label>Level${pil('ai-level', level.map(l => [l.level, `${l.nama}: ${l.arti.toLowerCase()}`]), f.level)}</label></div>`;
  const j = jatahKini(), habis = j.sisa <= 0, bisa = JUMLAH_SOAL.filter(k => !server || habis || jatahPerlu(k) <= j.sisa);
  const jumlah = `<div class="form"><label>Jumlah soal${pil('ai-jumlah', bisa.map(k => [k, `${k} soal${server ? ` (${jatahPerlu(k)} pertanyaan)` : ''}`]), f.jumlah)}</label>${server && !habis && bisa.length < JUMLAH_SOAL.length ? `<small>Sisa pertanyaan cukup untuk ${j.sisa * 10} soal.</small>` : ''}</div>`;
  const lewatServer = `<p class="jatah">${j.jenis === 'langganan' ? `${esc(bank.aturan.namaPlus)}: sisa <b>${j.sisa} dari ${j.batas}</b> pertanyaan bulan ini.` : habis ? `<b>${j.batas} pertanyaan gratis sudah terpakai.</b> Bank soal tetap dapat dipakai secara gratis.` : `Pertanyaan gratis: sisa <b>${j.sisa} dari ${j.batas}</b>.`}</p>
  ${habis ? `<a class="tb-utama tautan" href="#langganan">${j.jenis === 'langganan' ? 'Lihat langganan' : `Lanjut dengan ${esc(bank.aturan.namaPlus)}`}</a>` : `<form id="form-ai"><button class="tb-utama" ${ai.sibuk ? 'disabled' : ''}>${ai.sibuk ? 'Sedang membuat soal...' : `Buat ${esc(f.jumlah)} soal dengan AI`}</button></form>`}`;
  const lewatAplikasi = `<ol class="urutan"><li>Buka salah satu aplikasi AI berikut. Kami sudah menyiapkan permintaannya.<div class="baris">${APLIKASI_AI.map(([n], i) => `<button class="tb-utama" data-aksi="ai-buka" data-n="${i}">Buka ${n}</button>`).join('')}</div><small>Jika kotaknya masih kosong, tempelkan permintaan yang sudah tersalin.</small></li><li>Salin jawaban AI, lalu tempelkan di sini.<textarea id="ai-balasan" data-ai="balasan" rows="4" aria-label="Jawaban AI" placeholder="Tempelkan jawaban AI di sini">${esc(f.balasan)}</textarea><div><button class="tb-utama" data-aksi="ai-baca">Periksa soal</button></div></li></ol>`;
  return `<section class="pita sampul"><div class="isi"><div class="sampul-teks"><h1>${profil() && profil().nama !== 'Anakku' ? `Halo ${esc(profil().nama)}, mau` : 'Mau'} belajar apa hari ini?</h1></div>${kebun()}
  <form id="form-cari" class="cari" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M15.500 15.500L21 21" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg><input id="ai-cari" type="search" data-ai="cari" enterkeyhint="search" maxlength="200" autocomplete="off" aria-label="Topik yang dicari" aria-describedby="ket-cari" placeholder="Misalnya: tanda baca" value="${esc(f.cari)}"><button>Cari</button></form>
  <div class="contoh-cari" role="group" aria-label="Contoh pencarian">${CONTOH_CARI.map(c => `<button data-aksi="contoh-cari" data-n="${esc(c)}">${esc(c)}</button>`).join('')}</div><p id="ket-cari" class="ket-cari">Kelas dan jumlah soal boleh ditulis sekaligus. Mohon tidak menuliskan nama anak.</p></div></section>
  <div class="isi">
  <div id="ai-hasil-cari" aria-live="polite">${daftarCocok()}</div>
  ${f.dicari ? '' : `<div id="jelajah">${jelajah()}</div>`}
  ${f.dicari ? `<section class="kartu-ai"><h2>Buat soal baru dengan AI</h2><p><b>${esc(f.topik === 'lain' ? f.lain : bank.topik[f.topik].nama)}</b><br>${esc(f.mapel)} · Kelas ${esc(f.kelas)} · Level ${esc(infoLevel(+f.level).nama)} · ${esc(f.jumlah)} soal</p><details class="rincian" ${f.rinci ? 'open' : ''}><summary>Ubah rincian</summary>${rincian}</details>${jumlah}
  ${server ? `${lewatServer}${bank.aturan.aiSendiri ? `<details class="rincian"><summary>Pakai aplikasi AI sendiri</summary>${lewatAplikasi}</details>` : ''}` : lewatAplikasi}</section><button class="tb-teks" data-aksi="jelajah-lagi">← Jelajahi topik lain</button>` : ''}
  ${ai.pesan ? `<p class="kotak-info" role="status">${esc(ai.pesan)}</p>` : ''}
  ${ai.hasil ? `<section><h2>Periksa soal sebelum menyimpannya</h2><p>AI dapat membuat kesalahan. Hapus centang pada soal yang kunci jawabannya kurang tepat.</p><ul class="tinjau">${ai.hasil.map((h, i) => `<li><label class="centang"><input type="checkbox" data-tinjau="${i}" ${h.masalah.length ? 'disabled' : h.pakai ? 'checked' : ''}> <span><b>${esc(h.soal.pertanyaan)}</b></span></label>${h.soal.cerita ? `<p>${esc(h.soal.cerita)}</p>` : ''}${h.soal.pilihan ? `<p>Pilihan: ${esc(h.soal.pilihan)}</p>` : ''}<p>Jawaban: ${esc(TIPE[h.soal.tipe_soal] ? kunciTampil(h.soal) : h.soal.jawaban)}</p><p>${esc(h.soal.pembahasan)}</p>${h.masalah.length ? `<p class="galat">Soal ini tidak dapat dipakai: ${esc(h.masalah.join(' '))}</p>` : ''}</li>`).join('')}</ul><div class="baris"><button class="tb-utama" data-aksi="ai-simpan" data-n="latih" ${ai.sibuk ? 'disabled' : ''}>Simpan dan kerjakan</button><button class="tb-garis" data-aksi="ai-simpan" ${ai.sibuk ? 'disabled' : ''}>Simpan saja</button></div></section>` : ''}
  ${db.soalAI.length ? `<details class="rincian"><summary>Soal AI tersimpan di perangkat ini (${db.soalAI.length})</summary><ul class="tinjau">${db.soalAI.map(s => `<li><p><b>${esc(s.pertanyaan)}</b><br>${esc(s.topik)} · Level ${esc(s.level)}</p><button class="tb-teks" data-aksi="ai-hapus" data-n="${esc(s.id)}">Hapus soal ini</button></li>`).join('')}</ul></details>` : ''}</div>`;
}
function bacaHasil(teks, d, tambah = false) {
  const baru = bacaBalasanAI(teks, d).map(h => ({ ...h, pakai: !h.masalah.length }));
  ai.hasil = tambah ? [...(ai.hasil || []), ...baru] : baru;
  const rusak = ai.hasil.filter(h => h.masalah.length).length;
  ai.pesan = `${ai.hasil.length} soal siap dibaca${rusak ? `, ${rusak} tidak sesuai aturan` : ''}.`;
}
// Perkiraan sisa jatah untuk tampilan. Hitungan yang berlaku tetap di server.
function jatahKini() {
  const g = bank.aturan.gratisAI, j = db.jatahAI, hari = M.hariIni();
  if (!j) return { jenis: 'gratis', sisa: g, batas: g };
  if (j.jenis === 'gratis') return { ...j, sisa: Math.max(0, Math.min(g, j.sisa + g - j.batas)), batas: g };
  return j.bulan !== hari.slice(0, 7) && j.sampai >= hari ? { ...j, sisa: j.batas } : j; // bulan baru, jatah baru
}
const simpanJatah = j => { db.jatahAI = { jenis: j.jenis, sisa: j.sisa, batas: j.batas, sampai: j.sampai || '', bulan: M.hariIni().slice(0, 7) }; simpan(); };
async function buatLewatServer() {
  if (ai.sibuk) return;
  let ke = null;
  try {
    const d = dataAI();
    ai = { hasil: null, pesan: `Kami sedang menyiapkan soalnya. Proses ini ${d.jumlah > 10 ? 'dapat memerlukan waktu beberapa menit' : 'biasanya memerlukan waktu sekitar satu menit'}.`, sibuk: true }; gambar();
    const j = await mintaServer(bank.aturan.alamatAI, { ...d, kode: db.kodeAI, perangkat: db.perangkat });
    simpanJatah(j); bacaHasil(j.teks, d);
  } catch (e) {
    const j = jatahKini();
    if (['habis_gratis', 'habis_langganan', 'berakhir', 'kode_salah'].includes(e.alasan)) { simpanJatah({ ...j, sisa: 0 }); ke = 'langganan'; plus.pesan = e.message; }
    else if (e.alasan === 'kurang') simpanJatah({ ...j, sisa: e.sisa });
    ai.pesan = e instanceof TypeError || e instanceof SyntaxError ? 'Layanan AI sedang tidak dapat dihubungi. Periksa koneksi internet, lalu coba lagi. Bank soal tetap dapat dipakai.' : e.message;
  }
  ai.sibuk = false;
  if (location.hash !== '#ai') return kabar(ai.pesan);
  if (ke) { ai.pesan = ''; return menuju(ke); }
  gambar();
}

/* ---------- Langganan ---------- */
let plus = { pesan: '', kode: '', sibuk: false };
const rupiah = n => 'Rp' + Number(n).toLocaleString('id-ID');
function tombolBayar(paket, harga, tautan, kelas) {
  const a = bank.aturan, teks = `Halo KELUNA, saya ingin berlangganan ${a.namaPlus} ${paket} (${rupiah(harga)}).`;
  const surat = `mailto:${a.email}?subject=${encodeURIComponent(`Langganan ${a.namaPlus} ${paket}`)}&body=${encodeURIComponent(teks)}`;
  const ke = tautan || (a.wa ? `https://wa.me/${a.wa}?text=${encodeURIComponent(teks)}` : a.email ? surat : 'https://www.instagram.com/keluna.flc/');
  return `<a class="${kelas} tautan" href="${esc(ke)}" ${ke.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener"'}>Pilih ${paket}</a>`;
}
function halamanLangganan() {
  const a = bank.aturan, j = jatahKini(), aktif = db.kodeAI && j.jenis === 'langganan' && j.sampai >= M.hariIni(), hemat = Math.round(100 - (100 * a.hargaTahun) / (12 * a.hargaBulan));
  const cara = a.bayarBulan || a.bayarTahun ? 'Lakukan pembayaran melalui tautan yang tersedia.' : a.wa ? 'Kirim pesan melalui WhatsApp, lalu lakukan pembayaran sesuai dengan petunjuk KELUNA.' : a.email ? `Kirim email ke <b>${esc(a.email)}</b> dan sebutkan paket pilihan Ayah/Bunda. Setelah itu, lakukan pembayaran sesuai dengan petunjuk KELUNA.` : 'Kirim pesan ke Instagram @keluna.flc, lalu lakukan pembayaran sesuai dengan petunjuk KELUNA.';
  if (!a.alamatAI) return `<section class="pita"><div class="isi"><h1>${esc(a.namaPlus)} segera hadir</h1><p>Kami sedang menyiapkan fitur pembuat soal dengan AI. Ayah/Bunda belum perlu membayar apa pun.</p></div></section><div class="isi"><p>Saat ini, Ayah/Bunda dapat memakai bank soal, target, menu belajar, laporan, dan lembar cetak secara gratis.</p><a class="tb-utama tautan" href="#ai">Mulai latihan</a></div>`;
  return `<section class="pita"><div class="isi"><h1>${aktif ? `${esc(a.namaPlus)} Ayah/Bunda` : `Buat soal yang sesuai dengan kebutuhan anak bersama ${esc(a.namaPlus)}`}</h1><p>${aktif ? `Sisa <b>${j.sisa} dari ${j.batas}</b> pertanyaan bulan ini. Berlaku sampai <b>${esc(tgl(j.sampai))}</b>.` : `${a.jatahPlus} pertanyaan AI setiap bulan. Satu pertanyaan menghasilkan hingga 10 soal, dan semua anak di perangkat ini dapat memakainya.`}</p></div></section>
  <div class="isi">${plus.pesan ? `<p class="kotak-info" role="status">${esc(plus.pesan)}</p>` : ''}
  <div class="paket"><section><h2>1 bulan</h2><p class="harga">${rupiah(a.hargaBulan)}</p><p>${a.jatahPlus} pertanyaan untuk membuat hingga ${a.jatahPlus * 10} soal baru.</p>${tombolBayar('1 bulan', a.hargaBulan, a.bayarBulan, 'tb-garis')}</section>
  <section class="unggul"><h2>1 tahun</h2><p class="harga">${rupiah(a.hargaTahun)}</p><p>${a.jatahPlus} pertanyaan setiap bulan selama 12 bulan. Setara ${rupiah(Math.round(a.hargaTahun / 12 / 100) * 100)} per bulan${hemat > 0 ? `, hemat ${hemat}%` : ''}.</p>${tombolBayar('1 tahun', a.hargaTahun, a.bayarTahun, 'tb-utama')}</section></div>
  <section><h2>Cara berlangganan</h2><ol><li>Pilih paket di atas.</li><li>${cara}</li><li>Masukkan kode dari KELUNA pada kolom di bawah ini.</li></ol>
  ${!a.wa && !a.bayarBulan && a.email ? '<button class="tb-teks" data-aksi="salin-email">Salin alamat email</button>' : ''}
  <form id="form-kode" class="form"><label>Kode langganan<input id="kode-langganan" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="KLN-XXXX-XXXX" value="${esc(plus.kode)}" required></label><button class="tb-utama" ${plus.sibuk ? 'disabled' : ''}>${plus.sibuk ? 'Memeriksa...' : aktif ? 'Ganti kode' : 'Aktifkan'}</button></form></section>
  <section><h2>Fitur yang tetap gratis</h2><p>Bank soal, target, asesmen awal, menu belajar, laporan, dan lembar cetak tetap gratis. Anak dapat berlatih tanpa berlangganan.</p><h2>Hal yang perlu diketahui</h2><ul><li>Langganan tidak diperpanjang secara otomatis. Tidak ada tagihan setelah masa berlakunya berakhir.</li><li>Sisa pertanyaan tidak dapat dipindahkan ke bulan berikutnya.</li><li>Ayah/Bunda dapat meminta 20 atau 30 soal sekaligus. Permintaan itu dihitung sebagai 2 atau 3 pertanyaan.</li><li>Jumlah pertanyaan tidak berkurang jika AI gagal membuat soal.</li><li>AI dapat membuat kesalahan. Periksalah soalnya sebelum anak mengerjakannya.</li></ul></section></div>`;
}
async function aktifkanKode() {
  const kode = $('#kode-langganan').value.trim().toUpperCase();
  if (!kode || plus.sibuk) return;
  plus = { pesan: '', kode, sibuk: true }; gambar();
  try {
    const j = await mintaServer(bank.aturan.alamatAI, { aksi: 'cek', kode });
    db.kodeAI = kode; simpanJatah(j); plus = { pesan: `${bank.aturan.namaPlus} sudah aktif. Terima kasih, Ayah/Bunda!`, kode: '', sibuk: false };
  } catch (e) { plus = { pesan: e.alasan ? e.message : 'Kami belum dapat memeriksa kode ini. Periksa koneksi internet, lalu coba lagi.', kode, sibuk: false }; }
  gambar();
}
async function aksiAI(a, n) {
  try {
    if (a === 'ai-buka') {
      const [nama, alamat] = APLIKASI_AI[+n], teks = buatPermintaan(dataAI());
      const salinan = navigator.clipboard?.writeText(teks).catch(() => {});
      window.open(alamat.endsWith('=') ? alamat + encodeURIComponent(teks) : alamat, '_blank', 'noopener');
      await salinan; return kabar(`${nama} dibuka. Permintaannya juga sudah tersalin.`);
    }
    if (a === 'ai-baca') bacaHasil(aiForm.balasan, dataAI());
    if (a === 'ai-simpan') {
      const baru = ai.hasil.filter(h => h.pakai && !h.masalah.length).map(h => h.soal);
      if (!baru.length) throw new Error('Pilih setidaknya satu soal.');
      db.soalAI.push(...baru); simpan(); bangunBank(); const id = idTopik(baru[0]);
      Object.assign(pilih, { kelas: +baru[0].kelas, mapel: baru[0].mapel, topikId: id });
      ai = { hasil: null, pesan: `${baru.length} soal sudah tersimpan dan akan muncul dalam latihan topik ini.`, sibuk: false }; aiForm.balasan = '';
      if (n === 'latih') return mulai({ mode: 'soalAI', topikId: id, ids: baru.map(s => s.id) });
    }
  } catch (e) { ai.pesan = e.message; }
  gambar();
}

/* ---------- Lainnya ---------- */
const PRINSIP = [['Soal meningkat secara bertahap', 'Anak mulai dengan mengingat dan memahami materi. Setelah itu, ia menerapkannya dan memecahkan masalah.', 'Taksonomi Bloom revisi'], ['Tantangan disertai bantuan', 'Asesmen awal menentukan level yang sesuai. Jika anak kesulitan, ia mendapat dua petunjuk dan satu contoh sebelum melihat pembahasan.', 'Zona perkembangan proksimal, Vygotsky'], ['Soal dekat dengan keseharian anak', 'Soal memakai gambar, benda, dan cerita yang mudah dikenali anak.', 'Tahap operasional konkret, Piaget'], ['Anak naik level setelah menguasai materi', 'batas', 'Mastery learning'], ['Anak berfokus pada satu soal', 'Setiap layar menampilkan satu soal dengan kalimat pendek dan tampilan yang sederhana.', 'Teori beban kognitif'], ['Materi diulang secara berkala', 'ulang', 'Spaced repetition'], ['Aplikasi menghargai usaha anak', 'Aplikasi memuji usaha dan cara berpikir anak. Nilai dan peringkat tidak ditampilkan.', 'Growth mindset']];
function lainnya() {
  const a = bank.aturan, ganti = { batas: `Anak naik level setelah menjawab ${a.batasNaik}% soal dengan tepat dalam satu set. Jika belum, ia berlatih lagi dengan soal penguatan.`, ulang: `Soal yang belum tepat muncul kembali pada sesi berikutnya, kemudian setelah ${a.jarakUlang.slice(1).join(' dan ')} hari.` };
  return `<div class="isi"><h1>Lainnya</h1><div class="daftar tiga"><a class="kartu" href="#home"><b>Tentang KELUNA Belajar</b><span>Pelajari cara kerja aplikasi dan baca pertanyaan yang sering diajukan.</span></a><a class="kartu" href="#beranda"><b>Cetak atau atur latihan sendiri</b><span>Pilih topik, cara berlatih, dan jumlah soal.</span></a>${a.alamatAI ? `<a class="kartu" href="#langganan"><b>${esc(a.namaPlus)}</b><span>Lihat paket dan sisa pertanyaan AI, atau masukkan kode langganan.</span></a>` : ''}<a class="kartu" href="periksa.html"><b>Periksa bank soal</b><span>Halaman ini membantu pengelola memeriksa soal dari spreadsheet.</span></a>${pasang ? '<button class="kartu" data-aksi="pasang"><b>Pasang di layar utama</b><span>Aplikasi dapat dibuka dari layar utama, bahkan tanpa internet.</span></button>' : '<div class="kartu"><b>Pasang di layar utama</b><span>Buka menu browser, lalu pilih "Tambahkan ke layar utama". Di iPhone, ketuk tombol Bagikan dulu.</span></div>'}</div>
  <section><h2>Bagaimana kami merancang latihannya?</h2><dl class="prinsip">${PRINSIP.map(([j, i, s]) => `<div><dt>${j}</dt><dd>${esc(ganti[i] || i)}<small>${s}</small></dd></div>`).join('')}</dl></section>
  <section><h2>Privasi anak</h2><p>Aplikasi menyimpan nama panggilan dan progres anak hanya di perangkat ini. Kami tidak meminta Ayah/Bunda membuat akun, dan aplikasi tidak mengirim progres anak ke mana pun. Progres akan hilang jika data browser dihapus. Ayah/Bunda dapat mengunduh file pemindahan di halaman Anak sebagai cadangan.</p><p>Saat Ayah/Bunda membuat soal dengan AI, aplikasi mengirim teks pencarian, pilihan kelas dan topik, kode langganan, serta kode acak perangkat untuk menghitung jumlah pertanyaan. Aplikasi tidak mengirim profil dan progres anak.</p></section>
  <section><h2>Isi dan kurikulum</h2><p>${esc(a.dasar)}</p><p>Ayah/Bunda dapat membaca kutipan Capaian Pembelajaran (CP) di halaman Target. Tanda [cek CP resmi] menunjukkan bagian yang belum dicocokkan dengan dokumen resmi. KELUNA Belajar mendampingi anak belajar di rumah dan tidak menggantikan guru atau penilaian sekolah.</p><p>KELUNA Belajar dibuat oleh KELUNA Family Learning Center (@keluna.flc).</p></section></div>`;
}
async function salin(teks, pesan, cadangan) {
  try { await navigator.clipboard.writeText(teks); kabar(pesan); } catch { const e = cadangan && $(cadangan); if (e) { e.focus(); e.select(); } kabar('Teks tidak dapat disalin secara otomatis. Pilih teksnya, lalu salin secara manual.'); }
}

/* ---------- Pengatur halaman ---------- */
let cobaHome = '';
const home = () => halamanHome({ bank, coba: cobaHome, adaProfil: !!profil() });
// Pengunjung baru melihat Home. Yang sudah punya profil langsung ke dashboard.
const halamanAwal = () => (profil() ? 'ai' : 'home');
const HALAMAN = { home, target: halamanTarget, asesmen: halamanAsesmen, jarak: halamanJarak, menu: halamanMenu, beranda, latihan, lembar: cetak, laporan: halamanLaporan, anak: halamanAnak, ai: halamanAI, langganan: halamanLangganan, lainnya };
let halamanLalu = null;
function gambar() {
  if (!bank) return; // soal masih dimuat
  let h = location.hash.slice(1);
  if (!HALAMAN[h]) h = halamanAwal();
  let isi = HALAMAN[h]();
  if (!isi) { h = 'ai'; isi = halamanAI(); history.replaceState(null, '', '#ai'); }
  layar.innerHTML = isi;
  document.body.dataset.halaman = h;
  document.querySelectorAll('nav a').forEach(a => (a.getAttribute('href') === '#' + ({ beranda: 'ai', langganan: 'lainnya', lembar: kertas?.menu ? 'menu' : 'ai', target: 'menu', asesmen: 'menu', jarak: 'menu' }[h] || h) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $('#chip-anak').textContent = profil()?.nama || '+ Anak';
  if (h !== halamanLalu) { scrollTo(0, 0); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  halamanLalu = h;
}
function bangunBank() {
  bank = susunBank(mentah, db.soalAI);
  if (db.sesi && ![...db.sesi.set, ...db.sesi.ingat, ...db.sesi.hasil.map(h => h.id)].every(id => bank.soal[id])) { db.sesi = null; kerja = null; }
  if (db.sesi?.selesai && !kerja) db.sesi = null;
}
const terapkanHuruf = () => { document.documentElement.style.fontSize = db.huruf + '%'; };

const AKSI = {
  kelas: n => { pilih.kelas = +n; }, mapel: n => { pilih.mapel = n; pilih.topikId = null; }, topik: n => { pilih.topikId = n; }, mode: n => { pilih.mode = n; }, jumlah: n => { pilih.jumlah = +n; },
};
async function aksi(a, n, m) {
  if (AKSI[a]) { AKSI[a](n); gambar(); document.querySelector(`[data-aksi="${a}"][data-n="${CSS.escape(n)}"]`)?.focus({ preventScroll: true }); return; }
  switch (a) {
    case 'mulai': return mulai({ mode: pilih.mode, topikId: pilih.topikId, jumlah: pilih.jumlah });
    case 'ingat': return mulai({ mode: 'ingat', jumlah: 10 });
    case 'latih-lagi': pilih.mode = 'bertahap'; return mulai({ mode: 'bertahap', topikId: db.sesi.topikId, jumlah: pilih.jumlah });
    case 'latih': { const t = bank.topik[n]; Object.assign(pilih, { kelas: t.kelas, mapel: t.mapel, topikId: n, mode: 'bertahap' }); return mulai({ mode: 'bertahap', topikId: n, jumlah: pilih.jumlah }); }
    case 'lanjutkan': siapkan(); return menuju('latihan');
    case 'simpan-target': ubahRencana(() => {}); return menuju('asesmen');
    case 'tambah-waktu': return ubahRencana(r => { r.minggu = +n; });
    case 'turunkan': return ubahRencana(r => { r.target[n] = M.levelTopik(bank.topik[n]).filter(l => l < r.target[n]).pop() ?? 0; });
    case 'periode-baru': return ubahRencana(r => { r.mulai = M.hariIni(); r.menu = []; });
    case 'asesmen': return mulai({ mode: 'tes', topikId: n, dariRencana: true });
    case 'mulai-menu': return mulai({ mode: m, topikId: n, jumlah: bank.aturan.soalMenu, dariRencana: true });
    case 'cetak-menu': { const p = profil(); kertas = { menu: true, html: lembarMenu({ nama: p.nama === 'Anakku' ? '' : p.nama, bank, item: menuKini().filter(x => !x.selesai).map(menuItem).map(x => ({ ...x, hari: hariBesar(x.hari) })) }) }; return menuju('lembar'); }
    case 'cetak': buatKertas(); return menuju('lembar');
    case 'acak-kertas': buatKertas(); return gambar();
    case 'print': return window.print();
    case 'ke-beranda': return menuju(kertas?.menu && location.hash === '#lembar' ? 'menu' : 'beranda');
    case 'keluar': if (await tanya('Mau berhenti dulu?', 'Jawabanmu tetap tersimpan. Kamu dapat melanjutkannya nanti.', 'Berhenti dulu')) menuju(db.sesi.dariRencana ? 'menu' : 'ai'); return;
    case 'selesai': db.sesi = null; kerja = null; simpan(); return menuju(n || 'ai');
    case 'opsi': kerja.jawab = kerja.chip[+n]; gambar(); return document.querySelector(`[data-aksi=opsi][data-n="${n}"]`)?.focus({ preventScroll: true });
    case 'isi': kerja.jawab[kerja.jawab.findIndex(x => !x)] = kerja.chip[+n]; return gambar();
    case 'lepas': kerja.jawab[+n] = null; return gambar();
    case 'bantu': kerja.bantuan++; kerja.pesan = ''; gambar(); return $('.bantuan')?.scrollIntoView({ block: 'nearest' });
    case 'buka': kerja.coba++; return selesaikan(false, true);
    case 'belum-tahu': kerja.coba++; return selesaikan(false, true);
    case 'periksa': return periksaJawaban();
    case 'lanjut': return lanjut();
    case 'bacakan': return bacakan();
    case 'huruf': db.huruf = { 100: 115, 115: 130, 130: 100 }[db.huruf]; terapkanHuruf(); simpan(); return kabar({ 100: 'Ukuran huruf biasa', 115: 'Ukuran huruf besar', 130: 'Ukuran huruf sangat besar' }[db.huruf]);
    case 'pakai': db.aktif = n; db.sesi = null; kerja = null; pilih.kelas = profil().kelas; simpan(); return gambar();
    case 'ubah': ubahId = n; gambar(); return $('#nama-anak').focus();
    case 'hapus': { const p = db.profil.find(x => x.id === n); if (!(await tanya(`Hapus profil ${p.nama}?`, 'Semua progres anak di perangkat ini akan terhapus dan tidak dapat dikembalikan.', 'Hapus profil'))) return; db.profil = db.profil.filter(x => x.id !== n); if (db.sesi?.profilId === n) { db.sesi = null; kerja = null; } if (db.aktif === n) db.aktif = db.profil[0]?.id ?? null; if (ubahId === n) ubahId = null; simpan(); return gambar(); }
    case 'ekspor': { const u = URL.createObjectURL(new Blob([JSON.stringify(dataEkspor())], { type: 'application/json' })), l = Object.assign(document.createElement('a'), { href: u, download: `progres-belajar-${M.hariIni()}.json` }); l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); return dalamBingkai ? kabar('Jika file tidak terunduh, pakai "Salin sebagai teks".') : undefined; }
    case 'unduh-laporan': return kirimLaporan(a, false);
    case 'bagikan-laporan': return kirimLaporan(a, true);
    case 'salin-progres': $('#teks-progres').value = JSON.stringify(dataEkspor()); return salin($('#teks-progres').value, 'Progres sudah disalin.', '#teks-progres');
    case 'impor-teks': return impor($('#teks-progres').value);
    case 'ai-hapus': db.soalAI = db.soalAI.filter(s => s.id !== n); simpan(); bangunBank(); return gambar();
    case 'pasang': pasang.prompt(); await pasang.userChoice; pasang = null; return gambar();
    case 'salin-email': return salin(bank.aturan.email, 'Alamat email sudah disalin.');
    case 'jelajah-kelas': aiForm.kelas = +n; gambar(); return document.querySelector(`[data-aksi=jelajah-kelas][data-n="${n}"]`)?.focus({ preventScroll: true });
    case 'jelajah-mapel': aiForm.saring = aiForm.saring === n ? '' : n; gambar(); return document.querySelector(`[data-aksi=jelajah-mapel][data-n="${CSS.escape(n)}"]`)?.focus({ preventScroll: true });
    case 'coba-home': cobaHome = n; gambar(); return document.querySelector(`[data-aksi=coba-home][data-n="${CSS.escape(n)}"]`)?.focus({ preventScroll: true });
    case 'home-mapel': aiForm ??= formAwal(); aiForm.saring = n; if (n === 'IPAS' && aiForm.kelas < 3) aiForm.kelas = 3; return menuju('ai');
    case 'ke-cari': scrollTo(0, 0); return $('#ai-cari').focus();
    case 'jelajah-lagi': Object.assign(aiForm, { dicari: false, cari: '' }); ai = { hasil: null, pesan: '', sibuk: ai.sibuk }; gambar(); return scrollTo(0, 0);
    case 'contoh-cari': aiForm.cari = n; return cariSoal();
    case 'pilih-topik': { const t = bank.topik[n]; Object.assign(pilih, { kelas: t.kelas, mapel: t.mapel, topikId: n, mode: 'bertahap' }); return menuju('beranda'); }
    default: if (a.startsWith('ai-')) return aksiAI(a, n);
  }
}
document.addEventListener('click', e => { const t = e.target.closest('[data-aksi]'); if (t && !t.disabled) aksi(t.dataset.aksi, t.dataset.n, t.dataset.m); });
document.addEventListener('input', e => {
  if (e.target.id === 'jawaban') { kerja.jawab = e.target.value; $('[data-aksi=periksa]').disabled = !siapDiperiksa(); }
  if (e.target.dataset.ai) aiForm[e.target.dataset.ai] = e.target.value;
  if (e.target.id === 'ai-cari') { $('#ai-hasil-cari').innerHTML = daftarCocok(); if ($('#jelajah')) $('#jelajah').hidden = aiForm.cari.trim().length > 2 && !!$('#ai-hasil-cari').innerHTML; }
  if (e.target.id === 'ai-balasan' && /\]\s*(```)?\s*$/.test(e.target.value)) aksi('ai-baca');
});
document.addEventListener('change', async e => {
  if (e.target.matches('select[data-ai]')) { aiForm.rinci = true; const id = e.target.id; gambar(); $('#' + id)?.focus(); }
  if (e.target.dataset.target || e.target.dataset.rencana) {
    const { id, value } = e.target, { target, rencana } = e.target.dataset, y = scrollY;
    if (rencana === 'kelas') { pilih.kelas = +value; gambar(); } else ubahRencana(r => { if (target) r.target[target] = +value; else r[rencana] = +value; });
    scrollTo(0, y); return $('#' + id)?.focus({ preventScroll: true });
  }
  if (e.target.dataset.tinjau) ai.hasil[+e.target.dataset.tinjau].pakai = e.target.checked;
  if (e.target.id === 'pakai-petunjuk') { kertas.petunjuk = e.target.checked; kertas.html = lembar({ ...kertas, bank, topik: bank.topik[kertas.topikId] }); gambar(); }
  if (e.target.id === 'file-progres' && e.target.files[0]) impor(await e.target.files[0].text());
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'jawaban' && siapDiperiksa()) { e.preventDefault(); aksi('periksa'); } });
document.addEventListener('submit', e => {
  if (e.target.method === 'dialog') return; // tombol di kotak konfirmasi
  e.preventDefault();
  if (e.target.id === 'form-cari') return cariSoal();
  if (e.target.id === 'form-ai') return buatLewatServer();
  if (e.target.id === 'form-kode') return aktifkanKode();
  if (e.target.id !== 'form-anak') return;
  const nama = $('#nama-anak').value.trim(), kelas = +$('#kelas-anak').value, u = db.profil.find(p => p.id === ubahId);
  if (!nama) return;
  if (u) { if (faseDari(u.kelas) !== faseDari(kelas)) u.rencana = null; Object.assign(u, { nama, kelas }); } else { const p = M.profilBaru(nama, kelas); db.profil.push(p); db.aktif = p.id; db.sesi = null; kerja = null; }
  pilih.kelas = profil().kelas; ubahId = null; simpan(); gambar(); kabar(`Profil ${nama} tersimpan.`);
});
addEventListener('hashchange', gambar);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pasang = e; if (location.hash === '#lainnya') gambar(); });

try {
  const m = await muatMentah();
  mentah = m.mentah; bangunBank(); terapkanHuruf();
  pilih.jumlah = bank.aturan.jumlahBawaan; if (profil()) pilih.kelas = profil().kelas;
  $('#nama-app b').textContent = bank.aturan.nama.replace(/^KELUNA\s+/i, ''); document.title = bank.aturan.nama;
  $('#versi').textContent = `Versi isi ${bank.aturan.versi}, diperbarui ${tgl(bank.aturan.tanggal)}.`;
  gambar();
  segarkan(m.sumber).then(b => b && kabar('Kami sudah mengunduh soal terbaru. Soal tersebut akan tampil saat aplikasi dibuka kembali.'));
} catch (e) {
  console.error(e);
  layar.innerHTML = '<div class="isi"><h1>Aplikasi belum dapat dibuka</h1><p>Periksa koneksi internet, lalu muat ulang halaman ini. Aplikasi memerlukan internet saat dibuka untuk pertama kali.</p><p><button class="tb-utama" onclick="location.reload()">Muat ulang</button></p></div>';
}
if ('serviceWorker' in navigator && !dalamBingkai) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Mode tanpa internet belum aktif:', e.message));
