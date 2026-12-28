// Mesin belajar: memilih soal, menaikkan level, dan mengatur soal yang perlu diulang.
// Tidak menyentuh tampilan, sehingga mudah diuji (lihat folder uji).

export function hariIni(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function tambahHari(tgl, n) {
  const [y, m, d] = tgl.split('-').map(Number);
  return hariIni(new Date(y, m - 1, d + n));
}
export function acak(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const levelTopik = t => Object.keys(t.perLevel).map(Number).sort((a, b) => a - b);
const naikDari = (t, lv) => levelTopik(t).find(l => l > lv);
const turunDari = (t, lv) => levelTopik(t).filter(l => l < lv).pop();

export const profilBaru = (nama, kelas) => ({
  id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), nama, kelas, penguasaan: {}, ulang: {}, terlihat: {}, riwayat: [], rencana: null,
});
// Level anak saat ini pada satu topik
export function levelAnak(profil, t) {
  const semua = levelTopik(t), lv = profil.penguasaan[t.id]?.level ?? semua[0];
  return semua.includes(lv) ? lv : semua.filter(l => l < lv).pop() ?? semua[0];
}

// Level tertinggi yang sudah dilewati. 0 = mulai dari awal, null = belum ada asesmen awal atau latihan.
export function posisi(profil, t) {
  const p = profil.penguasaan[t.id];
  if (!p) return null;
  return p.tuntas ? levelTopik(t).at(-1) : turunDari(t, levelAnak(profil, t)) ?? 0;
}

// Memilih soal satu level. Yang belum pernah dilihat didahulukan, lalu yang paling lama tidak muncul.
export function pilihSoal(t, level, n, profil, sudah = []) {
  const nilai = id => {
    const l = profil.terlihat[id];
    return (sudah.includes(id) ? 1e6 : 0) + (l ? 1e3 + (Date.parse(l) || 0) / 1e10 : 0);
  };
  return acak(t.perLevel[level] || []).sort((a, b) => nilai(a) - nilai(b)).slice(0, n);
}

// Pengulangan berjarak: soal yang belum tepat dijadwalkan muncul lagi
export function catatUlang(profil, id, benar, aturan, hari) {
  const u = profil.ulang[id], jarak = aturan.jarakUlang;
  if (!benar) profil.ulang[id] = { tahap: 0, tempo: tambahHari(hari, jarak[0]) };
  else if (u && u.tempo <= hari) {
    if (u.tahap + 1 >= jarak.length) delete profil.ulang[id];
    else profil.ulang[id] = { tahap: u.tahap + 1, tempo: tambahHari(hari, jarak[u.tahap + 1]) };
  }
}
export const jatuhTempo = (profil, bank, hari, mapel) => Object.keys(profil.ulang)
  .filter(id => bank.soal[id] && profil.ulang[id].tempo <= hari && (!mapel || bank.soal[id].mapel === mapel))
  .sort((a, b) => profil.ulang[a].tempo.localeCompare(profil.ulang[b].tempo));

// Membagi jumlah soal ke beberapa level, dari yang mudah ke yang menantang
export function sebarLevel(t, levels, jumlah, profil) {
  const kuota = Object.fromEntries(levels.map(l => [l, 0]));
  let sisa = jumlah, bergerak = true;
  while (sisa > 0 && bergerak) {
    bergerak = false;
    for (const l of levels) if (sisa > 0 && kuota[l] < t.perLevel[l].length) { kuota[l]++; sisa--; bergerak = true; }
  }
  return levels.flatMap(l => pilihSoal(t, l, kuota[l], profil));
}
// Isi lembar cetak
export function susunLembar({ mode, topikId, jumlah, bank, profil }) {
  const t = bank.topik[topikId], semua = levelTopik(t);
  if (mode === 'tes') return sebarLevel(t, semua, bank.aturan.tesMaks, profil);
  if (mode === 'ulangan') return sebarLevel(t, semua, jumlah, profil);
  const mulai = semua.filter(l => l >= levelAnak(profil, t)), hasil = [];
  for (const l of mulai) if (hasil.length < jumlah) hasil.push(...pilihSoal(t, l, Math.min(bank.aturan.perSet, jumlah - hasil.length), profil));
  return hasil;
}

// mode: 'bertahap', 'tes', 'ulangan', atau 'ingat' (hanya soal yang perlu diulang)
export function buatSesi({ mode, topikId = null, jumlah, bank, profil, hari, ids = [] }) {
  const a = bank.aturan, s = { mode, topikId, jumlah, profilId: profil.id, level: null, set: [], posisi: 0, hasilSet: [], hasil: [], ingat: [], selesai: false };
  if (mode === 'soalAI') { s.set = ids.filter(id => bank.soal[id]); s.jumlah = s.set.length; } // soal baru buatan AI, dikerjakan berurutan
  else if (mode === 'ingat') s.ingat = jatuhTempo(profil, bank, hari).slice(0, jumlah);
  else {
    const t = bank.topik[topikId];
    if (mode === 'bertahap') {
      s.level = levelAnak(profil, t);
      s.set = pilihSoal(t, s.level, Math.min(a.perSet, jumlah), profil);
      s.ingat = jatuhTempo(profil, bank, hari, t.mapel).filter(id => !s.set.includes(id)).slice(0, a.maksIngat);
    } else if (mode === 'ulangan') s.set = sebarLevel(t, levelTopik(t), jumlah, profil);
    else { s.level = levelTopik(t)[0]; s.salahTes = 0; s.set = pilihSoal(t, s.level, 1, profil); }
  }
  if (!s.set.length && !s.ingat.length) s.selesai = true;
  return s;
}
export function sekarang(s) {
  if (s.selesai) return null;
  if (s.ingat.length) return { id: s.ingat[0], jenis: 'ingat' };
  return { id: s.set[s.posisi], jenis: 'utama' };
}

// Mencatat satu jawaban. mandiri = benar pada percobaan pertama tanpa bantuan berlebih.
// Mengembalikan kejadian: null, 'naik', 'penguatan', 'turun', atau 'tuntas'.
export function catat(s, { mandiri }, { bank, profil, hari }) {
  const kini = sekarang(s), a = bank.aturan;
  s.hasil.push({ id: kini.id, jenis: kini.jenis, mandiri });
  profil.terlihat[kini.id] = new Date().toISOString();
  if (s.mode !== 'tes') catatUlang(profil, kini.id, mandiri, a, hari);
  if (kini.jenis === 'ingat') {
    s.ingat.shift();
    if (!s.ingat.length && !s.set.length) s.selesai = true;
    return null;
  }
  s.hasilSet.push({ id: kini.id, mandiri });
  s.posisi++;
  const t = bank.topik[s.topikId];
  if (s.mode === 'tes') return lanjutTes(s, mandiri, t, profil, a);
  if (s.posisi < s.set.length) return null;
  if (s.mode === 'ulangan' || s.mode === 'soalAI') { s.selesai = true; return null; }
  return tutupSet(s, t, profil, a);
}

function lanjutTes(s, mandiri, t, profil, a) {
  const n = s.hasilSet.length, sudah = s.hasilSet.map(h => h.id);
  let akhir = null;
  if (mandiri) {
    const naik = naikDari(t, s.level);
    if (naik) { s.level = naik; s.salahTes = 0; } else akhir = s.level;
  } else if (++s.salahTes >= 2) akhir = s.level;
  // Tes berhenti jika level sudah ditemukan (minimal tesMin soal) atau jumlah maksimal tercapai
  if ((akhir !== null && n >= a.tesMin) || n >= a.tesMaks) {
    s.selesai = true;
    profil.penguasaan[t.id] = { level: s.level, tuntas: false };
    return null;
  }
  const berikut = pilihSoal(t, s.level, 1, profil, sudah);
  s.set.push(...berikut);
  return null;
}

function tutupSet(s, t, profil, a) {
  const benar = s.hasilSet.filter(h => h.mandiri).length, persen = (100 * benar) / s.set.length;
  const penuh = s.set.length >= Math.min(a.perSet, t.perLevel[s.level].length);
  const dijawab = s.hasil.filter(h => h.jenis === 'utama').length, sisa = s.jumlah - dijawab;
  const salah = s.hasilSet.filter(h => !h.mandiri).map(h => h.id), sudah = s.hasil.map(h => h.id);
  let kejadian = null;
  const p = (profil.penguasaan[t.id] ??= { level: s.level, tuntas: false });
  if (penuh && persen >= a.batasNaik) {
    const naik = naikDari(t, s.level);
    if (naik) { s.level = naik; p.level = naik; kejadian = 'naik'; }
    else { p.tuntas = true; p.level = s.level; s.selesai = true; return 'tuntas'; }
  } else if (penuh && persen < a.batasTurun && turunDari(t, s.level)) {
    s.level = turunDari(t, s.level); p.level = s.level; p.tuntas = false; kejadian = 'turun';
  } else if (penuh) { p.level = s.level; kejadian = 'penguatan'; }
  if (sisa <= 0) { s.selesai = true; return kejadian; }
  const n = Math.min(a.perSet, sisa);
  // Set penguatan memuat dulu soal yang tadi belum tepat
  s.set = kejadian === 'penguatan' ? acak(salah).slice(0, n) : [];
  s.set.push(...pilihSoal(t, s.level, t.perLevel[s.level].length, profil, sudah).filter(id => !s.set.includes(id)).slice(0, n - s.set.length));
  s.posisi = 0; s.hasilSet = [];
  return kejadian;
}

export function tutupSesi(s, profil, bank, hari) {
  if (!s.hasil.length || s.dicatat) return;
  s.dicatat = true;
  profil.riwayat.push({ hari, mode: s.mode, topikId: s.topikId, dijawab: s.hasil.length, mandiri: s.hasil.filter(h => h.mandiri).length });
  profil.riwayat = profil.riwayat.slice(-200);
}

// Laporan untuk orang tua. Hanya menggambarkan penguasaan topik, bukan menilai anak.
export function laporan(profil, bank) {
  const a = bank.aturan, topik = new Set([...Object.keys(profil.penguasaan), ...profil.riwayat.map(r => r.topikId), ...Object.keys(profil.ulang).map(id => bank.soal[id]?.topikId)]);
  const hasil = { dikuasai: [], diulang: [], dilatih: [] };
  for (const id of topik) {
    const t = bank.topik[id];
    if (!t) continue;
    const level = levelAnak(profil, t), tuntas = !!profil.penguasaan[id]?.tuntas;
    const belum = Object.keys(profil.ulang).filter(q => bank.soal[q]?.topikId === id);
    const perLevel = {};
    for (const q of belum) perLevel[bank.soal[q].level] = (perLevel[bank.soal[q].level] || 0) + 1;
    const target = profil.rencana?.target[id] || a.levelDikuasai;
    const isi = { target: profil.rencana?.target[id] || 0, topik: t, level, tuntas, belum: belum.length, perLevel, lulus: tuntas ? levelTopik(t) : levelTopik(t).filter(l => l < level) };
    if (belum.length >= a.batasUlang) hasil.diulang.push(isi);
    else if (tuntas || (posisi(profil, t) ?? 0) >= target) hasil.dikuasai.push(isi);
    else hasil.dilatih.push(isi);
  }
  return hasil;
}
