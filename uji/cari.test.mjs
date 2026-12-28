import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NAMA, susunBank } from '../js/data.js';
import { tafsir, cocokkan } from '../js/cari.js';
const bank = susunBank(Object.fromEntries(NAMA.map(n => [n, readFileSync(new URL(`../data/${n}.csv`, import.meta.url), 'utf8')])));
test('ketikan sehari-hari dipahami', () => {
  assert.deepEqual(tafsir('EYD dan tanda baca kelas 3, 10 soal', bank), { kelas: 3, jumlah: 10, mapel: 'Bahasa Indonesia', topik: 'EYD dan tanda baca' });
  assert.deepEqual(tafsir('tolong buatkan soal tentang bagian tumbuhan kls 4', bank), { kelas: 4, mapel: 'IPAS', topik: 'bagian tumbuhan' });
  assert.deepEqual(tafsir('Matematika kelas dua penjumlahan yang mudah', bank), { kelas: 2, level: 1, mapel: 'Matematika', topik: 'penjumlahan yang mudah' });
  assert.equal(tafsir('simple present bahasa inggris', bank).mapel, 'Bahasa Inggris');
  assert.deepEqual(tafsir('', bank), {});
});
test('pencarian menemukan topik di bank soal', () => {
  const c = (t, k = 3) => cocokkan(t, bank, k).map(x => x.nama);
  assert.equal(c('perkalian')[0], 'Perkalian dan pembagian sampai 100');
  assert.equal(c('pecahan')[0], 'Pecahan sederhana dan pecahan senilai');
  assert.equal(c('soal KPK kelas 6')[0], 'KPK dan FPB');
  assert.equal(c('rotasi bumi')[0], 'Tata surya, rotasi, dan revolusi Bumi');
  assert.deepEqual(c('fotosintesis'), []); assert.deepEqual(c('soal kelas 3'), []);
  assert.deepEqual(c('EYD dan tanda baca kelas 3'), []); assert.deepEqual(c('bagian tumbuhan kelas 4'), []);
  assert.equal(c('Perkalian cerita sehari-hari kelas 3')[0], 'Perkalian dan pembagian sampai 100');
});
