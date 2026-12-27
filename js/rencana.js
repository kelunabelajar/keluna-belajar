// Rencana belajar: target (fleksibel) dibandingkan dengan hasil asesmen awal, lalu disusun menjadi menu.
// Tidak menyentuh tampilan, sehingga mudah diuji.
import { levelTopik, posisi, tambahHari } from './mesin.js';
import { faseDari } from './soal.js';

const selisihHari = (a, b) => { const u = t => Date.UTC(...t.split('-').map((n, i) => +n - (i === 1))); return Math.round((u(b) - u(a)) / 864e5); };

export const topikRencana = (bank, kelas) => Object.values(bank.topik).filter(t => t.fase === faseDari(kelas))
  .sort((a, b) => bank.mapel.findIndex(m => m.nama === a.mapel) - bank.mapel.findIndex(m => m.nama === b.mapel) || (b.kelas === kelas) - (a.kelas === kelas));

// Target awal: topik kelas anak. Jika suatu mapel belum punya topik kelas itu, dipakai topik satu fase.
export function targetAwal(bank, kelas) {
  const semua = topikRencana(bank, kelas), hasil = {};
  for (const t of semua) {
    const adaKelasnya = semua.some(x => x.mapel === t.mapel && x.kelas === kelas);
    const level = levelTopik(t);
    hasil[t.id] = t.target < 1 || (adaKelasnya && t.kelas !== kelas) ? 0 : level.filter(l => l <= t.target).pop() ?? level[0];
  }
  return hasil;
}
export const rencanaBaru = (bank, kelas, hari) => ({ mulai: hari, minggu: bank.aturan.pilihanMinggu.includes(4) ? 4 : bank.aturan.pilihanMinggu[0], kali: bank.aturan.pilihanSesi.includes(3) ? 3 : bank.aturan.pilihanSesi[0], target: targetAwal(bank, kelas), menu: [] });

// Jarak (gap) setiap topik: banyaknya level antara posisi anak dan target
export function jarakTopik(profil, bank) {
  return Object.entries(profil.rencana?.target || {}).filter(([id, target]) => target > 0 && bank.topik[id]).map(([id, target]) => {
    const t = bank.topik[id], p = posisi(profil, t);
    return { topik: t, target, posisi: p, jarak: p === null ? null : levelTopik(t).filter(l => l > p && l <= target).length };
  });
}
// Topik yang perlu dilatih, dari jarak terjauh
export const fokus = (profil, bank) => jarakTopik(profil, bank).filter(x => x.jarak > 0).sort((a, b) => b.jarak - a.jarak || a.posisi - b.posisi);

export function waktu(profil, bank, hari) {
  const r = profil.rencana, lewat = Math.max(0, Math.floor(selisihHari(r.mulai, hari) / 7)), awalMinggu = tambahHari(r.mulai, lewat * 7);
  const beres = r.menu.filter(m => m.selesai && m.hari >= awalMinggu && m.hari < tambahHari(awalMinggu, 7)).length;
  const perlu = fokus(profil, bank).reduce((n, x) => n + x.jarak * bank.aturan.sesiPerLevel, 0);
  const sisa = m => Math.max(0, (m - lewat) * r.kali - beres);
  const tersedia = sisa(r.minggu);
  return { mingguKe: lewat + 1, habis: lewat >= r.minggu, awalMinggu, perlu, tersedia, cukup: tersedia >= perlu, saranMinggu: bank.aturan.pilihanMinggu.find(m => m > r.minggu && sisa(m) >= perlu) };
}
// Menyebar hari belajar dalam satu minggu, misalnya 3 kali = hari ke-1, 3, 5
export const sebarHari = kali => ({ 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] }[kali]);

// Menyusun menu minggu ini. Sesi yang sudah selesai dipertahankan, sisanya disusun ulang mengikuti jarak terbaru.
export function susunMenu(profil, bank, hari) {
  const r = profil.rencana, { awalMinggu } = waktu(profil, bank, hari);
  const tanggal = sebarHari(r.kali).map(n => tambahHari(awalMinggu, n));
  const beres = r.menu.filter(m => m.selesai && m.hari >= awalMinggu && m.hari < tambahHari(awalMinggu, 7));
  const kosong = tanggal.filter(t => !beres.some(m => m.hari === t)).slice(0, Math.max(0, r.kali - beres.length));
  const pilihan = fokus(profil, bank).slice(0, bank.aturan.maksFokus).map(x => ({ id: x.topik.id, jatah: x.jarak * bank.aturan.sesiPerLevel, dapat: beres.filter(m => m.topikId === x.topik.id).length }));
  const tercapai = jarakTopik(profil, bank).filter(x => x.jarak === 0).map(x => x.topik.id);
  const baru = [];
  let j = 0;
  for (const hariSesi of kosong) {
    // Bergiliran: topik yang paling sedikit muncul minggu ini didahulukan
    const calon = pilihan.filter(p => p.jatah > 0).sort((a, b) => a.dapat - b.dapat)[0];
    if (calon) { calon.jatah--; calon.dapat++; baru.push({ hari: hariSesi, topikId: calon.id, mode: 'bertahap', selesai: false }); }
    else if (tercapai.length) baru.push({ hari: hariSesi, topikId: tercapai[j++ % tercapai.length], mode: 'ulangan', selesai: false });
  }
  r.menu = [...beres, ...baru].sort((a, b) => a.hari.localeCompare(b.hari));
  return r.menu;
}
// Dipanggil setelah satu latihan selesai: menandai sesi menu yang cocok, lalu menyusun ulang sisanya
export function tandaiSelesai(profil, bank, sesi, hari) {
  if (!profil.rencana) return;
  const m = profil.rencana.menu.find(x => !x.selesai && x.topikId === sesi.topikId && x.mode === sesi.mode);
  if (m) m.selesai = true;
  susunMenu(profil, bank, hari);
}
