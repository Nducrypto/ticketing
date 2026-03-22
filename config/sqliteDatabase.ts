import * as SQLite from "expo-sqlite";

let dbInstance: SQLite.SQLiteDatabase | null = null;

export const initDatabase = async () => {
  if (dbInstance) return dbInstance;

  const db = await SQLite.openDatabaseAsync("ticketing.db");

  // Your existing outbox table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS outbox (
      id TEXT PRIMARY KEY,
      ticket_id TEXT NOT NULL,
      checked_in_by TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      synced_at INTEGER
    );

    -- NEW: Guest list table for pre-downloaded attendees
    CREATE TABLE IF NOT EXISTS guest_list (
      ticket_id TEXT PRIMARY KEY,
      ticket_data TEXT NOT NULL,
      event_id TEXT NOT NULL,
      downloaded_at INTEGER NOT NULL,
      synced_at INTEGER,
      is_checked_in BOOLEAN DEFAULT 0,
      checked_in_at INTEGER,
      checked_in_by TEXT
    );

    -- Indexes for fast lookup
    CREATE INDEX IF NOT EXISTS idx_guest_list_event ON guest_list(event_id);
    CREATE INDEX IF NOT EXISTS idx_guest_list_ticket ON guest_list(ticket_id);
    CREATE INDEX IF NOT EXISTS idx_guest_list_checked ON guest_list(is_checked_in);
    CREATE INDEX IF NOT EXISTS idx_outbox_synced ON outbox(synced_at);
    CREATE INDEX IF NOT EXISTS idx_outbox_created ON outbox(created_at);
  `);

  dbInstance = db;
  return db;
};

export const getDatabase = async () => {
  if (!dbInstance) {
    return await initDatabase();
  }
  return dbInstance;
};
