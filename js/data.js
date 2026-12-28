// Memuat isi aplikasi: file bawaan di folder data, atau Google Sheets jika diisi di data/sumber.json.
import { bacaCSV, pecah } from './csv.js';
import { periksaBank, faseDari } from './soal.js';

export const NAMA = ['soal', 'topik', 'mapel', 'level', 'pengaturan', 'umpan_balik', 'home'];
const KUNCI = 'tb_salinan_';
const simpan = (k, v) => { try { localStorage.setItem(KUNCI + k, v); } catch { /* penyimpanan penuh atau ditutup */ } };
const ambil = k => { try { return localStorage.getItem(KUNCI + k); } catch { return null; } };

export const idTopik = s => `${s.mapel}~${s.kelas}~${s.topik}`.toLowerCase().replace(/[^a-z0-9~]+/g, '-');

async function teksDari(alamat, batasDetik) {
  const batal = new AbortController();
  const waktu = setTimeout(() => batal.abort(), batasDetik * 1000);
  try {
    const r = await fetch(alamat, { signal: batal.signal });
    if (!r.ok) throw new Error(`${alamat}: ${r.status}`);
    return await r.text();
  } finally { clearTimeout(waktu); }
}
// Isi dari internet hanya dipakai jika benar-benar berbentuk tabel yang diharapkan
const KOLOM = { soal: 'pertanyaan', topik: 'topik', mapel: 'nama', level: 'level', pengaturan: 'kunci', umpan_balik: 'situasi', home: 'bagian' };
function layak(nama, teks) {
  const b = bacaCSV(teks);
  if (!b.length || !(KOLOM[nama] in b[0])) return false;
  return nama !== 'soal' || periksaBank(b).some(x => !x.masalah.length);
}

export async function muatMentah() {
  const mentah = {}, sumber = JSON.parse(await teksDari('data/sumber.json', 20));
  await Promise.all(NAMA.map(async n => {
    const salinan = sumber[n] && ambil(n);
    mentah[n] = salinan && layak(n, salinan) ? salinan : await teksDari(`data/${n}.csv`, 30);
  }));
  return { mentah, sumber };
}
// Mengambil versi terbaru dari Google Sheets di belakang layar. Mengembalikan true jika ada perubahan.
export async function segarkan(sumber) {
  let berubah = false;
  for (const n of NAMA) {
    if (!sumber[n]) { try { localStorage.removeItem(KUNCI + n); } catch { /* abaikan */ } continue; }
    try {
      const t = await teksDari(sumber[n], 25);
      if (layak(n, t) && t !== ambil(n)) { simpan(n, t); berubah = true; }
    } catch (e) { console.warn('Lembar belum bisa diambil, memakai isi terakhir:', n, e.message); }
  }
  return berubah;
}

export function susunBank(mentah, soalTambahan = []) {
  const atur = Object.fromEntries(bacaCSV(mentah.pengaturan).map(b => [b.kunci, b.nilai]));
  const angka = (k, bawaan) => (atur[k] !== undefined && atur[k] !== '' && !isNaN(+atur[k]) ? +atur[k] : bawaan);
  const daftar = (k, bawaan) => { const d = pecah(atur[k]).map(Number).filter(n => !isNaN(n)); return d.length ? d : bawaan; };
  const tautan = t => (/^https:\/\//.test(t || '') ? t : '');
  const aturan = {
    nama: atur.nama_aplikasi || 'KELUNA Belajar', versi: atur.versi_data || '-', tanggal: atur.tanggal_pembaruan || '-',
    dasar: atur.dasar_kurikulum || '', alamatAI: atur.alamat_ai || '', gratisAI: angka('batas_gratis_ai', 3), jatahPlus: angka('jatah_langganan', 20), hargaBulan: angka('harga_bulanan', 0), hargaTahun: angka('harga_tahunan', 0),
    namaPlus: atur.nama_langganan || 'KELUNA Plus', wa: (atur.kontak_wa || '').replace(/\D/g, ''), email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(atur.kontak_email || '') ? atur.kontak_email : '', bayarBulan: tautan(atur.tautan_bayar_bulanan), bayarTahun: tautan(atur.tautan_bayar_tahunan), aiSendiri: atur.izinkan_ai_sendiri === 'ya',
    batasNaik: angka('batas_naik_level', 80), batasTurun: angka('batas_turun_level', 40),
    perSet: Math.max(1, angka('soal_per_set', 5)), pilihanJumlah: daftar('pilihan_jumlah_soal', [5, 10, 15, 20]),
    jumlahBawaan: angka('jumlah_soal_bawaan', 10), tesMin: angka('tes_awal_minimal', 3), tesMaks: angka('tes_awal_maksimal', 5),
    maksCoba: Math.max(1, angka('maks_percobaan', 3)), bantuanMandiri: angka('bantuan_maks_mandiri', 2),
    jarakUlang: daftar('jarak_ulang_hari', [0, 3, 7]), maksIngat: angka('maks_soal_ingat', 2),
    levelDikuasai: angka('level_topik_dikuasai', 3), batasUlang: angka('batas_perlu_diulang', 2),
    target: angka('target_level_bawaan', 3), sesiPerLevel: Math.max(1, angka('sesi_per_level', 2)), maksFokus: Math.max(1, angka('maks_topik_fokus', 3)), soalMenu: angka('soal_per_sesi_menu', 10),
    pilihanMinggu: daftar('pilihan_minggu', [2, 4, 8, 12]), pilihanSesi: daftar('pilihan_sesi_per_minggu', [2, 3, 4, 5]).filter(n => n >= 1 && n <= 7),
  };
  const level = bacaCSV(mentah.level).map(l => ({ ...l, level: +l.level, kelas_minimal: +l.kelas_minimal || 1 })).sort((a, b) => a.level - b.level);
  const mapel = bacaCSV(mentah.mapel).filter(m => m.status === 'aktif').map(m => ({ ...m, warna: /^#[0-9a-f]{6}$/i.test(m.warna) ? m.warna : '#4A2740', ceria: /^#[0-9a-f]{6}$/i.test(m.warna_ceria) ? m.warna_ceria : '#EE9A5B' }));
  const namaMapel = new Set(mapel.map(m => m.nama));
  const semua = [...bacaCSV(mentah.soal).filter(s => s.status === 'aktif'), ...soalTambahan];
  const soal = {}, topik = {};
  for (const { soal: s, masalah } of periksaBank(semua)) {
    if (masalah.length || !namaMapel.has(s.mapel)) continue;
    const lv = level.find(l => l.level === +s.level);
    if (!lv || +s.kelas < lv.kelas_minimal) continue;
    const t = idTopik(s);
    soal[s.id] = { ...s, kelas: +s.kelas, level: +s.level, topikId: t };
    topik[t] ??= { id: t, nama: s.topik, mapel: s.mapel, kelas: +s.kelas, fase: faseDari(+s.kelas), elemen: s.elemen_cp || '', deskripsi: '', tujuan: '', target: aturan.target, cp: '', contoh: {}, saran: [], perLevel: {} };
    (topik[t].perLevel[+s.level] ??= []).push(s.id);
  }
  for (const b of bacaCSV(mentah.topik)) {
    const t = topik[idTopik(b)];
    if (!t) continue;
    t.deskripsi = b.deskripsi; t.ikon = b.ikon || ''; t.tujuan = b.tujuan || ''; t.cp = b.cp_resmi || ''; t.target = b.target_level !== '' && !isNaN(+b.target_level) ? +b.target_level : aturan.target; t.saran = pecah(b.saran_kegiatan);
    for (let i = 1; i <= 5; i++) if (b[`contoh_${i}`]) t.contoh[i] = b[`contoh_${i}`];
  }
  const umpan = {};
  for (const u of bacaCSV(mentah.umpan_balik)) (umpan[u.situasi] ??= []).push(u.teks);
  return { aturan, level, mapel, soal, topik, umpan, home: bacaCSV(mentah.home) };
}
