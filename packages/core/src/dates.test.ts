import { describe, expect, it } from 'vitest';

import { addDays, daysBetween, getWeekday, isValidDate, startOfWeek, toLocalDate } from './dates';

describe('toLocalDate', () => {
  it('vira o dia à meia-noite de Fortaleza (03h UTC)', () => {
    expect(toLocalDate(new Date('2026-12-15T02:59:59Z'))).toBe('2026-12-14');
    expect(toLocalDate(new Date('2026-12-15T03:00:00Z'))).toBe('2026-12-15');
  });

  it('respeita a virada de ano', () => {
    expect(toLocalDate(new Date('2027-01-01T02:30:00Z'))).toBe('2026-12-31');
  });

  it('aceita outro fuso', () => {
    expect(toLocalDate(new Date('2026-12-15T02:30:00Z'), 'UTC')).toBe('2026-12-15');
  });
});

describe('getWeekday', () => {
  it.each([
    ['2026-12-20', 0],
    ['2026-12-23', 3],
    ['2028-02-29', 2],
  ])('%s é %i', (date, weekday) => {
    expect(getWeekday(date)).toBe(weekday);
  });

  it.each(['amanhã', '2026-02-30', '2026-13-01', '2026-1-1'])('recusa %s', (date) => {
    expect(() => getWeekday(date)).toThrow('Data inválida');
  });
});

describe('isValidDate', () => {
  it('só aceita YYYY-MM-DD de um dia que existe', () => {
    expect(isValidDate('2028-02-29')).toBe(true);
    expect(isValidDate('2026-02-29')).toBe(false);
    expect(isValidDate('18/12/2026')).toBe(false);
  });
});

describe('addDays e startOfWeek', () => {
  it('atravessa mês e ano', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('conta os dias entre duas datas', () => {
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect(daysBetween('2026-12-30', '2026-12-30')).toBe(0);
  });

  it.each([
    ['2026-12-21', '2026-12-21'],
    ['2026-12-23', '2026-12-21'],
    ['2026-12-27', '2026-12-21'],
    ['2027-01-01', '2026-12-28'],
  ])('a semana de %s começa em %s', (date, monday) => {
    expect(startOfWeek(date)).toBe(monday);
  });
});
