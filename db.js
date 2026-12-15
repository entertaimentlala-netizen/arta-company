'use strict';
/**
 * Lapisan data ARTA COMPANY — pola sama dengan NALA PROJECT, tanpa dependency.
 *   1. TURSO_DATABASE_URL (+ TURSO_AUTH_TOKEN) -> Turso/libSQL via HTTP
 *      (database di luar server, aman untuk Render free yang ephemeral).
 *   2. Default: SQLite lokal (DATABASE_PATH atau ./data/arta.db)
 *      untuk pengembangan & smoke test.
 */
const fs = require('node:fs');
const path = require('node:path');

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS companies (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL,
     platform TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT ''
   )`,
  `CREATE TABLE IF NOT EXISTS users (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     username TEXT NOT NULL UNIQUE,
     name TEXT NOT NULL,
     role TEXT NOT NULL,
     code TEXT NOT NULL DEFAULT '',
     jabatan TEXT NOT NULL DEFAULT '',
     divisi TEXT NOT NULL DEFAULT '',
     platforms TEXT NOT NULL DEFAULT '[]',
     company_id INTEGER REFERENCES companies(id),
     manager_id INTEGER REFERENCES users(id),
     password_hash TEXT NOT NULL,
     last_active_at TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token_hash TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS tasks (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     title TEXT NOT NULL,
     description TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'baru',
     assignee_id INTEGER NOT NULL REFERENCES users(id),
     assigner_id INTEGER NOT NULL REFERENCES users(id),
     company_id INTEGER REFERENCES companies(id),
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     updated_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`,
  `CREATE TABLE IF NOT EXISTS reports (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL REFERENCES users(id),
     task_id INTEGER REFERENCES tasks(id),
     title TEXT NOT NULL,
     body TEXT NOT NULL DEFAULT '',
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`,
  `CREATE TABLE IF NOT EXISTS app_meta (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL DEFAULT ''
   )`,
  `CREATE TABLE IF NOT EXISTS messages (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     employee_id INTEGER NOT NULL REFERENCES users(id),
     sender_id INTEGER NOT NULL REFERENCES users(id),
     body TEXT NOT NULL,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     read_at TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS idx_messages_employee ON messages(employee_id, id)`,
  `CREATE TABLE IF NOT EXISTS activity (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL REFERENCES users(id),
     action TEXT NOT NULL,
     detail TEXT NOT NULL DEFAULT '',
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`,
];

class BaseStore {
  async init() {
    for (const stmt of SCHEMA) await this.exec(stmt, []);
  }
}

class SqliteStore extends BaseStore {
  constructor(dbPath) {
    super();
    this.kind = 'sqlite';
    const { DatabaseSync } = require('node:sqlite');
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  }
  async exec(sql, args = []) {
    const r = this.db.prepare(sql).run(...args);
    return { lastInsertRowid: Number(r.lastInsertRowid), changes: Number(r.changes) };
  }
  async query(sql, args = []) {
    return this.db.prepare(sql).all(...args);
  }
}

function toLibsqlValue(v) {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'number') {
    return Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v };
  }
  return { type: 'text', value: String(v) };
}
function fromLibsqlValue(v) {
  if (!v || v.type === 'null') return null;
  if (v.type === 'integer') return Number(v.value);
  return v.value;
}

class TursoStore extends BaseStore {
  constructor(url, authToken) {
    super();
    this.kind = 'turso';
    this.baseUrl = url.replace(/^libsql:\/\//, 'https://').replace(/\/$/, '');
    this.authToken = authToken || '';
  }
  async pipeline(sql, args) {
    const res = await fetch(`${this.baseUrl}/v2/pipeline`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.authToken ? { Authorization: `Bearer ${this.authToken}` } : {}),
      },
      body: JSON.stringify({
        requests: [
          { type: 'execute', stmt: { sql, args: args.map(toLibsqlValue) } },
          { type: 'close' },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Turso HTTP ${res.status}: ${await res.text()}`);
    const data = await res.json();
    const first = data.results && data.results[0];
    if (!first || first.type === 'error') {
      throw new Error(`Turso error: ${JSON.stringify(first && first.error)}`);
    }
    return first.response.result;
  }
  async exec(sql, args = []) {
    const result = await this.pipeline(sql, args);
    return {
      lastInsertRowid: result.last_insert_rowid == null ? null : Number(result.last_insert_rowid),
      changes: result.affected_row_count || 0,
    };
  }
  async query(sql, args = []) {
    const result = await this.pipeline(sql, args);
    const cols = result.cols.map((c) => c.name);
    return result.rows.map((row) => {
      const obj = {};
      row.forEach((cell, i) => { obj[cols[i]] = fromLibsqlValue(cell); });
      return obj;
    });
  }
}

function createStore(env = process.env) {
  if (env.TURSO_DATABASE_URL) return new TursoStore(env.TURSO_DATABASE_URL, env.TURSO_AUTH_TOKEN);
  const dbPath = env.DATABASE_PATH || path.join(__dirname, 'data', 'arta.db');
  return new SqliteStore(dbPath);
}

module.exports = { createStore };
