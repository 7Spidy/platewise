// lib/dailyTotals.js — pure helpers for the health-sync export (api/sync/daily-totals.js).
// Kept free of DB/HTTP so it can be unit tested.
import crypto from 'crypto';
import { dateRange } from './date.js';

const IST_OFFSET_MS = 330 * 60 * 1000;
export const MAX_RANGE_DAYS = 62;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Validates start/end (YYYY-MM-DD). Returns an error string or null.
export function validateRange(start, end) {
  if (!start || !end) return 'start and end query params are required (YYYY-MM-DD)';
  if (!DATE_RE.test(start) || !DATE_RE.test(end)) return 'start and end must be YYYY-MM-DD';
  const s = Date.parse(start + 'T00:00:00Z');
  const e = Date.parse(end + 'T00:00:00Z');
  if (Number.isNaN(s) || Number.isNaN(e)) return 'invalid date';
  if (e < s) return 'end must not be before start';
  if ((e - s) / 86400000 + 1 > MAX_RANGE_DAYS) return `range must be at most ${MAX_RANGE_DAYS} days`;
  return null;
}

// Constant-time bearer token check. Returns true only when the configured token is set and matches.
export function checkBearer(authHeader, expected) {
  if (!expected || expected.length < 32) return false;
  const m = /^Bearer\s+(.+)$/i.exec(authHeader || '');
  if (!m) return false;
  const a = crypto.createHash('sha256').update(m[1].trim()).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// HH:MM in IST for a timestamp.
export function istTime(ts) {
  const d = new Date(new Date(ts).getTime() + IST_OFFSET_MS);
  return d.toISOString().slice(11, 16);
}

const num = (v) => (v == null || v === '' || Number.isNaN(Number(v)) ? 0 : Number(v));
const round1 = (v) => Math.round(v * 10) / 10;

// rows: meal_logs rows with ist_date. Returns one object per date in [start, end], ascending,
// zero-filled (meals_logged = 0 means "nothing logged", not "ate nothing").
export function buildDailyTotals(rows, start, end) {
  const byDate = new Map();
  for (const r of rows) {
    if (!byDate.has(r.ist_date)) byDate.set(r.ist_date, []);
    byDate.get(r.ist_date).push(r);
  }

  return dateRange(start, end).map((date) => {
    const meals = (byDate.get(date) || [])
      .slice()
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    const sum = (k) => meals.reduce((s, m) => s + num(m[k]), 0);
    const scores = meals.map((m) => m.health_score).filter((v) => v != null);

    const byMealType = {};
    for (const m of meals) {
      const t = m.meal_type || 'untagged';
      byMealType[t] = (byMealType[t] || 0) + num(m.calories);
    }

    return {
      date,
      meals_logged: meals.length,
      calories: Math.round(sum('calories')),
      protein_g: round1(sum('protein_g')),
      carbs_g: round1(sum('carbs_g')),
      fat_g: round1(sum('fat_g')),
      fiber_g: round1(sum('fiber_g')),
      sugar_g: round1(sum('sugar_g')),
      sodium_mg: Math.round(sum('sodium_mg')),
      avg_health_score: scores.length ? round1(scores.reduce((s, v) => s + num(v), 0) / scores.length) : null,
      first_meal_time: meals.length ? istTime(meals[0].created_at) : null,
      last_meal_time: meals.length ? istTime(meals[meals.length - 1].created_at) : null,
      calories_by_meal_type: byMealType,
      meals: meals.map((m) => ({
        time: istTime(m.created_at),
        name: m.name,
        meal_type: m.meal_type || null,
        calories: Math.round(num(m.calories)),
        protein_g: round1(num(m.protein_g)),
        fiber_g: round1(num(m.fiber_g)),
        sodium_mg: Math.round(num(m.sodium_mg)),
      })),
    };
  });
}
