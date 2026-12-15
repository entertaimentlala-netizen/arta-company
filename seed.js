'use strict';
/**
 * Data awal ARTA COMPANY — versi sederhana (keputusan CEO: hapus karyawan
 * biar tidak bingung dulu). Hanya 7 akun: CEO Falah, Supervisor Asasin,
 * Muse 1 (GL), Muse 2-5 (Leader). Muse 6-35 dihapus.
 * Password awal ada di SEED-ACCOUNTS.md (CEO/supervisor bisa dioverride
 * lewat env CEO_PASSWORD / SUPERVISOR_PASSWORD saat database pertama dibuat).
 */

const COMPANIES = [
  { name: 'Falah Entertainment', platform: 'YouTube', status: 'Perusahaan pertama' },
  { name: 'Sholawat Penenang Hati', platform: 'YouTube', status: 'Dalam persiapan' },
  { name: 'NALA PROJECT', platform: 'Web', status: 'Sudah online' },
  { name: 'Web Primbon & Alat Harian', platform: 'Web + Facebook', status: 'Direncanakan' },
];

// Leader di bawah GL. Nama tampil = nama asli akun Muse CEO
// (Reyna, Evelin, Ame, K-angel, Lilith), label Muse 1-5 di code.
const LEADERS = [
  { muse: 2, username: 'muse2', name: 'Evelin', code: 'Muse 2', divisi: 'Konten & Media' },
  { muse: 3, username: 'muse3', name: 'Ame', code: 'Muse 3', divisi: 'Pemasaran & Iklan' },
  { muse: 4, username: 'muse4', name: 'K-angel', code: 'Muse 4', divisi: 'Materi' },
  { muse: 5, username: 'muse5', name: 'Lilith', code: 'Muse 5', divisi: 'Produk & Web' },
];

// Tidak ada karyawan lagi untuk sekarang; Muse 1-5 yang bekerja.
const EMPLOYEES = [];

// Contoh tugas awal: [username penanggung jawab, perusahaan (index), judul, deskripsi, status]
const SAMPLE_TASKS = [
  ['muse5', 2, 'Peringan materi NALA sebelum jualan', 'Pemampatan kiriman materi + muat per menu supaya server gratis sanggup banyak pengguna.', 'dikerjakan'],
  ['muse5', 2, 'Siapkan kunci akses + trial 1 minggu', 'Akun terkunci setelah trial, siap disambung payment gateway saat CEO bilang gas.', 'baru'],
  ['muse4', 2, 'Tunggu materi SSW dari CEO', '16 bidang SSW siap diisi begitu file materi tiba.', 'baru'],
  ['muse4', 2, 'Tambah bank soal JLPT N3', 'Soal orisinal mengikuti format resmi, lengkap pembahasan bahasa Indonesia.', 'dikerjakan'],
  ['muse2', 1, 'Siapkan template render sholawat 1 jam', 'Latar bergerak, kata puitis tengah, running text halus. Menunggu audio dari CEO.', 'dikerjakan'],
  ['muse2', 1, 'Thumbnail seri sholawat', 'Visual B emas, tulisan MALU DITAGIH HUTANG? / JANGAN MENYERAH DULU untuk 4 sholawat.', 'selesai'],
  ['muse2', 0, 'Rencana jadwal upload Falah Entertainment', 'Susun ritme upload dan pantau jam tonton menuju monetisasi.', 'baru'],
  ['muse3', 3, 'Siapkan posisi iklan Adsterra', 'Banner sopan di web primbon, tanpa popunder yang mengganggu.', 'baru'],
  ['muse3', 3, 'Bahan video Facebook cek weton', 'Video pendek mengarah ke web primbon kita, bukan link iklan langsung.', 'dikerjakan'],
  ['muse1', 2, 'Laporan mingguan untuk CEO', 'Ringkasan hasil kerja Evelin, Ame, K-angel, Lilith tiap minggu.', 'dikerjakan'],
];

const SAMPLE_REPORTS = [
  ['muse2', 'Thumbnail seri selesai', 'Empat thumbnail sholawat selesai dengan visual yang sama, siap upload begitu audio tiba.'],
  ['muse3', 'Hasil survei tema Adsterra', 'Primbon paling gampang dan berpotensi: web sejenis ±27 ribu tayang/hari. Target awal Rp10 ribu/hari butuh 2–5 ribu tayang/hari.'],
  ['muse5', 'Latihan menulis kana teruji', '92 kana lengkap urutan goresannya, animasi dan tracing jalan di HP. Sudah online di NALA PROJECT.'],
];

function musePassword(n) {
  return `Arta-Muse-${n}-2026!`;
}

// Migrasi database lama (nama manusia) ke Muse 1-5 saja. Idempoten:
// baris yang username lamanya sudah tidak ada dilewati. ID pengguna tetap,
// jadi tugas/laporan/sesi Muse 1-5 utuh; password awal direset ke pola
// Arta-Muse-<nomor>-2026! (CEO/Supervisor tidak disentuh).
const RENAME_MAP = [
  { from: 'gl.galih', to: 'muse1', name: 'Reyna', password: musePassword(1) },
  { from: 'leader.konten', to: 'muse2', name: 'Evelin', password: musePassword(2) },
  { from: 'leader.pemasaran', to: 'muse3', name: 'Ame', password: musePassword(3) },
  { from: 'leader.materi', to: 'muse4', name: 'K-angel', password: musePassword(4) },
  { from: 'leader.produk', to: 'muse5', name: 'Lilith', password: musePassword(5) },
];

// Akun yang dihapus dari database lama (keputusan CEO: hapus karyawan
// biar tidak bingung dulu): Muse 6-35 beserta username nama-manusia
// lamanya. Tugas/laporan/aktivitas/sesi mereka ikut dihapus; Muse 1-5,
// CEO, dan Supervisor tidak disentuh.
const REMOVE_USERNAMES = [
  ...Array.from({ length: 30 }, (_, i) => `muse${i + 6}`),
  'leader.riset', 'leader.keuangan', 'leader.layanan',
  'arka', 'bima', 'citra', 'dimas', 'zaki', 'eka', 'fajar', 'gita', 'hadi',
  'intan', 'joko', 'kirana', 'laras', 'made', 'nadia', 'omar', 'putri',
  'zahra', 'rian', 'dewi', 'raka', 'sari', 'tio', 'umar', 'vina', 'wulan', 'yoga',
];

// Nama tampil asli akun Muse CEO per username; migrasi startup
// menyelaraskan database yang sudah terlanjur bernama Muse 1-5.
const DISPLAY_NAMES = {
  muse1: 'Reyna', muse2: 'Evelin', muse3: 'Ame', muse4: 'K-angel', muse5: 'Lilith',
};

module.exports = {
  COMPANIES, LEADERS, EMPLOYEES, SAMPLE_TASKS, SAMPLE_REPORTS,
  musePassword, RENAME_MAP, REMOVE_USERNAMES, DISPLAY_NAMES,
};
