/**
 * Server kecil untuk fitur "Buat otomatis" (opsional).
 * Kunci API disimpan di Project Settings > Script Properties, BUKAN di file ini dan bukan di aplikasi.
 *
 * Script Properties yang perlu diisi:
 *   KUNCI_API      kunci API dari Claude Console (wajib)
 *   KODE_AKSES     kata sandi yang dibagikan ke orang tua (wajib), misalnya tunas2027
 *   URL_PETUNJUK   opsional, alamat file permintaan_ai.txt jika web Anda pindah
 *   BATAS_HARIAN   jumlah permintaan paling banyak per hari, bawaan 30
 *   MODEL          bawaan claude-opus-5-6
 */
const KOLOM = ['kelas', 'fase', 'mapel', 'topik', 'level', 'nama_level', 'arti_level', 'bloom', 'jumlah'];

// Buka alamat Web app di browser untuk memeriksa apakah server sudah siap
function doGet() {
  const p = PropertiesService.getScriptProperties();
  const kurang = ['KUNCI_API', 'KODE_AKSES'].filter(k => !p.getProperty(k));
  return ContentService.createTextOutput(kurang.length ? 'Belum lengkap. Isi dulu: ' + kurang.join(', ') : 'Server AI KELUNA siap.');
}
function doPost(e) {
  try {
    return balas({ teks: buatSoal(JSON.parse(e.postData.contents)) });
  } catch (err) {
    return balas({ galat: err.message || 'Terjadi kendala di server AI.' });
  }
}
const balas = isi => ContentService.createTextOutput(JSON.stringify(isi)).setMimeType(ContentService.MimeType.JSON);

function buatSoal(d) {
  const p = PropertiesService.getScriptProperties();
  const kode = p.getProperty('KODE_AKSES');
  if (!kode) throw new Error('Server AI belum selesai diatur.');
  if (String(d.kode || '') !== kode) throw new Error('Kode akses belum tepat.');
  // Hanya kolom yang dikenal dan pendek yang diterima, supaya server tidak dipakai untuk hal lain
  const isi = {};
  KOLOM.forEach(k => {
    const v = String(d[k] === undefined ? '' : d[k]).replace(/[\r\n{}]/g, ' ').trim();
    if (!v || v.length > 100) throw new Error('Pilihan soal belum lengkap.');
    isi[k] = v;
  });
  if (!/^[1-6]$/.test(isi.kelas) || !/^[1-5]$/.test(isi.level)) throw new Error('Kelas atau level tidak dikenal.');
  isi.catatan = String(d.catatan || isi.topik).replace(/[\r\n{}]/g, ' ').trim().slice(0, 200);
  isi.jumlah = Math.min(5, Math.max(1, Number(isi.jumlah) || 5)); // server Google membatasi waktu tunggu
  pakaiJatah(p);

  const pola = UrlFetchApp.fetch(p.getProperty('URL_PETUNJUK') || 'https://kelunabelajar.github.io/keluna-belajar/data/permintaan_ai.txt').getContentText('UTF-8');
  const permintaan = pola.replace(/\{(\w+)\}/g, (semua, k) => (isi[k] === undefined ? semua : String(isi[k])));
  const r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    headers: { 'x-api-key': p.getProperty('KUNCI_API'), 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' },
    payload: JSON.stringify({
      model: p.getProperty('MODEL') || 'claude-opus-5-6',
      max_tokens: 16000,
      output_config: { effort: 'low' },
      fallbacks: 'default', // jika model utama menolak, permintaan dicoba di model lain
      messages: [{ role: 'user', content: permintaan }],
    }),
  });
  const status = r.getResponseCode();
  if (status !== 200) {
    console.error(status + ' ' + r.getContentText().slice(0, 500));
    throw new Error(status === 401 ? 'Kunci API di server belum benar.' : status === 429 ? 'Layanan AI sedang ramai. Coba lagi beberapa menit lagi.' : 'Layanan AI belum bisa menjawab (kode ' + status + ').');
  }
  const j = JSON.parse(r.getContentText());
  if (j.stop_reason === 'refusal') throw new Error('AI tidak bisa membuat soal untuk topik ini. Coba topik lain.');
  if (j.stop_reason === 'max_tokens') throw new Error('Jawaban AI terpotong. Coba dengan jumlah soal lebih sedikit.');
  return j.content.filter(b => b.type === 'text').map(b => b.text).join('');
}

function pakaiJatah(p) {
  const kunci = LockService.getScriptLock();
  kunci.waitLock(10000);
  try {
    const hari = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
    const [tgl, n] = (p.getProperty('JATAH') || '').split('|');
    const dipakai = tgl === hari ? Number(n) : 0;
    if (dipakai >= Number(p.getProperty('BATAS_HARIAN') || 30)) throw new Error('Jatah soal AI hari ini sudah habis. Coba lagi besok.');
    p.setProperty('JATAH', hari + '|' + (dipakai + 1));
  } finally {
    kunci.releaseLock();
  }
}
