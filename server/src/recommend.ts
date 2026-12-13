export interface Preferences { categories: string[]; interests: string; budget: number | null; location: string }
export interface Candidate { name: string; description: string; venue: string; city: string; category: string; price: number; seats: number; sold: number }

/** Transparent rule-based ranking (not AI). Every point scored has a matching reason. */
export function recommend<T extends Candidate>(events: T[], prefs: Preferences, booked: string[]) {
  return events.filter((e) => e.seats > 0).map((event) => {
    const reasons: string[] = [];
    let score = 0;
    const add = (ok: unknown, points: number, reason: string) => { if (ok) { score += points; reasons.push(reason); } };
    const words = `${event.name} ${event.description}`.toLowerCase().split(/\W+/);
    const interest = prefs.interests.toLowerCase().split(',').map((w) => w.trim()).find((w) => w && words.includes(w));
    const place = prefs.location.trim().toLowerCase();
    add(prefs.categories.includes(event.category), 4, `you enjoy ${event.category} events`);
    add(!prefs.categories.includes(event.category) && booked.includes(event.category), 3, `you booked ${event.category} before`);
    add(interest, 3, `it mentions ${interest}`);
    add(prefs.budget !== null && event.price <= prefs.budget, 2, 'it fits your budget');
    add(place && `${event.venue} ${event.city}`.toLowerCase().includes(place), 2, `it is in ${place}`);
    const last = reasons.pop();
    const reason = last
      ? `Recommended because ${reasons.length ? `${reasons.join(', ')} and ` : ''}${last}.`
      : event.sold ? 'Popular with other guests.' : 'Coming up soon.';
    return { event, reason, score };
  }).sort((a, b) => b.score - a.score || b.event.sold - a.event.sold).slice(0, 4);
}
