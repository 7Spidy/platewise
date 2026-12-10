import { describe, it, expect, vi, beforeEach } from 'vitest';

const sqlMock = vi.fn();
vi.mock('@vercel/postgres', () => ({ sql: (...args) => sqlMock(...args) }));

const { default: handler } = await import('../api/sync/daily-totals.js');

const TOKEN = 't'.repeat(48);

function mockRes() {
  const res = { statusCode: 0, body: null, headers: {} };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  return res;
}

const req = (over = {}) => ({
  method: 'GET',
  headers: { authorization: `Bearer ${TOKEN}` },
  query: { start: '2026-12-08', end: '2026-12-09' },
  ...over,
});

beforeEach(() => {
  process.env.PLATEWISE_SYNC_TOKEN = TOKEN;
  process.env.SYNC_USER_EMAIL = 'avi@example.com';
  sqlMock.mockReset();
});

describe('GET /api/sync/daily-totals', () => {
  it('401s without the token and never touches the DB', async () => {
    const res = mockRes();
    await handler(req({ headers: {} }), res);
    expect(res.statusCode).toBe(401);
    expect(sqlMock).not.toHaveBeenCalled();
  });

  it('405s on POST', async () => {
    const res = mockRes();
    await handler(req({ method: 'POST' }), res);
    expect(res.statusCode).toBe(405);
  });

  it('400s on a bad range', async () => {
    const res = mockRes();
    await handler(req({ query: { start: '2026-12-09' } }), res);
    expect(res.statusCode).toBe(400);
  });

  it('returns zero-filled days and targets', async () => {
    sqlMock
      .mockResolvedValueOnce({ rows: [{ id: 'u1' }] })
      .mockResolvedValueOnce({ rows: [{ created_at: '2026-12-09T02:00:00Z', ist_date: '2026-12-09', name: 'Eggs',
        meal_type: 'breakfast', calories: 230, protein_g: 19, carbs_g: 2, fat_g: 15, fiber_g: 0, sugar_g: 0, sodium_mg: 210, health_score: 8 }] })
      .mockResolvedValueOnce({ rows: [{ calorie_target: 2200, macro_protein_g: 150, macro_carbs_g: 240, macro_fat_g: 70 }] });
    const res = mockRes();
    await handler(req(), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.targets).toEqual({ calories: 2200, protein_g: 150, carbs_g: 240, fat_g: 70 });
    expect(res.body.days).toHaveLength(2);
    expect(res.body.days[1]).toMatchObject({ date: '2026-12-09', calories: 230, meals_logged: 1 });
  });
});
