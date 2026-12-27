// Bentuk soal, pemeriksaan jawaban, dan pemeriksaan isian bank soal.
import { pecah } from './csv.js';

export const TIPE = {
  pilihan_ganda: 'Pilihan ganda', isian: 'Isian singkat', benar_salah: 'Benar atau salah',
  menjodohkan: 'Menjodohkan', mengurutkan: 'Mengurutkan', soal_cerita: 'Soal cerita',
};
export const BLOOM = ['Mengingat', 'Memahami', 'Menerapkan', 'Menganalisis', 'Mengevaluasi', 'Mencipta'];
export const faseDari = kelas => 'AABBCC'[kelas - 1] || '';

// Cara anak menjawab: 'pilih', 'isian', 'jodoh', atau 'urut'
export function bentuk(s) {
  if (s.tipe_soal === 'menjodohkan') return 'jodoh';
  if (s.tipe_soal === 'mengurutkan') return 'urut';
  if (s.tipe_soal === 'isian') return 'isian';
  if (s.tipe_soal === 'soal_cerita') return pecah(s.pilihan).length ? 'pilih' : 'isian';
  return 'pilih';
}
export const opsi = s => (s.tipe_soal === 'benar_salah' ? ['Benar', 'Salah'] : pecah(s.pilihan));
export const pasangan = s => pecah(s.jawaban).map(p => p.split('=>').map(x => x.trim()));

// Menyamakan bentuk tulisan supaya "12 cm", "12", dan " 12. " dianggap sama
export function rapikan(teks) {
  let t = String(teks ?? '').toLowerCase().trim().replace(/[“”"']/g, '').replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
  t = t.replace(/\s*\/\s*/g, '/').replace(/(\d)\.(?=\d{3}(\D|$))/g, '$1');
  return t;
}
export function periksa(s, jawab) {
  const b = bentuk(s);
  if (b === 'jodoh') return pasangan(s).every(([, kanan], i) => jawab?.[i] === kanan);
  if (b === 'urut') return pecah(s.jawaban).every((x, i) => jawab?.[i] === x);
  if (b === 'pilih') return jawab === s.jawaban;
  const j = rapikan(jawab);
  if (!j) return false;
  return pecah(s.jawaban).some(k => {
    const kunci = rapikan(k);
    if (j === kunci) return true;
    // Kunci angka: anak boleh menambahkan satuan, misalnya "12 buah"
    return /^-?\d+([.,/]\d+)?$/.test(kunci) && j.replace(/^(-?\d+(?:[.,/]\d+)?)\s*[a-z²³ ]+$/, '$1') === kunci;
  });
}
export function kunciTampil(s) {
  const b = bentuk(s);
  if (b === 'jodoh') return pasangan(s).map(p => p.join(' → ')).join('; ');
  if (b === 'urut') return pecah(s.jawaban).join(' → ');
  if (b === 'isian') return pecah(s.jawaban).join(' atau ');
  return s.jawaban;
}

// Memeriksa satu baris. "masalah" membuat soal tidak dipakai, "saran" hanya catatan.
export function validasiSoal(s) {
  const masalah = [], saran = [];
  const wajib = ['id', 'kelas', 'mapel', 'topik', 'level', 'tipe_soal', 'pertanyaan', 'jawaban', 'petunjuk_1', 'petunjuk_2', 'pembahasan'];
  for (const k of wajib) if (!String(s[k] ?? '').trim()) masalah.push(`Kolom ${k} masih kosong.`);
  const kelas = Number(s.kelas), level = Number(s.level);
  if (s.kelas && !(Number.isInteger(kelas) && kelas >= 1 && kelas <= 6)) masalah.push('Kelas harus angka 1 sampai 6.');
  if (s.level && !(Number.isInteger(level) && level >= 1 && level <= 5)) masalah.push('Level harus angka 1 sampai 5.');
  if (s.fase && kelas && s.fase !== faseDari(kelas)) masalah.push(`Kelas ${kelas} seharusnya Fase ${faseDari(kelas)}.`);
  if (s.tipe_soal && !TIPE[s.tipe_soal]) masalah.push(`Tipe soal "${s.tipe_soal}" tidak dikenal.`);
  if (s.tipe_soal === 'soal_cerita' && !s.cerita) masalah.push('Soal cerita harus punya isi di kolom cerita.');
  if (TIPE[s.tipe_soal] && s.jawaban) {
    const b = bentuk(s);
    if (b === 'pilih') {
      const o = opsi(s);
      if (o.length < 2) masalah.push('Pilihan minimal dua, dipisah tanda |.');
      if (new Set(o).size !== o.length) masalah.push('Ada pilihan yang kembar.');
      if (!o.includes(s.jawaban)) masalah.push('Jawaban harus sama persis dengan salah satu pilihan.');
    }
    if (b === 'jodoh') {
      const p = pasangan(s);
      if (p.length < 2 || p.some(x => x.length !== 2 || !x[0] || !x[1])) masalah.push('Tulis pasangan seperti ini: kiri => kanan | kiri => kanan.');
      else if (new Set(p.map(x => x[1])).size !== p.length) masalah.push('Isi sebelah kanan tidak boleh kembar.');
    }
    if (b === 'urut') {
      const u = pecah(s.jawaban);
      if (u.length < 3) masalah.push('Mengurutkan perlu minimal tiga bagian, dipisah tanda |.');
      if (new Set(u).size !== u.length) masalah.push('Bagian yang diurutkan tidak boleh kembar.');
    }
    if (/^\d{1,4}[/-]\d{1,2}[/-]\d{2,4}$/.test(s.jawaban)) masalah.push('Jawaban berubah menjadi tanggal. Ubah format sel menjadi Teks Biasa, lalu ketik ulang.');
  }
  if ((s.pertanyaan || '').length > 180) saran.push('Pertanyaan panjang. Coba pecah menjadi kalimat pendek.');
  if ((s.cerita || '').length > 320) saran.push('Cerita panjang. Coba dipendekkan.');
  if (level === 5 && kelas < 4) saran.push('Level 5 hanya tampil untuk kelas 4 sampai 6.');
  if (s.tingkat_bloom && !BLOOM.includes(s.tingkat_bloom)) saran.push('Tingkat Bloom tidak dikenal.');
  if (/\[cek CP resmi\]/i.test(s.elemen_cp || '')) saran.push('Elemen CP belum dicocokkan dengan dokumen resmi.');
  return { masalah, saran };
}
export function periksaBank(baris) {
  const dilihat = new Map();
  return baris.map((s, i) => {
    const h = validasiSoal(s);
    if (dilihat.has(s.id)) h.masalah.push(`Id kembar dengan baris ${dilihat.get(s.id)}.`);
    else if (s.id) dilihat.set(s.id, i + 2);
    return { baris: i + 2, soal: s, ...h };
  });
}
