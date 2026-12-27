// Pembuat soal dengan AI (opsional). Tidak ada kunci API di sini, dan data anak tidak pernah dikirim.
import { validasiSoal, faseDari } from './soal.js';

export async function buatPermintaan(d) {
  const r = await fetch('data/permintaan_ai.txt');
  if (!r.ok) throw new Error('Teks permintaan AI tidak ditemukan.');
  return isiPermintaan(await r.text(), d);
}
export const isiPermintaan = (pola, d) => pola.replace(/\{(\w+)\}/g, (semua, k) => (d[k] !== undefined ? String(d[k]) : semua));

// Mengubah balasan AI menjadi soal, lalu memeriksanya dengan aturan yang sama seperti bank soal
export function bacaBalasanAI(teks, d) {
  const awal = teks.indexOf('['), akhir = teks.lastIndexOf(']');
  let daftar;
  try { daftar = JSON.parse(teks.slice(awal, akhir + 1)); } catch { daftar = null; }
  if (awal < 0 || !Array.isArray(daftar) || !daftar.length) throw new Error('Balasan belum terbaca. Salin seluruh balasan AI, dari tanda [ sampai tanda ].');
  const cap = Date.now().toString(36);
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
export async function mintaServer(alamat, d, kode) {
  // text/plain dipakai supaya Google Apps Script mau menerima permintaan dari browser
  const r = await fetch(alamat, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...d, kode }) });
  const j = await r.json();
  if (j.galat) throw new Error(j.galat);
  return j.teks;
}
