// Progres anak disimpan di perangkat ini saja (localStorage). Tidak ada yang dikirim ke server.
import { profilBaru } from './mesin.js';
const KUNCI = 'tangga_belajar_v1';
export const kosong = () => ({ versi: 1, aktif: null, profil: [], soalAI: [], kodeAI: '', perangkat: kodeAcak(), jatahAI: null, sesi: null, huruf: 100 });
// Kode acak untuk menghitung pertanyaan gratis. Bukan nama atau data pribadi.
function kodeAcak() { const a = new Uint8Array(12); crypto.getRandomValues(a); return 'p-' + [...a].map(x => x.toString(16).padStart(2, '0')).join(''); }
const rapikanJatah = j => (j && typeof j === 'object' && +j.sisa >= 0 ? { jenis: j.jenis === 'langganan' ? 'langganan' : 'gratis', sisa: +j.sisa, batas: +j.batas || 0, sampai: String(j.sampai || ''), bulan: String(j.bulan || '') } : null);
export let tersimpan = true;

export function muat() {
  try { return rapikanData(JSON.parse(localStorage.getItem(KUNCI))) || kosong(); } catch { return kosong(); }
}
export function simpan(d) {
  try { localStorage.setItem(KUNCI, JSON.stringify(d)); tersimpan = true; } catch { tersimpan = false; }
  return tersimpan;
}
const objek = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const TGL = /^\d{4}-\d\d-\d\d$/;
function rapikanRencana(r) {
  if (!r || typeof r !== 'object' || !TGL.test(r.mulai) || !(+r.minggu >= 1) || !(+r.kali >= 1 && +r.kali <= 7)) return null;
  return {
    mulai: r.mulai, minggu: +r.minggu, kali: +r.kali,
    target: Object.fromEntries(Object.entries(objek(r.target)).filter(([, v]) => +v >= 0 && +v <= 5).map(([k, v]) => [k, +v])),
    menu: (Array.isArray(r.menu) ? r.menu : []).filter(m => TGL.test(m?.hari) && typeof m.topikId === 'string').map(m => ({ hari: m.hari, topikId: m.topikId, mode: m.mode === 'ulangan' ? 'ulangan' : 'bertahap', selesai: !!m.selesai })),
  };
}
// Memastikan file progres yang diimpor berbentuk benar
export function rapikanData(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.profil)) return null;
  const profil = d.profil.filter(p => p && typeof p.nama === 'string' && +p.kelas >= 1 && +p.kelas <= 6).map(p => ({
    ...profilBaru(p.nama.slice(0, 30), +p.kelas), ...(/^[\w-]{1,40}$/.test(p.id) ? { id: p.id } : {}),
    penguasaan: Object.fromEntries(Object.entries(objek(p.penguasaan)).filter(([, v]) => +v?.level >= 1).map(([k, v]) => [k, { level: +v.level, tuntas: !!v.tuntas }])),
    ulang: Object.fromEntries(Object.entries(objek(p.ulang)).filter(([, v]) => /^\d{4}-\d\d-\d\d$/.test(v?.tempo)).map(([k, v]) => [k, { tahap: +v.tahap || 0, tempo: v.tempo }])),
    terlihat: objek(p.terlihat),
    rencana: rapikanRencana(p.rencana),
    riwayat: (Array.isArray(p.riwayat) ? p.riwayat : []).filter(r => /^\d{4}-\d\d-\d\d$/.test(r?.hari)).map(r => ({ hari: r.hari, mode: String(r.mode), topikId: r.topikId, dijawab: +r.dijawab || 0, mandiri: +r.mandiri || 0 })),
  }));
  return { ...kosong(), profil, aktif: profil.some(p => p.id === d.aktif) ? d.aktif : profil[0]?.id ?? null, ...(/^[a-z0-9-]{16,40}$/.test(d.perangkat) ? { perangkat: d.perangkat } : {}), jatahAI: rapikanJatah(d.jatahAI), kodeAI: typeof d.kodeAI === 'string' ? d.kodeAI.slice(0, 60) : '', soalAI: Array.isArray(d.soalAI) ? d.soalAI.filter(s => s && typeof s === 'object') : [], sesi: d.sesi && typeof d.sesi === 'object' ? d.sesi : null, huruf: [100, 115, 130].includes(d.huruf) ? d.huruf : 100 };
}
// Menggabungkan: profil dengan id sama diganti, yang lain tetap ada
export function gabung(lama, baru) {
  const id = new Set(baru.profil.map(p => p.id)), idSoal = new Set(baru.soalAI.map(s => s.id));
  return { ...lama, profil: [...lama.profil.filter(p => !id.has(p.id)), ...baru.profil], soalAI: [...lama.soalAI.filter(s => !idSoal.has(s.id)), ...baru.soalAI], aktif: lama.aktif ?? baru.aktif, sesi: null };
}
