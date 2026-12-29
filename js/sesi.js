// Pendaftaran sesi gratis. Jadwal dan link disimpan di Google Sheet milik KELUNA (lihat google-apps-script-jadwal.gs), bukan di sini.
const ALAMAT = ''; // tempel alamat Web app Google Apps Script di antara tanda kutip
const CADANGAN = 'https://tally.so/r/M1LbJk';
const isi = document.getElementById('isi'), esc = x => String(x ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const jam = x => x.replace(':', '.');
const WILAYAH = ['Jakarta', 'Bogor', 'Depok', 'Tangerang', 'Tangerang Selatan', 'Bekasi', 'Karawang', 'Bandung', 'Cirebon', 'Majalengka', 'Wilayah lain'];
const KENDALA = ['Cepat bosan atau sulit memulai', 'Mudah menyerah saat soalnya sulit', 'Belum memahami pelajaran tertentu', 'Sering berselisih dengan orang tua saat belajar', 'Orang tua tidak sempat mendampingi', 'Tidak ada kendala'];
let jadwal = [], tanggal = '';

const pilihan = (nama, daftar, tipe = 'radio', wajib = true) => `<div class="pilihan">${daftar.map(x => `<label><input type="${tipe}" name="${nama}" value="${esc(x)}"${tipe === 'radio' && wajib ? ' required' : ''}><span>${esc(x)}</span></label>`).join('')}</div>`;
const pilihTurun = (id, daftar, kosong) => `<select id="${id}" name="${id}" required><option value="">${kosong}</option>${daftar.map(x => `<option>${esc(x)}</option>`).join('')}</select>`;
const cadangan = pesan => { isi.innerHTML = `<div class="tengah"><p>${pesan}</p><p><a class="tb-utama" style="display:grid;place-items:center;text-decoration:none" href="${CADANGAN}">Isi formulir pendaftaran</a></p><p>Kami akan memastikan jadwalnya lewat WhatsApp.</p></div>`; };

function gambarJadwal() {
  const hari = [...new Set(jadwal.map(j => j.tanggal))];
  if (!hari.includes(tanggal)) tanggal = hari[0];
  const tgl = t => { const [y, m, d] = t.split('-').map(Number); return `<small>${HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}</small>${d} ${BULAN[m - 1]}`; };
  document.getElementById('jadwal').innerHTML = `<div class="pilihan tanggal" role="group" aria-label="Tanggal">${hari.map(t => `<label><input type="radio" name="tanggal" value="${t}"${t === tanggal ? ' checked' : ''}><span>${tgl(t)}</span></label>`).join('')}</div><p class="tengah">Waktu Indonesia Barat (WIB)</p><div class="pilihan jam" role="group" aria-label="Jam">${jadwal.filter(j => j.tanggal === tanggal).map(j => `<label><input type="radio" name="jadwal" value="${esc(j.id)}" required><span>${jam(j.mulai)} sampai ${jam(j.selesai)}</span></label>`).join('')}</div>`;
}
function gambar() {
  isi.innerHTML = `<form novalidate>
  <fieldset><legend>1. Pilih jadwal</legend><div id="jadwal"></div></fieldset>
  <fieldset><legend>2. Data orang tua atau wali</legend>
  <div class="bidang"><label for="nama">Nama Ayah, Bunda, atau wali</label><input id="nama" name="nama" autocomplete="name" maxlength="80" required></div>
  <div class="bidang"><label for="whatsapp">Nomor WhatsApp</label><input id="whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="0812 3456 7890" required></div>
  <div class="bidang"><label for="email">Email</label><small>Link pertemuan dan pengingat dikirim ke email ini.</small><input id="email" name="email" type="email" autocomplete="email" maxlength="120" required></div>
  <div class="bidang"><label for="wilayah">Wilayah tempat tinggal</label>${pilihTurun('wilayah', WILAYAH, 'Pilih wilayah')}</div></fieldset>
  <fieldset><legend>3. Kebutuhan belajar</legend>
  <p class="tengah">Mohon jangan menuliskan nama lengkap anak.</p>
  <div class="bidang"><p class="judul">Anak yang ikut sesi kelas berapa?</p>${pilihan('kelas', [1, 2, 3, 4, 5, 6].map(k => 'Kelas ' + k))}</div>
  <div class="bidang"><label for="pelajaran">Pelajaran yang ingin dilihat</label>${pilihTurun('pelajaran', ['Matematika', 'Bahasa Indonesia', 'IPAS', 'Bahasa Inggris', 'Belum tahu, mohon dibantu memilih'], 'Pilih pelajaran')}</div>
  <div class="bidang"><p class="judul">Apa yang sering terjadi saat anak belajar di rumah?</p><small>Boleh memilih lebih dari satu, atau dikosongkan.</small>${pilihan('kendala', KENDALA, 'checkbox')}</div>
  <div class="bidang"><label for="les">Apakah juga sedang mencari pendamping belajar?</label><small>Jawaban ini tidak memengaruhi sesi gratis.</small>${pilihTurun('les', ['Belum, hanya ingin ikut sesi gratis', 'Ya, tatap muka di rumah', 'Ya, online', 'Ya, keduanya boleh'], 'Pilih jawaban')}</div>
  <div class="bidang" id="b-mulai" hidden><label for="mulaiLes">Kapan ingin mulai didampingi?</label>${pilihTurun('mulaiLes', ['Februari 2027', 'Setelah Lebaran', 'Masih melihat-lihat'], 'Pilih waktu')}</div>
  <div class="bidang"><label for="sumber">Tahu KELUNA dari mana?</label>${pilihTurun('sumber', ['Teman atau keluarga', 'Workshop KELUNA', 'Instagram atau TikTok', 'Aplikasi KELUNA Belajar', 'Sekolah atau komunitas', 'Lainnya'], 'Pilih jawaban')}</div>
  <div class="bidang"><label for="cerita">Ada yang ingin diceritakan lebih dulu?</label><textarea id="cerita" name="cerita" maxlength="600" placeholder="Boleh dikosongkan"></textarea></div></fieldset>
  <label class="jebakan" aria-hidden="true">Situs<input name="situs" tabindex="-1" autocomplete="off"></label>
  <label class="setuju"><input type="checkbox" name="setuju" required><span>Saya orang tua atau wali anak dan akan berada di dekat anak selama sesi. KELUNA boleh menghubungi saya lewat WhatsApp dan email tentang sesi ini dan pilihan pendampingan yang saya isi.</span></label>
  <p class="salah" id="salah" role="alert" hidden></p>
  <button class="tb-utama">Pesan jadwal dan dapatkan link</button></form>`;
  gambarJadwal();
}
const galat = (pesan, ke) => { const p = document.getElementById('salah'); p.textContent = pesan; p.hidden = !pesan; if (pesan) { (ke || p).scrollIntoView({ block: 'center' }); ke?.focus({ preventScroll: true }); } };

function selesai(h, d) {
  const j = h.jadwal, t = x => j.tanggal.replace(/-/g, '') + 'T' + x.replace(':', '') + '00';
  const kal = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: 'Sesi gratis KELUNA', dates: `${t(j.mulai)}/${t(j.selesai)}`, ctz: 'Asia/Jakarta', details: 'Link pertemuan: ' + h.link, location: h.link });
  const link = /^https:\/\//.test(h.link) ? h.link : '#';
  isi.innerHTML = `<section class="jadi" tabindex="-1"><h2>Jadwal sudah dipesan, ${esc(d.nama)}</h2><p class="kapan">${esc(h.kapan)}</p><p><a class="tb-utama" href="${esc(link)}" target="_blank" rel="noopener">Buka ruang sesi</a></p><p class="link">${esc(h.link)}</p><p>${h.email ? `Link ini juga kami kirim ke <b>${esc(d.email)}</b>. Jika belum terlihat, periksa folder Spam atau Promosi.` : '<b>Emailnya belum terkirim.</b> Mohon simpan link di atas.'}</p><div class="baris"><a class="tb-garis" href="${esc(kal)}" target="_blank" rel="noopener">Simpan ke Google Kalender</a><a class="tb-garis" href="https://wa.me/?text=${encodeURIComponent(`Sesi gratis KELUNA\n${h.kapan}\n${h.link}`)}" target="_blank" rel="noopener">Simpan ke WhatsApp</a></div><h3>Sebelum sesi</h3><ul><li>Buka link 5 menit lebih awal dan tunggu sampai dipersilakan masuk.</li><li>Siapkan kertas, pensil, dan tempat yang tenang.</li><li>Dampingi anak di dekatnya selama sesi.</li><li>Mohon tidak membagikan link kepada orang lain.</li></ul><p>Ingin mengubah jadwal? Cukup balas email konfirmasinya.</p></section>`;
  isi.firstChild.focus(); scrollTo(0, 0);
}

isi.addEventListener('change', e => {
  if (e.target.name === 'tanggal') { tanggal = e.target.value; gambarJadwal(); isi.querySelector('[name=tanggal]:checked').focus(); }
  if (e.target.name === 'les') { const ya = e.target.value.startsWith('Ya'); document.getElementById('b-mulai').hidden = !ya; }
});
isi.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, tb = f.querySelector('button'), d = Object.fromEntries(new FormData(f));
  d.kendala = new FormData(f).getAll('kendala').join(', '); d.setuju = f.setuju.checked;
  if (!d.les?.startsWith('Ya')) d.mulaiLes = '';
  if (!d.jadwal) return galat('Pilih jam sesi lebih dulu.', f.querySelector('[name=jadwal]'));
  const kurang = [...f.elements].find(x => x.willValidate && !x.checkValidity() && !x.closest('[hidden]'));
  if (kurang) return galat(kurang.name === 'setuju' ? 'Centang persetujuan lebih dulu.' : kurang.type === 'email' && kurang.value ? 'Alamat email belum benar.' : 'Lengkapi bagian yang belum diisi.', kurang);
  if (!/^(0|\+?62)?8\d{7,12}$/.test(d.whatsapp.replace(/[\s().-]/g, ''))) return galat('Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.', f.whatsapp);
  galat(''); tb.disabled = true; tb.textContent = 'Memesan jadwal...';
  try {
    const h = await (await fetch(ALAMAT_DIPAKAI, { method: 'POST', body: JSON.stringify(d) })).json();
    if (h.ok) return selesai(h, d);
    if (h.jadwal) { jadwal = h.jadwal; if (!jadwal.length) return cadangan('Semua jadwal sudah terisi.'); gambarJadwal(); }
    galat(h.pesan || 'Pendaftaran belum berhasil. Coba lagi.', h.penuh ? f.querySelector('[name=tanggal]') : null);
  } catch { galat('Kami belum bisa memastikan pesanan Anda. Periksa email Anda dulu. Jika belum ada konfirmasi, coba lagi.'); }
  tb.disabled = false; tb.textContent = 'Pesan jadwal dan dapatkan link';
});

const ALAMAT_DIPAKAI = globalThis.UJI_ALAMAT || ALAMAT;
if (!ALAMAT_DIPAKAI) cadangan('Pemilihan jadwal otomatis sedang disiapkan.');
else fetch(ALAMAT_DIPAKAI).then(r => r.json()).then(h => {
  jadwal = h.jadwal || [];
  if (h.ok && jadwal.length) gambar(); else cadangan(h.ok ? 'Semua jadwal sudah terisi.' : 'Pemilihan jadwal otomatis sedang disiapkan.');
}).catch(() => cadangan('Jadwal belum bisa dimuat.'));
