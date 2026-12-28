// Halaman Home: menjelaskan KELUNA Belajar kepada pengunjung baru. Teksnya ada di data/home.csv.
import { esc, kebun, tunas, gambarMapel } from './gambar.js';

// Contoh soal yang bisa langsung dicoba di Home
const CONTOH = { tanya: 'Gambar ini menunjukkan ...', pilihan: ['3 + 4', '3 × 4', '4 × 4'], jawaban: '3 × 4', petunjuk: 'Hitung banyaknya baris, lalu hitung banyaknya stroberi pada setiap baris.', bahas: 'Ada 3 baris, dan setiap baris berisi 4 stroberi. Jadi, 3 × 4 = 12.' };

export function halamanHome({ bank, coba, adaProfil }) {
  const h = b => bank.home.filter(x => x.bagian === b), a = bank.aturan, hero = h('hero')[0] || { judul: a.nama, isi: '' }, tentang = h('tentang')[0];
  // Angka dibulatkan ke bawah dan mengikuti isi bank soal. Soal AI milik perangkat ini tidak dihitung.
  const asli = Object.values(bank.soal).filter(s => !s.id.startsWith('AI-')), bulat = (n, k) => (n < k ? n : `${(Math.floor(n / k) * k).toLocaleString('id-ID')}+`);
  const nSoal = bulat(asli.length, 100), nBantuan = bulat(asli.reduce((n, s) => n + !!s.petunjuk_1 + !!s.petunjuk_2 + !!s.pembahasan, 0), 100), benar = coba === CONTOH.jawaban;
  const daftar = b => h(b).map(x => `<li><b>${esc(x.judul)}</b><span>${esc(x.isi)}</span></li>`).join('');
  return `<section class="pita sampul home-sampul"><div class="isi"><div class="sampul-teks"><h1>${esc(hero.judul)}</h1><p>${esc(hero.isi)}</p></div>
  <div class="home-tombol"><a class="tb-besar" href="#ai">${adaProfil ? 'Lanjut belajar' : 'Mulai belajar'}</a><a class="tb-kedua" href="#target">Buat rencana belajar</a></div>${kebun()}</div></section>
  <div class="isi home">
  <ul class="home-angka"><li><b>${nSoal}</b>soal latihan</li><li><b>${nBantuan}</b>petunjuk dan pembahasan</li><li><b>Kelas 1–6</b>dalam satu aplikasi</li></ul>
  <p class="home-janji">Bank soalnya gratis, tanpa mendaftar, dan tetap dapat dipakai tanpa internet setelah aplikasi dibuka satu kali.</p>
  <section class="home-coba"><div><h2>Coba satu soal</h2><p>Anak akan melihat soal seperti ini. Jika jawabannya belum tepat, ia akan mendapat petunjuk dan dapat mencoba lagi.</p></div>
  <div class="home-hp"><div class="home-buah" aria-label="3 baris berisi 4 stroberi" role="img">${'<div>🍓🍓🍓🍓</div>'.repeat(3)}</div><p class="tanya">${CONTOH.tanya}</p><div class="opsi" role="group" aria-label="Pilihan jawaban">${CONTOH.pilihan.map(o => `<button data-aksi="coba-home" data-n="${o}" class="${coba && benar && o === CONTOH.jawaban ? 'o-tepat' : ''}" aria-pressed="${coba === o}">${o}</button>`).join('')}</div>
  <div aria-live="polite">${coba ? `<div class="hasil ${benar ? 'tepat' : 'belum'}"><p><b>${benar ? 'Tepat! Kamu membaca gambarnya dengan teliti.' : 'Hampir tepat! Coba baca petunjuk ini.'}</b></p><p>${benar ? CONTOH.bahas : CONTOH.petunjuk}</p></div>` : ''}</div></div></section>
  <section><h2>Bagaimana cara memakainya?</h2><ol class="home-tangga">${h('langkah').map((x, i, d) => `<li style="--i:${i};--n:${d.length}">${i === d.length - 1 ? `<svg viewBox="0 0 70 84" aria-hidden="true">${tunas(35, 82, 1)}</svg>` : ''}<div><b>${i + 1}. ${esc(x.judul)}</b><span>${esc(x.isi)}</span></div></li>`).join('')}</ol></section>
  <div class="home-dua"><section class="untuk-anak"><h2>Untuk anak</h2><ul>${daftar('anak')}</ul></section><section class="untuk-ortu-home"><h2>Untuk Ayah dan Bunda</h2><ul>${daftar('ortu')}</ul></section></div>
  <section><h2>Mata pelajaran yang tersedia</h2><div class="ubin">${bank.mapel.map(m => `<button data-aksi="home-mapel" data-n="${esc(m.nama)}" style="--c:${m.ceria}">${gambarMapel(m)}<b>${esc(m.nama)}</b></button>`).join('')}</div></section>
  <section><h2>Dasar penyusunan latihan</h2><ul class="home-dasar">${daftar('dasar')}</ul><p><a href="#lainnya">Pelajari cara kami merancang latihan</a></p></section>
  ${a.alamatAI ? `<section class="home-plus"><h2>${esc(a.namaPlus)}</h2><p>Ayah/Bunda dapat membuat soal dengan AI sebanyak ${a.gratisAI} kali secara gratis. Setelah itu, Ayah/Bunda dapat berlangganan untuk membuat soal lebih banyak. Fitur lainnya tetap gratis.</p><a class="tb-garis tautan" href="#langganan">Lihat paket</a></section>` : ''}
  <section><h2>Pertanyaan yang sering diajukan</h2><div class="home-tanya">${h('tanya').map(x => `<details><summary>${esc(x.judul)}</summary><p>${esc(x.isi)}</p></details>`).join('')}</div></section>
  <section class="home-tentang"><img src="ikon/logo-pohon-keluna.webp" alt="Logo KELUNA Family Learning Center" width="520" height="620" loading="lazy"><div><h2>${esc(tentang?.judul)}</h2><p>${esc(tentang?.isi)}</p><p>Instagram <a href="https://www.instagram.com/keluna.flc/" target="_blank" rel="noopener">@keluna.flc</a>${a.email ? ` · Email <a href="mailto:${esc(a.email)}">${esc(a.email)}</a>` : ''}</p><a class="tb-besar" href="#ai">${adaProfil ? 'Lanjut belajar' : 'Mulai belajar sekarang'}</a></div></section></div>`;
}
