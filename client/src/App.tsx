import { useCallback, useEffect, useState } from 'react';
import { Analytics } from './Analytics';
import { Carousel, Highlights } from './Discover';
import { Preferences } from './Preferences';
import { api, money, when, type Booking, type Discovery, type EventItem, type Session } from './api';
import { AuthForm } from './AuthForm';
import { CATEGORIES } from './categories';
import { EventCard } from './EventCard';
import { EventPage } from './EventPage';
import { EventForm } from './EventForm';

const FILTERS = [['name', 'Name', 'search'], ['venue', 'Venue', 'search'], ['from', 'From date', 'date'], ['to', 'To date', 'date'], ['minPrice', 'Min price', 'number'], ['maxPrice', 'Max price', 'number']];

export function App() {
  const [session, setSession] = useState<Session | null>(() => JSON.parse(localStorage.getItem('vybe') ?? 'null'));
  const [page, setPage] = useState<'events' | 'bookings' | 'saved' | 'admin' | 'preferences'>('events');
  const [saved, setSaved] = useState<EventItem[]>([]);
  const [open, setOpen] = useState<EventItem>();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<EventItem>();
  const [notice, setNotice] = useState('');
  const [found, setFound] = useState<Discovery>({ recommended: [], trending: [], popular: [] });
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState('');

  const load = useCallback(async () => {
    if (!session) return;
    setFailure('');
    try {
      if (page === 'events') setFound(await api('/discover'));
      setSaved(await api('/saved'));
      if (page === 'bookings') setBookings(await api('/bookings/me'));
      else setEvents(await api(`/events/search?${new URLSearchParams(page === 'events' ? filters : {})}`));
    } catch (err) { setFailure((err as Error).message); }
    setLoading(false);
  }, [session, page, filters]);
  useEffect(() => { void load(); }, [load]);

  /** Runs a change, reports the outcome and refreshes the current page. */
  async function run(path: string, method: string, done: string, body?: object) {
    let ok = true;
    try { await api(path, method, body); setNotice(done); } catch (err) { ok = false; setNotice((err as Error).message); }
    await load();
    return ok;
  }

  if (!session) return <AuthForm onLogin={(s) => { localStorage.setItem('vybe', JSON.stringify(s)); setSession(s); }} />;
  const admin = session.role === 'admin';
  const go = (next: typeof page) => { setOpen(undefined); setNotice(''); setLoading(next !== page || loading); setPage(next); };
  const card = (e: EventItem) => {
    const isSaved = saved.some((s) => s.id === e.id);
    return (
      <div key={e.id} className="space-y-2">
        <EventCard event={e} saved={isSaved} onOpen={() => setOpen(e)}
          onSave={() => run(`/saved/${e.id}`, isSaved ? 'DELETE' : 'PUT', isSaved ? 'Removed from saved' : 'Event saved for later')} />
        {page === 'admin' && (
          <div className="flex gap-2">
            <button className="quiet" onClick={() => { setEditing(e); scrollTo({ top: 0 }); }}>Edit</button>
            <button className="quiet" onClick={() => confirm(`Delete ${e.name}?`) && run(`/events/${e.id}`, 'DELETE', 'Event deleted')}>Delete</button>
            <button className="quiet" onClick={() => run(`/events/${e.id}/add-seats`, 'POST', 'Seats added', { seats: 10 })}>Add 10 seats</button>
          </div>
        )}
      </div>
    );
  };
  const grid = (list: EventItem[], empty: string) => (list.length
    ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map(card)}</div>
    : <p className="panel">{empty}</p>);
  const upcoming = (b: Booking) => b.status === 'confirmed' && new Date(b.startsAt) > new Date();
  const row = (b: Booking) => (
    <article key={b.id} className="panel flex flex-wrap items-center gap-3">
      <div className="mr-auto">
        <h3>{b.eventName}</h3>
        <p>{b.venue}, {when(b.startsAt)}</p>
        <p>VYBE-{b.id}: {b.tickets} tickets, {money(b.total)}, booked {when(b.bookedAt)}</p>
      </div>
      <span className="capitalize">{b.status}{b.eventDeleted ? ' (event removed)' : ''}</span>
      {upcoming(b) && <button onClick={() => confirm('Cancel this booking?') && run(`/bookings/${b.id}/cancel`, 'POST', 'Booking cancelled')}>Cancel</button>}
    </article>
  );
  const featured = [...found.popular, ...events.filter((e) => !found.popular.some((p) => p.id === e.id))].slice(0, 5);
  async function saveEvent(body: object, image?: File) {
    try {
      const { id } = await api<EventItem>(editing ? `/events/${editing.id}` : '/events', editing ? 'PUT' : 'POST', body);
      setEditing(undefined);
      setNotice('Event saved');
      if (image) await api(`/events/${id}/image`, 'PUT', image).catch((e: Error) => setNotice(`Event saved, but the image failed: ${e.message}`));
      await load();
      return true;
    } catch (err) { setNotice((err as Error).message); return false; }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4">
      <header className="flex flex-wrap items-center gap-2">
        <strong className="mr-auto font-display text-3xl">VYBE</strong>
        {([['events', 'Discover'], ['bookings', 'My Bookings'], ['saved', 'Saved Events'], ['preferences', 'Preferences'], ...(admin ? [['admin', 'Admin']] : [])] as [typeof page, string][]).map(([key, label]) => (
          <button key={key} className={page === key ? '' : 'quiet'} onClick={() => go(key)}>{label}</button>
        ))}
        <button className="quiet" onClick={() => { localStorage.removeItem('vybe'); setSession(null); go('events'); }}>Log out</button>
      </header>
      {notice && <p role="status" className="panel !py-2">{notice}</p>}
      {failure && <div role="alert" className="panel flex flex-wrap items-center gap-3">{failure}<button onClick={() => void load()}>Try again</button></div>}
      {loading && page !== 'preferences' ? (
        <div aria-label="Loading" role="status" className="grid gap-4 sm:grid-cols-3">{[1, 2, 3].map((n) => <div key={n} className="panel h-64 animate-pulse" />)}</div>
      ) : page === 'preferences' && !open ? <Preferences />
        : open ? <EventPage event={open} onBack={() => { setOpen(undefined); void load(); }} />
        : page === 'events' ? (
        <main className="space-y-6">
          <Carousel events={featured} onOpen={setOpen} />
          <input type="search" aria-label="Search events by name" placeholder="Search events by name" value={filters.name ?? ''} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
          <nav aria-label="Categories" className="flex gap-2 overflow-x-auto p-1">
            {['', ...CATEGORIES].map((c) => (
              <button key={c} className={`shrink-0 capitalize ${(filters.category ?? '') === c ? '' : 'quiet'}`} onClick={() => setFilters({ ...filters, category: c })}>{c || 'All'}</button>
            ))}
          </nav>
          <details className="panel">
            <summary className="cursor-pointer">More filters</summary>
            <section aria-label="Filters" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {FILTERS.slice(1).map(([key, label, type]) => (
                <label key={key} className="text-sm">{label}
                  <input type={type} min={0} value={filters[key] ?? ''} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })} />
                </label>
              ))}
              <button className="quiet self-end" onClick={() => setFilters({})}>Clear filters</button>
            </section>
          </details>
          <Highlights data={found} onOpen={setOpen} />
          <h2 className="text-2xl">Upcoming events</h2>
          {grid(events, 'No upcoming events match. Try clearing the filters.')}
        </main>
      ) : page === 'saved' ? (
        <main className="space-y-4"><h1 className="text-3xl">Saved Events</h1>{grid(saved, 'Nothing saved yet. Use the heart on an event.')}</main>
      ) : page === 'admin' ? (
        <main className="space-y-4">
          <h1 className="text-3xl">Admin</h1>
          <Analytics version={events} />
          <EventForm event={editing} onCancel={() => setEditing(undefined)} onSave={saveEvent} />
          {grid(events, 'No upcoming events. Add one with the form.')}
        </main>
      ) : (
        <main className="space-y-3">
          <h1 className="text-3xl">My Bookings</h1>
          <h2>Upcoming</h2>
          {bookings.filter(upcoming).map(row)}
          {!bookings.some(upcoming) && <p className="panel">No upcoming bookings.</p>}
          <h2>History</h2>
          {bookings.filter((b) => !upcoming(b)).map(row)}
          {bookings.every(upcoming) && <p className="panel">No past or cancelled bookings.</p>}
        </main>
      )}
    </div>
  );
}
