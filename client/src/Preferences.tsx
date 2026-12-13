import { useEffect, useState, type FormEvent } from 'react';
import { api } from './api';
import { CATEGORIES } from './categories';

interface Prefs { categories: string[]; interests: string; budget: number | null; location: string }

export function Preferences() {
  const [prefs, setPrefs] = useState<Prefs>();
  const [message, setMessage] = useState('');
  useEffect(() => { api<Prefs>('/preferences').then(setPrefs, (e: Error) => setMessage(e.message)); }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const budget = String(form.get('budget'));
    try {
      await api('/preferences', 'PUT', { categories: form.getAll('categories'), interests: form.get('interests'), location: form.get('location'), budget: budget ? Number(budget) : null });
      setMessage('Preferences saved');
    } catch (err) { setMessage((err as Error).message); }
  }
  if (!prefs) return <p role="status">{message || 'Loading preferences…'}</p>;
  return (
    <form onSubmit={submit} className="panel space-y-4">
      <h1 className="text-3xl">Your preferences</h1>
      <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <legend>Favourite categories</legend>
        {CATEGORIES.map((c) => (
          <label key={c} className="flex items-center gap-2 capitalize"><input type="checkbox" className="!w-auto" name="categories" value={c} defaultChecked={prefs.categories.includes(c)} />{c}</label>
        ))}
      </fieldset>
      <label className="block">Interests, separated by commas<input name="interests" defaultValue={prefs.interests} /></label>
      <label className="block">Budget per ticket (₹)<input name="budget" type="number" min={0} defaultValue={prefs.budget ?? ''} /></label>
      <label className="block">City or venue<input name="location" defaultValue={prefs.location} /></label>
      <button>Save preferences</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
