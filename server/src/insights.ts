import express, { type Router } from 'express';
import { requireAdmin } from './auth';
import type { Db } from './db';
import type { EventService } from './events';
import { recommend, type Preferences } from './recommend';
import { ensure } from './validation';

const EMPTY: Preferences = { categories: [], interests: '', budget: null, location: '' };
const SIGNATURES: Record<string, string> = { 'image/png': '89504e47', 'image/jpeg': 'ffd8ff', 'image/webp': '52494646' };

/** Preferences, discovery, analytics and poster uploads. */
export function insightRoutes(api: Router, db: Db, events: EventService, clock: () => Date) {
  const load = (userId: number): Preferences => {
    const row = db.prepare('SELECT data FROM preferences WHERE userId = ?').get(userId) as { data: string } | undefined;
    return row ? JSON.parse(row.data) : EMPTY;
  };
  api.get('/preferences', (_req, res) => { res.json(load(res.locals.user.id)); });
  api.put('/preferences', (req, res) => {
    const { categories = [], interests = '', budget = null, location = '' } = req.body;
    ensure(Array.isArray(categories) && categories.every((c) => typeof c === 'string'), 'Choose categories from the list');
    ensure(budget === null || (Number.isFinite(budget) && budget >= 0), 'Budget must be zero or more');
    const prefs = { categories, interests: String(interests).slice(0, 200), budget, location: String(location).slice(0, 80) };
    db.prepare('INSERT OR REPLACE INTO preferences VALUES(?, ?)').run(res.locals.user.id, JSON.stringify(prefs));
    res.json(prefs);
  });
  api.get('/discover', (_req, res) => {
    const upcoming = events.search({}) as any[];
    const booked = db.prepare("SELECT DISTINCT category FROM events e JOIN bookings b ON b.eventId = e.id WHERE b.userId = ? AND b.status = 'confirmed'")
      .pluck().all(res.locals.user.id) as string[];
    const weekAgo = new Date(clock().getTime() - 7 * 86_400_000).toISOString();
    const recent = db.prepare("SELECT eventId FROM bookings WHERE status = 'confirmed' AND bookedAt >= ? GROUP BY eventId ORDER BY sum(tickets) DESC")
      .pluck().all(weekAgo) as number[];
    res.json({
      recommended: recommend(upcoming, load(res.locals.user.id), booked),
      trending: recent.flatMap((id) => upcoming.filter((e) => e.id === id)).slice(0, 4),
      popular: upcoming.filter((e) => e.sold > 0).sort((a, b) => b.sold - a.sold).slice(0, 4),
    });
  });
  api.get('/admin/analytics', requireAdmin, (_req, res) => {
    const totals = db.prepare(`SELECT
      (SELECT count(*) FROM events WHERE deleted = 0) AS events,
      (SELECT coalesce(sum(tickets), 0) FROM bookings WHERE status = 'confirmed') AS ticketsSold,
      (SELECT coalesce(sum(seats), 0) FROM events WHERE deleted = 0 AND startsAt > ?) AS remainingSeats,
      count(*) AS bookings, coalesce(sum(status = 'confirmed'), 0) AS confirmed, coalesce(sum(status = 'cancelled'), 0) AS cancelled
      FROM bookings`).get(clock().toISOString());
    const byEvent = db.prepare(`SELECT e.name, sum(b.tickets) AS tickets FROM bookings b JOIN events e ON e.id = b.eventId
      WHERE b.status = 'confirmed' GROUP BY e.id ORDER BY tickets DESC`).all();
    const trend = db.prepare(`SELECT substr(bookedAt, 1, 10) AS day, count(*) AS bookings FROM bookings GROUP BY day ORDER BY day DESC LIMIT 14`).all().reverse();
    res.json({ totals, byEvent, trend });
  });
  api.put('/events/:id/image', requireAdmin, express.raw({ type: Object.keys(SIGNATURES), limit: '2mb' }), (req, res) => {
    const { id } = events.get(Number(req.params.id));
    const type = req.get('content-type') ?? '';
    ensure(Buffer.isBuffer(req.body) && SIGNATURES[type] && req.body.toString('hex', 0, 4).startsWith(SIGNATURES[type]), 'Upload a PNG, JPEG or WebP image');
    db.prepare('INSERT OR REPLACE INTO images VALUES(?, ?, ?)').run(id, type, req.body);
    db.prepare('UPDATE events SET image = ? WHERE id = ?').run(`/api/images/${id}?v=${clock().getTime()}`, id);
    res.json(events.get(id));
  });
}
