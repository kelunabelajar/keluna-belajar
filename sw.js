// Membuat aplikasi tetap bisa dibuka tanpa internet.
// Halaman dibuka dari simpanan dulu, lalu versi terbaru diunduh untuk pembukaan berikutnya.
const SIMPANAN = 'keluna-belajar';
const BERKAS = ['./', 'index.html', 'periksa.html', 'panduan.html', 'css/gaya.css', 'js/aplikasi.js', 'js/csv.js', 'js/soal.js', 'js/data.js', 'js/mesin.js', 'js/rencana.js', 'js/simpanan.js', 'js/gambar.js', 'js/cetak.js', 'js/laporan-pdf.js', 'pustaka/jspdf.umd.min.js', 'js/ai.js', 'js/cari.js', 'js/home.js', 'js/periksa.js',
  'data/sumber.json', 'data/soal.csv', 'data/topik.csv', 'data/mapel.csv', 'data/level.csv', 'data/pengaturan.csv', 'data/umpan_balik.csv', 'data/home.csv', 'data/permintaan_ai.txt', 'font/fredoka.woff2', 'font/nunito.woff2', 'font/nunito-400.ttf', 'font/nunito-700.ttf', 'font/fredoka-600.ttf', 'ikon/logo-pdf.jpg', 'ikon/logo-keluna.webp', 'ikon/pohon-keluna.webp', 'ikon/logo-pohon-keluna.webp', 'manifest.webmanifest', 'ikon/ikon-192.png', 'ikon/ikon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(SIMPANAN).then(c => c.addAll(BERKAS.map(b => new Request(b, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(SIMPANAN).then(async c => {
    const ada = await c.match(e.request, { ignoreSearch: true });
    const baru = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok && !r.redirected) c.put(e.request.url.split(/[?#]/)[0], r.clone()); return r; });
    if (ada) { e.waitUntil(baru.catch(() => {})); return ada; }
    return baru;
  }));
});
