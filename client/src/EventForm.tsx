import { useState, type FormEvent } from 'react';
import { CATEGORIES } from './categories';
import type { EventItem } from './api';

const FIELDS = [['code', 'Event code', 'text'], ['name', 'Name', 'text'], ['venue', 'Venue', 'text'], ['city', 'City', 'text'], ['startsAt', 'Date and time', 'datetime-local'], ['price', 'Price (₹)', 'number'], ['seats', 'Seats', 'number']] as const;

const localTime = (iso: string) => new Date(Date.parse(iso) - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export function EventForm({ event, onSave, onCancel }: { event?: EventItem; onSave: (body: object, image?: File) => Promise<boolean>; onCancel: () => void }) {
  const [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (new Date(v.startsAt) <= new Date()) return setError('Event date and time must be in the future');
    setError('');
    const image = (form.elements.namedItem('image') as HTMLInputElement).files?.[0];
    if (image && image.size > 2 * 1024 * 1024) return setError('Image must be 2 MB or smaller');
    delete v.image;
    if (await onSave({ ...v, price: +v.price, seats: +v.seats, startsAt: new Date(v.startsAt).toISOString() }, image)) form.reset();
  }
  return (
    <form key={event?.id ?? 'new'} onSubmit={submit} className="grid gap-3 panel sm:grid-cols-4">
      <h2 className="sm:col-span-4">{event ? `Edit ${event.name}` : 'Add an event'}</h2>
      <label className="text-sm">Category
        <select name="category" required defaultValue={event?.category ?? ''} className="capitalize">
          <option value="" disabled>Choose one</option>
          {[...new Set([...CATEGORIES, ...(event ? [event.category] : [])])].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      {FIELDS.map(([key, label, type]) => (
        <label key={key} className="text-sm">{label}
          <input name={key} type={type} required={key !== 'city'} min={key === 'startsAt' ? localTime(new Date().toISOString()) : 0} step={key === 'price' ? '0.01' : undefined}
            defaultValue={event && (key === 'startsAt' ? localTime(event.startsAt) : event[key])} />
        </label>
      ))}
      <label className="text-sm sm:col-span-4">Description<textarea name="description" rows={3} maxLength={2000} defaultValue={event?.description} className="w-full rounded-xl border border-white/15 bg-white/5 p-3" /></label>
      <label className="text-sm sm:col-span-2">Event image (PNG, JPEG or WebP, 2 MB)<input name="image" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      {error && <p role="alert" className="text-rose-300 sm:col-span-4">{error}</p>}
      <div className="flex items-end gap-2">
        <button>Save event</button>
        {event && <button type="button" className="quiet" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
