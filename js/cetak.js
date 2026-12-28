// Lembar kerja siap cetak, dengan kunci jawaban di halaman terpisah.
import { bentuk, opsi, pasangan, kunciTampil } from './soal.js';
import { pecah } from './csv.js';
import { acak } from './mesin.js';
import { esc, gambarSoal } from './gambar.js';

const HURUF = 'ABCDEFGH', LOGO = '<img class="c-logo" src="ikon/logo-pohon-keluna.webp" alt="KELUNA">';
function isiSoal(s) {
  const b = bentuk(s);
  if (b === 'pilih') {
    const o = s.tipe_soal === 'benar_salah' ? opsi(s) : acak(opsi(s));
    return { html: `<ol class="c-pilihan">${o.map((x, i) => `<li><b>${HURUF[i]}.</b> ${esc(x)}</li>`).join('')}</ol>`, kunci: `${HURUF[o.indexOf(s.jawaban)]}. ${s.jawaban}` };
  }
  if (b === 'jodoh') {
    const p = pasangan(s), kanan = acak(p.map(x => x[1]));
    return { html: `<p class="c-cara">Tarik garis ke pasangan yang tepat.</p><table class="c-jodoh"><tbody>${p.map((x, i) => `<tr><td>${esc(x[0])}</td><td>●</td><td></td><td>●</td><td>${esc(kanan[i])}</td></tr>`).join('')}</tbody></table>`, kunci: kunciTampil(s) };
  }
  if (b === 'urut') {
    let u = acak(pecah(s.jawaban));
    if (u.join('|') === pecah(s.jawaban).join('|')) u = [...u.slice(1), u[0]];
    return { html: `<p class="c-cara">Tulis angka 1, 2, 3, dan seterusnya di dalam kotak.</p><ul class="c-urut">${u.map(x => `<li><i></i>${esc(x)}</li>`).join('')}</ul>`, kunci: kunciTampil(s) };
  }
  return { html: '<p class="c-isian">Jawaban: <span></span></p>', kunci: kunciTampil(s) };
}
// Menu belajar satu minggu, untuk ditempel di rumah
export function lembarMenu({ nama, bank, item }) {
  return `<article class="kertas"><header>${LOGO}<h2>Menu belajar minggu ini${nama ? ` untuk ${esc(nama)}` : ''}</h2></header>${item.map(m => `<section class="c-soal"><span class="c-kotak"></span><div><p><b>${esc(m.hari)}: ${esc(m.topik.nama)}</b></p><p>${esc(m.utama)}</p>${m.kegiatan ? `<p>Di rumah: ${esc(m.kegiatan)}</p>` : ''}</div></section>`).join('')}<p>Beri tanda centang setelah selesai. Jadwal boleh digeser sesuai kegiatan keluarga.</p><p class="c-kaki">${esc(bank.aturan.nama)} · pendamping belajar di rumah, bukan penilaian resmi sekolah</p></article>`;
}
export function lembar({ ids, bank, topik, mode, nama, petunjuk }) {
  let levelLalu = null;
  const kunci = [];
  const judul = { bertahap: 'Latihan bertahap', tes: 'Tes awal', ulangan: 'Ulangan topik' }[mode];
  const soal = ids.map((id, i) => {
    const s = bank.soal[id], r = isiSoal(s), l = bank.level.find(x => x.level === s.level);
    kunci.push(`<li><b>${esc(r.kunci)}</b><br>${esc(s.pembahasan)}</li>`);
    const kepala = s.level !== levelLalu ? `<h3>${esc(l.nama)}</h3>` : '';
    levelLalu = s.level;
    return `${kepala}<section class="c-soal"><span class="c-no">${i + 1}.</span><div>${s.cerita ? `<p class="c-cerita">${esc(s.cerita)}</p>` : ''}${gambarSoal(s.gambar)}<p>${esc(s.pertanyaan)}</p>${r.html}${petunjuk ? `<p class="c-petunjuk">Petunjuk: ${esc(s.petunjuk_1)}</p>` : ''}</div></section>`;
  }).join('');
  const kaki = `<p class="c-kaki">${esc(bank.aturan.nama)} · versi isi ${esc(bank.aturan.versi)} · pendamping belajar di rumah, bukan penilaian resmi sekolah</p>`;
  return `<article class="kertas"><header>${LOGO}<h2>${esc(topik.nama)}</h2><p>${judul} · ${esc(topik.mapel)} · Kelas ${topik.kelas}</p><p class="c-nama">Nama: <span>${esc(nama)}</span> Tanggal: <span></span></p></header>${soal}</article>
  <article class="kertas c-kunci"><header><h2>Kunci jawaban untuk Ayah/Bunda</h2><p>${esc(topik.nama)} · ${judul}</p></header><ol>${kunci.join('')}</ol><p><b>Setelah memeriksa:</b> puji usaha anak dulu, lalu bahas satu atau dua soal yang belum tepat bersama-sama.</p>${kaki}</article>`;
}
