export interface EventItem { id: number; code: string; name: string; venue: string; category: string; startsAt: string; price: number; seats: number; description: string; city: string; image: string; sold: number }
export interface Discovery { recommended: { event: EventItem; reason: string }[]; trending: EventItem[]; popular: EventItem[] }
export interface Booking { id: number; eventName: string; venue: string; startsAt: string; tickets: number; total: number; bookedAt: string; status: string; eventDeleted: number }
export interface Session { token: string; role: string }

/** Calls the API and turns error payloads into thrown Errors. */
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const session: Session | null = JSON.parse(localStorage.getItem('vybe') ?? 'null');
  const file = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: { 'Content-Type': file ? body.type : 'application/json', ...(session && { Authorization: `Bearer ${session.token}` }) },
      body: file ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch { throw new Error('Cannot reach the server. Check your connection and try again.'); }
  if (res.status === 401 && session) { localStorage.removeItem('vybe'); location.reload(); }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? 'The server could not complete that. Try again.');
  return data;
}
export const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
export const money = (n: number) => `₹${n.toLocaleString('en-IN')}`;
