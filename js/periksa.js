// Halaman pemeriksa bank soal untuk pengelola.
import { bacaCSV } from './csv.js';
import { periksaBank } from './soal.js';
import { muatMentah } from './data.js';
import { esc } from './gambar.js';
const $ = q => document.querySelector(q);

function tampil(teks, nama) {
  const baris = bacaCSV(teks);
  if (!baris.length || !('pertanyaan' in baris[0])) { $('#hasil').innerHTML = '<p class="kotak-info">Ini bukan tab Soal. Baris pertama harus berisi nama kolom seperti id, kelas, mapel, dan pertanyaan.</p>'; return; }
  const h = periksaBank(baris), rusak = h.filter(x => x.masalah.length), aktif = h.filter(x => !x.masalah.length && x.soal.status === 'aktif');
  const topik = {};
  for (const { soal: s } of aktif) ((topik[`${s.mapel} kelas ${s.kelas}: ${s.topik}`] ??= {})[s.level] = (topik[`${s.mapel} kelas ${s.kelas}: ${s.topik}`][s.level] || 0) + 1);
  const cp = h.filter(x => /\[cek CP resmi\]/i.test(x.soal.elemen_cp)).length, saran = h.filter(x => x.saran.some(s => !s.startsWith('Elemen CP')));
  const daftar = (d, f) => `<ul class="tinjau">${d.slice(0, 100).map(x => `<li><b>Baris ${x.baris} (${esc(x.soal.id || 'tanpa id')})</b><br>${esc(f(x).join(' '))}</li>`).join('')}</ul>`;
  $('#hasil').innerHTML = `<h2>${rusak.length ? `${rusak.length} soal perlu diperbaiki` : 'Semua soal terisi dengan benar'}</h2><p>${esc(nama)}: ${h.length} baris, ${aktif.length} soal aktif dan siap dipakai.${cp ? ` ${cp} soal masih bertanda [cek CP resmi].` : ''}</p>
  ${rusak.length ? `<p>Soal ini tidak ditampilkan ke anak sampai diperbaiki.</p>${daftar(rusak, x => x.masalah)}` : ''}
  ${saran.length ? `<h2>Saran</h2>${daftar(saran, x => x.saran.filter(s => !s.startsWith('Elemen CP')))}` : ''}
  <h2>Jumlah soal per level</h2><div class="gulir"><table><thead><tr><th>Topik</th>${[1, 2, 3, 4, 5].map(l => `<th>L${l}</th>`).join('')}</tr></thead><tbody>${Object.entries(topik).map(([t, l]) => `<tr><td>${esc(t)}</td>${[1, 2, 3, 4, 5].map(i => `<td>${l[i] || '-'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p>Sebaiknya setiap level punya 10 soal atau lebih, supaya soal penguatan tidak itu-itu saja.</p>`;
}
const gagal = p => { $('#hasil').innerHTML = `<p class="kotak-info">${esc(p)}</p>`; };
$('#berkas').onchange = async e => { if (e.target.files[0]) tampil(await e.target.files[0].text(), e.target.files[0].name); };
$('#cek-tautan').onclick = async () => {
  try { const r = await fetch($('#tautan').value.trim()); if (!r.ok) throw 0; tampil(await r.text(), 'Google Sheets'); }
  catch { gagal('Tautan tidak bisa dibuka. Pastikan tab Soal sudah dipublikasikan ke web sebagai CSV, lalu salin tautannya lagi.'); }
};
$('#cek-dipakai').onclick = async () => { try { tampil((await muatMentah()).mentah.soal, 'Soal yang sedang dipakai'); } catch { gagal('Soal belum bisa dimuat. Periksa koneksi internet.'); } };
