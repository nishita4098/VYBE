import type { Db } from './db';
import type { EventService } from './events';
import { ensure, wholeNumber } from './validation';

const SELECT = `SELECT b.*, e.name AS eventName, e.venue, e.startsAt, e.deleted AS eventDeleted
  FROM bookings b JOIN events e ON e.id = b.eventId`;

/** Booking rules. Each write runs in a transaction so seats and records never disagree. */
export function bookingService(db: Db, events: EventService, clock: () => Date) {
  const get = (id: number | bigint) => db.prepare(`${SELECT} WHERE b.id = ?`).get(id) as any;
  const started = (startsAt: string) => new Date(startsAt) <= clock();

  return {
    listFor: (userId: number) => db.prepare(`${SELECT} WHERE b.userId = ? ORDER BY b.id DESC`).all(userId),
    book: db.transaction((userId: number, eventId: number, requested: unknown) => {
      const tickets = wholeNumber(requested, 'tickets');
      const event = events.get(eventId);
      ensure(!started(event.startsAt), 'This event has already started');
      ensure(tickets <= event.seats, `Only ${event.seats} seats are left`);
      db.prepare('UPDATE events SET seats = seats - ? WHERE id = ?').run(tickets, eventId);
      const { lastInsertRowid } = db.prepare(
        "INSERT INTO bookings(userId,eventId,tickets,total,bookedAt,status) VALUES(?,?,?,?,?,'confirmed')")
        .run(userId, eventId, tickets, Math.round(event.price * tickets * 100) / 100, clock().toISOString());
      return get(lastInsertRowid);
    }),
    cancel: db.transaction((userId: number, id: number) => {
      const booking = get(id);
      ensure(booking, 'Booking not found', 404);
      ensure(booking.userId === userId, 'This is not your booking', 403);
      ensure(booking.status === 'confirmed', 'Booking is already cancelled');
      ensure(!started(booking.startsAt), 'This event has already started');
      db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(id);
      db.prepare('UPDATE events SET seats = seats + ? WHERE id = ?').run(booking.tickets, booking.eventId);
      return get(id);
    }),
  };
}
