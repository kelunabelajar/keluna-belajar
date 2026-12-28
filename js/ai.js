// Pembuat soal dengan AI (opsional). Tidak ada kunci API di sini, dan data anak tidak pernah dikirim.
import { validasiSoal, faseDari } from './soal.js';

// Satu pertanyaan menghasilkan sampai 10 soal. Hitungan yang sama dipakai di server.
export const JUMLAH_SOAL = [3, 5, 10, 20, 30];
export const jatahPerlu = jumlah => Math.ceil(jumlah / 10);

let pola = null;
export async function siapkanPola() {
  if (pola) return pola;
  const r = await fetch('data/permintaan_ai.txt');
  if (!r.ok) throw new Error('Teks permintaan AI tidak ditemukan.');
  return (pola = await r.text());
}
export const buatPermintaan = d => { if (!pola) throw new Error('Permintaan belum siap. Tunggu sebentar, lalu coba lagi.'); return isiPermintaan(pola, d); };
// Aplikasi AI yang bisa dibuka dengan permintaan yang sudah terisi
export const APLIKASI_AI = [['ChatGPT', 'https://chatgpt.com/?q='], ['Claude', 'https://claude.ai/new?q='], ['Gemini', 'https://gemini.google.com/app']];
export const isiPermintaan = (pola, d) => pola.replace(/\{(\w+)\}/g, (semua, k) => (d[k] !== undefined ? String(d[k]) : semua));

// Mengubah balasan AI menjadi soal, lalu memeriksanya dengan aturan yang sama seperti bank soal
export function bacaBalasanAI(teks, d) {
  const awal = teks.indexOf('['), akhir = teks.lastIndexOf(']');
  let daftar;
  try { daftar = JSON.parse(teks.slice(awal, akhir + 1)); } catch { daftar = null; }
  if (awal < 0 || !Array.isArray(daftar) || !daftar.length) throw new Error('Jawaban AI belum terbaca. Salin seluruh jawabannya, mulai dari tanda [ sampai tanda ].');
  const cap = Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  const gabung = (x, s) => (Array.isArray(x) ? x.map(String).join(s) : String(x ?? '')).trim();
  return daftar.slice(0, 30).map((m, i) => {
    const soal = {
      id: `AI-${cap}-${i + 1}`, kelas: String(d.kelas), fase: faseDari(+d.kelas), mapel: d.mapel, elemen_cp: d.elemen || '[cek CP resmi]', topik: d.topik,
      level: String(d.level), tingkat_bloom: d.bloom || '', tipe_soal: gabung(m?.tipe_soal, ''), cerita: gabung(m?.cerita, ' '), pertanyaan: gabung(m?.pertanyaan, ' '),
      pilihan: gabung(m?.pilihan, ' | '), jawaban: gabung(m?.jawaban, ' | '), petunjuk_1: gabung(m?.petunjuk_1, ' '), petunjuk_2: gabung(m?.petunjuk_2, ' '),
      pembahasan: gabung(m?.pembahasan, ' '), gambar: '', status: 'aktif',
    };
    return { soal, ...validasiSoal(soal) };
  });
}
// Bicara dengan server AI. Galat membawa "alasan" supaya tampilan tahu harus ke mana.
export async function mintaServer(alamat, isi) {
  // text/plain dipakai supaya Google Apps Script mau menerima permintaan dari browser
  const r = await fetch(alamat, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(isi) });
  const j = await r.json();
  if (j.galat) throw Object.assign(new Error(j.galat), { alasan: j.alasan || '', sisa: j.sisa });
  return j;
}
