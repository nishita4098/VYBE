import type { CSSProperties } from 'react';
import { money, when, type EventItem } from './api';
import { blockReason } from './rules';

export const poster = ({ category, image }: { category: string; image?: string }) =>
  ({ '--photo': `url("${image || `/categories/${category.replaceAll(' ', '-')}.jpg`}")` }) as CSSProperties;
export const availability = (seats: number) => (seats < 1 ? 'Sold Out' : seats <= 10 ? 'Filling Fast' : 'Available');

interface Props { event: EventItem; saved: boolean; onOpen: () => void; onSave: () => void }

export function EventCard({ event, saved, onOpen, onSave }: Props) {
  const blocked = blockReason(event);
  return (
    <article className="panel !p-0 overflow-hidden transition hover:-translate-y-1">
      <div className="poster flex h-40 items-start justify-between p-3" style={poster(event)}>
        <span className="rounded-full bg-black/60 px-3 py-1 text-sm capitalize">{event.category}</span>
        <button className="quiet !px-3" aria-pressed={saved} aria-label={`${saved ? 'Unsave' : 'Save'} ${event.name}`} onClick={onSave}>{saved ? '♥' : '♡'}</button>
      </div>
      <div className="space-y-2 p-4">
        <h3 className="text-lg break-words">{event.name}</h3>
        <p className="text-sm text-white/70">{when(event.startsAt)}<br />{event.venue}</p>
        <p><strong className="text-xl">{money(event.price)}</strong> <span className="text-sm text-amber-300">{availability(event.seats)}, {event.seats} seats left</span></p>
        <div className="flex gap-2">
          <button disabled={!!blocked} onClick={onOpen}>{blocked ?? 'Book'}</button>
          <button className="quiet" onClick={onOpen}>Details</button>
        </div>
      </div>
    </article>
  );
}
