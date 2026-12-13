import { afterAll, expect, it } from 'vitest';
import request from 'supertest';
import { rmSync } from 'node:fs';
import { createApp } from '../src/app';
import { openDb } from '../src/db';

const db = openDb('features.db');
const app = createApp(db, { secret: 's', adminEmails: ['a@v.test'], clock: () => new Date('2030-01-01T00:00:00Z') });
const event = { code: 'F1', name: 'n', venue: 'v', category: 'music', startsAt: '2030-01-02T00:00:00Z', price: 1, seats: 5 };
let headers: { Authorization: string };
const post = (body: object) => request(app).post('/api/events').set(headers).send(body);
afterAll(() => { db.close(); rmSync('features.db', { force: true }); });

it('never stores past events, on create or update', async () => {
  const res = await request(app).post('/api/auth/register').send({ email: 'a@v.test', password: 'password123' });
  headers = { Authorization: `Bearer ${res.body.token}` };
  const past = '2029-12-31T23:59:00Z';
  expect((await post({ ...event, startsAt: past })).body.error).toMatch(/future/);
  expect(db.prepare('SELECT count(*) AS n FROM events').get()).toEqual({ n: 0 });
  const { id } = (await post(event)).body;
  expect((await request(app).put(`/api/events/${id}`).set(headers).send({ startsAt: past })).status).toBe(400);
});
it('accepts only listed categories', async () => {
  expect((await post({ ...event, code: 'F2', category: 'xyz' })).status).toBe(400);
});
it('saves and unsaves events per user', async () => {
  const list = async () => (await request(app).get('/api/saved').set(headers)).body;
  expect((await request(app).put('/api/saved/1').set(headers)).status).toBe(204);
  expect(await list()).toHaveLength(1);
  await request(app).delete('/api/saved/1').set(headers);
  expect(await list()).toHaveLength(0);
});
