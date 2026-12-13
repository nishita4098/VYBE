import { useState } from 'react';
import { api, money, when, type Booking, type EventItem } from './api';
import { availability, poster } from './EventCard';
import { blockReason } from './rules';

/** Event details, price review and booking confirmation. */
export function EventPage({ event, onBack }: { event: EventItem; onBack: () => void }) {
  const [tickets, setTickets] = useState(1);
  const [reviewing, setReviewing] = useState(false);
  const [booking, setBooking] = useState<Booking>();
  const [error, setError] = useState('');
  const blocked = blockReason(event);
  async function confirm() {
    try { setBooking(await api<Booking>(`/events/${event.id}/book`, 'POST', { tickets })); }
    catch (err) { setError((err as Error).message); setReviewing(false); }
  }
  return (
    <main className="space-y-4">
      <button className="quiet" onClick={onBack}>Back to events</button>
      <div className="poster flex min-h-64 flex-col justify-end rounded-3xl p-6" style={poster(event)}>
        <p className="capitalize">{event.category}</p>
        <h1 className="text-3xl sm:text-5xl break-words">{event.name}</h1>
        <p>{when(event.startsAt)} at {event.venue}{event.city && `, ${event.city}`}</p>
      </div>
      <section className="panel"><h2>About this event</h2><p className="whitespace-pre-line">{event.description || 'The organiser has not added a description yet.'}</p></section>
      {booking ? (
        <section className="panel space-y-1" role="status">
          <h2 className="text-2xl">Booking confirmed</h2>
          <p>Reference VYBE-{booking.id}</p>
          <p>{booking.eventName}, {booking.tickets} tickets</p>
          <p>Total {money(booking.total)}, status {booking.status}</p>
          <p className="text-white/70">No payment is collected in this app. You can cancel from My Bookings until the event starts.</p>
        </section>
      ) : (
        <section className="panel space-y-3">
          <p>{money(event.price)} per ticket. {availability(event.seats)}, {event.seats} seats left. Event code {event.code}.</p>
          <p className="text-white/70">You can cancel until the event starts.</p>
          {error && <p role="alert" className="text-rose-300">{error}</p>}
          <label className="block w-32">Tickets<input type="number" min={1} max={event.seats} value={tickets} onChange={(e) => { setTickets(+e.target.value); setReviewing(false); setError(''); }} /></label>
          {reviewing ? (
            <>
              <p>{event.name}: {tickets} × {money(event.price)}, no extra charges. <strong>Total {money(Math.round(event.price * tickets * 100) / 100)}</strong></p>
              <button onClick={confirm}>Confirm booking</button>
            </>
          ) : (
            <button disabled={!!blocked || !Number.isInteger(tickets) || tickets < 1 || tickets > event.seats} onClick={() => setReviewing(true)}>{blocked ?? 'Review booking'}</button>
          )}
        </section>
      )}
    </main>
  );
}
