import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NAMA, susunBank } from '../js/data.js';
import * as M from '../js/mesin.js';
import * as R from '../js/rencana.js';
import { rapikanData, kosong } from '../js/simpanan.js';
const bank = susunBank(Object.fromEntries(NAMA.map(n => [n, readFileSync(new URL(`../data/${n}.csv`, import.meta.url), 'utf8')])));
const hari = '2026-12-28';
// lewat: level yang sudah dilewati per topik kelas 4 (urutan mapel di tab Mapel)
function siap(lewat, kelas = 4) {
  const p = M.profilBaru('N', kelas); p.rencana = R.rencanaBaru(bank, kelas, hari);
  R.topikRencana(bank, kelas).filter(t => t.kelas === kelas).forEach((t, i) => { if (lewat[i] !== null && lewat[i] !== undefined) p.penguasaan[t.id] = { level: lewat[i] + 1, tuntas: false }; });
  return p;
}
test('target awal terisi level 3 untuk setiap mapel, di semua kelas', () => {
  for (let k = 1; k <= 6; k++) {
    const t = R.targetAwal(bank, k), mapel = new Set(Object.entries(t).filter(([, v]) => v === 3).map(([id]) => bank.topik[id].mapel));
    assert.equal(mapel.size, k <= 2 ? 3 : 5, 'kelas ' + k);
  }
});
test('jarak = target dikurangi posisi; belum asesmen = null; di atas target = 0', () => {
  const p = siap([2, 0, 3, null, 1]), j = R.jarakTopik(p, bank).map(x => x.jarak);
  assert.deepEqual(j, [1, 3, 0, null, 2]);
  assert.deepEqual(R.fokus(p, bank).map(x => x.jarak), [3, 2, 1]);
  assert.equal(R.waktu(p, bank, hari).perlu, 12); assert.ok(R.waktu(p, bank, hari).cukup);
});
test('waktu kurang memberi saran minggu; mengubah target mengurangi kebutuhan', () => {
  const p = siap([0, 0, 0, 0, 0]); let w = R.waktu(p, bank, hari);
  assert.equal(w.perlu, 30); assert.equal(w.tersedia, 12); assert.equal(w.cukup, false); assert.equal(w.saranMinggu, 12);
  p.rencana.target[R.fokus(p, bank)[0].topik.id] = 0; assert.equal(R.waktu(p, bank, hari).perlu, 24);
});
test('menu: maksimal 3 topik, tanggal tersebar, topik terjauh dulu', () => {
  const p = siap([2, 0, 1, 1, 1]); p.rencana.kali = 5; const m = R.susunMenu(p, bank, hari);
  assert.equal(m.length, 5); assert.equal(new Set(m.map(x => x.topikId)).size, 3); assert.equal(m[0].topikId, R.fokus(p, bank)[0].topik.id);
  assert.deepEqual(m.map(x => x.hari), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01']);
});
test('menu tidak melebihi kebutuhan; sisanya ulangan topik yang tercapai', () => {
  const p = siap([2, 3, 3, 3, 3]); p.rencana.kali = 4; const m = R.susunMenu(p, bank, hari);
  assert.deepEqual(m.map(x => x.mode), ['bertahap', 'bertahap', 'ulangan', 'ulangan']); assert.notEqual(m[2].topikId, m[3].topikId);
});
test('sesi selesai ditandai dan tidak hilang; minggu baru menyusun menu baru', () => {
  const p = siap([2, 0, 1, 1, 1]), m = R.susunMenu(p, bank, hari), id = m[0].topikId;
  R.tandaiSelesai(p, bank, { topikId: id, mode: 'bertahap' }, hari);
  assert.equal(p.rencana.menu.length, 3); assert.equal(p.rencana.menu.filter(x => x.selesai).length, 1); assert.equal(R.waktu(p, bank, hari).tersedia, 11);
  R.susunMenu(p, bank, '2027-01-04'); assert.equal(p.rencana.menu.filter(x => x.selesai).length, 0); assert.equal(p.rencana.menu[0].hari, '2027-01-04');
  assert.equal(R.waktu(p, bank, '2027-01-25').habis, true);
  assert.equal(R.waktu(p, bank, '2027-01-25').tersedia, 0);
});
test('naik level memperkecil jarak, dan rencana ikut tersimpan di file progres', () => {
  const p = siap([0, 0, 0, 0, 0]), t = R.topikRencana(bank, 4)[0], s = M.buatSesi({ mode: 'bertahap', topikId: t.id, jumlah: 10, bank, profil: p, hari });
  while (!s.selesai) M.catat(s, { mandiri: true }, { bank, profil: p, hari });
  assert.equal(R.jarakTopik(p, bank).find(x => x.topik.id === t.id).jarak, 1);
  R.susunMenu(p, bank, hari);
  assert.deepEqual(rapikanData(JSON.parse(JSON.stringify({ ...kosong(), profil: [p] }))).profil[0], p);
  assert.equal(rapikanData({ profil: [{ nama: 'x', kelas: 1, rencana: { mulai: '<b>' } }] }).profil[0].rencana, null);
});
