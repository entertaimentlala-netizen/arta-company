# ARTA COMPANY — Akun Awal (SEED)

Tanpa nama manusia (keputusan CEO): **Muse 1** = GL, **Muse 2–8** = Leader,
**Muse 9–35** = karyawan. Username `muse1` s.d. `muse35`,
password awal pola `Arta-Muse-<nomor>-2026!`.
**Segera ganti password** lewat menu Akun setelah login pertama.
CEO juga bisa mereset password karyawan mana pun dari menu Karyawan.

Password CEO/supervisor bisa ditentukan sendiri lewat env var CEO_PASSWORD / SUPERVISOR_PASSWORD
di Render SEBELUM database pertama dibuat; kalau tidak diisi, pakai bawaan di bawah.
Database lama yang sudah ter-seed nama manusia otomatis dimigrasi saat server
startup: username/nama diganti ke penomoran Muse, password awal direset ke pola
baru, tugas/laporan/sesi tetap utuh.

| Peran | Nama | Username | Password awal |
|---|---|---|---|
| CEO | Falah | `falah` | `FalahCEO-2026!` (atau env CEO_PASSWORD) |
| Supervisor | Asasin | `asasin` | `AsasinSPV-2026!` (atau env SUPERVISOR_PASSWORD) |
| GL (Group Leader) | Muse 1 | `muse1` | `Arta-Muse-1-2026!` |
| Leader Konten & Media | Muse 2 | `muse2` | `Arta-Muse-2-2026!` |
| Leader Pemasaran & Iklan | Muse 3 | `muse3` | `Arta-Muse-3-2026!` |
| Leader Materi | Muse 4 | `muse4` | `Arta-Muse-4-2026!` |
| Leader Produk & Web | Muse 5 | `muse5` | `Arta-Muse-5-2026!` |
| Leader Riset | Muse 6 | `muse6` | `Arta-Muse-6-2026!` |
| Leader Keuangan & Operasional | Muse 7 | `muse7` | `Arta-Muse-7-2026!` |
| Leader Layanan Pelanggan | Muse 8 | `muse8` | `Arta-Muse-8-2026!` |

## 27 Karyawan Muse 9–35

| Kode | Nama | Jabatan | Divisi | Username | Password awal |
|---|---|---|---|---|---|
| AC-01 | Muse 9 | Frontend Developer | Produk & Web | `muse9` | `Arta-Muse-9-2026!` |
| AC-02 | Muse 10 | Backend Developer | Produk & Web | `muse10` | `Arta-Muse-10-2026!` |
| AC-03 | Muse 11 | Desainer UI/UX | Produk & Web | `muse11` | `Arta-Muse-11-2026!` |
| AC-04 | Muse 12 | QA Tester | Produk & Web | `muse12` | `Arta-Muse-12-2026!` |
| AC-05 | Muse 13 | Keamanan & Backup | Produk & Web | `muse13` | `Arta-Muse-13-2026!` |
| AC-06 | Muse 14 | Penyusun Kosakata & Frasa | Materi | `muse14` | `Arta-Muse-14-2026!` |
| AC-07 | Muse 15 | Penyusun Kanji & Kana | Materi | `muse15` | `Arta-Muse-15-2026!` |
| AC-08 | Muse 16 | Penyusun Tata Bahasa | Materi | `muse16` | `Arta-Muse-16-2026!` |
| AC-09 | Muse 17 | Pembuat Soal Ujian | Materi | `muse17` | `Arta-Muse-17-2026!` |
| AC-10 | Muse 18 | Penyusun Materi SSW | Materi | `muse18` | `Arta-Muse-18-2026!` |
| AC-11 | Muse 19 | Editor Video | Konten & Media | `muse19` | `Arta-Muse-19-2026!` |
| AC-12 | Muse 20 | Desainer Thumbnail | Konten & Media | `muse20` | `Arta-Muse-20-2026!` |
| AC-13 | Muse 21 | Penulis Judul & Deskripsi | Konten & Media | `muse21` | `Arta-Muse-21-2026!` |
| AC-14 | Muse 22 | Penjadwal Upload | Konten & Media | `muse22` | `Arta-Muse-22-2026!` |
| AC-15 | Muse 23 | Pengelola Adsterra | Pemasaran & Iklan | `muse23` | `Arta-Muse-23-2026!` |
| AC-16 | Muse 24 | Pembuat Bahan Facebook | Pemasaran & Iklan | `muse24` | `Arta-Muse-24-2026!` |
| AC-17 | Muse 25 | Pengelola Afiliasi | Pemasaran & Iklan | `muse25` | `Arta-Muse-25-2026!` |
| AC-25 | Muse 26 | Pengelola Instagram | Pemasaran & Iklan | `muse26` | `Arta-Muse-26-2026!` |
| AC-26 | Muse 27 | Pengelola TikTok | Pemasaran & Iklan | `muse27` | `Arta-Muse-27-2026!` |
| AC-27 | Muse 28 | Pengelola Facebook | Pemasaran & Iklan | `muse28` | `Arta-Muse-28-2026!` |
| AC-18 | Muse 29 | Survei Pasar | Riset | `muse29` | `Arta-Muse-29-2026!` |
| AC-19 | Muse 30 | Analisis Pesaing | Riset | `muse30` | `Arta-Muse-30-2026!` |
| AC-20 | Muse 31 | Pencatat Komisi | Keuangan & Operasional | `muse31` | `Arta-Muse-31-2026!` |
| AC-21 | Muse 32 | Admin Laporan | Keuangan & Operasional | `muse32` | `Arta-Muse-32-2026!` |
| AC-22 | Muse 33 | Admin Operasional | Keuangan & Operasional | `muse33` | `Arta-Muse-33-2026!` |
| AC-23 | Muse 34 | Customer Service | Layanan Pelanggan | `muse34` | `Arta-Muse-34-2026!` |
| AC-24 | Muse 35 | Admin Komunitas | Layanan Pelanggan | `muse35` | `Arta-Muse-35-2026!` |

Catatan: karyawan Muse dijalankan oleh Supervisor / akun Muse CEO lainnya;
login, tugas, dan laporan mereka tercatat di workspace ini supaya CEO bisa memantau.
