#!/usr/bin/env bash
# Smoke test ARTA COMPANY workspace: login CEO/karyawan, beri tugas,
# ubah status, laporan, dashboard, reset password. DB lokal sementara.
set -euo pipefail
cd "$(dirname "$0")/.."

PORT="${SMOKE_PORT:-3199}"
TMPDB="$(mktemp -u /tmp/arta-smoke-XXXX.db)"
export DATABASE_PATH="$TMPDB" PORT
node server.js > /tmp/arta-smoke.log 2>&1 &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null || true; rm -f "$TMPDB" "$TMPDB-wal" "$TMPDB-shm"' EXIT

for i in $(seq 1 30); do
  curl -sf "http://localhost:$PORT/api/health" > /dev/null && break
  sleep 0.5
done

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
check("dashboard CEO: 37 akun (CEO+SPV+GL+7 leader+27 karyawan)", dash["stats"]["users_total"] == 37)
check("dashboard CEO: 4 perusahaan", len(dash["companies"]) == 4)
check("dashboard CEO: tugas contoh ada", dash["stats"]["tasks"]["total"] >= 18)
check("dashboard CEO: statistik per divisi & perusahaan",
      len(dash["stats"]["per_divisi"]) >= 5 and len(dash["stats"]["per_perusahaan"]) == 4)
check("dashboard CEO: laporan & aktivitas ada", len(dash["reports"]) >= 3 and len(dash["activity"]) >= 1)
by_user = {u["username"]: u for u in dash["users"]}
check("Muse 1 = GL, Muse 2-5 = Leader konten/pemasaran/materi/produk",
      by_user["muse1"]["name"] == "Muse 1" and by_user["muse1"]["role"] == "gl" and
      by_user["muse2"]["divisi"] == "Konten & Media" and
      by_user["muse3"]["divisi"] == "Pemasaran & Iklan" and
      by_user["muse4"]["divisi"] == "Materi" and
      by_user["muse5"]["divisi"] == "Produk & Web")
check("Semua akun Muse 1-35 tanpa nama manusia",
      all(by_user[f"muse{n}"]["name"] == f"Muse {n}" for n in range(1, 36)))

# Supervisor memberi tugas ke karyawan
spv = client()
status, data = call(spv, "POST", "/api/login", {"username": "asasin", "password": "AsasinSPV-2026!"})
check("Supervisor login", status == 200)
status, dash = call(spv, "GET", "/api/dashboard")
arka = next(u for u in dash["users"] if u["username"] == "muse9")
nala = next(c for c in dash["companies"] if c["name"] == "NALA PROJECT")
status, data = call(spv, "POST", "/api/tasks", {
    "title": "Tugas smoke test", "description": "Bukti alur tugas jalan.",
    "assignee_id": arka["id"], "company_id": nala["id"]})
check("Supervisor memberi tugas", status == 201 and data["task"]["status"] == "baru")
task_id = data["task"]["id"]

# Karyawan login, lihat tugasnya, ubah status, tulis laporan
emp = client()
status, data = call(emp, "POST", "/api/login", {"username": "muse9", "password": "Arta-Muse-9-2026!"})
check("Karyawan Muse 9 login per akun", status == 200 and data["user"]["code"] == "AC-01" and data["user"]["name"] == "Muse 9")
status, dash = call(emp, "GET", "/api/dashboard")
check("Karyawan hanya lihat dirinya", dash["stats"]["users_total"] == 1)
check("Karyawan lihat tugas barunya", any(t["id"] == task_id for t in dash["tasks"]))
status, data = call(emp, "PATCH", f"/api/tasks/{task_id}/status", {"status": "dikerjakan"})
check("Karyawan ubah status tugas", status == 200 and data["task"]["status"] == "dikerjakan")
status, data = call(emp, "POST", "/api/reports", {
    "title": "Laporan smoke test", "body": "Tugas sedang dikerjakan.", "task_id": task_id})
check("Karyawan tulis laporan", status == 201)
status, data = call(emp, "POST", "/api/tasks", {"title": "x", "assignee_id": arka["id"]})
check("Karyawan tidak bisa memberi tugas", status == 403)

# Leader hanya memantau timnya
leader = client()
call(leader, "POST", "/api/login", {"username": "muse5", "password": "Arta-Muse-5-2026!"})
status, dash = call(leader, "GET", "/api/dashboard")
check("Leader Muse 5 (Produk) lihat 5 karyawan + dirinya", dash["stats"]["users_total"] == 6)

# CEO reset password karyawan, lalu karyawan login dengan password baru
status, data = call(ceo, "POST", f"/api/users/{arka['id']}/reset-password", {"password": "PasswordBaru123"})
check("CEO reset password karyawan", status == 200)
emp2 = client()
status, data = call(emp2, "POST", "/api/login", {"username": "muse9", "password": "PasswordBaru123"})
check("Karyawan login password baru", status == 200)
status, data = call(emp2, "POST", "/api/login", {"username": "muse9", "password": "salah"})
check("Password salah ditolak", status == 401)

# CEO melihat aktivitas terbaru termasuk laporan karyawan
status, dash = call(ceo, "GET", "/api/dashboard")
check("CEO pantau aktivitas & laporan terbaru",
      any(a["action"] == "laporan" for a in dash["activity"]) and
      any(r["title"] == "Laporan smoke test" for r in dash["reports"]))

print("\nSEMUA SMOKE TEST LULUS ✅")
PYEOF
