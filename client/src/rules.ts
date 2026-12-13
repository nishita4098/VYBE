/** Why an event cannot be booked, or null when it can. The API enforces the same rules. */
export function blockReason(event: { seats: number; startsAt: string }, now = new Date()) {
  if (new Date(event.startsAt) <= now) return 'Started';
  return event.seats < 1 ? 'Sold out' : null;
}
