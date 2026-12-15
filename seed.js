'use strict';
/**
 * Data awal ARTA COMPANY — versi sederhana (keputusan CEO: hapus karyawan
 * biar tidak bingung dulu). Hanya 7 akun: CEO Falah, Supervisor Asasin,
 * Jhon (Muse 1, GL), Muse 2-5 (Leader). Muse 6-35 dihapus.
 * Password awal ada di SEED-ACCOUNTS.md (CEO/supervisor bisa dioverride
 * lewat env CEO_PASSWORD / SUPERVISOR_PASSWORD saat database pertama dibuat).
 */

const COMPANIES = [
  { name: 'Falah Entertainment', platform: 'YouTube', status: 'Perusahaan pertama' },
  { name: 'Sholawat Penenang Hati', platform: 'YouTube', status: 'Dalam persiapan' },
  { name: 'NALA PROJECT', platform: 'Web', status: 'Sudah online' },
  { name: 'Web Primbon & Alat Harian', platform: 'Web + Facebook', status: 'Direncanakan' },
];

// Leader di bawah GL. Nama tampil cukup Muse 2-5 (tanpa nama manusia).
const LEADERS = [
  { muse: 2, username: 'muse2', name: 'Muse 2', code: 'Muse 2', divisi: 'Konten & Media' },
  { muse: 3, username: 'muse3', name: 'Muse 3', code: 'Muse 3', divisi: 'Pemasaran & Iklan' },
  { muse: 4, username: 'muse4', name: 'Muse 4', code: 'Muse 4', divisi: 'Materi' },
  { muse: 5, username: 'muse5', name: 'Muse 5', code: 'Muse 5', divisi: 'Produk & Web' },
];

// Tidak ada karyawan lagi untuk sekarang; Jhon (Muse 1) dan Muse 2-5 yang bekerja.
const EMPLOYEES = [];

// Reset bersih (keputusan CEO): tidak ada contoh tugas/laporan.
// Dashboard mulai dari nol; Muse pertama yang masuk mengisi sendiri.
const SAMPLE_TASKS = [];
const SAMPLE_REPORTS = [];

// Penanda reset bersih satu kali. Naikkan versi ini hanya bila CEO
// meminta reset ulang; restart biasa tidak menghapus pekerjaan baru.
const CLEAN_RESET_VERSION = 'clean-reset-2026-12-15-v1';
// Penanda penyederhanaan password satu kali (keputusan CEO: password
// lama susah). Setelah marker ini tersimpan, restart tidak mereset
// password lagi, jadi password yang diganti CEO/karyawan tetap berlaku.
const SIMPLE_PASSWORD_VERSION = 'simple-password-2026-12-15-v1';
const KEEP_USERNAMES = ['falah', 'asasin', 'muse1', 'muse2', 'muse3', 'muse4', 'muse5'];

// Password awal sederhana: Jhon (muse1) jhon123, Muse 2-5 muse<n>123.
function musePassword(n) {
  return n === 1 ? 'jhon123' : `muse${n}123`;
}

// Migrasi database lama ke Jhon (Muse 1) dan Muse 2-5 saja. Idempoten:
// baris yang username lamanya sudah tidak ada dilewati. ID pengguna tetap,
// jadi tugas/laporan/sesi mereka utuh; password awal direset ke pola
// sederhana jhon123 / muse<n>123 (CEO/Supervisor tidak disentuh).
const RENAME_MAP = [
  { from: 'gl.galih', to: 'muse1', name: 'Jhon', password: musePassword(1) },
  { from: 'leader.konten', to: 'muse2', name: 'Muse 2', password: musePassword(2) },
  { from: 'leader.pemasaran', to: 'muse3', name: 'Muse 3', password: musePassword(3) },
  { from: 'leader.materi', to: 'muse4', name: 'Muse 4', password: musePassword(4) },
  { from: 'leader.produk', to: 'muse5', name: 'Muse 5', password: musePassword(5) },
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

// Nama tampil per username: karyawan pertama bernama Jhon (label/code
// tetap Muse 1), sisanya cukup Muse 2-5. Migrasi startup menyelaraskan
// database produksi yang sempat memakai nama lain; idempoten dan tidak
// menghapus tugas/laporan.
const DISPLAY_NAMES = {
  muse1: 'Jhon', muse2: 'Muse 2', muse3: 'Muse 3', muse4: 'Muse 4', muse5: 'Muse 5',
};

module.exports = {
  COMPANIES, LEADERS, EMPLOYEES, SAMPLE_TASKS, SAMPLE_REPORTS,
  musePassword, RENAME_MAP, REMOVE_USERNAMES, DISPLAY_NAMES,
  CLEAN_RESET_VERSION, SIMPLE_PASSWORD_VERSION, KEEP_USERNAMES,
};
