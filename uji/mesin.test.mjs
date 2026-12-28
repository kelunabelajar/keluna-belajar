// Jalankan: node --test uji/*.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bacaCSV } from '../js/csv.js';
import { periksaBank, periksa, bentuk, pasangan, kunciTampil } from '../js/soal.js';
import { NAMA, susunBank } from '../js/data.js';
import * as M from '../js/mesin.js';
import { rapikanData, gabung, kosong } from '../js/simpanan.js';
import { bacaBalasanAI } from '../js/ai.js';

const mentah = Object.fromEntries(NAMA.map(n => [n, readFileSync(new URL(`../data/${n}.csv`, import.meta.url), 'utf8')]));
const bank = susunBank(mentah), hari = '2026-12-27';
const topik = (kelas, mapel) => Object.values(bank.topik).find(t => t.mapel === mapel && t.kelas === kelas);
const mtk1 = topik(1, 'Matematika'), mtk4 = topik(4, 'Matematika');
function jalankan(s, profil, fn) { const k = []; let i = 0; while (!s.selesai && i < 99) { k.push(M.catat(s, { mandiri: fn(i, s) }, { bank, profil, hari })); i++; } return k; }

test('bank soal bawaan bersih dan lengkap', () => {
  const p = periksaBank(bacaCSV(mentah.soal));
  assert.deepEqual(p.filter(x => x.masalah.length).map(x => [x.soal.id, x.masalah]), []);
  assert.equal(Object.keys(bank.topik).length, 28);
  for (const t of Object.values(bank.topik)) for (let l = 1; l <= 4; l++) { assert.ok(t.perLevel[l].length >= 5, t.id + l); assert.ok(t.contoh[l], 'contoh ' + t.id + l); }
  for (const t of Object.values(bank.topik)) assert.ok(t.saran.length && t.deskripsi, t.id);
});
test('kunci setiap soal dinilai benar oleh pemeriksa', () => {
  for (const s of Object.values(bank.soal)) {
    const b = bentuk(s), pecah = x => x.split('|').map(y => y.trim());
    const j = b === 'jodoh' ? pasangan(s).map(p => p[1]) : b === 'urut' ? pecah(s.jawaban) : b === 'isian' ? pecah(s.jawaban)[0] : s.jawaban;
    assert.ok(periksa(s, j), s.id); assert.ok(kunciTampil(s));
  }
});
test('isian menerima variasi tulisan yang wajar', () => {
  const s = k => ({ tipe_soal: 'isian', jawaban: k });
  assert.ok(periksa(s('12'), ' 12 buah.')); assert.ok(periksa(s('1000'), '1.000')); assert.ok(periksa(s('1/2'), '1 / 2'));
  assert.ok(periksa(s('5 | lima'), 'Lima')); assert.ok(!periksa(s('12'), '2')); assert.ok(!periksa(s('12'), '')); assert.ok(!periksa(s('12'), '120'));
});
test('CSV: koma, titik koma, kutip, dan baris baru', () => {
  assert.deepEqual(bacaCSV('a,b\n"x, ""y""","1\n2"'), [{ a: 'x, "y"', b: '1\n2' }]);
  assert.deepEqual(bacaCSV('\uFEFFa;b\r\n1;2\r\n;\r\n'), [{ a: '1', b: '2' }]);
});
test('80% benar menaikkan level, di bawahnya memberi penguatan', () => {
  let p = M.profilBaru('A', 1), s = M.buatSesi({ mode: 'bertahap', topikId: mtk1.id, jumlah: 5, bank, profil: p, hari });
  assert.equal(jalankan(s, p, i => i !== 0).at(-1), 'naik'); assert.equal(p.penguasaan[mtk1.id].level, 2);
  p = M.profilBaru('B', 1); s = M.buatSesi({ mode: 'bertahap', topikId: mtk1.id, jumlah: 10, bank, profil: p, hari });
  const salah = [];
  for (let i = 0; i < 5; i++) { const id = M.sekarang(s).id; if (i < 2) salah.push(id); var k = M.catat(s, { mandiri: i >= 2 }, { bank, profil: p, hari }); }
  assert.equal(k, 'penguatan'); assert.deepEqual([...s.set.slice(0, 2)].sort(), salah.sort()); assert.equal(s.set.length, 5); assert.equal(new Set(s.set).size, 5);
});
test('di bawah 40% kembali satu level', () => {
  const p = M.profilBaru('A', 1); p.penguasaan[mtk1.id] = { level: 3, tuntas: false };
  const s = M.buatSesi({ mode: 'bertahap', topikId: mtk1.id, jumlah: 5, bank, profil: p, hari });
  assert.equal(jalankan(s, p, () => false).at(-1), 'turun'); assert.equal(p.penguasaan[mtk1.id].level, 2);
});
test('sampai puncak: 20 soal benar semua membuat topik kelas 1 tuntas; kelas 4 lanjut ke Jagoan', () => {
  let p = M.profilBaru('A', 1), s = M.buatSesi({ mode: 'bertahap', topikId: mtk1.id, jumlah: 20, bank, profil: p, hari });
  assert.equal(jalankan(s, p, () => true).at(-1), 'tuntas'); assert.equal(M.laporan(p, bank).dikuasai.length, 1);
  p = M.profilBaru('A', 4); s = M.buatSesi({ mode: 'bertahap', topikId: mtk4.id, jumlah: 20, bank, profil: p, hari });
  jalankan(s, p, () => true); assert.equal(p.penguasaan[mtk4.id].level, 5);
});
test('tes awal selalu 3-5 soal dan menentukan level mulai', () => {
  for (const [fn, level] of [[() => false, 1], [() => true, 4], [i => i < 2, 3]]) {
    const p = M.profilBaru('A', 1), s = M.buatSesi({ mode: 'tes', topikId: mtk1.id, bank, profil: p, hari });
    jalankan(s, p, fn); assert.ok(s.hasil.length >= 3 && s.hasil.length <= 5, String(s.hasil.length));
    assert.equal(p.penguasaan[mtk1.id].level, level); assert.deepEqual(p.ulang, {}); assert.equal(new Set(s.hasil.map(h => h.id)).size, s.hasil.length);
  }
});
test('soal yang belum tepat muncul lagi: sesi berikutnya, 3 hari, 7 hari, lalu selesai', () => {
  const p = M.profilBaru('A', 1), id = mtk1.perLevel[1][0], a = bank.aturan;
  M.catatUlang(p, id, false, a, hari); assert.deepEqual(M.jatuhTempo(p, bank, hari), [id]);
  const s = M.buatSesi({ mode: 'ingat', jumlah: 10, bank, profil: p, hari }); assert.equal(M.sekarang(s).id, id);
  M.catat(s, { mandiri: true }, { bank, profil: p, hari }); assert.ok(s.selesai);
  assert.equal(p.ulang[id].tempo, '2026-12-30'); assert.equal(M.jatuhTempo(p, bank, hari).length, 0);
  M.catatUlang(p, id, true, a, '2026-12-30'); assert.equal(p.ulang[id].tempo, '2027-01-06');
  M.catatUlang(p, id, true, a, '2027-01-06'); assert.equal(p.ulang[id], undefined);
});
test('soal lama diselipkan di awal latihan bertahap mapel yang sama', () => {
  const p = M.profilBaru('A', 1), id = mtk1.perLevel[3][0]; M.catatUlang(p, id, false, bank.aturan, hari);
  const s = M.buatSesi({ mode: 'bertahap', topikId: mtk1.id, jumlah: 5, bank, profil: p, hari });
  assert.deepEqual(M.sekarang(s), { id, jenis: 'ingat' }); jalankan(s, p, () => true); assert.equal(s.hasil.length, 6); assert.equal(p.penguasaan[mtk1.id].level, 2);
});
test('ulangan dan lembar cetak urut dari mudah ke menantang tanpa soal kembar', () => {
  const profil = M.profilBaru('A', 1);
  for (const mode of ['ulangan', 'bertahap', 'tes']) for (const jumlah of [5, 10, 20]) {
    const l = M.susunLembar({ mode, topikId: mtk1.id, jumlah, bank, profil });
    assert.equal(l.length, mode === 'tes' ? 5 : jumlah); assert.equal(new Set(l).size, l.length);
    const lv = l.map(id => bank.soal[id].level); assert.deepEqual(lv, [...lv].sort());
  }
});
test('impor progres menolak bentuk salah dan menyimpan yang benar', () => {
  assert.equal(rapikanData({ a: 1 }), null); assert.equal(rapikanData(null), null);
  const p = M.profilBaru('Kakak', 4); p.penguasaan.x = { level: 2, tuntas: false };
  const b = rapikanData(JSON.parse(JSON.stringify({ ...kosong(), profil: [p, { nama: 5 }], aktif: p.id })));
  assert.equal(b.profil.length, 1); assert.deepEqual(b.profil[0], p);
  assert.equal(gabung({ ...kosong(), profil: [M.profilBaru('Adik', 1)] }, b).profil.length, 2);
});
test('balasan AI diperiksa; yang salah ditandai', () => {
  const dasar = { kelas: 4, mapel: 'Matematika', topik: mtk4.nama, elemen: 'Bilangan', level: 2, bloom: 'Memahami' };
  const baik = { tipe_soal: 'pilihan_ganda', pertanyaan: 'Mana?', pilihan: ['a', 'b'], jawaban: 'a', petunjuk_1: 'x', petunjuk_2: 'y', pembahasan: 'z' };
  const h = bacaBalasanAI('Ini soalnya:\n```json\n' + JSON.stringify([baik, { ...baik, jawaban: 'c' }]) + '\n```', dasar);
  assert.equal(h.length, 2); assert.equal(h[0].masalah.length, 0); assert.ok(h[1].masalah.length);
  const b2 = susunBank(mentah, [h[0].soal]); assert.equal(b2.topik[mtk4.id].perLevel[2].length, mtk4.perLevel[2].length + 1);
  assert.throws(() => bacaBalasanAI('maaf', dasar));
});
test('jawaban soal benar/salah seimbang di setiap mapel, supaya tidak bisa ditebak', () => {
  for (const m of bank.mapel) {
    const j = Object.values(bank.soal).filter(s => s.mapel === m.nama && s.tipe_soal === 'benar_salah').map(s => s.jawaban), benar = j.filter(x => x === 'Benar').length / j.length;
    assert.ok(benar >= 0.35 && benar <= 0.65, `${m.nama}: ${Math.round(benar * 100)}% Benar`);
  }
});
