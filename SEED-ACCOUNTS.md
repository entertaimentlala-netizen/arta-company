# ARTA COMPANY — Akun Awal (SEED)

Karyawan pertama bernama **Jhon** (label Muse 1) = GL, **Muse 2**, **Muse 3**,
**Muse 4**, **Muse 5** = Leader.
Hanya 7 akun total (CEO, Supervisor, Jhon/Muse 1-5) — Muse 6-35 dihapus
keputusan CEO biar tidak bingung dulu. Username `muse1` s.d. `muse5`,
password awal pola `Arta-Muse-<nomor>-2026!`.
**Segera ganti password** lewat menu Akun setelah login pertama.
CEO juga bisa mereset password karyawan mana pun dari menu Karyawan.

Password CEO/supervisor bisa ditentukan sendiri lewat env var CEO_PASSWORD / SUPERVISOR_PASSWORD
di Render SEBELUM database pertama dibuat; kalau tidak diisi, pakai bawaan di bawah.
Database lama yang sudah ter-seed nama manusia otomatis dimigrasi saat server
startup: username diganti ke muse1-5, nama tampil Jhon (Muse 1) dan Muse 2-5 dan Muse 6-35
beserta tugas/laporan/aktivitas/sesinya dihapus otomatis saat startup.

| Peran | Nama | Username | Password awal |
|---|---|---|---|
| CEO | Falah | `falah` | `FalahCEO-2026!` (atau env CEO_PASSWORD) |
| Supervisor | Asasin | `asasin` | `AsasinSPV-2026!` (atau env SUPERVISOR_PASSWORD) |
| GL (Group Leader) | Jhon (Muse 1) | `muse1` | `Arta-Muse-1-2026!` |
| Leader Konten & Media | Muse 2 | `muse2` | `Arta-Muse-2-2026!` |
| Leader Pemasaran & Iklan | Muse 3 | `muse3` | `Arta-Muse-3-2026!` |
| Leader Materi | Muse 4 | `muse4` | `Arta-Muse-4-2026!` |
| Leader Produk & Web | Muse 5 | `muse5` | `Arta-Muse-5-2026!` |

Catatan: Jhon (Muse 1), Muse 2, Muse 3, Muse 4, Muse 5 dijalankan oleh Supervisor / akun Muse CEO lainnya;
login, tugas, dan laporan mereka tercatat di workspace ini supaya CEO bisa memantau.
