import { describe, it, expect } from 'vitest';
import { validateRange, checkBearer, buildDailyTotals, istTime } from '../lib/dailyTotals.js';

const TOKEN = 'a'.repeat(40);

describe('validateRange', () => {
  it('accepts a valid range', () => expect(validateRange('2026-12-01', '2026-12-07')).toBeNull());
  it('requires both dates', () => expect(validateRange('2026-12-01')).toMatch(/required/));
  it('rejects bad format', () => expect(validateRange('2026-12-1', '2026-12-07')).toMatch(/YYYY-MM-DD/));
  it('rejects reversed range', () => expect(validateRange('2026-12-07', '2026-12-01')).toMatch(/before/));
  it('rejects ranges over 62 days', () => expect(validateRange('2026-01-01', '2026-03-31')).toMatch(/62/));
  it('allows exactly 62 days', () => expect(validateRange('2026-01-01', '2026-03-03')).toBeNull());
});

describe('checkBearer', () => {
  it('accepts the right token', () => expect(checkBearer(`Bearer ${TOKEN}`, TOKEN)).toBe(true));
  it('rejects a wrong token', () => expect(checkBearer(`Bearer ${'b'.repeat(40)}`, TOKEN)).toBe(false));
  it('rejects a missing header', () => expect(checkBearer(undefined, TOKEN)).toBe(false));
  it('fails closed when no token is configured', () => expect(checkBearer('Bearer x', undefined)).toBe(false));
  it('fails closed on a short configured token', () => expect(checkBearer('Bearer short', 'short')).toBe(false));
});

describe('istTime', () => {
  it('converts UTC to IST', () => expect(istTime('2026-12-09T13:00:00Z')).toBe('18:30'));
});

describe('buildDailyTotals', () => {
  const rows = [
    { created_at: '2026-12-09T13:30:00Z', ist_date: '2026-12-09', name: 'Chicken thighs', meal_type: 'dinner',
      calories: 450, protein_g: 45, carbs_g: 5, fat_g: 25, fiber_g: '1.5', sugar_g: '2', sodium_mg: '900', health_score: 7 },
    { created_at: '2026-12-09T02:00:00Z', ist_date: '2026-12-09', name: 'Eggs', meal_type: 'breakfast',
      calories: 230, protein_g: 19, carbs_g: 2, fat_g: 15, fiber_g: null, sugar_g: null, sodium_mg: '210', health_score: 8 },
  ];

  it('zero-fills days with no meals', () => {
    const days = buildDailyTotals(rows, '2026-12-08', '2026-12-09');
    expect(days.map((d) => d.date)).toEqual(['2026-12-08', '2026-12-09']);
    expect(days[0]).toMatchObject({ meals_logged: 0, calories: 0, first_meal_time: null, avg_health_score: null });
  });

  it('sums, handles nulls and numeric strings, and orders meals by time', () => {
    const [d] = buildDailyTotals(rows, '2026-12-09', '2026-12-09');
    expect(d).toMatchObject({
      meals_logged: 2, calories: 680, protein_g: 64, fiber_g: 1.5, sodium_mg: 1110,
      avg_health_score: 7.5, first_meal_time: '07:30', last_meal_time: '19:00',
      calories_by_meal_type: { breakfast: 230, dinner: 450 },
    });
    expect(d.meals.map((m) => m.name)).toEqual(['Eggs', 'Chicken thighs']);
  });
});
