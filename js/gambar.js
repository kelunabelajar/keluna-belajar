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

// Anak-anak yang belajar bersama Tunas. rambut: gambar rambut atau kerudung di belakang dan depan kepala
const mukaAnak = (x, y, s, { kulit, baju, belakang = '', depan = '', tangan }) => `<g transform="translate(${x} ${y}) scale(${s})">${belakang}<path d="M-46 120c0-44 14-62 46-62s46 18 46 62z" fill="${baju}"/><path d="M-11 46h22v18q-11 9-22 0z" fill="${kulit}"/><path d="${tangan}" stroke="${baju}" stroke-width="20" stroke-linecap="round" fill="none"/><ellipse cx="0" cy="16" rx="35" ry="37" fill="${kulit}"/><circle cx="-13" cy="18" r="4.200" fill="#3A1E32"/><circle cx="13" cy="18" r="4.200" fill="#3A1E32"/><ellipse cx="-22" cy="29" rx="6" ry="4" fill="#E8826A" fill-opacity=".75"/><ellipse cx="22" cy="29" rx="6" ry="4" fill="#E8826A" fill-opacity=".75"/><path d="M-10 31q10 13 20 0z" fill="#fff" stroke="#3A1E32" stroke-width="2.600" stroke-linejoin="round"/>${depan}</g>`;
const awan = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 30a16 16 0 0 1 6-31 24 24 0 0 1 45-6 19 19 0 0 1 27 17 11 11 0 0 1-2 20z" fill="#fff" fill-opacity=".9"/>`;
export const kebun = () => `<svg class="kebun" viewBox="0 0 480 300" aria-hidden="true"><g class="kebun-langit"><circle cx="404" cy="58" r="32" fill="#F4C04A"/><path d="M404 10v-6M404 106v6M356 58h-6M452 58h6M370 24l-4-4M438 24l4-4M370 92l-4 4M438 92l4 4" stroke="#F4C04A" stroke-width="6" stroke-linecap="round"/>${awan(26, 44, 1)}${awan(250, 34, 0.75)}</g>
${mukaAnak(104, 128, 1.05, { kulit: '#C98B5E', baju: '#E8826A', depan: '<path d="M-37 14c-4-42 18-54 40-52s40 14 34 50c-8-6-12-16-14-24-16 10-42 8-54 4-1 8-3 16-6 22z" fill="#2B1826"/>', tangan: 'M-34 86q-26-22-22-56' })}
${mukaAnak(372, 130, 1.05, { kulit: '#E3AF86', baju: '#C6B2DF', belakang: '<path d="M-47 100c-8-40-8-92 8-112s62-22 78 0 16 72 8 112z" fill="#4F6F52"/>', depan: '<path d="M0-26c-44 0-52 40-44 74 6 24 24 34 44 34s38-10 44-34c8-34 0-74-44-74zm0 14c26 0 31 18 30 34-1 20-14 31-30 31s-29-11-30-31c-1-16 4-34 30-34z" fill="#4F6F52"/>', tangan: 'M34 88q30-16 28-52' })}
<path d="M-1400 300q900-30 1400-74 120-54 250-24t230-26q300-40 900 60v64z" fill="#7DB061"/><path d="M-1400 300q900-10 1400-38 130-40 260-14t220-18q300-10 900 40v30z" fill="#5E9150"/>
<g transform="translate(16 214)"><path d="M0 44h88v20H0z" fill="#8FCBD6"/><path d="M8 24h84v20H8z" fill="#F3AEB6"/><path d="M-2 4h80v20H-2z" fill="#F4C04A"/><path d="M0 50h88M8 30h84M-2 10h80" stroke="#fff" stroke-opacity=".7" stroke-width="4"/></g>
${tunas(238, 272, 2.35)}
<g transform="rotate(20 330 214)"><path d="M325 240h11v42a5.500 5.500 0 0 1-11 0z" fill="#4A2740"/><circle cx="330" cy="212" r="29" fill="#DCF0F3" fill-opacity=".85" stroke="#4A2740" stroke-width="9"/><path d="M314 206q6-13 19-12" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/></g>
<g><path d="M440 268v-34M412 286v-22" stroke="#2C4A31" stroke-width="5"/><circle cx="440" cy="226" r="12" fill="#F3AEB6"/><circle cx="440" cy="226" r="5" fill="#F4C04A"/><circle cx="412" cy="258" r="10" fill="#fff"/><circle cx="412" cy="258" r="4" fill="#F4C04A"/></g></svg>`;
// Gambar kartu topik: emoji dari spreadsheet, dengan Tunas mengintip dari bawah
export const gambarTopik = (ikon, cadangan) => `<svg class="hias" viewBox="0 0 240 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="206" cy="14" r="46" fill="#fff" fill-opacity=".3"/><circle cx="24" cy="34" r="26" fill="#fff" fill-opacity=".25"/><path d="M0 100q60-24 124-8t116-10v48H0z" fill="#fff" fill-opacity=".45"/>${tunas(206, 134, 0.78)}</svg>${ikon ? `<span class="topik-emoji" aria-hidden="true">${String(ikon).split(/\s+/).slice(0, 2).map(e => `<span>${esc(e)}</span>`).join('')}</span>` : cadangan}`;

// Gambar kecil untuk setiap mata pelajaran. Mapel lain memakai singkatannya.
const LUKISAN = {
  'Bahasa Indonesia': '<path d="M60 26C48 16 32 15 20 19v40c12-4 28-3 40 7 12-10 28-11 40-7V19c-12-4-28-3-40 7z" fill="#FFF9EB"/><path d="M60 26v40" stroke="#4A2740" stroke-width="3"/><path d="M30 31c7-1 14 0 20 3M30 42c7-1 14 0 20 3M70 34c6-3 13-4 20-3M70 45c6-3 13-4 20-3" stroke="#E8826A" stroke-width="4" stroke-linecap="round" fill="none"/>',
  Matematika: '<rect x="18" y="14" width="38" height="24" rx="6" fill="#F4C04A"/><path d="M37 19v14M30 26h14" stroke="#4A2740" stroke-width="4" stroke-linecap="round"/><rect x="64" y="14" width="38" height="24" rx="6" fill="#FFF9EB"/><path d="M76 26h14" stroke="#4A2740" stroke-width="4" stroke-linecap="round"/><rect x="18" y="44" width="38" height="24" rx="6" fill="#FFF9EB"/><path d="M32 51l10 10M42 51L32 61" stroke="#4A2740" stroke-width="4" stroke-linecap="round"/><rect x="64" y="44" width="38" height="24" rx="6" fill="#E8826A"/><path d="M76 56h14" stroke="#4A2740" stroke-width="4" stroke-linecap="round"/><circle cx="83" cy="49.500" r="2.500" fill="#4A2740"/><circle cx="83" cy="62.500" r="2.500" fill="#4A2740"/>',
  IPAS: '<circle cx="60" cy="40" r="25" fill="#8FCBD6"/><path d="M42 30q10-9 20-4t6 13-14 7-12-16zM66 50q9-5 15 0-4 11-14 14-5-8-1-14z" fill="#8FBF72"/><ellipse cx="60" cy="40" rx="44" ry="13" fill="none" stroke="#F4C04A" stroke-width="4" transform="rotate(-18 60 40)"/><circle cx="101" cy="26" r="6" fill="#FFF9EB"/>',
  'Pendidikan Pancasila': '<path d="M34 12v58" stroke="#FFF9EB" stroke-width="5" stroke-linecap="round"/><path d="M36 14q17-7 31 0t31 0v18q-17 7-31 0t-31 0z" fill="#D94A3D"/><path d="M36 32q17-7 31 0t31 0v18q-17 7-31 0t-31 0z" fill="#FFF9EB"/>',
  'Bahasa Inggris': '<path d="M16 16h52a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H38L24 64V52h-8a8 8 0 0 1-8-8V24a8 8 0 0 1 8-8z" fill="#FFF9EB"/><text x="42" y="42" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="600" font-size="22" fill="#4A2740">Hi!</text><path d="M84 36h20a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8h-4v9l-11-9H72a8 8 0 0 1-8-8v0h12a8 8 0 0 0 8-8z" fill="#F4C04A"/>',
};
export const gambarMapel = m => `<svg viewBox="0 0 120 80" aria-hidden="true">${LUKISAN[m.nama] || `<text x="60" y="50" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="600" font-size="28" fill="#FFF9EB">${esc(m.singkatan || m.nama.slice(0, 3))}</text>`}</svg>`;
