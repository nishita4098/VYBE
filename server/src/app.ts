import express, { type ErrorRequestHandler } from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { authRouter, requireAdmin, requireUser } from './auth';
import { bookingService } from './bookings';
import type { Db } from './db';
import { COLUMNS, eventService } from './events';
import { insightRoutes } from './insights';
import { HttpError } from './validation';

export interface Config { secret: string; adminEmails: string[]; clock?: () => Date }

export function createApp(db: Db, { secret, adminEmails, clock = () => new Date() }: Config) {
  const app = express();
  const events = eventService(db, clock);
  const bookings = bookingService(db, events, clock);
  app.use(express.json());
  app.use((req, _res, next) => { req.body ??= {}; next(); });
  app.use('/api/auth', authRouter(db, secret, adminEmails));

  // Posters are public because <img> and CSS requests cannot send a token.
  app.get('/api/images/:id', (req, res, next) => {
    const image = db.prepare('SELECT type, data FROM images WHERE eventId = ?').get(Number(req.params.id)) as any;
    if (!image) return next();
    res.set('X-Content-Type-Options', 'nosniff').type(image.type).send(image.data);
  });

  const api = express.Router();
  api.use(requireUser(secret));
  api.get(['/events', '/events/search'], (req, res) => { res.json(events.search(req.query)); });
  api.post('/events', requireAdmin, (req, res) => { res.status(201).json(events.create(req.body)); });
  api.put('/events/:id', requireAdmin, (req, res) => { res.json(events.update(Number(req.params.id), req.body)); });
  api.delete('/events/:id', requireAdmin, (req, res) => { events.remove(Number(req.params.id)); res.sendStatus(204); });
  api.post('/events/:id/add-seats', requireAdmin, (req, res) => { res.json(events.addSeats(Number(req.params.id), req.body.seats)); });
  api.post('/events/:id/book', (req, res) => {
    res.status(201).json(bookings.book(res.locals.user.id, Number(req.params.id), req.body.tickets));
  });
  api.get('/bookings/me', (_req, res) => { res.json(bookings.listFor(res.locals.user.id)); });
  api.post('/bookings/:id/cancel', (req, res) => { res.json(bookings.cancel(res.locals.user.id, Number(req.params.id))); });
  api.get('/saved', (_req, res) => {
    res.json(db.prepare(`SELECT ${COLUMNS} FROM events WHERE deleted = 0 AND id IN
      (SELECT eventId FROM saved WHERE userId = ?) ORDER BY startsAt`).all(res.locals.user.id));
  });
  api.put('/saved/:id', (req, res) => {
    const { id } = events.get(Number(req.params.id));
    db.prepare('INSERT OR IGNORE INTO saved VALUES(?, ?)').run(res.locals.user.id, id);
    res.sendStatus(204);
  });
  api.delete('/saved/:id', (req, res) => {
    db.prepare('DELETE FROM saved WHERE userId = ? AND eventId = ?').run(res.locals.user.id, Number(req.params.id));
    res.sendStatus(204);
  });
  insightRoutes(api, db, events, clock);
  app.use('/api', api);

  const web = resolve(import.meta.dirname, '../../client/dist');
  if (existsSync(web)) app.use(express.static(web));

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    const status = err instanceof HttpError ? err.status : err.status ?? 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
  };
  app.use(onError);
  return app;
}
