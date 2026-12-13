import { Router, type RequestHandler } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Db } from './db';
import { ensure } from './validation';

export interface Session { id: number; role: 'admin' | 'user' }

export function authRouter(db: Db, secret: string, adminEmails: string[]) {
  const router = Router();
  const issue = ({ id, role }: Session) => ({ token: jwt.sign({ id, role }, secret, { expiresIn: '8h' }), role });
  const find = (email: string) => db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;

  router.post('/register', (req, res) => {
    const email = String(req.body.email ?? '').trim().toLowerCase();
    const password = String(req.body.password ?? '');
    ensure(/^\S+@\S+\.\S+$/.test(email), 'Enter a valid email');
    ensure(password.length >= 8, 'Password needs at least 8 characters');
    ensure(!find(email), 'That email is already registered', 409);
    const role = adminEmails.includes(email) ? 'admin' : 'user';
    const { lastInsertRowid } = db.prepare('INSERT INTO users(email,password,role) VALUES(?,?,?)')
      .run(email, bcrypt.hashSync(password, 10), role);
    res.status(201).json(issue({ id: Number(lastInsertRowid), role }));
  });

  router.post('/login', (req, res) => {
    const user = find(String(req.body.email ?? '').trim().toLowerCase());
    ensure(user && bcrypt.compareSync(String(req.body.password ?? ''), user.password), 'Wrong email or password', 401);
    res.json(issue(user));
  });
  return router;
}

export const requireUser = (secret: string): RequestHandler => (req, res, next) => {
  try {
    res.locals.user = jwt.verify(req.headers.authorization?.replace('Bearer ', '') ?? '', secret) as Session;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
};

export const requireAdmin: RequestHandler = (_req, res, next) => {
  ensure(res.locals.user.role === 'admin', 'Admins only', 403);
  next();
};
