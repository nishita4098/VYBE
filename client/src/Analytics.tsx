import { useEffect, useState } from 'react';
import { api } from './api';

interface Data { totals: Record<string, number>; byEvent: { name: string; tickets: number }[]; trend: { day: string; bookings: number }[] }
const LABELS: Record<string, string> = { events: 'Total events', ticketsSold: 'Tickets sold', remainingSeats: 'Seats remaining', bookings: 'Total bookings', confirmed: 'Confirmed', cancelled: 'Cancelled' };

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className="panel space-y-2">
      <h2>{title}</h2>
      {!rows.length && <p>No bookings yet.</p>}
      {rows.map(([label, value]) => (
        <div key={label}>
          <p className="flex justify-between gap-2 text-sm"><span className="truncate">{label}</span><span>{value}</span></p>
          <div className="h-2 rounded bg-fuchsia-500" style={{ width: `${(value / max) * 100}%` }} />
        </div>
      ))}
    </section>
  );
}

export function Analytics({ version }: { version: unknown }) {
  const [data, setData] = useState<Data>();
  const [error, setError] = useState('');
  useEffect(() => { api<Data>('/admin/analytics').then(setData, (e: Error) => setError(e.message)); }, [version]);
  if (!data) return <p role="status">{error || 'Loading analytics…'}</p>;
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Object.entries(data.totals).map(([key, value]) => (
          <div key={key} className="panel"><dt className="text-sm">{LABELS[key]}</dt><dd className="font-display text-3xl">{value}</dd></div>
        ))}
      </dl>
      <div className="grid gap-3 md:grid-cols-2">
        <Bars title="Ticket sales by event" rows={data.byEvent.map((e) => [e.name, e.tickets])} />
        <Bars title="Bookings per day (UTC)" rows={data.trend.map((t) => [t.day, t.bookings])} />
      </div>
    </div>
  );
}
