export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function ensure(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw new HttpError(status, message);
}

export const wholeNumber = (value: unknown, field: string, min = 1): number => {
  ensure(Number.isInteger(value) && (value as number) >= min, `${field} must be a whole number of at least ${min}`);
  return value as number;
};

const text = (value: unknown, field: string): string => {
  ensure(typeof value === 'string' && value.trim(), `${field} is required`);
  return value.trim();
};

export function parseEvent(body: any) {
  const date = new Date(text(body.startsAt, 'startsAt'));
  ensure(!Number.isNaN(date.getTime()), 'startsAt must be a valid date');
  ensure(Number.isFinite(body.price) && body.price >= 0, 'price must be zero or more');
  return {
    description: String(body.description ?? '').trim().slice(0, 2000), city: String(body.city ?? '').trim().slice(0, 80),
    code: text(body.code, 'code'), name: text(body.name, 'name'), venue: text(body.venue, 'venue'),
    category: text(body.category, 'category').toLowerCase(), startsAt: date.toISOString(),
    price: body.price as number, seats: wholeNumber(body.seats, 'seats', 0),
  };
}
