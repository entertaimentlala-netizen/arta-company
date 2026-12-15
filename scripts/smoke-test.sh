#!/usr/bin/env bash
# Smoke test ARTA COMPANY workspace: login CEO/karyawan, beri tugas,
# ubah status, laporan, dashboard, reset password. DB lokal sementara.
set -euo pipefail
cd "$(dirname "$0")/.."

PORT="${SMOKE_PORT:-3199}"
TMPDB="$(mktemp -u /tmp/arta-smoke-XXXX.db)"
export DATABASE_PATH="$TMPDB" PORT
SERVER_PID=""
start_server() {
  node server.js > /tmp/arta-smoke.log 2>&1 &
  SERVER_PID=$!
  for i in $(seq 1 30); do
    curl -sf "http://localhost:$PORT/api/health" > /dev/null && break
    sleep 0.5
  done
}
stop_server() {
  kill $SERVER_PID 2>/dev/null || true
  wait $SERVER_PID 2>/dev/null || true
}
trap 'stop_server; rm -f "$TMPDB" "$TMPDB-wal" "$TMPDB-shm"' EXIT
start_server

python3 - "$PORT" <<'PYEOF'
import json, sys, urllib.request, http.cookiejar

port = sys.argv[1]
base = f"http://localhost:{port}"

def client():
    jar = http.cookiejar.CookieJar()
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

def call(opener, method, path, body=None):
    req = urllib.request.Request(base + path, method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json"})
    try:
        with opener.open(req) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())

def check(name, cond):
    print(("OK  " if cond else "GAGAL ") + name)
    assert cond, name

# Landing + halaman app terlayani
with urllib.request.urlopen(base + "/") as r:
    html = r.read().decode()
check("landing ada tombol Login Karyawan", "/app" in html and "Login Karyawan" in html)
with urllib.request.urlopen(base + "/app") as r:
    check("halaman workspace terlayani", r.status == 200)

# CEO login + dashboard pantau
ceo = client()
status, data = call(ceo, "POST", "/api/login", {"username": "falah", "password": "FalahCEO-2026!"})
check("CEO login", status == 200 and data["user"]["role"] == "ceo")
status, dash = call(ceo, "GET", "/api/dashboard")
check("dashboard CEO: 7 akun (CEO+SPV+Jhon/Muse 1-5)", dash["stats"]["users_total"] == 7)
check("dashboard CEO: 4 perusahaan", len(dash["companies"]) == 4)
check("reset bersih: 0 tugas, 0 laporan", dash["stats"]["tasks"]["total"] == 0 and len(dash["reports"]) == 0)
check("reset bersih: statistik perusahaan nol semua",
      len(dash["stats"]["per_perusahaan"]) == 4 and
      all(p["total"] == 0 for p in dash["stats"]["per_perusahaan"]))
check("reset bersih: aktivitas kosong selain login CEO ini",
      all(a["action"] == "login" for a in dash["activity"]))
by_user = {u["username"]: u for u in dash["users"]}
check("Jhon (Muse 1) = GL, Muse 2/Muse 3/Muse 4/Muse 5 = Leader konten/pemasaran/materi/produk",
      by_user["muse1"]["name"] == "Jhon" and by_user["muse1"]["code"] == "Muse 1" and by_user["muse1"]["role"] == "gl" and
      by_user["muse2"]["divisi"] == "Konten & Media" and
      by_user["muse3"]["divisi"] == "Pemasaran & Iklan" and
      by_user["muse4"]["divisi"] == "Materi" and
      by_user["muse5"]["divisi"] == "Produk & Web")
NAMES = {1: "Jhon", 2: "Muse 2", 3: "Muse 3", 4: "Muse 4", 5: "Muse 5"}
check("Hanya Jhon/Muse 2/Muse 3/Muse 4/Muse 5 (label Muse 1-5), Muse 6-35 tidak ada",
      all(by_user[f"muse{n}"]["name"] == NAMES[n] and by_user[f"muse{n}"]["code"] == f"Muse {n}"
          for n in range(1, 6)) and
      not any(f"muse{n}" in by_user for n in range(6, 36)))

# --- Chat: CEO ketuk Jhon, kirim perintah; Jhon baca + balas ---
jhon_id = by_user["muse1"]["id"]
status, data = call(ceo, "GET", "/api/chats")
check("chat CEO: daftar 5 karyawan, kosong bersih, unread 0",
      status == 200 and len(data["chats"]) == 5 and
      all(c["last_message"] is None and c["unread"] == 0 for c in data["chats"]))
status, data = call(ceo, "POST", f"/api/chats/{jhon_id}/messages",
                    {"body": "Jhon, kerjakan tugas pertama ya."})
check("CEO kirim pesan ke Jhon", status == 201 and data["message"]["body"].startswith("Jhon,"))
status, data = call(ceo, "POST", f"/api/chats/{jhon_id}/messages", {"body": "   "})
check("pesan kosong ditolak", status == 400)

jhon = client()
status, data = call(jhon, "POST", "/api/login", {"username": "muse1", "password": "jhon123"})
check("Jhon login", status == 200 and data["user"]["name"] == "Jhon")
status, data = call(jhon, "GET", "/api/chats")
check("chat Jhon: hanya thread dirinya, 1 belum dibaca",
      len(data["chats"]) == 1 and data["chats"][0]["employee"]["id"] == jhon_id and
      data["chats"][0]["unread"] == 1)
status, data = call(jhon, "GET", f"/api/chats/{jhon_id}/messages")
check("Jhon baca pesan CEO",
      len(data["messages"]) == 1 and data["messages"][0]["body"].startswith("Jhon,"))
status, data = call(jhon, "GET", "/api/chats")
check("setelah dibuka unread Jhon jadi 0", data["chats"][0]["unread"] == 0)
status, data = call(jhon, "POST", f"/api/chats/{jhon_id}/messages",
                    {"body": "Siap CEO, sedang saya kerjakan."})
check("Jhon balas chat CEO", status == 201)
status, data = call(ceo, "GET", "/api/chats")
jhon_chat = next(c for c in data["chats"] if c["employee"]["id"] == jhon_id)
check("CEO: balasan Jhon belum dibaca + jadi pesan terakhir",
      jhon_chat["unread"] == 1 and jhon_chat["last_message"]["body"].startswith("Siap CEO"))
status, data = call(ceo, "GET", f"/api/chats/{jhon_id}/messages")
check("CEO baca thread Jhon (2 pesan, urut)",
      [m["body"][:4] for m in data["messages"]] == ["Jhon", "Siap"])
status, data = call(ceo, "GET", "/api/chats")
check("setelah dibuka unread CEO jadi 0",
      next(c for c in data["chats"] if c["employee"]["id"] == jhon_id)["unread"] == 0)

# Karyawan lain tidak bisa mengintip/mengirim ke thread Jhon
muse2c = client()
call(muse2c, "POST", "/api/login", {"username": "muse2", "password": "muse2123"})
status, data = call(muse2c, "GET", f"/api/chats/{jhon_id}/messages")
check("Muse 2 ditolak baca thread Jhon", status == 403)
status, data = call(muse2c, "POST", f"/api/chats/{jhon_id}/messages", {"body": "halo"})
check("Muse 2 ditolak kirim ke thread Jhon", status == 403)
status, data = call(muse2c, "GET", "/api/chats")
check("chat Muse 2 hanya thread dirinya",
      len(data["chats"]) == 1 and data["chats"][0]["employee"]["username"] == "muse2")

# Supervisor juga bisa chat karyawan
spv_chat = client()
call(spv_chat, "POST", "/api/login", {"username": "asasin", "password": "AsasinSPV-2026!"})
status, data = call(spv_chat, "GET", "/api/chats")
check("chat Supervisor: daftar 5 karyawan", status == 200 and len(data["chats"]) == 5)

# Supervisor memberi tugas ke karyawan
spv = client()
status, data = call(spv, "POST", "/api/login", {"username": "asasin", "password": "AsasinSPV-2026!"})
check("Supervisor login", status == 200)
status, dash = call(spv, "GET", "/api/dashboard")
arka = next(u for u in dash["users"] if u["username"] == "muse2")
nala = next(c for c in dash["companies"] if c["name"] == "NALA PROJECT")
status, data = call(spv, "POST", "/api/tasks", {
    "title": "Tugas smoke test", "description": "Bukti alur tugas jalan.",
    "assignee_id": arka["id"], "company_id": nala["id"]})
check("Supervisor memberi tugas", status == 201 and data["task"]["status"] == "baru")
task_id = data["task"]["id"]

# Karyawan login, lihat tugasnya, ubah status, tulis laporan
emp = client()
status, data = call(emp, "POST", "/api/login", {"username": "muse2", "password": "muse2123"})
check("Muse 2 login per akun", status == 200 and data["user"]["name"] == "Muse 2")
status, dash = call(emp, "GET", "/api/dashboard")
check("Muse 2 hanya lihat dirinya (tidak ada bawahan)", dash["stats"]["users_total"] == 1)
check("Muse 2 lihat tugas barunya", any(t["id"] == task_id for t in dash["tasks"]))
status, data = call(emp, "PATCH", f"/api/tasks/{task_id}/status", {"status": "dikerjakan"})
check("Muse 2 ubah status tugas", status == 200 and data["task"]["status"] == "dikerjakan")
status, data = call(emp, "POST", "/api/reports", {
    "title": "Laporan smoke test", "body": "Tugas sedang dikerjakan.", "task_id": task_id})
check("Muse 2 tulis laporan", status == 201)
status, data = call(emp, "POST", "/api/tasks", {"title": "x", "assignee_id": arka["id"]})
check("Muse 2 tidak bisa memberi tugas ke dirinya", status == 403)

# Leader hanya memantau timnya
leader = client()
call(leader, "POST", "/api/login", {"username": "muse5", "password": "muse5123"})
status, dash = call(leader, "GET", "/api/dashboard")
check("Leader Muse 5 hanya lihat dirinya", dash["stats"]["users_total"] == 1)

# CEO reset password karyawan, lalu karyawan login dengan password baru
status, data = call(ceo, "POST", f"/api/users/{arka['id']}/reset-password", {"password": "PasswordBaru123"})
check("CEO reset password karyawan", status == 200)
emp2 = client()
status, data = call(emp2, "POST", "/api/login", {"username": "muse2", "password": "PasswordBaru123"})
check("Muse 2 login password baru", status == 200)
status, data = call(emp2, "POST", "/api/login", {"username": "muse2", "password": "salah"})
check("Password salah ditolak", status == 401)

# Muse 1-5 bisa login, Muse 6 sudah dihapus
for n in range(1, 6):
    if n == 2:
        continue  # password Muse 2 sudah direset di atas
    c = client()
    pw = "jhon123" if n == 1 else f"muse{n}123"
    status, data = call(c, "POST", "/api/login", {"username": f"muse{n}", "password": pw})
    check(f"{NAMES[n]} login", status == 200 and data["user"]["name"] == NAMES[n])
c = client()
status, data = call(c, "POST", "/api/login", {"username": "muse6", "password": "muse6123"})
check("Muse 6 ditolak (sudah dihapus)", status == 401)

# CEO melihat aktivitas terbaru termasuk laporan karyawan
status, dash = call(ceo, "GET", "/api/dashboard")
check("CEO pantau aktivitas & laporan terbaru",
      any(a["action"] == "laporan" for a in dash["activity"]) and
      any(r["title"] == "Laporan smoke test" for r in dash["reports"]))

print("FASE 1 LULUS")
PYEOF

# --- Simulasi database lama kotor sebelum reset: hapus marker, sisipkan
# tugas/laporan/aktivitas/sesi lama, restart -> reset bersih jalan sekali.
stop_server
python3 - "$TMPDB" <<'PYEOF'
import sqlite3, sys
db = sqlite3.connect(sys.argv[1])
db.execute("DELETE FROM app_meta WHERE key='clean_reset_version'")
muse1 = db.execute("SELECT id FROM users WHERE username='muse1'").fetchone()[0]
ceo = db.execute("SELECT id FROM users WHERE username='falah'").fetchone()[0]
db.execute("INSERT INTO tasks (title, assignee_id, assigner_id) VALUES ('Tugas lama kotor', ?, ?)", (muse1, ceo))
db.execute("INSERT INTO reports (user_id, title) VALUES (?, 'Laporan lama kotor')", (muse1,))
db.execute("INSERT INTO activity (user_id, action, detail) VALUES (?, 'lama', 'aktivitas lama')", (muse1,))
db.execute("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('sesi-lama', ?, 9999999999999)", (muse1,))
# password muse1 diubah seolah sudah diganti; reset harus mengembalikan awal
db.execute("UPDATE users SET password_hash='rusak' WHERE username='muse1'")
db.commit(); db.close()
print("DB lama kotor disiapkan")
PYEOF
start_server

python3 - "$PORT" "$TMPDB" <<'PYEOF'
import json, sqlite3, sys, urllib.request, http.cookiejar
port = sys.argv[1]; base = f"http://localhost:{port}"
def client():
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def call(opener, method, path, body=None):
    req = urllib.request.Request(base + path, method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json"})
    try:
        with opener.open(req) as r: return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())
def check(name, cond):
    print(("OK  " if cond else "GAGAL ") + name); assert cond, name

ceo = client()
status, _ = call(ceo, "POST", "/api/login", {"username": "falah", "password": "FalahCEO-2026!"})
check("setelah reset CEO login", status == 200)
status, dash = call(ceo, "GET", "/api/dashboard")
check("reset bersih DB lama: 7 akun, 0 tugas, 0 laporan",
      dash["stats"]["users_total"] == 7 and dash["stats"]["tasks"]["total"] == 0 and len(dash["reports"]) == 0)
check("reset bersih DB lama: aktivitas lama hilang",
      all(a["action"] == "login" for a in dash["activity"]))
status, data = call(ceo, "GET", "/api/chats")
check("reset bersih: semua chat kosong lagi",
      len(data["chats"]) == 5 and
      all(c["last_message"] is None and c["unread"] == 0 for c in data["chats"]))
# Jhon (Muse 1) masuk pertama dengan password awal hasil reset, tulis laporan baru
muse1_client = client()
status, data = call(muse1_client, "POST", "/api/login", {"username": "muse1", "password": "jhon123"})
check("Jhon (muse1) login password awal setelah reset", status == 200 and data["user"]["name"] == "Jhon" and data["user"]["code"] == "Muse 1")
status, data = call(muse1_client, "POST", "/api/reports",
    {"title": "Laporan pertama Jhon", "body": "Sudah masuk kantor, siap menerima tugas CEO."})
check("Jhon tulis laporan pertama", status == 201)
db = sqlite3.connect(sys.argv[2])
old = db.execute("SELECT COUNT(*) FROM sessions WHERE token_hash='sesi-lama'").fetchone()[0]
check("reset bersih: sesi lama terhapus (semua logout)", old == 0)
db.close()
print("FASE 2 LULUS")
PYEOF

# --- Restart dengan nama tampil lama di DB (simulasi produksi yang sempat
# memakai nama manusia): migrasi nama jalan, marker reset tetap ada jadi
# clean-reset TIDAK terpicu ulang dan laporan Jhon utuh.
stop_server
python3 - "$TMPDB" <<'PYEOF'
import sqlite3, sys
db = sqlite3.connect(sys.argv[1])
for n in range(1, 6):
    db.execute("UPDATE users SET name=?, code='LAMA' WHERE username=?",
               (f"Nama Lama {n}", f"muse{n}"))
# password lama yang susah (hash rusak) + marker sederhana belum ada:
# migrasi simplifyPasswordsOnce harus mereset muse1-5 sekali ini saja
db.execute("DELETE FROM app_meta WHERE key='simple_password_version'")
db.execute("UPDATE users SET password_hash='rusak' WHERE username LIKE 'muse%'")
db.commit(); db.close()
print("Nama tampil lama + password lama disiapkan")
PYEOF
start_server
python3 - "$PORT" <<'PYEOF'
import json, sys, urllib.request, http.cookiejar
port = sys.argv[1]; base = f"http://localhost:{port}"
def client():
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def call(opener, method, path, body=None):
    req = urllib.request.Request(base + path, method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json"})
    try:
        with opener.open(req) as r: return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())
def check(name, cond):
    print(("OK  " if cond else "GAGAL ") + name); assert cond, name
ceo = client()
call(ceo, "POST", "/api/login", {"username": "falah", "password": "FalahCEO-2026!"})
status, dash = call(ceo, "GET", "/api/dashboard")
check("restart biasa: laporan Jhon selamat (reset hanya sekali)",
      any(r["title"] == "Laporan pertama Jhon" for r in dash["reports"]))
by_user = {u["username"]: u for u in dash["users"]}
check("migrasi nama: muse1 tampil Jhon (label Muse 1), muse2-5 tampil Muse 2-5",
      by_user["muse1"]["name"] == "Jhon" and by_user["muse1"]["code"] == "Muse 1" and
      all(by_user[f"muse{n}"]["name"] == f"Muse {n}" and
          by_user[f"muse{n}"]["code"] == f"Muse {n}" for n in range(2, 6)))
check("migrasi nama tidak menghapus tugas/laporan (clean-reset tidak terpicu ulang)",
      len(dash["reports"]) == 1 and dash["stats"]["users_total"] == 7)
# Migrasi password sederhana: Jhon jhon123, Muse 2-5 muse<n>123, tanpa wipe
for n in range(1, 6):
    c = client()
    pw = "jhon123" if n == 1 else f"muse{n}123"
    status, data = call(c, "POST", "/api/login", {"username": f"muse{n}", "password": pw})
    check(f"password sederhana muse{n} login", status == 200)
status, dash = call(ceo, "GET", "/api/dashboard")
check("migrasi password sederhana tidak menghapus laporan Jhon",
      any(r["title"] == "Laporan pertama Jhon" for r in dash["reports"]))
# CEO mengganti password Muse 2; restart berikutnya TIDAK boleh meresetnya
muse2_id = next(u["id"] for u in dash["users"] if u["username"] == "muse2")
status, data = call(ceo, "POST", f"/api/users/{muse2_id}/reset-password",
                    {"password": "GantiSendiri123"})
check("CEO ganti password Muse 2 setelah migrasi", status == 200)
print("FASE 3 LULUS")
PYEOF

# --- Restart biasa setelah migrasi password: marker berversi menjaga
# password yang sudah diganti CEO tidak ter-reset ke pola sederhana.
stop_server
start_server
python3 - "$PORT" <<'PYEOF'
import json, sys, urllib.request, http.cookiejar
port = sys.argv[1]; base = f"http://localhost:{port}"
def client():
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def call(opener, method, path, body=None):
    req = urllib.request.Request(base + path, method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json"})
    try:
        with opener.open(req) as r: return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())
def check(name, cond):
    print(("OK  " if cond else "GAGAL ") + name); assert cond, name
c = client()
status, data = call(c, "POST", "/api/login", {"username": "muse2", "password": "GantiSendiri123"})
check("restart: password Muse 2 hasil ganti CEO tetap berlaku", status == 200)
c = client()
status, data = call(c, "POST", "/api/login", {"username": "muse2", "password": "muse2123"})
check("restart: password sederhana lama tidak dipasang ulang", status == 401)
c = client()
status, data = call(c, "POST", "/api/login", {"username": "muse1", "password": "jhon123"})
check("restart: Jhon tetap login jhon123", status == 200 and data["user"]["name"] == "Jhon")
ceo = client()
call(ceo, "POST", "/api/login", {"username": "falah", "password": "FalahCEO-2026!"})
status, dash = call(ceo, "GET", "/api/dashboard")
check("restart: laporan Jhon tetap utuh", any(r["title"] == "Laporan pertama Jhon" for r in dash["reports"]))
print("\nSEMUA SMOKE TEST LULUS ✅")
PYEOF
