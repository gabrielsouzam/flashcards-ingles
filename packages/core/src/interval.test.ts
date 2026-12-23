import { describe, expect, it } from 'vitest';

import { formatInterval } from './interval';

const NOW = new Date('2026-12-23T12:00:00Z');
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('formatInterval', () => {
  it.each([
    [0, '1 min'],
    [10 * MINUTE, '10 min'],
    [59.6 * MINUTE, '1 h'],
    [5 * HOUR, '5 h'],
    [23.6 * HOUR, '1 dia'],
    [DAY, '1 dia'],
    [3 * DAY, '3 dias'],
    [30 * DAY, '30 dias'],
    [31 * DAY, '1 mês'],
    [61 * DAY, '2 meses'],
    [340 * DAY, '11 meses'],
    [360 * DAY, '1 ano'],
    [548 * DAY, '1,5 anos'],
    [730 * DAY, '2 anos'],
  ])('%i ms é "%s"', (duration, label) => {
    expect(formatInterval(NOW, new Date(NOW.getTime() + duration))).toBe(label);
  });
});
