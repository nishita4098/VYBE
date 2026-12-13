import { useState, type FormEvent } from 'react';
import { api, type Session } from './api';

export function AuthForm({ onLogin }: { onLogin: (s: Session) => void }) {
  const [isNew, setNew] = useState(false);
  const [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      onLogin(await api<Session>(`/auth/${isNew ? 'register' : 'login'}`, 'POST', Object.fromEntries(new FormData(e.currentTarget))));
    } catch (err) { setError((err as Error).message); }
  }
  return (
    <main className="min-h-screen grid place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 panel !p-8">
        <h1 className="text-5xl font-extrabold">VYBE</h1>
        <p>Discover. Connect. Experience.</p>
        <label className="block">Email<input name="email" type="email" required /></label>
        <label className="block">Password<input name="password" type="password" minLength={8} required /></label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button className="w-full">{isNew ? 'Create account' : 'Log in'}</button>
        <button type="button" className="quiet w-full" onClick={() => { setNew(!isNew); setError(''); }}>
          {isNew ? 'I already have an account' : 'Create a new account'}
        </button>
      </form>
    </main>
  );
}
