// Memahami ketikan orang tua, misalnya "EYD dan tanda baca kelas 3, 10 soal",
// lalu mencari topik yang cocok di bank soal. Berjalan di perangkat, tanpa internet.
import { pecah } from './csv.js';

const polos = t => String(t ?? '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const ABAIKAN = new Set('dan atau yang untuk di ke dari dengan soal latihan tentang anak saya aku mau ingin minta tolong buat buatkan buatin carikan cari sd mi kelas level buah lagi baru yg utk ttg the a'.split(' '));
const kataDari = t => polos(t).split(' ').filter(k => k.length > 1 && !ABAIKAN.has(k));
const adaKata = (teks, kata) => ` ${teks} `.includes(` ${polos(kata)} `);
const ANGKA = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6 };

export function tafsir(teks, bank) {
  const t = polos(teks), hasil = {};
  const k = t.match(/\b(?:kelas|kls|kl)\s*([1-6]|satu|dua|tiga|empat|lima|enam)\b/);
  if (k) hasil.kelas = ANGKA[k[1]] || +k[1];
  const j = t.match(/\b(\d{1,2})\s*(?:buah\s*)?soal\b/);
  if (j) hasil.jumlah = [3, 5, 10, 20, 30].find(n => n >= +j[1]) || 30;
  const l = bank.level.find(x => adaKata(t, x.nama)) || (/\b(mudah|gampang)\b/.test(t) ? bank.level[0] : /\b(sulit|susah|hots)\b/.test(t) ? bank.level.find(x => x.level === 4) : null);
  if (l) hasil.level = l.level;
  // Mapel: kata kunci terpanjang yang cocok paling dipercaya
  let terbaik = 0;
  for (const m of bank.mapel) for (const kata of [m.nama, ...pecah(m.kata_kunci)]) {
    if (adaKata(t, kata) && kata.length > terbaik) { terbaik = kata.length; hasil.mapel = m.nama; }
  }
  // Sisa ketikan setelah kelas, jumlah, dan nama mapel dibuang menjadi nama topik
  let topik = String(teks).replace(/\b(?:kelas|kls|kl)\s*(?:[1-6]|satu|dua|tiga|empat|lima|enam)\b/gi, ' ').replace(/\b\d{1,2}\s*(?:buah\s*)?soal\b/gi, ' ')
    .replace(/^\s*(?:(?:tolong|buatkan|buatin|buat|carikan|cari|saya|aku|mau|ingin|minta|latihan|soal|tentang)\s+)+/i, '').replace(/\bSD\b/g, ' ');
  for (const m of bank.mapel) topik = topik.replace(new RegExp(`\\b${m.nama}\\b`, 'gi'), ' ');
  topik = topik.replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '').replace(/^(?:tentang|soal|latihan)\s+/i, '').slice(0, 80);
  if (topik) hasil.topik = topik;
  return hasil;
}
// Topik di bank soal yang cocok dengan ketikan, yang paling cocok di atas
export function cocokkan(teks, bank, kelas) {
  const t = tafsir(teks, bank), kata = kataDari(teks).filter(k => !/^\d+$/.test(k)), k = t.kelas || kelas;
  if (!kata.length) return [];
  const hasil = [];
  for (const x of Object.values(bank.topik)) {
    const nama = polos(x.nama), isi = polos(`${x.deskripsi} ${x.tujuan}`), mapel = polos(x.mapel);
    if (t.mapel && x.mapel !== t.mapel) continue;
    let nilai = 0, kena = 0, diNama = false, awal = false;
    for (const w of kata) {
      if (nama.split(' ').some(n => n.startsWith(w) || (w.length > 4 && w.startsWith(n) && n.length > 3))) { nilai += 5; kena++; diNama = true; if (w === kata[0] && w.length > 4) awal = true; }
      else if (isi.split(' ').some(n => n.startsWith(w))) { nilai += 2; kena++; }
      else if (mapel.includes(w)) { nilai += 1; kena++; }
    }
    // Cocok jika kata pertama ada di nama topik, separuh kata ditemukan (salah satunya di nama), atau semua kata ditemukan
    if (awal || (diNama && kena / kata.length >= 0.5) || kena === kata.length) hasil.push({ topik: x, nilai: nilai + (x.kelas === k ? 1.5 : 0) - (t.kelas && x.kelas !== t.kelas ? 1 : 0) });
  }
  return hasil.sort((a, b) => b.nilai - a.nilai).slice(0, 4).map(h => h.topik);
}
