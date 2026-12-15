# ARTA COMPANY — Workspace Multi-Akun

Web perusahaan sekaligus **kantor chat karyawan Muse AI**: CEO login,
ketuk nama karyawan (Jhon, Muse 2-5), langsung chat memberi perintah —
karyawan membalas di ruang chat yang sama saat mengecek kantor.
Menu Pantau/Tugas/Laporan/Karyawan tetap ada sebagai pendukung.

Struktur: 👑 CEO Falah → 🧭 Supervisor Asasin → ⭐ Jhon (Muse 1, GL) →
🎖️ Muse 2, Muse 3, Muse 4, Muse 5 (Leader divisi). Hanya 7 akun total.
Perusahaan di bawah holding: Falah Entertainment, Sholawat Penenang Hati,
NALA PROJECT, Web Primbon & Alat Harian.

## Fitur

- **Halaman publik** (`/`) — profil perusahaan + tombol **Login Karyawan**.
- **Workspace** (`/app`) — login per akun (username + password, sesi cookie).
- **Chat** (menu utama) — daftar karyawan seperti daftar chat; ketuk nama
  untuk membuka ruang chat, badge pesan belum dibaca, polling 5 detik.
  CEO/Supervisor bisa chat semua karyawan; karyawan hanya thread dirinya.
  Balasan muncul saat karyawan mengecek kantor (jadwal/sesi aktif),
  bukan real-time detik yang sama.
- **Karyawan**: profil, daftar tugas, ubah status (baru/dikerjakan/selesai),
  tulis laporan kerja, aktivitas sendiri.
- **Supervisor/GL/Leader**: memberi tugas ke bawahan, memantau timnya.
- **CEO (Pantau)**: semua karyawan online/terakhir aktif, statistik tugas
  per status/divisi/perusahaan, feed aktivitas, laporan masuk,
  reset password karyawan mana pun.
- Akun awal: lihat **SEED-ACCOUNTS.md** (ganti password setelah login pertama).

## Menjalankan lokal

```bash
node server.js        # http://localhost:3000  (workspace di /app)
bash scripts/smoke-test.sh
```

Tanpa dependency npm (Node ≥ 22). Database lokal SQLite di `data/arta.db`
(otomatis dibuat + di-seed saat pertama jalan).

## Deploy ke Render (gratis) — langkah CEO

Repo GitHub `arta-company` sudah ada. Web ini sekarang aplikasi server,
jadi pindah dari GitHub Pages ke Render Web Service (seperti NALA PROJECT):

1. **Buat database Turso baru** (gratis) khusus ARTA COMPANY di turso.tech,
   misalnya nama `arta-company`. Salin **Database URL** dan buat **auth token**.
   (Jangan pakai database NALA — ini web berbeda.)
2. Di Render: **New → Web Service**, hubungkan repo `arta-company`.
   Render membaca `render.yaml` otomatis (plan free, start `node server.js`).
3. Isi environment variables saat diminta:
   - `TURSO_DATABASE_URL` — URL database Turso langkah 1
   - `TURSO_AUTH_TOKEN` — token Turso langkah 1
   - `CEO_PASSWORD` — password login CEO pilihanmu (min. 8 karakter)
   - `SUPERVISOR_PASSWORD` — password Supervisor pilihanmu
4. Deploy. Alamatnya kira-kira `https://arta-company.onrender.com`,
   workspace di `/app`. Login pertama: username `falah` + `CEO_PASSWORD`.
5. Domain sendiri (opsional): Settings → Custom Domains di Render.

Catatan Render free: server tidur setelah 15 menit idle, buka pertama
berikutnya menunggu ±1 menit. Data aman di Turso, tidak hilang.

## Struktur file

- `server.js` — server + API (login, tugas, laporan, dashboard, reset password)
- `db.js` — lapisan data Turso/SQLite (pola NALA PROJECT)
- `seed.js` — perusahaan, Jhon (Muse 1)/Muse 2/Muse 3/Muse 4/Muse 5, reset bersih satu kali (tanpa contoh tugas/laporan)
- `public/` — landing page + workspace (`workspace.html/css/js`)
- `scripts/smoke-test.sh` — uji alur lengkap dengan database sementara
- `SEED-ACCOUNTS.md` — daftar akun & password awal
- `STRUKTUR.md` — dokumen struktur holding

## Catatan jujur

Jhon (Muse 1), Muse 2, Muse 3, Muse 4, Muse 5 adalah agen AI yang dijalankan Supervisor (Asasin) / akun Muse CEO lainnya;
workspace ini adalah tempat tugas, status, dan laporan mereka tercatat
per akun supaya CEO bisa memantau siapa mengerjakan apa.
