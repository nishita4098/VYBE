// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';

const event = { id: 1, code: 'A', name: 'Gig', venue: 'Hall', category: 'concert', startsAt: '2099-01-01T00:00:00Z', price: 100, seats: 5 };
const booking = { id: 9, eventName: 'Gig', venue: 'Hall', startsAt: event.startsAt, tickets: 1, total: 100, bookedAt: event.startsAt, status: 'confirmed' };
const calls: string[] = [];
const serve = () => vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
  calls.push(`${init.method} ${url} ${init.body ?? ''}`);
  const data = url.startsWith('/api/events/search') ? [event, { ...event, id: 2, name: 'Full', seats: 0 }]
    : url.endsWith('/book') ? booking
    : url === '/api/saved' ? []
    : url === '/api/discover' ? { recommended: [{ event, reason: 'Coming up soon.' }], trending: [], popular: [] }
    : url === '/api/preferences' ? { categories: ['comedy'], interests: '', budget: 300, location: '' }
    : url === '/api/admin/analytics' ? { totals: { ticketsSold: 7 }, byEvent: [], trend: [] }
    : url === '/api/bookings/me' ? [booking, { ...booking, id: 10, status: 'cancelled' }] : {};
  return new Response(JSON.stringify(data));
}));
const open = (role: string) => { serve(); localStorage.setItem('vybe', JSON.stringify({ token: 't', role })); render(<App />); };
vi.stubGlobal('confirm', () => true);
afterEach(() => { cleanup(); localStorage.clear(); calls.length = 0; });

it('shows the login form and switches to registration', () => {
  render(<App />);
  fireEvent.click(screen.getByText('Create a new account'));
  expect(screen.getByText('Create account')).toBeTruthy();
});
it('shows the total before booking and hides admin tools from users', async () => {
  open('user');
  fireEvent.click(await screen.findByText('Book'));
  fireEvent.change(screen.getByLabelText('Tickets'), { target: { value: '3' } });
  fireEvent.click(screen.getByText('Review booking'));
  expect(screen.getByText('Total ₹300')).toBeTruthy();
  expect(screen.queryByText('Admin')).toBeNull();
  fireEvent.click(screen.getByText('Confirm booking'));
  await screen.findByText('Booking confirmed');
  expect(calls).toContain('POST /api/events/1/book {"tickets":3}');
});
it('saves events, filters by category and offers a category dropdown to admins', async () => {
  open('admin');
  fireEvent.click(await screen.findByLabelText('Save Gig'));
  fireEvent.click(screen.getByRole('button', { name: 'comedy' }));
  await vi.waitFor(() => expect(calls.join()).toContain('search?category=comedy'));
  expect(calls.join()).toContain('PUT /api/saved/1');
  fireEvent.click(screen.getByText('Admin'));
  expect((await screen.findByLabelText('Category') as HTMLSelectElement).options.length).toBeGreaterThan(10);
});
it('offers Cancel only on confirmed bookings', async () => {
  open('user');
  fireEvent.click(screen.getByText('My Bookings'));
  expect(await screen.findAllByText('Cancel')).toHaveLength(1);
  fireEvent.click(screen.getByText('Cancel'));
  await screen.findByText('Booking cancelled');
  expect(calls).toContain('POST /api/bookings/9/cancel ');
});
it('loads saved preferences and shows real analytics figures', async () => {
  open('admin');
  expect(await screen.findByText('Coming up soon.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Discover' }));
  expect(screen.queryByLabelText('Loading')).toBeNull();
  fireEvent.click(screen.getByText('Preferences'));
  expect((await screen.findByLabelText('comedy') as HTMLInputElement).checked).toBe(true);
  fireEvent.click(screen.getByText('Admin'));
  expect(await screen.findByText('7')).toBeTruthy();
});
it('explains a network failure', async () => {
  open('user');
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError()));
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('Cannot reach the server'));
});
