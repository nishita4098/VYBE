import { createApp } from './app';
import { openDb } from './db';

const { PORT = '4000', DB_FILE = 'vybe.db', JWT_SECRET, ADMIN_EMAILS = 'admin@vybe.test' } = process.env;
if (!JWT_SECRET) throw new Error('Set JWT_SECRET before starting the server');

createApp(openDb(DB_FILE), { secret: JWT_SECRET, adminEmails: ADMIN_EMAILS.split(',') })
  .listen(Number(PORT), () => console.log(`VYBE API on http://localhost:${PORT}`));
