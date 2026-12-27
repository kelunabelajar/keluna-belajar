// Menggambar bahan bantu: tangga level, pecahan, bangun datar, dan jam.
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Tunas, maskot KELUNA: benih emas dengan tiga daun di kepala
export const tunas = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-50C-4-62-16-66-24-62c2 9 12 15 24 12z" fill="#8FBF72"/><path d="M0-50C4-62 16-66 24-62c-2 9-12 15-24 12z" fill="#2C4A31"/><path d="M0-49c-8-8-8-20 0-27 8 7 8 19 0 27z" fill="#EE9A5B"/><path d="M-21-30l-11-11M21-30l11-11" stroke="#D99F2B" stroke-width="5" stroke-linecap="round"/><path d="M-8-3v3M8-3v3" stroke="#D99F2B" stroke-width="6" stroke-linecap="round"/><ellipse cx="0" cy="-27" rx="24" ry="24.500" fill="#F4C04A"/><path d="M8-50.200A24 24.500 0 0 1 4-2.900 30 30 0 0 0 8-50.200z" fill="#E5AC34"/><ellipse cx="-13" cy="-22" rx="4.500" ry="3.200" fill="#E8826A"/><ellipse cx="13" cy="-22" rx="4.500" ry="3.200" fill="#E8826A"/><circle cx="-7.500" cy="-31" r="3" fill="#4A2740"/><circle cx="7.500" cy="-31" r="3" fill="#4A2740"/><path d="M-6-22q6 7 12 0" fill="none" stroke="#4A2740" stroke-width="2.400" stroke-linecap="round"/></g>`;

// level: [{level, nama}], posisi: level saat ini, puncak: sudah selesai semua
// target: level tujuan, ditandai bendera. awal: anak belum melewati level pertama
export function tangga(level, posisi, puncak = false, target = 0) {
  const n = level.length, W = 400, H = 250, lebar = W / n, naik = 118 / Math.max(1, n - 1);
  const i0 = Math.max(0, level.findIndex(l => l.level === posisi));
  const blok = level.map((l, i) => {
    const t = 44 + naik * i, kini = i === i0 && !puncak, lewat = i < i0 || puncak, menuju = l.level <= target && !lewat;
    return `<rect x="${i * lebar}" y="${H - t}" width="${lebar + 0.5}" height="${t}" class="${kini || menuju ? 'tg-kini' : lewat ? 'tg-lewat' : 'tg-nanti'}"/><text x="${(i + 0.5) * lebar}" y="${H - t + 25}" text-anchor="middle" class="${kini || menuju ? 'tt-kini' : lewat ? 'tt-lewat' : 'tt-nanti'}">${esc(l.nama)}</text>`;
  }).join('');
  const it = level.findLastIndex(l => l.level <= target), yt = H - 44 - naik * it, xt = (it + 1) * lebar - 9;
  const bendera = target && it >= 0 ? `<path d="M${xt} ${yt}v-52" class="bendera-tiang"/><path d="M${xt - 1} ${yt - 52}h-${n > 4 ? 20 : 28}l5 9-5 9h${n > 4 ? 20 : 28}z" class="bendera"/>` : '';
  const nama = esc(level[i0]?.nama);
  return `<svg class="tangga${n > 4 ? ' lima' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${puncak ? 'Semua anak tangga sudah dilewati' : `Tangga belajar, sekarang di ${nama}${target ? `, target ${esc(level[it]?.nama)}` : ''}`}">${blok}${bendera}${tunas((i0 + (it === i0 ? 0.26 : 0.5)) * lebar, H - 44 - naik * i0, 0.92)}</svg>`;
}

function batangPecahan(a, b) {
  const w = 280 / b;
  return `<svg viewBox="0 0 284 64" class="g-lebar" role="img" aria-label="Batang dibagi ${b} bagian sama besar, ${a} bagian diwarnai">${Array.from({ length: b }, (_, i) => `<rect x="${2 + i * w}" y="2" width="${w}" height="60" class="${i < a ? 'g-isi' : 'g-kosong'}"/>`).join('')}</svg>`;
}
function bangun(jenis, p, l) {
  const s = Math.min(220 / p, 130 / l), w = p * s, h = l * s, x = (300 - w) / 2, y = 12;
  const teks = (a, b, t, c = 'middle') => `<text x="${a}" y="${b}" text-anchor="${c}" class="g-teks">${t} cm</text>`;
  const isi = jenis === 'segitiga'
    ? `<path d="M${x} ${y + h}h${w}L${x + w * 0.35} ${y}z" class="g-isi"/><path d="M${x + w * 0.35} ${y}v${h}" class="g-putus"/>${teks(x + w * 0.35 + 6, y + h * 0.7, l, 'start')}`
    : `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="g-isi"/>${teks(x + w + 6, y + h / 2 + 5, l, 'start')}`;
  const label = jenis === 'segitiga' ? `Segitiga dengan alas ${p} cm dan tinggi ${l} cm` : jenis === 'persegi' ? `Persegi dengan sisi ${p} cm` : `Persegi panjang ${p} cm kali ${l} cm`;
  return `<svg viewBox="0 0 300 175" class="g-lebar" role="img" aria-label="${label}">${isi}${teks(x + w / 2, y + h + 21, p)}</svg>`;
}
function jam(j, m) {
  const ujung = (sudut, r) => `${80 + r * Math.sin(sudut)} ${80 - r * Math.cos(sudut)}`;
  const angka = Array.from({ length: 12 }, (_, i) => { const [x, y] = ujung(((i + 1) * Math.PI) / 6, 58).split(' '); return `<text x="${x}" y="${+y + 5}" text-anchor="middle" class="g-teks">${i + 1}</text>`; }).join('');
  return `<svg viewBox="0 0 160 160" class="g-jam" role="img" aria-label="Jam dengan jarum pendek dan jarum panjang"><circle cx="80" cy="80" r="75" class="g-kosong"/>${angka}<path d="M80 80L${ujung(((j % 12) + m / 60) * Math.PI / 6, 32)}" class="g-jarum" stroke-width="7"/><path d="M80 80L${ujung((m * Math.PI) / 30, 50)}" class="g-jarum" stroke-width="4"/><circle cx="80" cy="80" r="5" class="g-titik"/></svg>`;
}
// Kolom "gambar": emoji, nama file gambar, atau perintah seperti pecahan:3/4
export function gambarSoal(kode) {
  if (!kode) return '';
  const [jenis, ...sisa] = kode.split(':'), isi = sisa.join(':');
  let m;
  if (jenis === 'pecahan') {
    const p = isi.split(',').map(x => x.trim().match(/^(\d+)\/(\d+)$/)).filter(x => x && +x[2] > 0 && +x[2] <= 24);
    if (p.length) return `<div class="gambar">${p.map(x => batangPecahan(+x[1], +x[2])).join('')}</div>`;
  }
  if (['persegi', 'persegipanjang', 'segitiga'].includes(jenis) && (m = isi.match(/^(\d+)(?:x(\d+))?$/)) && +m[1] > 0) return `<div class="gambar">${bangun(jenis, +m[1], +(m[2] || m[1]) || 1)}</div>`;
  if (jenis === 'jam' && (m = isi.match(/^(\d{1,2}):(\d{2})$/))) return `<div class="gambar">${jam(+m[1], +m[2])}</div>`;
  if (/^(https:\/\/|[\w\-/]+)[^\s]*\.(png|jpe?g|webp|svg|gif)$/i.test(kode)) return `<div class="gambar"><img src="${esc(kode)}" alt="Gambar pendukung soal"></div>`;
  return `<div class="gambar gambar-emoji">${kode.split(/ {2,}/).map(k => `<div>${esc(k)}</div>`).join('')}</div>`;
}
