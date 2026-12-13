import type { Db } from './db';
import { CATEGORIES } from './categories';
import { ensure, parseEvent, wholeNumber } from './validation';

export const COLUMNS = `id, code, name, venue, category, startsAt, price, seats, description, city, image,
  (SELECT coalesce(sum(tickets), 0) FROM bookings WHERE eventId = events.id AND status = 'confirmed') AS sold`;

/** Event catalogue. Deletion is soft so booking history stays intact. */
export function eventService(db: Db, clock: () => Date) {
  const get = (id: number) => {
    const event = db.prepare(`SELECT ${COLUMNS} FROM events WHERE id = ? AND deleted = 0`).get(id) as any;
    ensure(event, 'Event not found', 404);
    return event;
  };
  const ensureCodeFree = (code: string, id = 0) =>
    ensure(!db.prepare('SELECT 1 FROM events WHERE code = ? AND id != ?').get(code, id), `Event code ${code} already exists`, 409);

  /** New values must be in the future and listed; a legacy category may stay unchanged. */
  const ensureAllowed = (e: { startsAt: string; category: string }, previous?: string) => {
    ensure(new Date(e.startsAt) > clock(), 'Event date and time must be in the future');
    ensure(e.category === previous || CATEGORIES.includes(e.category), 'Choose a category from the list');
  };

  return {
    get,
    /** Upcoming events matching every supplied filter. */
    search(q: Record<string, unknown>) {
      const where = ['deleted = 0', 'startsAt > ?'];
      const args: unknown[] = [clock().toISOString()];
      const filter = (value: unknown, sql: string, map: (v: string) => unknown = (v) => v) => {
        if (typeof value === 'string' && value) { where.push(sql); args.push(map(value)); }
      };
      filter(q.name, 'instr(lower(name), lower(?))');
      filter(q.venue, 'instr(lower(venue), lower(?))');
      filter(q.category, 'category = lower(?)');
      filter(q.from, 'substr(startsAt,1,10) >= ?');
      filter(q.to, 'substr(startsAt,1,10) <= ?');
      filter(q.minPrice, 'price >= ?', Number);
      filter(q.maxPrice, 'price <= ?', Number);
      return db.prepare(`SELECT ${COLUMNS} FROM events WHERE ${where.join(' AND ')} ORDER BY startsAt`).all(...args);
    },
    create(body: unknown) {
      const e = parseEvent(body);
      ensureAllowed(e);
      ensureCodeFree(e.code);
      const { lastInsertRowid } = db.prepare(
        'INSERT INTO events(code,name,venue,category,startsAt,price,seats,description,city) VALUES(@code,@name,@venue,@category,@startsAt,@price,@seats,@description,@city)').run(e);
      return get(Number(lastInsertRowid));
    },
    update(id: number, changes: object) {
      const e = parseEvent({ ...get(id), ...changes });
      ensureAllowed(e, get(id).category);
      ensureCodeFree(e.code, id);
      db.prepare('UPDATE events SET code=@code,name=@name,venue=@venue,category=@category,startsAt=@startsAt,price=@price,seats=@seats,description=@description,city=@city WHERE id=@id')
        .run({ ...e, id });
      return get(id);
    },
    addSeats(id: number, seats: unknown) {
      get(id);
      db.prepare('UPDATE events SET seats = seats + ? WHERE id = ?').run(wholeNumber(seats, 'seats'), id);
      return get(id);
    },
    remove(id: number) {
      get(id);
      db.prepare('UPDATE events SET deleted = 1 WHERE id = ?').run(id);
    },
  };
}
export type EventService = ReturnType<typeof eventService>;
