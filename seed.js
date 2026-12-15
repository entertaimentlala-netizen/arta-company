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

// Reset bersih (keputusan CEO): tidak ada contoh tugas/laporan.
// Dashboard mulai dari nol; Muse pertama yang masuk mengisi sendiri.
const SAMPLE_TASKS = [];
const SAMPLE_REPORTS = [];

// Penanda reset bersih satu kali. Naikkan versi ini hanya bila CEO
// meminta reset ulang; restart biasa tidak menghapus pekerjaan baru.
const CLEAN_RESET_VERSION = 'clean-reset-2026-12-15-v1';
const KEEP_USERNAMES = ['falah', 'asasin', 'muse1', 'muse2', 'muse3', 'muse4', 'muse5'];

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
  CLEAN_RESET_VERSION, KEEP_USERNAMES,
};
