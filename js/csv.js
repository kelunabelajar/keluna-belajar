// Membaca teks CSV menjadi daftar baris. Mendukung pemisah koma dan titik koma
// (Excel berbahasa Indonesia memakai titik koma).
export function bacaCSV(teks) {
  teks = teks.replace(/^\uFEFF/, '');
  const barisPertama = teks.split(/\r?\n/, 1)[0];
  const pemisah = (barisPertama.match(/;/g) || []).length > (barisPertama.match(/,/g) || []).length ? ';' : ',';
  const semua = [];
  let baris = [], sel = '', dalamKutip = false;
  for (let i = 0; i < teks.length; i++) {
    const h = teks[i];
    if (dalamKutip) {
      if (h === '"') {
        if (teks[i + 1] === '"') { sel += '"'; i++; } else dalamKutip = false;
      } else sel += h;
    } else if (h === '"' && sel === '') dalamKutip = true;
    else if (h === pemisah) { baris.push(sel); sel = ''; }
    else if (h === '\n' || h === '\r') {
      if (h === '\r' && teks[i + 1] === '\n') i++;
      baris.push(sel); semua.push(baris); baris = []; sel = '';
    } else sel += h;
  }
  if (sel !== '' || baris.length) { baris.push(sel); semua.push(baris); }
  if (!semua.length) return [];
  const kepala = semua[0].map(k => k.trim().toLowerCase());
  return semua.slice(1)
    .filter(b => b.some(s => s.trim() !== ''))
    .map(b => Object.fromEntries(kepala.map((k, i) => [k, (b[i] ?? '').trim()])));
}
// Memecah isi sel yang dipisah tanda |
export const pecah = teks => String(teks ?? '').split('|').map(s => s.trim()).filter(Boolean);
