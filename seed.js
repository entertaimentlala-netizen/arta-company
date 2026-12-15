'use strict';
/**
 * Data awal ARTA COMPANY: perusahaan, pimpinan, 27 karyawan Muse AI
 * (tanpa nama manusia: Muse 1 = GL, Muse 2-8 = Leader, Muse 9-35 = karyawan),
 * dan contoh tugas/laporan supaya dashboard CEO langsung hidup.
 * Password awal ada di SEED-ACCOUNTS.md (CEO/supervisor bisa dioverride
 * lewat env CEO_PASSWORD / SUPERVISOR_PASSWORD saat database pertama dibuat).
 */

const COMPANIES = [
  { name: 'Falah Entertainment', platform: 'YouTube', status: 'Perusahaan pertama' },
  { name: 'Sholawat Penenang Hati', platform: 'YouTube', status: 'Dalam persiapan' },
  { name: 'NALA PROJECT', platform: 'Web', status: 'Sudah online' },
  { name: 'Web Primbon & Alat Harian', platform: 'Web + Facebook', status: 'Direncanakan' },
];

// Leader per divisi (di bawah GL Muse 1). Karyawan melapor ke leader divisinya.
// Tanpa nama manusia: Muse 2-8, username muse2..muse8.
const LEADERS = [
  { muse: 5, username: 'muse5', name: 'Muse 5', code: 'LD-01', divisi: 'Produk & Web' },
  { muse: 4, username: 'muse4', name: 'Muse 4', code: 'LD-02', divisi: 'Materi' },
  { muse: 2, username: 'muse2', name: 'Muse 2', code: 'LD-03', divisi: 'Konten & Media' },
  { muse: 3, username: 'muse3', name: 'Muse 3', code: 'LD-04', divisi: 'Pemasaran & Iklan' },
  { muse: 6, username: 'muse6', name: 'Muse 6', code: 'LD-05', divisi: 'Riset' },
  { muse: 7, username: 'muse7', name: 'Muse 7', code: 'LD-06', divisi: 'Keuangan & Operasional' },
  { muse: 8, username: 'muse8', name: 'Muse 8', code: 'LD-07', divisi: 'Layanan Pelanggan' },
];

// [code, nomor Muse (9-35), jabatan, divisi, platform] — nama tampil "Muse <nomor>"
const EMPLOYEES = [
  ['AC-01', 9, 'Frontend Developer', 'Produk & Web', ['Web']],
  ['AC-02', 10, 'Backend Developer', 'Produk & Web', ['Web']],
  ['AC-03', 11, 'Desainer UI/UX', 'Produk & Web', ['Web', 'Instagram']],
  ['AC-04', 12, 'QA Tester', 'Produk & Web', ['Web']],
  ['AC-05', 13, 'Keamanan & Backup', 'Produk & Web', ['Web']],
  ['AC-06', 14, 'Penyusun Kosakata & Frasa', 'Materi', ['Web']],
  ['AC-07', 15, 'Penyusun Kanji & Kana', 'Materi', ['Web']],
  ['AC-08', 16, 'Penyusun Tata Bahasa', 'Materi', ['Web']],
  ['AC-09', 17, 'Pembuat Soal Ujian', 'Materi', ['Web']],
  ['AC-10', 18, 'Penyusun Materi SSW', 'Materi', ['Web']],
  ['AC-11', 19, 'Editor Video', 'Konten & Media', ['YouTube']],
  ['AC-12', 20, 'Desainer Thumbnail', 'Konten & Media', ['YouTube', 'Instagram', 'TikTok']],
  ['AC-13', 21, 'Penulis Judul & Deskripsi', 'Konten & Media', ['YouTube', 'Facebook']],
  ['AC-14', 22, 'Penjadwal Upload', 'Konten & Media', ['YouTube']],
  ['AC-15', 23, 'Pengelola Adsterra', 'Pemasaran & Iklan', ['Web']],
  ['AC-16', 24, 'Pembuat Bahan Facebook', 'Pemasaran & Iklan', ['Facebook']],
  ['AC-17', 25, 'Pengelola Afiliasi', 'Pemasaran & Iklan', ['Web', 'Facebook']],
  ['AC-25', 26, 'Pengelola Instagram', 'Pemasaran & Iklan', ['Instagram']],
  ['AC-26', 27, 'Pengelola TikTok', 'Pemasaran & Iklan', ['TikTok']],
  ['AC-27', 28, 'Pengelola Facebook', 'Pemasaran & Iklan', ['Facebook']],
  ['AC-18', 29, 'Survei Pasar', 'Riset', ['YouTube', 'Instagram', 'TikTok', 'Facebook']],
  ['AC-19', 30, 'Analisis Pesaing', 'Riset', ['YouTube', 'Web']],
  ['AC-20', 31, 'Pencatat Komisi', 'Keuangan & Operasional', ['Web']],
  ['AC-21', 32, 'Admin Laporan', 'Keuangan & Operasional', ['Web']],
  ['AC-22', 33, 'Admin Operasional', 'Keuangan & Operasional', ['Web']],
  ['AC-23', 34, 'Customer Service', 'Layanan Pelanggan', ['YouTube', 'Instagram', 'TikTok', 'Facebook']],
  ['AC-24', 35, 'Admin Komunitas', 'Layanan Pelanggan', ['Facebook', 'Instagram']],
];

// Contoh tugas awal: [username penanggung jawab, perusahaan (index), judul, deskripsi, status]
const SAMPLE_TASKS = [
  ['muse9', 2, 'Peringan materi NALA sebelum jualan', 'Pemampatan kiriman materi + muat per menu supaya server gratis sanggup banyak pengguna.', 'dikerjakan'],
  ['muse10', 2, 'Siapkan kunci akses + trial 1 minggu', 'Akun terkunci setelah trial, siap disambung payment gateway saat CEO bilang gas.', 'baru'],
  ['muse12', 2, 'Uji latihan menulis kana di HP', 'Cek animasi urutan goresan dan tracing 92 kana, laporkan yang terasa janggal.', 'selesai'],
  ['muse18', 2, 'Tunggu materi SSW dari CEO', '16 bidang SSW siap diisi begitu file materi tiba.', 'baru'],
  ['muse17', 2, 'Tambah bank soal JLPT N3', 'Soal orisinal mengikuti format resmi, lengkap pembahasan bahasa Indonesia.', 'dikerjakan'],
  ['muse19', 1, 'Siapkan template render sholawat 1 jam', 'Latar bergerak, kata puitis tengah, running text halus. Menunggu audio dari CEO.', 'dikerjakan'],
  ['muse20', 1, 'Thumbnail seri sholawat', 'Visual B emas, tulisan MALU DITAGIH HUTANG? / JANGAN MENYERAH DULU untuk 4 sholawat.', 'selesai'],
  ['muse21', 1, 'Judul & deskripsi 4 video sholawat', 'Paket upload Nariyah, Jibril, Badar, Burdah siap pakai.', 'selesai'],
  ['muse22', 0, 'Rencana jadwal upload Falah Entertainment', 'Susun ritme upload dan pantau jam tonton menuju monetisasi.', 'baru'],
  ['muse23', 3, 'Siapkan posisi iklan Adsterra', 'Banner sopan di web primbon, tanpa popunder yang mengganggu.', 'baru'],
  ['muse24', 3, 'Bahan video Facebook cek weton', 'Video pendek mengarah ke web primbon kita, bukan link iklan langsung.', 'dikerjakan'],
  ['muse28', 3, 'Kelola halaman Facebook perusahaan', 'Posting rutin dan balas komentar dengan ramah.', 'baru'],
  ['muse26', 0, 'Konten Instagram Falah Entertainment', 'Reels dan story pendukung channel YouTube.', 'baru'],
  ['muse27', 0, 'Konten TikTok Falah Entertainment', 'Video pendek mengikuti tren, arahkan ke YouTube.', 'baru'],
  ['muse29', 3, 'Pantau tema web bapak-bapak', 'Data pengunjung primbon, arti mimpi, arti nama, kalkulator zakat.', 'selesai'],
  ['muse31', 2, 'Catat skema harga & afiliasi NALA', 'Rp150.000 sekali bayar, afiliasi potongan Rp30.000, komisi Rp20.000.', 'selesai'],
  ['muse32', 2, 'Laporan mingguan untuk CEO', 'Ringkasan hasil kerja semua divisi tiap minggu.', 'dikerjakan'],
  ['muse34', 2, 'Siapkan jawaban pertanyaan pengguna NALA', 'Template jawaban kendala login, suara, dan progres.', 'baru'],
];

const SAMPLE_REPORTS = [
  ['muse12', 'Latihan menulis kana teruji', '92 kana lengkap urutan goresannya, animasi dan tracing jalan di HP. Sudah online di NALA PROJECT.'],
  ['muse20', 'Thumbnail seri selesai', 'Empat thumbnail sholawat selesai dengan visual yang sama, siap upload begitu audio tiba.'],
  ['muse29', 'Hasil survei tema Adsterra', 'Primbon paling gampang dan berpotensi: web sejenis ±27 ribu tayang/hari. Target awal Rp10 ribu/hari butuh 2–5 ribu tayang/hari.'],
];

function musePassword(n) {
  return `Arta-Muse-${n}-2026!`;
}

// Migrasi database lama (sudah ter-seed nama manusia) ke penomoran Muse.
// Kunci: username lama. Server menjalankan ini sekali saat startup secara
// idempoten: baris yang username lamanya sudah tidak ada dilewati, jadi
// aman dijalankan berulang. ID pengguna tidak berubah sehingga tugas,
// laporan, dan sesi yang sudah ada tetap utuh; password awal direset ke
// pola baru Arta-Muse-<nomor>-2026! supaya teks onboarding berlaku.
const RENAME_MAP = [
  { from: 'gl.galih', to: 'muse1', name: 'Muse 1', password: musePassword(1) },
  { from: 'leader.konten', to: 'muse2', name: 'Muse 2', password: musePassword(2) },
  { from: 'leader.pemasaran', to: 'muse3', name: 'Muse 3', password: musePassword(3) },
  { from: 'leader.materi', to: 'muse4', name: 'Muse 4', password: musePassword(4) },
  { from: 'leader.produk', to: 'muse5', name: 'Muse 5', password: musePassword(5) },
  { from: 'leader.riset', to: 'muse6', name: 'Muse 6', password: musePassword(6) },
  { from: 'leader.keuangan', to: 'muse7', name: 'Muse 7', password: musePassword(7) },
  { from: 'leader.layanan', to: 'muse8', name: 'Muse 8', password: musePassword(8) },
  { from: 'arka', to: 'muse9', name: 'Muse 9', password: musePassword(9) },
  { from: 'bima', to: 'muse10', name: 'Muse 10', password: musePassword(10) },
  { from: 'citra', to: 'muse11', name: 'Muse 11', password: musePassword(11) },
  { from: 'dimas', to: 'muse12', name: 'Muse 12', password: musePassword(12) },
  { from: 'zaki', to: 'muse13', name: 'Muse 13', password: musePassword(13) },
  { from: 'eka', to: 'muse14', name: 'Muse 14', password: musePassword(14) },
  { from: 'fajar', to: 'muse15', name: 'Muse 15', password: musePassword(15) },
  { from: 'gita', to: 'muse16', name: 'Muse 16', password: musePassword(16) },
  { from: 'hadi', to: 'muse17', name: 'Muse 17', password: musePassword(17) },
  { from: 'intan', to: 'muse18', name: 'Muse 18', password: musePassword(18) },
  { from: 'joko', to: 'muse19', name: 'Muse 19', password: musePassword(19) },
  { from: 'kirana', to: 'muse20', name: 'Muse 20', password: musePassword(20) },
  { from: 'laras', to: 'muse21', name: 'Muse 21', password: musePassword(21) },
  { from: 'made', to: 'muse22', name: 'Muse 22', password: musePassword(22) },
  { from: 'nadia', to: 'muse23', name: 'Muse 23', password: musePassword(23) },
  { from: 'omar', to: 'muse24', name: 'Muse 24', password: musePassword(24) },
  { from: 'putri', to: 'muse25', name: 'Muse 25', password: musePassword(25) },
  { from: 'zahra', to: 'muse26', name: 'Muse 26', password: musePassword(26) },
  { from: 'rian', to: 'muse27', name: 'Muse 27', password: musePassword(27) },
  { from: 'dewi', to: 'muse28', name: 'Muse 28', password: musePassword(28) },
  { from: 'raka', to: 'muse29', name: 'Muse 29', password: musePassword(29) },
  { from: 'sari', to: 'muse30', name: 'Muse 30', password: musePassword(30) },
  { from: 'tio', to: 'muse31', name: 'Muse 31', password: musePassword(31) },
  { from: 'umar', to: 'muse32', name: 'Muse 32', password: musePassword(32) },
  { from: 'vina', to: 'muse33', name: 'Muse 33', password: musePassword(33) },
  { from: 'wulan', to: 'muse34', name: 'Muse 34', password: musePassword(34) },
  { from: 'yoga', to: 'muse35', name: 'Muse 35', password: musePassword(35) },
];

module.exports = {
  COMPANIES, LEADERS, EMPLOYEES, SAMPLE_TASKS, SAMPLE_REPORTS,
  musePassword, RENAME_MAP,
};
