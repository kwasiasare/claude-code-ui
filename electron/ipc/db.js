/**
 * Database singleton for the in-process Electron architecture.
 *
 * Opens a better-sqlite3 connection at <userData>/database.sqlite and applies
 * the schema. On first run, transparently migrates a legacy DB from the old
 * spawned-backend layout (backend/database.sqlite) so users don't lose data.
 */
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { app } = require('electron');

const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS aws_credentials (
  id                    TEXT PRIMARY KEY,
  user_id               TEXT NOT NULL,
  use_sso               INTEGER DEFAULT 0,
  sso_profile           TEXT,
  aws_access_key_id     TEXT,
  aws_secret_access_key TEXT,
  aws_region            TEXT DEFAULT 'us-east-1',
  created_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS projects (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL,
  name         TEXT NOT NULL,
  folder_path  TEXT NOT NULL,
  description  TEXT,
  created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS conversations (
  id          TEXT PRIMARY KEY,
  project_id  TEXT NOT NULL,
  user_id     TEXT NOT NULL,
  title       TEXT,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS messages (
  id              TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  role            TEXT NOT NULL,
  content         TEXT NOT NULL,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);
`;

let dbInstance = null;

function applyMigrations(db) {
  // conversations.claude_session_id — populated when Claude Code emits its session id
  // on the first turn so subsequent turns can use --resume.
  const cols = db.prepare("PRAGMA table_info(conversations)").all();
  if (!cols.some((c) => c.name === 'claude_session_id')) {
    db.exec("ALTER TABLE conversations ADD COLUMN claude_session_id TEXT");
    console.log('[db] migration: added conversations.claude_session_id');
  }
}


function legacyDbCandidates() {
  // Old spawned-backend layouts where the .sqlite file might live.
  // We try them in order on first run; first hit wins.
  return [
    path.join(__dirname, '..', '..', 'backend', 'database.sqlite'),                 // dev tree
    path.join(process.resourcesPath || '', 'backend', 'database.sqlite'),           // packaged extraResources
    path.join(app.getPath('userData'), '..', 'claude-code-ui-desktop', 'database.sqlite') // legacy electron-store name
  ].filter(Boolean);
}

function open() {
  if (dbInstance) return dbInstance;

  const userDataDir = app.getPath('userData');
  fs.mkdirSync(userDataDir, { recursive: true });
  const dbPath = path.join(userDataDir, 'database.sqlite');

  // First-run migration: copy legacy DB if we don't already have one here.
  if (!fs.existsSync(dbPath)) {
    for (const candidate of legacyDbCandidates()) {
      try {
        if (fs.existsSync(candidate)) {
          fs.copyFileSync(candidate, dbPath);
          console.log(`[db] migrated legacy database from ${candidate}`);
          break;
        }
      } catch (err) {
        // Non-fatal — keep trying other candidates, fall through to fresh DB.
        console.warn(`[db] legacy migration check failed for ${candidate}: ${err.message}`);
      }
    }
  }

  dbInstance = new Database(dbPath);
  dbInstance.exec(SCHEMA_SQL);

  // Additive migrations for columns added after the original schema.
  applyMigrations(dbInstance);

  const tableCount = dbInstance.prepare(
    "SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
  ).get().n;
  console.log(`[db] opened ${dbPath} (${tableCount} tables)`);

  return dbInstance;
}

function close() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = { open, close };
