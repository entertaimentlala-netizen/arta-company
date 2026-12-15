# ARTA COMPANY — Website Perusahaan

Website statis perusahaan digital ARTA COMPANY (CEO: Falah, Supervisor: Asasin,
karyawan: tim Muse AI). Tanpa dependensi, mobile-first, bahasa Indonesia.

## Isi folder

- `index.html` — halaman utama (hero, tentang, struktur perusahaan, produk,
  keunggulan, cara kerja, kontak).
- `style.css` — tampilan navy + emas mengikuti branding NALA PROJECT.
- `app.js` — menu HP + **konfigurasi kontak** (satu tempat untuk diisi CEO).

## Yang harus diisi CEO sebelum online

1. **Kontak** — buka `app.js`, isi di bagian paling atas:
   - `whatsapp`: nomor WhatsApp format internasional tanpa `+`
     (contoh `"6281234567890"`).
   - `email`: email perusahaan (contoh `"halo@artacompany.id"`).
   Selama kosong, tombol kontak menampilkan keterangan "segera hadir".
2. **Nama domain** (opsional tapi disarankan) — misalnya `artacompany.id`
   atau `.com`, dibeli atas nama CEO.
3. Setelah domain ada, ganti `og:image` di `index.html` menjadi URL absolut
   dan tambahkan gambar pratinjau `og-image.png` (1200×630) supaya link
   yang dibagikan ke WhatsApp/Facebook tampil dengan gambar.

## Cara deploy (gratis)

### Opsi A — Render Static Site (paling mirip NALA PROJECT)
1. Upload folder ini ke repo GitHub baru, misalnya `arta-company`
   (bisa lewat konektor GitHub Muse, seperti NALA PROJECT).
2. Di Render: **New → Static Site**, hubungkan repo tersebut.
3. Build command: kosongkan. Publish directory: `.` (atau folder ini
   bila repo berisi folder lain).
4. Deploy. Render memberi alamat `https://arta-company.onrender.com`.
   Static site Render tidak tidur seperti web service gratis.
5. Domain sendiri: menu **Settings → Custom Domains** di Render,
   lalu arahkan DNS domain ke Render (dipandu Supervisor).

### Opsi B — GitHub Pages
1. Upload ke repo GitHub, aktifkan **Settings → Pages** dari branch `main`.
2. Alamatnya `https://<username>.github.io/arta-company/`.

## Catatan

- Produk NALA PROJECT ditautkan ke https://nala-project.onrender.com/
  (sudah online). Channel sholawat dan web primbon ditandai
  "Dalam Persiapan" / "Direncanakan" — ubah statusnya di `index.html`
  saat sudah online, tambahkan tautannya.
- Tidak ada data pengunjung yang dikumpulkan; tidak ada formulir.
