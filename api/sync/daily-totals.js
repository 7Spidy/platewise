// api/sync/daily-totals.js — machine-to-machine export for the health-sync job.
// Auth: `Authorization: Bearer <PLATEWISE_SYNC_TOKEN>` (no session cookie).
// Scope: one user only, identified by SYNC_USER_EMAIL. Read-only.
// GET /api/sync/daily-totals?start=YYYY-MM-DD&end=YYYY-MM-DD  (IST dates, max 62 days)
import { sql } from '@vercel/postgres';
import { validateRange, checkBearer, buildDailyTotals } from '../../lib/dailyTotals.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!checkBearer(req.headers.authorization, process.env.PLATEWISE_SYNC_TOKEN)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const email = (process.env.SYNC_USER_EMAIL || '').toLowerCase().trim();
  if (!email) return res.status(500).json({ error: 'SYNC_USER_EMAIL is not set' });

  const { start, end } = req.query || {};
  const rangeError = validateRange(start, end);
  if (rangeError) return res.status(400).json({ error: rangeError });

  try {
    const { rows: users } = await sql`select id from users where email = ${email} limit 1`;
    if (!users[0]) return res.status(404).json({ error: 'Sync user not found' });
    const userId = users[0].id;

    const { rows } = await sql`
      select created_at, name, meal_type, calories, protein_g, carbs_g, fat_g,
             fiber_g, sugar_g, sodium_mg, health_score,
             (created_at + interval '5 hours 30 minutes')::date::text as ist_date
      from meal_logs
      where user_id = ${userId}
        and (created_at + interval '5 hours 30 minutes')::date >= ${start}::date
        and (created_at + interval '5 hours 30 minutes')::date <= ${end}::date
      order by created_at asc
    `;

    const { rows: targetRows } = await sql`
      select calorie_target, macro_protein_g, macro_carbs_g, macro_fat_g
      from user_settings where user_id = ${userId} limit 1
    `;
    const t = targetRows[0] || {};

    return res.status(200).json({
      start,
      end,
      timezone: 'Asia/Kolkata',
      targets: {
        calories: t.calorie_target ?? null,
        protein_g: t.macro_protein_g ?? null,
        carbs_g: t.macro_carbs_g ?? null,
        fat_g: t.macro_fat_g ?? null,
      },
      days: buildDailyTotals(rows, start, end),
    });
  } catch (err) {
    console.error('GET /api/sync/daily-totals failed:', err);
    return res.status(500).json({ error: 'Something went wrong' });
  }
}
