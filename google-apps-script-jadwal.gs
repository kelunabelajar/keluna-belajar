/**
 * Jadwal sesi gratis KELUNA. Ditempel di Google Sheet BARU lewat Ekstensi > Apps Script.
 * Setelah disimpan, muat ulang Google Sheet. Menu "JADWAL" akan muncul di atas.
 * Link meeting diisi lewat menu itu. JANGAN menulis link meeting di dalam kode ini.
 *
 * Aturan: satu waktu hanya untuk satu keluarga. Menutup jadwal: ubah kolom "buka" menjadi Tidak.
 * Membatalkan pendaftaran: ubah kolom "status" di lembar Pendaftar menjadi Batal, lalu waktunya terbuka lagi.
 */
const ZONA = 'Asia/Jakarta';
const JEDA_JAM = 12; // pendaftaran ditutup 12 jam sebelum sesi
const KEPALA_JADWAL = ['tanggal', 'mulai', 'selesai', 'buka', 'catatan'];
const KEPALA_PENDAFTAR = ['waktu_daftar', 'tanggal', 'mulai', 'selesai', 'nama', 'whatsapp', 'email', 'wilayah', 'kelas', 'pelajaran', 'kendala', 'mencari_les', 'mulai_les', 'tahu_dari', 'cerita', 'status', 'pengingat'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/* ---------- Menu di Google Sheet ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('JADWAL')
    .addItem('1. Siapkan jadwal Januari', 'siapkan').addItem('2. Isi link meeting', 'isiLink').addItem('3. Periksa kesiapan', 'periksa').addToUi();
}
function siapkan() {
  siapkanLembar_();
  const s = lembar_('Jadwal');
  if (s.getLastRow() < 2) {
    const baris = [];
    ['2027-01-08', '2027-01-15', '2027-01-22', '2027-01-29'].forEach(t => baris.push([t, '16:00', '16:45', 'Ya', ''], [t, '19:00', '19:45', 'Ya', '']));
    ['2027-01-09', '2027-01-16', '2027-01-23'].forEach(t => baris.push([t, '09:00', '09:45', 'Ya', ''], [t, '10:30', '11:15', 'Ya', ''], [t, '13:30', '14:15', 'Ya', ''], [t, '16:00', '16:45', 'Ya', '']));
    baris.sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
    s.getRange(2, 1, baris.length, KEPALA_JADWAL.length).setValues(baris);
  }
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'kirimPengingat')) ScriptApp.newTrigger('kirimPengingat').timeBased().everyHours(1).create();
  SpreadsheetApp.getUi().alert('Jadwal sudah siap. Lanjut ke menu JADWAL > 2. Isi link meeting.');
}
function isiLink() {
  const ui = SpreadsheetApp.getUi(), r = ui.prompt('Isi link meeting', 'Tempel link Google Meet atau Zoom (diawali https://):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const link = r.getResponseText().trim();
  if (!/^https:\/\/([\w-]+\.)*(meet\.google\.com|zoom\.us|teams\.microsoft\.com|teams\.live\.com)\/\S+$/.test(link)) return ui.alert('Link itu belum dikenali. Pakai link Google Meet, Zoom, atau Teams yang diawali https://');
  props_().setProperty('LINK', link);
  ui.alert('Link tersimpan. Lanjut ke Apps Script: Deploy > New deployment > Web app.');
}
function periksa() {
  siapkanLembar_();
  SpreadsheetApp.getUi().alert([props_().getProperty('LINK') ? 'Link meeting: sudah diisi' : 'Link meeting: BELUM diisi', 'Jadwal yang masih terbuka: ' + tersedia_().length, 'Sisa kuota email hari ini: ' + MailApp.getRemainingDailyQuota()].join('\n'));
}

/* ---------- Alamat yang dipanggil halaman pendaftaran ---------- */
function doGet() { return balas_({ ok: !!props_().getProperty('LINK'), jadwal: props_().getProperty('LINK') ? tersedia_() : [] }); }
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return balas_({ ok: false, pesan: 'Data tidak terbaca. Muat ulang halaman, lalu coba lagi.' }); }
  if (d.situs) return balas_({ ok: false, pesan: 'Pendaftaran tidak dapat diproses.' }); // kolom jebakan untuk robot
  const link = props_().getProperty('LINK');
  if (!link) return balas_({ ok: false, pesan: 'Pendaftaran belum dibuka.' });
  const t = (x, n) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n);
  const nama = t(d.nama, 80), wa = nomor_(d.whatsapp), email = t(d.email, 120).toLowerCase();
  if (nama.length < 2) return salah_('Nama belum diisi.');
  if (!/^628\d{7,12}$/.test(wa)) return salah_('Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.');
  if (!/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[a-z]{2,}$/.test(email)) return salah_('Alamat email belum benar.');
  if (!/^Kelas [1-6]$/.test(d.kelas)) return salah_('Kelas anak belum dipilih.');
  if (d.setuju !== true) return salah_('Centang persetujuan lebih dulu.');
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(20000)) return salah_('Sedang ramai. Coba lagi sebentar.');
  let pilih;
  try {
    if (pendaftar_().some(p => p.status !== 'Batal' && p.waktu > new Date() && (p.whatsapp === wa || p.email === email))) return salah_('Nomor atau email ini sudah punya jadwal. Untuk mengubahnya, balas email konfirmasi dari KELUNA.');
    const buka = tersedia_();
    pilih = buka.filter(j => j.id === d.jadwal)[0];
    if (!pilih) return balas_({ ok: false, penuh: true, pesan: 'Waktu itu baru saja diambil keluarga lain. Silakan pilih waktu yang lain.', jadwal: buka });
    lembar_('Pendaftar').appendRow([Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd HH:mm'), pilih.tanggal, pilih.mulai, pilih.selesai, nama, wa, email, t(d.wilayah, 40), d.kelas, t(d.pelajaran, 60), t(d.kendala, 300), t(d.les, 60), t(d.mulaiLes, 40), t(d.sumber, 60), t(d.cerita, 600), 'Terjadwal', ''].map(aman_));
    SpreadsheetApp.flush();
  } finally { kunci.releaseLock(); }
  const teks = kapan_(pilih);
  let terkirim = false;
  try { kirim_(email, 'Jadwal sesi gratis KELUNA: ' + teks, nama, 'Sesi "Cek Titik Mulai Belajar" sudah terjadwal.', teks, link); terkirim = true; } catch (x) { console.error('email', x); }
  try {
    CalendarApp.getDefaultCalendar().createEvent('Sesi gratis: ' + nama + ' (' + d.kelas + ')', waktu_(pilih.tanggal, pilih.mulai), waktu_(pilih.tanggal, pilih.selesai), { description: 'WhatsApp: ' + wa + '\nPelajaran: ' + t(d.pelajaran, 60) + '\nLink: ' + link });
  } catch (x) { console.error('kalender', x); }
  return balas_({ ok: true, kapan: teks, link: link, email: terkirim, jadwal: pilih });
}

/* ---------- Pengingat sehari sebelum sesi ---------- */
function kirimPengingat() {
  const link = props_().getProperty('LINK'), kini = Date.now(), s = lembar_('Pendaftar');
  if (!link || !s) return;
  pendaftar_().forEach(p => {
    const jam = (p.waktu - kini) / 36e5;
    if (p.status !== 'Terjadwal' || p.pengingat || jam > 24 || jam < 1) return;
    kirim_(p.email, 'Pengingat: sesi gratis KELUNA ' + kapan_(p), p.nama, 'Kami tunggu di sesi "Cek Titik Mulai Belajar".', kapan_(p), link);
    s.getRange(p.baris, KEPALA_PENDAFTAR.indexOf('pengingat') + 1).setValue('Terkirim');
  });
}

/* ---------- Bagian dalam ---------- */
function props_() { return PropertiesService.getScriptProperties(); }
function lembar_(n) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n); }
function siapkanLembar_() {
  const b = SpreadsheetApp.getActiveSpreadsheet();
  [['Jadwal', KEPALA_JADWAL], ['Pendaftar', KEPALA_PENDAFTAR]].forEach(([n, k]) => {
    let s = b.getSheetByName(n);
    if (s) return;
    s = b.insertSheet(n);
    s.getRange(1, 1, s.getMaxRows(), k.length).setNumberFormat('@'); // teks, supaya tanggal dan nomor tidak berubah
    s.getRange(1, 1, 1, k.length).setValues([k]).setFontWeight('bold').setBackground('#4A2740').setFontColor('#FFFFFF');
    s.setFrozenRows(1);
  });
}
function baca_(n) {
  const s = lembar_(n);
  if (!s || s.getLastRow() < 2) return [];
  const [k, ...isi] = s.getDataRange().getDisplayValues();
  return isi.map((r, i) => Object.assign(Object.fromEntries(k.map((x, j) => [x, String(r[j] || '').trim().replace(/^'/, '')])), { baris: i + 2 })).filter(r => /^\d{4}-\d\d-\d\d$/.test(r.tanggal) && /^\d\d:\d\d$/.test(r.mulai));
}
function pendaftar_() { return baca_('Pendaftar').map(p => Object.assign(p, { waktu: waktu_(p.tanggal, p.mulai) })); }
function tersedia_() {
  const terisi = pendaftar_().filter(p => p.status !== 'Batal').map(p => p.tanggal + ' ' + p.mulai), batas = Date.now() + JEDA_JAM * 36e5;
  return baca_('Jadwal').filter(j => /^ya$/i.test(j.buka) && terisi.indexOf(j.tanggal + ' ' + j.mulai) < 0 && waktu_(j.tanggal, j.mulai) > batas)
    .map(j => ({ id: j.tanggal + ' ' + j.mulai, tanggal: j.tanggal, mulai: j.mulai, selesai: j.selesai })).sort((a, b) => a.id.localeCompare(b.id));
}
function waktu_(t, j) { return new Date(t + 'T' + j + ':00+07:00'); }
function kapan_(j) {
  const [y, m, d] = j.tanggal.split('-').map(Number);
  return HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] + ', ' + d + ' ' + BULAN[m - 1] + ' ' + y + ', ' + j.mulai.replace(':', '.') + ' sampai ' + j.selesai.replace(':', '.') + ' WIB';
}
function nomor_(x) { return String(x || '').replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628'); }
function aman_(x) { return /^[=+\-@]/.test(String(x)) ? "'" + x : x; } // mencegah isian dibaca sebagai rumus
function esc_(x) { return String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
function kirim_(ke, judul, nama, pembuka, teks, link) {
  const siap = ['Buka link 5 menit lebih awal dan tunggu sampai dipersilakan masuk.', 'Siapkan kertas, pensil, dan tempat yang tenang.', 'Dampingi anak di dekatnya selama sesi.'];
  const ubah = 'Ingin mengubah atau membatalkan jadwal? Cukup balas email ini. Mohon tidak membagikan link kepada orang lain.';
  MailApp.sendEmail({
    to: ke, subject: judul, name: 'KELUNA Belajar',
    body: 'Halo, ' + nama + '.\n\n' + pembuka + '\n\n' + teks + '\n' + link + '\n\n- ' + siap.join('\n- ') + '\n\n' + ubah + '\n\nSalam hangat,\nKELUNA Family Learning Center',
    htmlBody: '<div style="background:#FFF3DC;padding:24px;font-family:Nunito,Arial,sans-serif;color:#4A2740"><div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:28px"><p>Halo, <b>' + esc_(nama) + '</b>.</p><p>' + pembuka + '</p><p style="background:#E2EED6;border-radius:12px;padding:16px;text-align:center;font-size:18px"><b>' + teks + '</b></p><p style="text-align:center"><a href="' + esc_(link) + '" style="background:#4A2740;color:#fff;text-decoration:none;padding:14px 28px;border-radius:99px;display:inline-block">Buka ruang sesi</a></p><ul>' + siap.map(x => '<li>' + x + '</li>').join('') + '</ul><p>' + ubah + '</p><p>Salam hangat,<br>KELUNA Family Learning Center</p></div></div>',
  });
}
function salah_(pesan) { return balas_({ ok: false, pesan: pesan }); }
function balas_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
