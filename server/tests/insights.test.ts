import { afterAll, beforeAll, expect, it } from 'vitest';
import request from 'supertest';
import Database from 'better-sqlite3';
import { rmSync } from 'node:fs';
import { createApp } from '../src/app';
import { openDb } from '../src/db';

// Start from the old schema to prove the upgrade keeps existing rows.
rmSync('insights.db', { force: true });
const old = new Database('insights.db');
old.exec(`CREATE TABLE events(id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, venue TEXT NOT NULL,
  category TEXT NOT NULL, startsAt TEXT NOT NULL, price REAL NOT NULL, seats INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0);
  INSERT INTO events(code,name,venue,category,startsAt,price,seats) VALUES('OLD','Old Gig','Indore Hall','concert','2099-01-01T00:00:00.000Z',900,50)`);
old.close();
const db = openDb('insights.db');
const app = createApp(db, { secret: 's', adminEmails: ['a@v.test'] });
type Auth = { Authorization: string };
let admin: Auth, user: Auth;
const signup = async (email: string) => ({ Authorization: `Bearer ${(await request(app).post('/api/auth/register').send({ email, password: 'password123' })).body.token}` });
const get = async (url: string, who = user) => (await request(app).get(url).set(who)).body;
beforeAll(async () => {
  admin = await signup('a@v.test'); user = await signup('u@v.test');
  await request(app).post('/api/events').set(admin).send({ code: 'T', name: 'Code Camp', venue: 'Lab', city: 'Pune', description: 'Hands-on AI', category: 'technology', startsAt: '2099-02-01', price: 200, seats: 10 });
});
afterAll(() => { db.close(); rmSync('insights.db', { force: true }); });

it('keeps old events and adds descriptions', async () => {
  const events = await get('/api/events');
  expect(events.map((e: any) => [e.code, e.description])).toEqual([['OLD', ''], ['T', 'Hands-on AI']]);
});
it('gives new users fallbacks, then personalises from saved preferences', async () => {
  expect((await get('/api/discover')).recommended[0].reason).toMatch(/coming up/i);
  const prefs = { categories: ['technology'], interests: 'ai', budget: 500, location: 'pune' };
  await request(app).put('/api/preferences').set(user).send(prefs);
  expect(await get('/api/preferences')).toEqual(prefs);
  const [top] = (await get('/api/discover')).recommended;
  expect(top.event.code).toBe('T');
  expect(top.reason).toBe('Recommended because you enjoy technology events, it mentions ai, it fits your budget and it is in pune.');
});
it('counts only confirmed tickets, for admins only', async () => {
  const book = async (tickets: number) => (await request(app).post('/api/events/2/book').set(user).send({ tickets })).body;
  await book(3);
  await request(app).post(`/api/bookings/${(await book(2)).id}/cancel`).set(user);
  expect((await request(app).get('/api/admin/analytics').set(user)).status).toBe(403);
  const data = await get('/api/admin/analytics', admin);
  expect(data.totals).toEqual({ events: 2, ticketsSold: 3, remainingSeats: 57, bookings: 2, confirmed: 1, cancelled: 1 });
  expect(data.byEvent[0]).toEqual({ name: 'Code Camp', tickets: 3 });
  expect(data.trend).toHaveLength(1);
  expect((await get('/api/discover')).trending[0].code).toBe('T');
});
it('stores admin image uploads and rejects other files', async () => {
  const png = Buffer.from('89504e470d0a1a0a00', 'hex');
  const put = (who: Auth, body: Buffer) => request(app).put('/api/events/1/image').set(who).set('Content-Type', 'image/png').send(body);
  expect((await put(user, png)).status).toBe(403);
  expect((await put(admin, Buffer.from('<script>'))).status).toBe(400);
  const { image } = (await put(admin, png)).body;
  expect((await request(app).get(image)).headers['content-type']).toBe('image/png');
});
