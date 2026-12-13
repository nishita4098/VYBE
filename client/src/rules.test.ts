import { expect, it } from 'vitest';
import { blockReason } from './rules';

const now = new Date('2030-01-01');
it('blocks sold out and started events only', () => {
  expect(blockReason({ seats: 0, startsAt: '2031-01-01' }, now)).toBe('Sold out');
  expect(blockReason({ seats: 5, startsAt: '2029-01-01' }, now)).toBe('Started');
  expect(blockReason({ seats: 5, startsAt: '2031-01-01' }, now)).toBeNull();
});
