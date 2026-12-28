/**
 * Server AI KELUNA Belajar. Ditempel di Google Sheet lewat Ekstensi > Apps Script.
 * Setelah disimpan, muat ulang Google Sheet. Menu "KELUNA" akan muncul di atas.
 * Kunci API diisi lewat menu itu. JANGAN menulis kunci API di dalam kode ini.
 */
const SITUS = 'https://kelunabelajar.github.io/keluna-belajar/';
const KOLOM = ['kelas', 'fase', 'mapel', 'topik', 'level', 'nama_level', 'arti_level', 'bloom'];
const KEPALA = {
  Pelanggan: ['kode', 'nama', 'berlaku_sampai', 'jatah_per_bulan', 'bulan', 'dipakai', 'catatan'],
  Gratis: ['perangkat', 'dipakai', 'terakhir'],
};

/* ---------- Menu di Google Sheet ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('KELUNA')
    .addItem('1. Isi kunci API', 'isiKunci').addItem('2. Periksa kesiapan', 'periksaKesiapan').addSeparator()
    .addItem('Buat kode langganan 1 bulan', 'kodeSebulan').addItem('Buat kode langganan 1 tahun', 'kodeSetahun').addToUi();
}
function isiKunci() {
  const ui = SpreadsheetApp.getUi(), r = ui.prompt('Isi kunci API', 'Tempel kunci API dari Claude Console (diawali sk-ant-):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const kunci = r.getResponseText().trim();
  if (!/^sk-ant-/.test(kunci)) return ui.alert('Itu bukan kunci API. Kuncinya diawali sk-ant-.');
  props_().setProperty('KUNCI_API', kunci);
  siapkanLembar_();
  ui.alert('Kunci tersimpan dan tidak tampil di lembar mana pun. Lanjut ke Apps Script: Deploy > New deployment > Web app.');
}
function periksaKesiapan() { siapkanLembar_(); SpreadsheetApp.getUi().alert(kesiapan_()); }
function kodeSebulan() { buatKode_(1); }
function kodeSetahun() { buatKode_(12); }
function buatKode_(bulan) {
  const ui = SpreadsheetApp.getUi(), r = ui.prompt('Kode langganan ' + (bulan === 12 ? '1 tahun' : '1 bulan'), 'Nama atau nomor WhatsApp pelanggan (untuk catatan Anda):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  siapkanLembar_();
  const huruf = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let acak = '';
  while (acak.length < 8) acak += huruf[parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 6), 16) % huruf.length];
  const kode = 'KLN-' + acak.slice(0, 4) + '-' + acak.slice(4), sampai = new Date();
  sampai.setMonth(sampai.getMonth() + bulan);
  lembar_('Pelanggan').appendRow([kode, r.getResponseText().trim(), tanggal_(sampai), Number(aturan_('jatah_langganan', 20)), '', 0, '']);
  ui.alert('Kode baru: ' + kode + '\n\nBerlaku sampai ' + tanggal_(sampai) + '. Kirim kode ini ke pelanggan. Kodenya juga tersimpan di tab Pelanggan.');
}

/* ---------- Permintaan dari aplikasi ---------- */
function doGet() { return ContentService.createTextOutput(kesiapan_()); }
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    return balas_(d.aksi === 'cek' ? status_(d) : layani_(d));
  } catch (err) {
    return balas_({ galat: err.message || 'Terjadi kendala di server AI.', alasan: err.alasan || '', sisa: err.sisa });
  }
}
const balas_ = isi => ContentService.createTextOutput(JSON.stringify(isi)).setMimeType(ContentService.MimeType.JSON);
const props_ = () => PropertiesService.getScriptProperties();
const tanggal_ = t => Utilities.formatDate(t, 'Asia/Jakarta', 'yyyy-MM-dd');
const teksTanggal_ = v => (Object.prototype.toString.call(v) === '[object Date]' ? tanggal_(v) : String(v).trim());
function tolak_(pesan, alasan, sisa) { const e = new Error(pesan); e.alasan = alasan; e.sisa = sisa; return e; }

function kesiapan_() {
  if (!props_().getProperty('KUNCI_API')) return 'Belum siap. Buka Google Sheet, lalu pilih menu KELUNA > 1. Isi kunci API.';
  if (!props_().getProperty('ID_LEMBAR')) return 'Belum siap. Buka Google Sheet, lalu pilih menu KELUNA > 2. Periksa kesiapan.';
  return 'Server AI KELUNA siap.';
}
function siapkanLembar_() {
  const b = SpreadsheetApp.getActiveSpreadsheet();
  props_().setProperty('ID_LEMBAR', b.getId());
  Object.keys(KEPALA).forEach(n => {
    if (b.getSheetByName(n)) return;
    const s = b.insertSheet(n);
    s.getRange(1, 1, 1, KEPALA[n].length).setValues([KEPALA[n]]).setFontWeight('bold');
    s.setFrozenRows(1);
    s.getRange('A:C').setNumberFormat('@'); // teks biasa, supaya tanggal dan kode tidak berubah
    if (n === 'Pelanggan') s.getRange('E:E').setNumberFormat('@');
  });
}
const lembar_ = n => SpreadsheetApp.openById(props_().getProperty('ID_LEMBAR')).getSheetByName(n);
// Batas dan jatah dibaca dari file pengaturan aplikasi, supaya cukup diubah di satu tempat
function aturan_(kunci, bawaan) {
  const c = CacheService.getScriptCache();
  let t = c.get('pengaturan');
  if (!t) { t = UrlFetchApp.fetch(SITUS + 'data/pengaturan.csv').getContentText('UTF-8'); c.put('pengaturan', t, 600); }
  const b = Utilities.parseCsv(t).filter(x => x[0] === kunci)[0];
  return b && b[1] !== '' ? b[1] : bawaan;
}
function cariBaris_(s, nilai) {
  const n = s.getLastRow();
  if (n < 2) return 0;
  const i = s.getRange(2, 1, n - 1, 1).getValues().findIndex(b => String(b[0]).trim().toUpperCase() === nilai.toUpperCase());
  return i < 0 ? 0 : i + 2;
}
function dikunci_(kerja) {
  const k = LockService.getScriptLock();
  k.waitLock(15000);
  try { const h = kerja(); SpreadsheetApp.flush(); return h; } finally { k.releaseLock(); }
}

function pelanggan_(kode) {
  const s = lembar_('Pelanggan'), r = cariBaris_(s, kode);
  if (!r) throw tolak_('Kode langganan tidak ditemukan. Periksa lagi tulisannya.', 'kode_salah');
  const v = s.getRange(r, 1, 1, 7).getValues()[0], hari = tanggal_(new Date()), sampai = teksTanggal_(v[2]);
  if (sampai < hari) throw tolak_('Masa langganan sudah berakhir pada ' + sampai + '.', 'berakhir', 0);
  const bulan = hari.slice(0, 7), dipakai = teksTanggal_(v[4]).slice(0, 7) === bulan ? Number(v[5]) || 0 : 0;
  return { s, r, bulan, dipakai, batas: Number(v[3]) || 0, sampai };
}
function status_(d) {
  const p = pelanggan_(String(d.kode || '').trim());
  return { jenis: 'langganan', sisa: Math.max(0, p.batas - p.dipakai), batas: p.batas, sampai: p.sampai };
}
// Memotong jatah lebih dulu (n pertanyaan), lalu dikembalikan sebagian atau semuanya jika AI gagal menjawab
function pakaiJatah_(d, perlu) {
  const kode = String(d.kode || '').trim();
  return dikunci_(() => {
    const p = props_(), hari = tanggal_(new Date());
    const hitung = (nama, batas) => {
      const x = (p.getProperty(nama) || '').split('|'), n = x[0] === hari ? Number(x[1]) : 0;
      if (n + perlu > batas) throw tolak_('Pembuat soal AI sedang penuh untuk hari ini. Coba lagi besok, ya.', 'penuh');
      return () => p.setProperty(nama, hari + '|' + (n + perlu));
    };
    const cukup = sisa => { if (sisa < perlu) throw tolak_('Sisa pertanyaan tinggal ' + sisa + ', cukup untuk ' + sisa * 10 + ' soal. Pilih jumlah soal yang lebih sedikit.', 'kurang', sisa); };
    const pengembali = c => n => dikunci_(() => { c.setValue(Math.max(0, Number(c.getValue()) - n)); });
    const catatTotal = hitung('TOTAL_HARI', Number(p.getProperty('BATAS_HARIAN') || 150));
    if (kode) {
      const l = pelanggan_(kode);
      if (l.dipakai >= l.batas) throw tolak_('Jatah bulan ini sudah habis. Jatah baru tersedia bulan depan.', 'habis_langganan', 0);
      cukup(l.batas - l.dipakai);
      l.s.getRange(l.r, 5, 1, 2).setValues([[l.bulan, l.dipakai + perlu]]);
      catatTotal();
      return { jenis: 'langganan', sisa: l.batas - l.dipakai - perlu, batas: l.batas, sampai: l.sampai, kembalikan: pengembali(l.s.getRange(l.r, 6)) };
    }
    const id = String(d.perangkat || '');
    if (!/^[a-z0-9-]{16,40}$/.test(id)) throw new Error('Perangkat tidak dikenali. Muat ulang aplikasi, lalu coba lagi.');
    const batas = Number(aturan_('batas_gratis_ai', 3)), s = lembar_('Gratis');
    let r = cariBaris_(s, id);
    const dipakai = r ? Number(s.getRange(r, 2).getValue()) || 0 : 0;
    if (dipakai >= batas) throw tolak_('Pertanyaan gratis sudah terpakai semua.', 'habis_gratis', 0);
    cukup(batas - dipakai);
    const catatGratis = hitung('GRATIS_HARI', Number(p.getProperty('BATAS_GRATIS_HARIAN') || 30));
    if (r) s.getRange(r, 2, 1, 2).setValues([[dipakai + perlu, hari]]); else { s.appendRow([id, perlu, hari]); r = s.getLastRow(); }
    catatGratis(); catatTotal();
    return { jenis: 'gratis', sisa: batas - dipakai - perlu, batas, kembalikan: pengembali(s.getRange(r, 2)) };
  });
}

function layani_(d) {
  // Hanya kolom yang dikenal dan pendek yang diterima, supaya server tidak dipakai untuk hal lain
  const rapi = (v, n) => String(v === undefined || v === null ? '' : v).replace(/[\r\n{}]/g, ' ').trim().slice(0, n);
  const isi = {};
  KOLOM.forEach(k => { isi[k] = rapi(d[k], 100); if (!isi[k]) throw new Error('Pilihan soal belum lengkap.'); });
  if (!/^[1-6]$/.test(isi.kelas) || !/^[1-5]$/.test(isi.level)) throw new Error('Kelas atau level tidak dikenal.');
  isi.catatan = rapi(d.catatan, 200) || isi.topik;
  const jumlah = Math.min(30, Math.max(1, Math.floor(Number(d.jumlah)) || 5)), perlu = Math.ceil(jumlah / 10); // 1 pertanyaan = sampai 10 soal
  if (kesiapan_() !== 'Server AI KELUNA siap.') throw new Error('Server AI belum selesai diatur.');

  const jatah = pakaiJatah_(d, perlu);
  try {
    const soal = mintaAI_(isi, jumlah);
    if (!soal.length) throw tolak_('Permintaan ini belum bisa dibuatkan soal. Coba tulis nama pelajaran atau topiknya.', 'tidak_cocok');
    const lebih = perlu - Math.ceil(soal.length / 10); // soal yang jadi lebih sedikit, jatahnya dikembalikan
    if (lebih > 0) { jatah.kembalikan(lebih); jatah.sisa += lebih; }
    return { teks: JSON.stringify(soal), jenis: jatah.jenis, sisa: jatah.sisa, batas: jatah.batas, sampai: jatah.sampai };
  } catch (err) {
    jatah.kembalikan(perlu);
    err.sisa = jatah.sisa + perlu;
    throw err;
  }
}
// Soal dibuat per 5 dalam beberapa permintaan bersamaan, supaya tidak melewati batas waktu Google.
// Setiap bagian mendapat tema sendiri supaya soalnya tidak berulang.
const TEMA = ['rumah dan keluarga', 'sekolah dan teman', 'pasar dan makanan', 'hewan, tumbuhan, dan alam', 'permainan dan olahraga', 'perjalanan dan pekerjaan'];
function mintaAI_(isi, jumlah) {
  const p = props_(), model = p.getProperty('MODEL') || 'claude-opus-5-6';
  const pola = UrlFetchApp.fetch(SITUS + 'data/permintaan_ai.txt').getContentText('UTF-8');
  const bagian = [];
  for (let sisa = jumlah; sisa > 0; sisa -= 5) bagian.push(Math.min(5, sisa));
  const kirim = bagian.map((n, i) => {
    const data = Object.assign({}, isi, { jumlah: n });
    let teks = pola.replace(/\{(\w+)\}/g, (semua, k) => (data[k] === undefined ? semua : String(data[k])));
    if (bagian.length > 1) teks += '\n\nIni bagian ' + (i + 1) + ' dari ' + bagian.length + '. Supaya berbeda dari bagian lain, utamakan cerita dan contoh tentang ' + TEMA[i] + ', selama cocok dengan topiknya.';
    const badan = { model, max_tokens: 16000, output_config: { effort: 'low' }, messages: [{ role: 'user', content: teks }] };
    const kepala = { 'x-api-key': p.getProperty('KUNCI_API'), 'anthropic-version': '2026-10-21' };
    if (!/haiku/.test(model)) { badan.fallbacks = 'default'; kepala['anthropic-beta'] = 'server-side-fallback-2026-07-01'; } // jika ditolak, dicoba di model lain
    return { url: 'https://api.anthropic.com/v1/messages', method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: kepala, payload: JSON.stringify(badan) };
  });
  const hasil = UrlFetchApp.fetchAll(kirim).map(bacaJawaban_), jadi = hasil.filter(h => h.soal);
  if (!jadi.length) throw hasil[0].galat;
  const ada = {};
  return jadi.reduce((a, h) => a.concat(h.soal), []).filter(s => {
    const k = (String(s && s.cerita) + '|' + String(s && s.pertanyaan) + '|' + String(s && s.jawaban)).toLowerCase();
    return ada[k] ? false : (ada[k] = true);
  });
}
function bacaJawaban_(r) {
  const status = r.getResponseCode(), gagal = pesan => ({ galat: new Error(pesan) });
  if (status !== 200) {
    console.error(status + ' ' + r.getContentText().slice(0, 500)); // terlihat di menu Executions
    return gagal(status === 429 || status === 529 ? 'AI sedang ramai. Coba lagi beberapa menit lagi.' : 'Pembuat soal AI sedang bermasalah (kode ' + status + '). Coba lagi nanti.');
  }
  const j = JSON.parse(r.getContentText());
  if (j.stop_reason === 'refusal') return { soal: [] };
  if (j.stop_reason === 'max_tokens') return gagal('Jawaban AI terpotong. Coba dengan jumlah soal lebih sedikit.');
  const t = j.content.filter(b => b.type === 'text').map(b => b.text).join('');
  try {
    const soal = JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1));
    return Array.isArray(soal) ? { soal } : gagal('Jawaban AI belum terbaca. Coba lagi.');
  } catch (e) { return gagal('Jawaban AI belum terbaca. Coba lagi.'); }
}
