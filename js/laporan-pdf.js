// Membuat laporan belajar dalam bentuk PDF, langsung di perangkat (tidak ada data yang dikirim)
const KERTAS = { w: 210, h: 297, tepi: 18, bawah: 274 };
const W = { teks: '#4A2740', redup: '#75586B', krem: '#FBF0DA', garis: '#DFCBA6', emas: '#F4C04A', daun: '#A5CF86', daunMuda: '#E2EED6', pink: '#F3AEB6', hijau: '#4F6F52' };
const MODE = { bertahap: 'Latihan bertahap', tes: 'Asesmen awal', ulangan: 'Ulangan topik', ingat: 'Mengulang soal', soalAI: 'Soal buatan AI' };
const HURUF = [['Nunito', 'normal', 'nunito-400'], ['Nunito', 'bold', 'nunito-700'], ['Fredoka', 'normal', 'fredoka-600']];
// Font laporan hanya memuat huruf Latin, jadi emoji dan aksara lain dilewati
const bersih = t => String(t).replace(/[^\u0020-\u007E\u00A0-\u017F\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/g, '').replace(/ {2,}/g, ' ').trim();

let siap = null;
async function ambil(u) { const r = await fetch(u); if (!r.ok) throw new Error(u); return r; }
const base64 = async u => { const b = new Uint8Array(await (await ambil(u)).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const muatPustaka = () => (window.jspdf ? Promise.resolve() : new Promise((ya, tidak) => { const s = Object.assign(document.createElement('script'), { src: 'pustaka/jspdf.umd.min.js', onload: ya, onerror: () => { s.remove(); tidak(new Error('pustaka')); } }); document.head.append(s); }));
export function siapkanPdf() {
  siap ??= Promise.all([muatPustaka(), base64('ikon/logo-pdf.jpg'), ...HURUF.map(h => base64(`font/${h[2]}.ttf`))]).catch(e => { siap = null; throw e; });
  return siap;
}

// daftar: [{ profil, laporan }], satu anak dimulai di halaman baru
export async function buatPdf({ daftar, bank, tanggal, tgl }) {
  const [, logo, ...font] = await siapkanPdf(), d = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  HURUF.forEach(([nama, gaya, file], i) => { d.addFileToVFS(`${file}.ttf`, font[i]); d.addFont(`${file}.ttf`, nama, gaya); });
  d.setProperties({ title: 'Laporan belajar KELUNA', author: 'KELUNA Belajar' }); d.setLanguage?.('id');
  const lebar = KERTAS.w - 2 * KERTAS.tepi, x0 = KERTAS.tepi; let y = 0;
  const pakai = (ukuran, gaya = 'normal', warna = W.teks, nama = 'Nunito') => { d.setFont(nama, gaya); d.setFontSize(ukuran); d.setTextColor(warna); };
  const tinggi = ukuran => ukuran * .3528 * 1.35;
  const pecah = (t, l, ukuran, gaya, nama) => { pakai(ukuran, gaya, W.teks, nama); return d.splitTextToSize(bersih(t), l); };
  const tulis = (t, x, l, ukuran, gaya, warna, nama) => { const b = pecah(t, l, ukuran, gaya, nama); pakai(ukuran, gaya, warna, nama); b.forEach(s => { d.text(s, x, y + ukuran * .3528); y += tinggi(ukuran); }); };
  const kotak = (x, t, l, h, isi, garis, r = 2.5) => { if (isi) d.setFillColor(isi); if (garis) { d.setDrawColor(garis); d.setLineWidth(.3); } d.roundedRect(x, t, l, h, r, r, isi && garis ? 'FD' : isi ? 'F' : 'S'); };
  const muat = h => { if (y + h > KERTAS.bawah) { d.addPage(); y = KERTAS.tepi; } };
  const judul = (t, sisa = 30) => { muat(sisa); y += 5; tulis(t, x0, lebar, 14, 'normal', W.teks, 'Fredoka'); y += 2; };
  const nama = n => bank.level.find(v => v.level === n)?.nama || '';

  daftar.forEach(({ profil: p, laporan: l }, ke) => {
    if (ke) d.addPage();
    y = 16; d.addImage(logo, 'JPEG', KERTAS.w - KERTAS.tepi - 24, 13, 24, 24 * LOGO_RASIO);
    y = 20; tulis(`Laporan belajar ${bersih(p.nama) || 'anak'}`, x0, lebar - 32, 20, 'normal', W.teks, 'Fredoka');
    y += 1; tulis(`Kelas ${p.kelas}. Laporan ini dibuat pada ${tgl(tanggal)}.`, x0, lebar - 32, 11, 'normal', W.redup);
    y = Math.max(y + 5, 46);
    const jml = k => p.riwayat.reduce((n, r) => n + r[k], 0);
    if (p.riwayat.length) {
      const lb = (lebar - 8) / 3;
      [[p.riwayat.length, 'kali berlatih'], [jml('dijawab'), 'soal dikerjakan'], [jml('mandiri'), 'tepat pada percobaan pertama']].forEach(([n, ket], i) => {
        const x = x0 + i * (lb + 4); kotak(x, y, lb, 21, W.krem);
        pakai(20, 'normal', W.teks, 'Fredoka'); d.text(String(n), x + lb / 2, y + 10, { align: 'center' }); pakai(9.5, 'normal', W.teks); d.text(ket, x + lb / 2, y + 16.5, { align: 'center' });
      });
      y += 23;
    } else tulis('Anak belum menyelesaikan latihan pertamanya.', x0, lebar, 11);

    const topik = [...l.diulang.map(v => [v, 'Perlu diulang', W.pink]), ...l.dilatih.map(v => [v, 'Sedang dilatih', W.emas]), ...l.dikuasai.map(v => [v, 'Sudah dikuasai', W.daun])];
    if (topik.length) judul('Kemajuan setiap topik', 62);
    for (const [v, status, warna] of topik) {
      const t = v.topik, dalam = lebar - 10, ket = `${v.tuntas ? 'Anak sudah melewati semua level.' : `Anak sedang berlatih di level ${nama(v.level)}.`}${v.belum ? ` Ada ${v.belum} soal yang akan diulang.` : ''}`;
      const saran = t.saran[0] ? `Kegiatan di rumah: ${t.saran[0]}` : '', h = 5 + pecah(t.nama, dalam - 36, 12, 'bold').length * tinggi(12) + tinggi(9.5) + 13 + (pecah(ket, dalam, 11).length + (saran ? pecah(saran, dalam, 11).length : 0)) * tinggi(11) + 4;
      muat(h); const atas = y; kotak(x0, atas, lebar, h, null, W.garis);
      kotak(x0 + lebar - 37, atas + 4, 32, 6.5, warna, null, 3.2); pakai(9, 'bold'); d.text(status, x0 + lebar - 21, atas + 8.4, { align: 'center' });
      y = atas + 4; tulis(t.nama, x0 + 5, dalam - 36, 12, 'bold'); tulis(`${t.mapel}, kelas ${t.kelas}`, x0 + 5, dalam, 9.5, 'normal', W.redup); y += 2;
      const level = [...new Set([...v.lulus, v.level, ...bank.level.map(n => n.level).filter(n => t.perLevel[n]?.length)])].sort(), lb = (dalam - (level.length - 1) * 2) / level.length;
      level.forEach((n, i) => { const lewat = v.lulus.includes(n), kini = n === v.level && !v.tuntas, x = x0 + 5 + i * (lb + 2); kotak(x, y, lb, 7, lewat ? W.daunMuda : kini ? W.emas : '#FFFFFF', lewat ? W.hijau : W.garis, 1.5); pakai(9, kini ? 'bold' : 'normal'); d.text(nama(n), x + lb / 2, y + 4.7, { align: 'center' }); });
      y += 10; tulis(ket, x0 + 5, dalam, 11); if (saran) tulis(saran, x0 + 5, dalam, 11); y = atas + h + 3;
    }
    if (topik.length) { muat(6); tulis('Warna hijau menandai level yang sudah dilewati. Warna kuning menandai level yang sedang dilatih.', x0, lebar, 9, 'normal', W.redup); }

    const riwayat = [...p.riwayat].reverse().slice(0, 15), k = [x0, x0 + 42, x0 + lebar - 32];
    const kepala = () => { pakai(10, 'bold'); ['Tanggal', 'Topik', 'Jawaban tepat'].forEach((t, i) => d.text(t, k[i], y + 4)); y += 6; d.setDrawColor(W.teks); d.setLineWidth(.4); d.line(x0, y, x0 + lebar, y); y += 1.5; };
    if (riwayat.length) { judul('Riwayat latihan', 32); kepala(); }
    for (const r of riwayat) {
      const l2 = k[2] - k[1] - 4, tn = bank.topik[r.topikId]?.nama || 'Beberapa topik', h = pecah(tn, l2, 10).length * tinggi(10) + tinggi(9) + 3;
      if (y + h > KERTAS.bawah) { d.addPage(); y = KERTAS.tepi; kepala(); }
      const atas = y; pakai(10); d.text(bersih(tgl(r.hari)), k[0], atas + 3.6); d.text(`${r.mandiri} dari ${r.dijawab} soal`, k[2], atas + 3.6);
      tulis(tn, k[1], l2, 10); tulis(MODE[r.mode] || 'Latihan', k[1], l2, 9, 'normal', W.redup); y = atas + h - 1; d.setDrawColor(W.garis); d.setLineWidth(.2); d.line(x0, y, x0 + lebar, y); y += 1.5;
    }
  });
  const total = d.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    d.setPage(i); y = 281; tulis('Laporan ini hanya menggambarkan latihan anak di aplikasi. Untuk mengetahui penilaian belajar anak, Ayah/Bunda dapat berdiskusi dengan gurunya.', x0, lebar - 40, 8, 'normal', W.redup);
    pakai(8, 'normal', W.redup); d.text(`KELUNA Belajar, halaman ${i} dari ${total}`, x0 + lebar, 283.8, { align: 'right' });
  }
  return d.output('blob');
}
const LOGO_RASIO = 1.19;
