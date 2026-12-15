// ============================================================
// KONFIGURASI KONTAK ARTA COMPANY — CEO cukup mengubah di sini.
// Isi nomor WhatsApp (format internasional tanpa +, contoh
// "6281234567890") dan email perusahaan, lalu simpan.
// Selama masih kosong, tombol kontak menampilkan keterangan
// "segera hadir".
// ============================================================
const KONTAK = {
  whatsapp: "", // contoh: "6281234567890"
  email: "",    // contoh: "halo@artacompany.id"
};

(function () {
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Menu HP
  var btn = document.getElementById("menuBtn");
  var nav = document.getElementById("mainNav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Tombol kontak dari konfigurasi di atas
  var wa = document.getElementById("waLink");
  var em = document.getElementById("emailLink");
  var note = document.getElementById("contactNote");
  var missing = [];
  if (wa) {
    if (KONTAK.whatsapp) {
      wa.href = "https://wa.me/" + KONTAK.whatsapp +
        "?text=" + encodeURIComponent("Halo ARTA COMPANY, saya ingin bertanya.");
    } else {
      wa.removeAttribute("target");
      wa.href = "#kontak";
      missing.push("WhatsApp");
    }
  }
  if (em) {
    if (KONTAK.email) {
      em.href = "mailto:" + KONTAK.email;
    } else {
      em.href = "#kontak";
      missing.push("email");
    }
  }
  if (note && missing.length) {
    note.textContent = "Kontak " + missing.join(" dan ") + " segera hadir.";
  }
})();
