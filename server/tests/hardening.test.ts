import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { rmSync } from 'node:fs';
import { createApp } from '../src/app';
import { openDb } from '../src/db';

const FILE = 'hardening.db';
const config = { secret: 's', adminEmails: ['admin@v.test'] };
const db = openDb(FILE);
const app = createApp(db, config);
const creds = { email: 'admin@v.test', password: 'password123' };
const event = { code: 'H1', name: 'n', venue: 'v', category: 'other', startsAt: '2099-01-01T00:00:00Z', price: 0.1, seats: 5 };
const bearer = async () => `Bearer ${(await request(app).post('/api/auth/login').send(creds)).body.token}`;
afterAll(() => { rmSync(FILE, { force: true }); });

describe('hardening', () => {
  it('answers 400 or 401, never 500, when the body is missing', async () => {
    await request(app).post('/api/auth/register').send(creds);
    expect((await request(app).post('/api/auth/register')).status).toBe(400);
    expect((await request(app).post('/api/auth/login')).status).toBe(401);
    const res = await request(app).post('/api/events').set('Authorization', await bearer());
    expect(res.status).toBe(400);
  });
  it('rejects a non-finite price', async () => {
    const res = await request(app).post('/api/events').set('Authorization', await bearer())
      .type('json').send(JSON.stringify(event).replace('0.1', '1e999'));
    expect(res.status).toBe(400);
  });
  it('rounds totals to paise', async () => {
    const auth = await bearer();
    const { id } = (await request(app).post('/api/events').set('Authorization', auth).send(event)).body;
    const res = await request(app).post(`/api/events/${id}/book`).set('Authorization', auth).send({ tickets: 3 });
    expect(res.body.total).toBe(0.3);
  });
  it('rejects forged and expired tokens', async () => {
    for (const token of [jwt.sign({ id: 1, role: 'admin' }, 'wrong'), jwt.sign({ id: 1, exp: 1 }, 's')]) {
      expect((await request(app).get('/api/events').set('Authorization', `Bearer ${token}`)).status).toBe(401);
    }
  });
  it('keeps data after the database is reopened', async () => {
    db.close();
    const reopened = openDb(FILE);
    const res = await request(createApp(reopened, config)).post('/api/auth/login').send(creds);
    expect(res.status).toBe(200);
    reopened.close();
  });
});
