'use strict';
/**
 * ARTA COMPANY — workspace multi-akun.
 * CEO memantau; hanya 7 akun: CEO, Supervisor, Jhon (Muse 1, GL),
 * Muse 2-5 (Leader). Mereka login per akun, mengerjakan tugas,
 * dan menulis laporan di sini.
 * Zero npm dependencies (Node built-ins), pola sama dengan NALA PROJECT.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { createStore } = require('./db');
const seed = require('./seed');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const SESSION_DAYS = 30;
const MANAGER_ROLES = ['ceo', 'supervisor', 'gl', 'leader'];
const TASK_STATUSES = ['baru', 'dikerjakan', 'selesai'];

const store = createStore();

/* ---------------- password & sesi ---------------- */

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const [, salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}
function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/* ---------------- seed awal ---------------- */

async function seedIfEmpty() {
  const existing = await store.query('SELECT COUNT(*) AS n FROM users');
  if (existing[0].n > 0) return;

  const companyIds = [];
  for (const c of seed.COMPANIES) {
    const r = await store.exec(
      'INSERT INTO companies (name, platform, status) VALUES (?, ?, ?)',
      [c.name, c.platform, c.status]);
    companyIds.push(r.lastInsertRowid);
  }

  async function addUser(u) {
    const r = await store.exec(
      `INSERT INTO users (username, name, role, code, jabatan, divisi, platforms, company_id, manager_id, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [u.username, u.name, u.role, u.code || '', u.jabatan || '', u.divisi || '',
       JSON.stringify(u.platforms || []), u.company_id || null, u.manager_id || null,
       hashPassword(u.password)]);
    return r.lastInsertRowid;
  }

  const ceoId = await addUser({
    username: 'falah', name: 'Falah', role: 'ceo', code: 'CEO',
    jabatan: 'CEO / BOS', divisi: 'Pimpinan', platforms: ['Web'],
    password: process.env.CEO_PASSWORD || 'FalahCEO-2026!',
  });
  const supervisorId = await addUser({
    username: 'asasin', name: 'Asasin', role: 'supervisor', code: 'SPV',
    jabatan: 'Supervisor', divisi: 'Pimpinan', platforms: ['Web'],
    manager_id: ceoId,
    password: process.env.SUPERVISOR_PASSWORD || 'AsasinSPV-2026!',
  });
  const glId = await addUser({
    username: 'muse1', name: 'Jhon', role: 'gl', code: 'Muse 1',
    jabatan: 'GL (Group Leader)', divisi: 'Pimpinan', platforms: ['Web'],
    manager_id: supervisorId, password: seed.musePassword(1),
  });

  const leaderByDivisi = {};
  for (const l of seed.LEADERS) {
    leaderByDivisi[l.divisi] = await addUser({
      username: l.username, name: l.name, role: 'leader', code: l.code,
      jabatan: `Leader ${l.divisi}`, divisi: l.divisi, platforms: ['Web'],
      manager_id: glId, password: seed.musePassword(l.muse),
    });
  }

  const userByUsername = { falah: ceoId, asasin: supervisorId, muse1: glId };
  for (const l of seed.LEADERS) userByUsername[l.username] = leaderByDivisi[l.divisi];
  for (const [code, muse, jabatan, divisi, platforms] of seed.EMPLOYEES) {
    const username = `muse${muse}`;
    userByUsername[username] = await addUser({
      username, name: `Muse ${muse}`, role: 'karyawan', code, jabatan, divisi, platforms,
      manager_id: leaderByDivisi[divisi], password: seed.musePassword(muse),
    });
  }

  for (const [username, companyIdx, title, description, status] of seed.SAMPLE_TASKS) {
    await store.exec(
      `INSERT INTO tasks (title, description, status, assignee_id, assigner_id, company_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, description, status, userByUsername[username], supervisorId, companyIds[companyIdx]]);
  }
  for (const [username, title, body] of seed.SAMPLE_REPORTS) {
    await store.exec(
      'INSERT INTO reports (user_id, title, body) VALUES (?, ?, ?)',
      [userByUsername[username], title, body]);
  }
  // Reset bersih: seed tidak membuat tugas/laporan/aktivitas contoh.
  // Dashboard mulai dari nol.
}

/**
 * Migrasi penomoran Muse untuk database yang sudah ter-seed nama manusia
 * (produksi). Idempoten: hanya menyentuh baris yang username lamanya masih
 * ada; dijalankan tiap startup, setelah sekali berhasil tidak ada yang
 * diubah lagi. ID pengguna tetap, jadi tugas/laporan/sesi utuh.
 * Password awal direset ke pola sederhana jhon123 / muse<n>123 (akun CEO dan
 * Supervisor tidak disentuh).
 */
async function migrateMuseNumbering() {
  let renamed = 0;
  for (const r of seed.RENAME_MAP) {
    const old = await store.query('SELECT id FROM users WHERE username = ?', [r.from]);
    if (!old[0]) continue;
    const clash = await store.query('SELECT id FROM users WHERE username = ?', [r.to]);
    if (clash[0]) continue; // username tujuan sudah dipakai akun lain; jangan timpa
    await store.exec(
      'UPDATE users SET username = ?, name = ?, password_hash = ? WHERE id = ?',
      [r.to, r.name, hashPassword(r.password), old[0].id]);
    renamed++;
  }
  if (renamed > 0) {
    console.log(`Migrasi penomoran Muse: ${renamed} akun diganti namanya (Jhon/Muse 1-5).`);
  }
  // Nama tampil Jhon (Muse 1) dan Muse 2-5. Migrasi ini
  // hanya mengubah name/code akun muse1-5; tugas, laporan, aktivitas,
  // dan sesi tidak disentuh, dan clean-reset tidak terpicu ulang.
  // Idempoten: setelah selaras, UPDATE tidak mengubah apa-apa.
  for (const [username, name] of Object.entries(seed.DISPLAY_NAMES)) {
    await store.exec(
      'UPDATE users SET name = ?, code = ? WHERE username = ? AND (name <> ? OR code <> ?)',
      [name, `Muse ${username.slice(4)}`, username, name, `Muse ${username.slice(4)}`]);
  }
  return renamed;
}

/**
 * Hapus karyawan Muse 6-35 (dan username nama-manusia lamanya) dari
 * database produksi — keputusan CEO: hapus karyawan biar tidak bingung
 * dulu, yang tersisa hanya CEO, Supervisor, Jhon (Muse 1), dan Muse 2-5.
 * Tugas/laporan/aktivitas/sesi mereka ikut dihapus. Idempoten: setelah
 * sekali berhasil, startup berikutnya tidak menemukan apa-apa lagi.
 */
async function removeExtraEmployees() {
  const placeholders = seed.REMOVE_USERNAMES.map(() => '?').join(', ');
  const rows = await store.query(
    `SELECT id FROM users WHERE username IN (${placeholders})`, seed.REMOVE_USERNAMES);
  if (!rows.length) return 0;
  const ids = rows.map((r) => r.id);
  const idList = ids.map(() => '?').join(', ');
  // Laporan milik akun yang dipertahankan bisa menunjuk tugas yang akan
  // dihapus; putuskan kaitannya dulu supaya laporannya tidak ikut hilang.
  await store.exec(
    `UPDATE reports SET task_id = NULL WHERE task_id IN
       (SELECT id FROM tasks WHERE assignee_id IN (${idList}) OR assigner_id IN (${idList}))`,
    [...ids, ...ids]);
  await store.exec(
    `DELETE FROM tasks WHERE assignee_id IN (${idList}) OR assigner_id IN (${idList})`,
    [...ids, ...ids]);
  await store.exec(
    `DELETE FROM messages WHERE employee_id IN (${idList}) OR sender_id IN (${idList})`,
    [...ids, ...ids]);
  await store.exec(`DELETE FROM reports WHERE user_id IN (${idList})`, ids);
  await store.exec(`DELETE FROM activity WHERE user_id IN (${idList})`, ids);
  await store.exec(`DELETE FROM sessions WHERE user_id IN (${idList})`, ids);
  await store.exec(`UPDATE users SET manager_id = NULL WHERE manager_id IN (${idList})`, ids);
  await store.exec(`DELETE FROM users WHERE id IN (${idList})`, ids);
  console.log(`Hapus karyawan: ${ids.length} akun Muse 6-35 dihapus, tersisa CEO/Supervisor/Jhon/Muse 2-5.`);
  return ids.length;
}

/**
 * Reset bersih satu kali (keputusan CEO: "reset dulu semua rapihin aku
 * mau masukin akun muse yang pertama"). Menghapus SEMUA tugas, laporan,
 * aktivitas, dan sesi (semua logout), menyisakan hanya 7 akun
 * (CEO, Supervisor, Jhon muse1, Muse 2 muse2, Muse 3 muse3, Muse 4 muse4,
 * Muse 5 muse5), dan mereset password awal muse1-5 ke pola sederhana
 * jhon123 / muse<n>123 (password CEO/Supervisor tidak disentuh).
 * Dijaga marker berversi di app_meta: hanya jalan sekali; restart
 * berikutnya tidak menghapus pekerjaan baru setelah reset.
 */
async function cleanResetOnce() {
  const marker = await store.query(
    'SELECT value FROM app_meta WHERE key = ?', ['clean_reset_version']);
  if (marker[0] && marker[0].value === seed.CLEAN_RESET_VERSION) return false;

  await store.exec('DELETE FROM messages');
  await store.exec('DELETE FROM reports');
  await store.exec('DELETE FROM tasks');
  await store.exec('DELETE FROM activity');
  await store.exec('DELETE FROM sessions');

  // Sisakan hanya 7 akun.
  const placeholders = seed.KEEP_USERNAMES.map(() => '?').join(', ');
  await store.exec(
    `UPDATE users SET manager_id = NULL WHERE manager_id IN
       (SELECT id FROM users WHERE username NOT IN (${placeholders}))`,
    seed.KEEP_USERNAMES);
  await store.exec(
    `DELETE FROM users WHERE username NOT IN (${placeholders})`, seed.KEEP_USERNAMES);

  // Password awal muse1-5 direset; semua dianggap belum aktif.
  for (let n = 1; n <= 5; n++) {
    await store.exec(
      'UPDATE users SET password_hash = ? WHERE username = ?',
      [hashPassword(seed.musePassword(n)), `muse${n}`]);
  }
  await store.exec('UPDATE users SET last_active_at = NULL');

  await store.exec(
    `INSERT INTO app_meta (key, value) VALUES ('clean_reset_version', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [seed.CLEAN_RESET_VERSION]);
  console.log(`Reset bersih ${seed.CLEAN_RESET_VERSION}: tugas/laporan/aktivitas/sesi dikosongkan, tersisa 7 akun.`);
  return true;
}

/**
 * Penyederhanaan password satu kali (keputusan CEO: password lama
 * susah). Jhon (muse1) menjadi jhon123, Muse 2-5 menjadi muse<n>123.
 * Hanya mengubah password_hash muse1-5; tugas, laporan, aktivitas,
 * sesi, dan akun CEO/Supervisor tidak disentuh (tidak ada wipe).
 * Dijaga marker berversi di app_meta: hanya jalan sekali, restart
 * berikutnya tidak mereset password yang sudah diganti CEO/karyawan.
 */
async function simplifyPasswordsOnce() {
  const marker = await store.query(
    'SELECT value FROM app_meta WHERE key = ?', ['simple_password_version']);
  if (marker[0] && marker[0].value === seed.SIMPLE_PASSWORD_VERSION) return false;
  for (let n = 1; n <= 5; n++) {
    await store.exec(
      'UPDATE users SET password_hash = ? WHERE username = ?',
      [hashPassword(seed.musePassword(n)), `muse${n}`]);
  }
  await store.exec(
    `INSERT INTO app_meta (key, value) VALUES ('simple_password_version', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [seed.SIMPLE_PASSWORD_VERSION]);
  console.log(`Password disederhanakan ${seed.SIMPLE_PASSWORD_VERSION}: Jhon jhon123, Muse 2-5 muse<n>123.`);
  return true;
}

/* ---------------- helper data ---------------- */

async function logActivity(userId, action, detail) {
  await store.exec('INSERT INTO activity (user_id, action, detail) VALUES (?, ?, ?)',
    [userId, action, detail || '']);
}

function publicUser(u) {
  let platforms = [];
  try { platforms = JSON.parse(u.platforms || '[]'); } catch { platforms = []; }
  const last = u.last_active_at ? new Date(u.last_active_at.replace(' ', 'T') + 'Z') : null;
  return {
    id: u.id, username: u.username, name: u.name, role: u.role, code: u.code,
    jabatan: u.jabatan, divisi: u.divisi, platforms,
    company_id: u.company_id, manager_id: u.manager_id,
    last_active_at: u.last_active_at,
    online: !!(last && Date.now() - last.getTime() < 5 * 60 * 1000),
  };
}

/** ID semua bawahan (rekursif) dari seorang pengguna. */
function descendantIds(users, rootId) {
  const children = new Map();
  for (const u of users) {
    if (u.manager_id) {
      if (!children.has(u.manager_id)) children.set(u.manager_id, []);
      children.get(u.manager_id).push(u.id);
    }
  }
  const out = new Set();
  const stack = [...(children.get(rootId) || [])];
  while (stack.length) {
    const id = stack.pop();
    if (out.has(id)) continue;
    out.add(id);
    stack.push(...(children.get(id) || []));
  }
  return out;
}

async function allUsers() {
  return store.query('SELECT * FROM users ORDER BY id');
}

/** Pengguna yang boleh dilihat/dipantau oleh `me`. */
function visibleUserIds(me, users) {
  if (me.role === 'ceo' || me.role === 'supervisor') {
    return new Set(users.map((u) => u.id));
  }
  const ids = descendantIds(users, me.id);
  ids.add(me.id);
  return ids;
}

/* ---------------- HTTP helper ---------------- */

function sendJson(res, status, obj, extraHeaders = {}) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) req.destroy();
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

async function currentUser(req) {
  const token = parseCookies(req).arta_session;
  if (!token) return null;
  const rows = await store.query(
    `SELECT u.*, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`, [tokenHash(token)]);
  const row = rows[0];
  if (!row) return null;
  if (Number(row.expires_at) < Date.now()) {
    await store.exec('DELETE FROM sessions WHERE token_hash = ?', [tokenHash(token)]);
    return null;
  }
  await store.exec("UPDATE users SET last_active_at = datetime('now') WHERE id = ?", [row.id]);
  return row;
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8',
};

function serveStatic(req, res, pathname) {
  let rel = pathname === '/' ? 'index.html'
    : pathname === '/app' ? 'workspace.html'
    : pathname.replace(/^\//, '');
  const filePath = path.join(PUBLIC_DIR, rel);
  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) ||
      !fs.statSync(filePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Tidak ditemukan');
    return;
  }
  const type = MIME[path.extname(filePath)] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  fs.createReadStream(filePath).pipe(res);
}

/* ---------------- API ---------------- */

async function handleApi(req, res, pathname) {
  if (pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, app: 'arta-company', db: store.kind });
  }

  if (pathname === '/api/login' && req.method === 'POST') {
    const { username, password } = await readJson(req);
    const rows = await store.query('SELECT * FROM users WHERE username = ?',
      [String(username || '').trim().toLowerCase()]);
    const user = rows[0];
    if (!user || !verifyPassword(String(password || ''), user.password_hash)) {
      return sendJson(res, 401, { error: 'Username atau password salah.' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    await store.exec('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
      [tokenHash(token), user.id, Date.now() + SESSION_DAYS * 24 * 3600 * 1000]);
    await store.exec("UPDATE users SET last_active_at = datetime('now') WHERE id = ?", [user.id]);
    await logActivity(user.id, 'login', `${user.name} login ke workspace.`);
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    return sendJson(res, 200, { user: publicUser(user) }, {
      'Set-Cookie': `arta_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 24 * 3600}${secure}`,
    });
  }

  const me = await currentUser(req);
  if (!me) return sendJson(res, 401, { error: 'Belum login.' });

  if (pathname === '/api/logout' && req.method === 'POST') {
    const token = parseCookies(req).arta_session;
    if (token) await store.exec('DELETE FROM sessions WHERE token_hash = ?', [tokenHash(token)]);
    await logActivity(me.id, 'logout', `${me.name} logout.`);
    return sendJson(res, 200, { ok: true }, {
      'Set-Cookie': 'arta_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
    });
  }

  if (pathname === '/api/me') return sendJson(res, 200, { user: publicUser(me) });

  if (pathname === '/api/dashboard' && req.method === 'GET') {
    const users = await allUsers();
    const visible = visibleUserIds(me, users);
    const companies = await store.query('SELECT * FROM companies ORDER BY id');
    const tasks = (await store.query('SELECT * FROM tasks ORDER BY id DESC'))
      .filter((t) => visible.has(t.assignee_id) || t.assigner_id === me.id);
    const reports = (await store.query('SELECT * FROM reports ORDER BY id DESC LIMIT 100'))
      .filter((r) => visible.has(r.user_id));
    const activity = (await store.query('SELECT * FROM activity ORDER BY id DESC LIMIT 100'))
      .filter((a) => visible.has(a.user_id));
    const visibleUsers = users.filter((u) => visible.has(u.id)).map(publicUser);

    const countBy = (list) => ({
      baru: list.filter((t) => t.status === 'baru').length,
      dikerjakan: list.filter((t) => t.status === 'dikerjakan').length,
      selesai: list.filter((t) => t.status === 'selesai').length,
      total: list.length,
    });
    const divisiOf = new Map(users.map((u) => [u.id, u.divisi]));
    const perDivisi = {};
    for (const t of tasks) {
      const d = divisiOf.get(t.assignee_id) || 'Lainnya';
      perDivisi[d] = perDivisi[d] || [];
      perDivisi[d].push(t);
    }
    return sendJson(res, 200, {
      me: publicUser(me),
      users: visibleUsers,
      companies,
      tasks,
      reports,
      activity,
      stats: {
        users_total: visibleUsers.length,
        online: visibleUsers.filter((u) => u.online).length,
        tasks: countBy(tasks),
        reports_total: reports.length,
        per_divisi: Object.entries(perDivisi).map(([divisi, list]) => ({ divisi, ...countBy(list) })),
        per_perusahaan: companies.map((c) => ({
          company_id: c.id, name: c.name,
          ...countBy(tasks.filter((t) => t.company_id === c.id)),
        })),
      },
    });
  }

  /* ---- Chat CEO/Supervisor <-> karyawan ----
     Satu thread per karyawan (employee_id). CEO & Supervisor bisa chat
     semua karyawan; karyawan hanya thread dirinya. Pesan CEO masuk ke
     thread karyawan; karyawan membalas di thread yang sama saat ia
     mengecek kantor (bukan real-time detik yang sama). */
  const isChatManager = me.role === 'ceo' || me.role === 'supervisor';
  const canAccessThread = (employeeId) =>
    isChatManager || Number(employeeId) === me.id;

  if (pathname === '/api/chats' && req.method === 'GET') {
    const users = await allUsers();
    const employees = users.filter((u) =>
      u.role !== 'ceo' && u.role !== 'supervisor' && canAccessThread(u.id));
    const chats = [];
    for (const emp of employees) {
      const last = await store.query(
        'SELECT * FROM messages WHERE employee_id = ? ORDER BY id DESC LIMIT 1', [emp.id]);
      const unread = await store.query(
        'SELECT COUNT(*) AS n FROM messages WHERE employee_id = ? AND sender_id <> ? AND read_at IS NULL',
        [emp.id, me.id]);
      chats.push({
        employee: publicUser(emp),
        last_message: last[0] || null,
        unread: unread[0].n,
      });
    }
    // Yang ada pesan terbaru di atas; sisanya urut nama karyawan.
    chats.sort((a, b) => {
      const ta = a.last_message ? a.last_message.id : 0;
      const tb = b.last_message ? b.last_message.id : 0;
      return tb - ta || a.employee.id - b.employee.id;
    });
    return sendJson(res, 200, { chats });
  }

  const chatMatch = pathname.match(/^\/api\/chats\/(\d+)\/messages$/);
  if (chatMatch && (req.method === 'GET' || req.method === 'POST')) {
    const employeeId = Number(chatMatch[1]);
    const users = await allUsers();
    const employee = users.find((u) => u.id === employeeId);
    if (!employee || employee.role === 'ceo' || employee.role === 'supervisor') {
      return sendJson(res, 404, { error: 'Karyawan tidak ditemukan.' });
    }
    if (!canAccessThread(employeeId)) {
      return sendJson(res, 403, { error: 'Itu bukan ruang chatmu.' });
    }
    if (req.method === 'GET') {
      // Membuka thread = membaca: tandai pesan lawan bicara sudah dibaca.
      await store.exec(
        "UPDATE messages SET read_at = datetime('now') WHERE employee_id = ? AND sender_id <> ? AND read_at IS NULL",
        [employeeId, me.id]);
      const rows = await store.query(
        'SELECT * FROM messages WHERE employee_id = ? ORDER BY id DESC LIMIT 200', [employeeId]);
      return sendJson(res, 200, {
        employee: publicUser(employee),
        messages: rows.reverse(),
      });
    }
    const { body } = await readJson(req);
    const text = String(body || '').trim();
    if (!text) return sendJson(res, 400, { error: 'Pesan kosong.' });
    if (text.length > 4000) return sendJson(res, 400, { error: 'Pesan terlalu panjang.' });
    const r = await store.exec(
      'INSERT INTO messages (employee_id, sender_id, body) VALUES (?, ?, ?)',
      [employeeId, me.id, text]);
    await logActivity(me.id, 'chat',
      me.id === employeeId
        ? `${me.name} membalas chat CEO/Supervisor.`
        : `${me.name} mengirim pesan chat ke ${employee.name}.`);
    const rows = await store.query('SELECT * FROM messages WHERE id = ?', [r.lastInsertRowid]);
    return sendJson(res, 201, { message: rows[0] });
  }

  if (pathname === '/api/tasks' && req.method === 'POST') {
    if (!MANAGER_ROLES.includes(me.role)) {
      return sendJson(res, 403, { error: 'Hanya CEO/Supervisor/GL/Leader yang bisa memberi tugas.' });
    }
    const { title, description, assignee_id, company_id } = await readJson(req);
    if (!String(title || '').trim() || !assignee_id) {
      return sendJson(res, 400, { error: 'Judul tugas dan penanggung jawab wajib diisi.' });
    }
    const users = await allUsers();
    const assignee = users.find((u) => u.id === Number(assignee_id));
    if (!assignee) return sendJson(res, 404, { error: 'Karyawan tidak ditemukan.' });
    if (!visibleUserIds(me, users).has(assignee.id) || assignee.id === me.id) {
      return sendJson(res, 403, { error: 'Karyawan itu bukan bawahanmu.' });
    }
    const r = await store.exec(
      'INSERT INTO tasks (title, description, assignee_id, assigner_id, company_id) VALUES (?, ?, ?, ?, ?)',
      [String(title).trim(), String(description || '').trim(), assignee.id, me.id,
       company_id ? Number(company_id) : null]);
    await logActivity(me.id, 'tugas_baru', `${me.name} memberi tugas "${String(title).trim()}" ke ${assignee.name}.`);
    const rows = await store.query('SELECT * FROM tasks WHERE id = ?', [r.lastInsertRowid]);
    return sendJson(res, 201, { task: rows[0] });
  }

  const statusMatch = pathname.match(/^\/api\/tasks\/(\d+)\/status$/);
  if (statusMatch && req.method === 'PATCH') {
    const { status } = await readJson(req);
    if (!TASK_STATUSES.includes(status)) {
      return sendJson(res, 400, { error: 'Status tidak dikenal.' });
    }
    const rows = await store.query('SELECT * FROM tasks WHERE id = ?', [Number(statusMatch[1])]);
    const task = rows[0];
    if (!task) return sendJson(res, 404, { error: 'Tugas tidak ditemukan.' });
    const users = await allUsers();
    const allowed = task.assignee_id === me.id || task.assigner_id === me.id ||
      visibleUserIds(me, users).has(task.assignee_id);
    if (!allowed) return sendJson(res, 403, { error: 'Bukan tugasmu.' });
    await store.exec("UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?",
      [status, task.id]);
    await logActivity(me.id, 'status_tugas', `${me.name} mengubah tugas "${task.title}" menjadi ${status}.`);
    const updated = await store.query('SELECT * FROM tasks WHERE id = ?', [task.id]);
    return sendJson(res, 200, { task: updated[0] });
  }

  if (pathname === '/api/reports' && req.method === 'POST') {
    const { title, body, task_id } = await readJson(req);
    if (!String(title || '').trim()) {
      return sendJson(res, 400, { error: 'Judul laporan wajib diisi.' });
    }
    const r = await store.exec(
      'INSERT INTO reports (user_id, task_id, title, body) VALUES (?, ?, ?, ?)',
      [me.id, task_id ? Number(task_id) : null, String(title).trim(), String(body || '').trim()]);
    await logActivity(me.id, 'laporan', `${me.name} menulis laporan "${String(title).trim()}".`);
    const rows = await store.query('SELECT * FROM reports WHERE id = ?', [r.lastInsertRowid]);
    return sendJson(res, 201, { report: rows[0] });
  }

  const resetMatch = pathname.match(/^\/api\/users\/(\d+)\/reset-password$/);
  if (resetMatch && req.method === 'POST') {
    if (me.role !== 'ceo') {
      return sendJson(res, 403, { error: 'Hanya CEO yang bisa mereset password karyawan.' });
    }
    const { password } = await readJson(req);
    if (!password || String(password).length < 7) {
      return sendJson(res, 400, { error: 'Password baru minimal 7 karakter.' });
    }
    const rows = await store.query('SELECT * FROM users WHERE id = ?', [Number(resetMatch[1])]);
    if (!rows[0]) return sendJson(res, 404, { error: 'Karyawan tidak ditemukan.' });
    await store.exec('UPDATE users SET password_hash = ? WHERE id = ?',
      [hashPassword(String(password)), rows[0].id]);
    await store.exec('DELETE FROM sessions WHERE user_id = ?', [rows[0].id]);
    await logActivity(me.id, 'reset_password', `CEO mereset password ${rows[0].name}.`);
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/change-password' && req.method === 'POST') {
    const { current_password, new_password } = await readJson(req);
    if (!verifyPassword(String(current_password || ''), me.password_hash)) {
      return sendJson(res, 401, { error: 'Password sekarang salah.' });
    }
    if (!new_password || String(new_password).length < 7) {
      return sendJson(res, 400, { error: 'Password baru minimal 7 karakter.' });
    }
    await store.exec('UPDATE users SET password_hash = ? WHERE id = ?',
      [hashPassword(String(new_password)), me.id]);
    await logActivity(me.id, 'ganti_password', `${me.name} mengganti passwordnya.`);
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'Endpoint tidak ditemukan.' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url.pathname);
    return serveStatic(req, res, url.pathname);
  } catch (err) {
    console.error(err);
    return sendJson(res, 500, { error: 'Server error.' });
  }
});

async function main() {
  await store.init();
  await migrateMuseNumbering();
  await removeExtraEmployees();
  await seedIfEmpty();
  await cleanResetOnce();
  await simplifyPasswordsOnce();
  server.listen(PORT, () => {
    console.log(`ARTA COMPANY workspace jalan di http://localhost:${PORT} (db: ${store.kind})`);
  });
}

if (require.main === module) main();

module.exports = { server, store, seedIfEmpty, migrateMuseNumbering, removeExtraEmployees, cleanResetOnce, simplifyPasswordsOnce };
