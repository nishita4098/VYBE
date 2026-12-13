import Database from 'better-sqlite3';

export type Db = Database.Database;

/** Opens the SQLite database and creates the schema. Constraints back up the service rules. */
export function openDb(file: string): Db {
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS events(
      id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      venue TEXT NOT NULL, category TEXT NOT NULL, startsAt TEXT NOT NULL,
      price REAL NOT NULL CHECK(price >= 0), seats INTEGER NOT NULL CHECK(seats >= 0),
      deleted INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS bookings(
      id INTEGER PRIMARY KEY, userId INTEGER NOT NULL REFERENCES users,
      eventId INTEGER NOT NULL REFERENCES events, tickets INTEGER NOT NULL,
      total REAL NOT NULL, bookedAt TEXT NOT NULL, status TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS saved(
      userId INTEGER NOT NULL REFERENCES users, eventId INTEGER NOT NULL REFERENCES events,
      PRIMARY KEY(userId, eventId));
    CREATE TABLE IF NOT EXISTS preferences(userId INTEGER PRIMARY KEY REFERENCES users, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS images(eventId INTEGER PRIMARY KEY REFERENCES events, type TEXT NOT NULL, data BLOB NOT NULL);
  `);
  // Additive upgrade: older databases gain the new columns and keep their rows.
  const existing = (db.prepare('PRAGMA table_info(events)').all() as { name: string }[]).map((c) => c.name);
  for (const column of ['description', 'city', 'image'])
    if (!existing.includes(column)) db.exec(`ALTER TABLE events ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
  return db;
}
