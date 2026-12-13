import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { rmSync } from 'node:fs';
import { createApp } from '../src/app';
import { openDb, type Db } from '../src/db';

const FILE = 'test.db';
const future = '2099-01-01T18:00:00.000Z';
const gig = { code: 'VB-1', name: 'Neon Nights', venue: 'Indoor Stadium', category: 'concert', startsAt: future, price: 500, seats: 10 };
let db: Db, app: ReturnType<typeof createApp>, admin: string, user: string, other: string;
let now = new Date('2030-01-01T00:00:00Z');

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const signup = async (email: string) =>
  (await request(app).post('/api/auth/register').send({ email, password: 'password123' })).body.token;
const add = async (over = {}) => (await request(app).post('/api/events').set(auth(admin)).send({ ...gig, ...over }));
const book = (id: number, tickets: unknown, t = user) => request(app).post(`/api/events/${id}/book`).set(auth(t)).send({ tickets });
const seats = async (id: number) => (await request(app).get('/api/events').set(auth(user))).body.find((e: any) => e.id === id).seats;

beforeEach(async () => {
  now = new Date('2030-01-01T00:00:00Z');
  db = openDb(FILE);
  app = createApp(db, { secret: 'test', adminEmails: ['admin@vybe.test'], clock: () => now });
  admin = await signup('admin@vybe.test');
  user = await signup('a@vybe.test');
  other = await signup('b@vybe.test');
});
afterEach(() => { db.close(); rmSync(FILE, { force: true }); });

describe('auth', () => {
  it('logs in, rejects bad passwords, duplicates and weak input', async () => {
    const login = (password: string) => request(app).post('/api/auth/login').send({ email: 'a@vybe.test', password });
    expect((await login('password123')).body.token).toBeTruthy();
    expect((await login('nope-nope')).status).toBe(401);
    expect((await request(app).post('/api/auth/register').send({ email: 'a@vybe.test', password: 'password123' })).status).toBe(409);
    expect((await request(app).post('/api/auth/register').send({ email: 'x', password: '1' })).status).toBe(400);
  });
  it('protects routes', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
    expect((await request(app).post('/api/events').set(auth(user)).send(gig)).status).toBe(403);
  });
});

describe('events', () => {
  it('rejects duplicate codes on add and update, and invalid fields', async () => {
    await add();
    const second = (await add({ code: 'VB-2' })).body;
    expect((await add()).status).toBe(409);
    expect((await request(app).put(`/api/events/${second.id}`).set(auth(admin)).send({ code: 'VB-1' })).status).toBe(409);
    expect((await add({ code: 'VB-3', price: -1 })).status).toBe(400);
  });
  it('lists only upcoming events and searches them', async () => {
    await add();
    await add({ code: 'OLD', startsAt: '2031-01-01T00:00:00Z' });
    await add({ code: 'VB-2', name: 'Cup Final', category: 'sports', price: 900 });
    now = new Date('2032-01-01');
    const find = async (q: string) => (await request(app).get(`/api/events/search?${q}`).set(auth(user))).body.map((e: any) => e.code);
    expect(await find('')).toHaveLength(2);
    expect(await find('name=neon')).toEqual(['VB-1']);
    expect(await find('category=sports&minPrice=600&maxPrice=1000')).toEqual(['VB-2']);
    expect(await find('venue=stadium&from=2098-12-31&to=2099-01-01')).toHaveLength(2);
  });
  it('updates, adds seats and deletes (admin)', async () => {
    const { id } = (await add()).body;
    expect((await request(app).put(`/api/events/${id}`).set(auth(admin)).send({ name: 'New' })).body.name).toBe('New');
    expect((await request(app).post(`/api/events/${id}/add-seats`).set(auth(admin)).send({ seats: 50 })).body.seats).toBe(60);
    expect((await request(app).post(`/api/events/${id}/add-seats`).set(auth(admin)).send({ seats: 0 })).status).toBe(400);
    expect((await request(app).delete(`/api/events/${id}`).set(auth(admin))).status).toBe(204);
    expect((await request(app).delete(`/api/events/${id}`).set(auth(admin))).status).toBe(404);
  });
});

describe('bookings', () => {
  it.each([0, -1, 1.5, '2', 11])('rejects %j tickets without changing seats', async (n) => {
    const { id } = (await add()).body;
    expect((await book(id, n)).status).toBe(400);
    expect(await seats(id)).toBe(10);
  });
  it('records price at booking time and reduces seats', async () => {
    const { id } = (await add()).body;
    const res = await book(id, 3);
    expect(res.body).toMatchObject({ tickets: 3, total: 1500, status: 'confirmed', bookedAt: now.toISOString() });
    await request(app).put(`/api/events/${id}`).set(auth(admin)).send({ price: 999 });
    const mine = (await request(app).get('/api/bookings/me').set(auth(user))).body;
    expect(mine[0]).toMatchObject({ total: 1500, eventName: 'Neon Nights' });
    expect(await seats(id)).toBe(7);
  });
  it('refuses to book a started event', async () => {
    const { id } = (await add()).body;
    now = new Date(future);
    expect((await book(id, 1)).status).toBe(400);
  });
  it('lets only the owner cancel, once, and returns seats', async () => {
    const { id } = (await add()).body;
    const b = (await book(id, 2)).body;
    const cancel = (t: string) => request(app).post(`/api/bookings/${b.id}/cancel`).set(auth(t));
    expect((await cancel(other)).status).toBe(403);
    expect((await cancel(user)).body.status).toBe('cancelled');
    expect((await cancel(user)).status).toBe(400);
    expect(await seats(id)).toBe(10);
  });
  it('refuses cancellation after the event starts', async () => {
    const { id } = (await add()).body;
    const b = (await book(id, 1)).body;
    now = new Date(future);
    expect((await request(app).post(`/api/bookings/${b.id}/cancel`).set(auth(user))).status).toBe(400);
  });
});
