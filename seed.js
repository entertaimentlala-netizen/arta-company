'use strict';
/**
 * Data awal ARTA COMPANY: perusahaan, pimpinan, 27 karyawan Muse AI,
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

// Leader per divisi (di bawah GL). Karyawan melapor ke leader divisinya.
const LEADERS = [
  { username: 'leader.produk', name: 'Reno', code: 'LD-01', divisi: 'Produk & Web' },
  { username: 'leader.materi', name: 'Sinta', code: 'LD-02', divisi: 'Materi' },
  { username: 'leader.konten', name: 'Bagas', code: 'LD-03', divisi: 'Konten & Media' },
  { username: 'leader.pemasaran', name: 'Maya', code: 'LD-04', divisi: 'Pemasaran & Iklan' },
  { username: 'leader.riset', name: 'Ilham', code: 'LD-05', divisi: 'Riset' },
  { username: 'leader.keuangan', name: 'Ratna', code: 'LD-06', divisi: 'Keuangan & Operasional' },
  { username: 'leader.layanan', name: 'Fikri', code: 'LD-07', divisi: 'Layanan Pelanggan' },
];

// [code, nama, jabatan, divisi, platform]
const EMPLOYEES = [
  ['AC-01', 'Arka', 'Frontend Developer', 'Produk & Web', ['Web']],
  ['AC-02', 'Bima', 'Backend Developer', 'Produk & Web', ['Web']],
  ['AC-03', 'Citra', 'Desainer UI/UX', 'Produk & Web', ['Web', 'Instagram']],
  ['AC-04', 'Dimas', 'QA Tester', 'Produk & Web', ['Web']],
  ['AC-05', 'Zaki', 'Keamanan & Backup', 'Produk & Web', ['Web']],
  ['AC-06', 'Eka', 'Penyusun Kosakata & Frasa', 'Materi', ['Web']],
  ['AC-07', 'Fajar', 'Penyusun Kanji & Kana', 'Materi', ['Web']],
  ['AC-08', 'Gita', 'Penyusun Tata Bahasa', 'Materi', ['Web']],
  ['AC-09', 'Hadi', 'Pembuat Soal Ujian', 'Materi', ['Web']],
  ['AC-10', 'Intan', 'Penyusun Materi SSW', 'Materi', ['Web']],
  ['AC-11', 'Joko', 'Editor Video', 'Konten & Media', ['YouTube']],
  ['AC-12', 'Kirana', 'Desainer Thumbnail', 'Konten & Media', ['YouTube', 'Instagram', 'TikTok']],
  ['AC-13', 'Laras', 'Penulis Judul & Deskripsi', 'Konten & Media', ['YouTube', 'Facebook']],
  ['AC-14', 'Made', 'Penjadwal Upload', 'Konten & Media', ['YouTube']],
  ['AC-15', 'Nadia', 'Pengelola Adsterra', 'Pemasaran & Iklan', ['Web']],
  ['AC-16', 'Omar', 'Pembuat Bahan Facebook', 'Pemasaran & Iklan', ['Facebook']],
  ['AC-17', 'Putri', 'Pengelola Afiliasi', 'Pemasaran & Iklan', ['Web', 'Facebook']],
  ['AC-25', 'Zahra', 'Pengelola Instagram', 'Pemasaran & Iklan', ['Instagram']],
  ['AC-26', 'Rian', 'Pengelola TikTok', 'Pemasaran & Iklan', ['TikTok']],
  ['AC-27', 'Dewi', 'Pengelola Facebook', 'Pemasaran & Iklan', ['Facebook']],
  ['AC-18', 'Raka', 'Survei Pasar', 'Riset', ['YouTube', 'Instagram', 'TikTok', 'Facebook']],
  ['AC-19', 'Sari', 'Analisis Pesaing', 'Riset', ['YouTube', 'Web']],
  ['AC-20', 'Tio', 'Pencatat Komisi', 'Keuangan & Operasional', ['Web']],
  ['AC-21', 'Umar', 'Admin Laporan', 'Keuangan & Operasional', ['Web']],
  ['AC-22', 'Vina', 'Admin Operasional', 'Keuangan & Operasional', ['Web']],
  ['AC-23', 'Wulan', 'Customer Service', 'Layanan Pelanggan', ['YouTube', 'Instagram', 'TikTok', 'Facebook']],
  ['AC-24', 'Yoga', 'Admin Komunitas', 'Layanan Pelanggan', ['Facebook', 'Instagram']],
];

// Contoh tugas awal: [username penanggung jawab, perusahaan (index), judul, deskripsi, status]
const SAMPLE_TASKS = [
  ['arka', 2, 'Peringan materi NALA sebelum jualan', 'Pemampatan kiriman materi + muat per menu supaya server gratis sanggup banyak pengguna.', 'dikerjakan'],
  ['bima', 2, 'Siapkan kunci akses + trial 1 minggu', 'Akun terkunci setelah trial, siap disambung payment gateway saat CEO bilang gas.', 'baru'],
  ['dimas', 2, 'Uji latihan menulis kana di HP', 'Cek animasi urutan goresan dan tracing 92 kana, laporkan yang terasa janggal.', 'selesai'],
  ['intan', 2, 'Tunggu materi SSW dari CEO', '16 bidang SSW siap diisi begitu file materi tiba.', 'baru'],
  ['hadi', 2, 'Tambah bank soal JLPT N3', 'Soal orisinal mengikuti format resmi, lengkap pembahasan bahasa Indonesia.', 'dikerjakan'],
  ['joko', 1, 'Siapkan template render sholawat 1 jam', 'Latar bergerak, kata puitis tengah, running text halus. Menunggu audio dari CEO.', 'dikerjakan'],
  ['kirana', 1, 'Thumbnail seri sholawat', 'Visual B emas, tulisan MALU DITAGIH HUTANG? / JANGAN MENYERAH DULU untuk 4 sholawat.', 'selesai'],
  ['laras', 1, 'Judul & deskripsi 4 video sholawat', 'Paket upload Nariyah, Jibril, Badar, Burdah siap pakai.', 'selesai'],
  ['made', 0, 'Rencana jadwal upload Falah Entertainment', 'Susun ritme upload dan pantau jam tonton menuju monetisasi.', 'baru'],
  ['nadia', 3, 'Siapkan posisi iklan Adsterra', 'Banner sopan di web primbon, tanpa popunder yang mengganggu.', 'baru'],
  ['omar', 3, 'Bahan video Facebook cek weton', 'Video pendek mengarah ke web primbon kita, bukan link iklan langsung.', 'dikerjakan'],
  ['dewi', 3, 'Kelola halaman Facebook perusahaan', 'Posting rutin dan balas komentar dengan ramah.', 'baru'],
  ['zahra', 0, 'Konten Instagram Falah Entertainment', 'Reels dan story pendukung channel YouTube.', 'baru'],
  ['rian', 0, 'Konten TikTok Falah Entertainment', 'Video pendek mengikuti tren, arahkan ke YouTube.', 'baru'],
  ['raka', 3, 'Pantau tema web bapak-bapak', 'Data pengunjung primbon, arti mimpi, arti nama, kalkulator zakat.', 'selesai'],
  ['tio', 2, 'Catat skema harga & afiliasi NALA', 'Rp150.000 sekali bayar, afiliasi potongan Rp30.000, komisi Rp20.000.', 'selesai'],
  ['umar', 2, 'Laporan mingguan untuk CEO', 'Ringkasan hasil kerja semua divisi tiap minggu.', 'dikerjakan'],
  ['wulan', 2, 'Siapkan jawaban pertanyaan pengguna NALA', 'Template jawaban kendala login, suara, dan progres.', 'baru'],
];

const SAMPLE_REPORTS = [
  ['dimas', 'Latihan menulis kana teruji', '92 kana lengkap urutan goresannya, animasi dan tracing jalan di HP. Sudah online di NALA PROJECT.'],
  ['kirana', 'Thumbnail seri selesai', 'Empat thumbnail sholawat selesai dengan visual yang sama, siap upload begitu audio tiba.'],
  ['raka', 'Hasil survei tema Adsterra', 'Primbon paling gampang dan berpotensi: web sejenis ±27 ribu tayang/hari. Target awal Rp10 ribu/hari butuh 2–5 ribu tayang/hari.'],
];

function initialPassword(code) {
  return `Arta-${code}-2026!`;
}

module.exports = { COMPANIES, LEADERS, EMPLOYEES, SAMPLE_TASKS, SAMPLE_REPORTS, initialPassword };
