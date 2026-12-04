const Database = require("better-sqlite3");
const path = require("path");
const argon2 = require("argon2");
const MAX_PASTE_BYTES = 1 * 1024 * 1024;//1mb
const DEFAULT_VISIBILITY = "unlisted";
const DB_PATH = path.join(__dirname, "paste-locker.db");//will be created on initialization TODO: add setup section to readme

function initDatabase() {
  const db = new Database(DB_PATH);
  db.exec("CREATE TABLE IF NOT EXISTS users (" +
    "id INTEGER PRIMARY KEY AUTOINCREMENT," +
    "username TEXT NOT NULL UNIQUE," +
    "password TEXT NOT NULL," +
    "created_at TEXT NOT NULL DEFAULT (datetime('now'))" +
    ");" +
    "CREATE TABLE IF NOT EXISTS pastes (" +
    "id TEXT NOT NULL PRIMARY KEY," +
    "content TEXT NOT NULL," +
    "owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE," +
    "visibility TEXT NOT NULL DEFAULT '" + DEFAULT_VISIBILITY + "'," +
    "created_at TEXT NOT NULL DEFAULT (datetime('now'))" +
    ");" +
    "CREATE INDEX IF NOT EXISTS idx_pastes_owner ON pastes(owner_id);" +
    // GI-03: security events. WHEN = created_at, WHO = username, WHAT = event/detail.
    "CREATE TABLE IF NOT EXISTS audit_log (" +
      "id INTEGER PRIMARY KEY AUTOINCREMENT," +
      "created_at TEXT NOT NULL DEFAULT (datetime('now'))," + // UTC, like the slide says
      "event TEXT NOT NULL," +
      "outcome TEXT NOT NULL," +
      "username TEXT," +
      "detail TEXT" +
    ");"
  ); 
  return db;
}

function createPaste(db, { content, owner_id, visibility = DEFAULT_VISIBILITY }) {
  const bytes = Buffer.byteLength(content, "utf8");
  if (bytes > MAX_PASTE_BYTES) {
    throw new Error("Paste is " + Math.ceil(bytes / 1024) + " KiloByte. Maximum is 1 MegaByteB.");
  }

  const id = shortId();

  return db.prepare("INSERT INTO pastes (id, content, owner_id, visibility) VALUES (?, ?, ?, ?)")
    .run(id, content, owner_id, visibility);
}

function getPaste(db, pasteId) {
  const row = db.prepare("SELECT * FROM pastes WHERE id = ?").get(pasteId);
  if (!row) return null;
  return row;
}

function listPastes(db, userId) {
  if (userId) {
    return db.prepare(
      "SELECT * FROM pastes " +
      "WHERE visibility = 'public' OR owner_id = ? " +
      "ORDER BY created_at DESC LIMIT 100"
    ).all(userId);
  }

  return db.prepare(
    "SELECT * FROM pastes " +
    "WHERE visibility = 'public' " + //
    "ORDER BY created_at DESC LIMIT 100"
  ).all();
}

function deletePaste(db, pasteId) {
  return db.prepare("DELETE FROM pastes WHERE id = ?").run(pasteId);
}

async function createUser(db, { username, password }) {
  // GI-02 data exposure fix: hash the password before storing it; never hold onto plaintext passwords.
  const hashedPassword = await argon2.hash(password);
  const stmt = db.prepare("INSERT INTO users (username, password) VALUES (?, ?)");
  return stmt.run(username, hashedPassword);
}

function getUser(db, username) {
  // GI-02:keep username fixed so it cannot change the SQL query, using ? to prevent SQL injection
  return db.prepare("SELECT * FROM users WHERE username = ?").get(username);
}

function shortId(length = 6) {
  // Used for the pastes URL.
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  for (let i = 0; i < length; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

function logEvent(db, event, outcome, username = null, detail = null) {
  // GI-03: log the event, never the secret (no passwords, session IDs or toks)
  const line = `${event} ${outcome} user=${username || "-"} ${detail || ""}`;
  if (outcome === "success") {
    console.log(line);        
  } else {
    console.warn(line);     
  }
  db.prepare("INSERT INTO audit_log (event, outcome, username, detail) VALUES (?, ?, ?, ?)")
    .run(event, outcome, username, detail);
}

function recentFailures(db, username, minutes = 10) {
  const row = db.prepare(
    "SELECT COUNT(*) AS n FROM audit_log " +
    "WHERE event = 'LOGIN_FAILURE' AND username = ? " +
    "AND created_at >= datetime('now', ?)"
  ).get(username, "-" + minutes + " minutes");
  return row.n;
}

module.exports = {
  initDatabase,
  createPaste,
  getPaste,
  listPastes,
  deletePaste,
  createUser,
  getUser,
  shortId,
  logEvent,
  recentFailures,
};