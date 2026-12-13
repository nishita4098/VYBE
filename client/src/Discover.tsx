import { useState } from 'react';
import { money, when, type Discovery, type EventItem } from './api';
import { poster } from './EventCard';

type Open = (e: EventItem) => void;

export function Carousel({ events, onOpen }: { events: EventItem[]; onOpen: Open }) {
  const [index, setIndex] = useState(0);
  const event = events[index % events.length];
  const move = (step: number) => setIndex((index + step + events.length) % events.length);
  return (
    <section aria-roledescription="carousel" aria-label="Featured events" className="poster flex min-h-80 flex-col justify-end gap-3 rounded-3xl p-6 sm:p-10" style={poster(event ?? { category: 'other' })}>
      <p>VYBE — Discover. Connect. Experience.</p>
      <h1 className="max-w-2xl text-3xl sm:text-5xl font-extrabold">Find Your Next Experience</h1>
      {event && (
        <>
          <p aria-live="polite">Featured: {event.name}, {when(event.startsAt)}, {event.venue}</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => onOpen(event)}>View event</button>
            <button className="quiet" aria-label="Previous featured event" onClick={() => move(-1)}>‹</button>
            <button className="quiet" aria-label="Next featured event" onClick={() => move(1)}>›</button>
          </div>
        </>
      )}
    </section>
  );
}

function Row({ title, items, onOpen }: { title: string; items: { event: EventItem; reason?: string }[]; onOpen: Open }) {
  if (!items.length) return null;
  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-2xl">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ event, reason }) => (
          <button key={event.id} className="quiet !rounded-2xl !p-0 overflow-hidden text-left" onClick={() => onOpen(event)}>
            <div className="poster h-24" style={poster(event)} />
            <div className="p-3">
              <strong>{event.name}</strong>
              <p className="text-sm">{money(event.price)}, {event.sold} booked</p>
              {reason && <p className="text-sm text-amber-300">{reason}</p>}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

export function Highlights({ data, onOpen }: { data: Discovery; onOpen: Open }) {
  const wrap = (list: EventItem[]) => list.map((event) => ({ event }));
  return (
    <>
      <Row title="Recommended for you" items={data.recommended} onOpen={onOpen} />
      <Row title="Trending this week" items={wrap(data.trending)} onOpen={onOpen} />
      <Row title="Most popular" items={wrap(data.popular)} onOpen={onOpen} />
    </>
  );
}
