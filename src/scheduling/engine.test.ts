import {
  DEFAULT_WINDOW_DAYS,
  MAX_PENDING_NOTIFICATIONS,
  daysUntilDue,
  dueStatus,
  nextDueFrom,
  planNotifications,
  type ActiveSchedule,
} from './engine';

const DAY = 86_400_000;
// A fixed midday "now" so day-boundary math is unambiguous.
const NOW = new Date('2026-06-10T12:00:00');

describe('nextDueFrom', () => {
  it('adds the interval in days', () => {
    expect(nextDueFrom(new Date('2026-06-10T08:00:00'), 7)).toEqual(
      new Date('2026-06-17T08:00:00'),
    );
  });
});

describe('dueStatus / daysUntilDue', () => {
  it('classifies overdue, today, and upcoming by calendar day', () => {
    expect(dueStatus(new Date('2026-06-09T23:00:00'), NOW)).toBe('overdue');
    expect(dueStatus(new Date('2026-06-10T06:00:00'), NOW)).toBe('today');
    expect(dueStatus(new Date('2026-06-10T23:59:00'), NOW)).toBe('today');
    expect(dueStatus(new Date('2026-06-11T00:01:00'), NOW)).toBe('upcoming');
  });

  it('counts whole days until due, negative when overdue', () => {
    expect(daysUntilDue(new Date('2026-06-13T09:00:00'), NOW)).toBe(3);
    expect(daysUntilDue(new Date('2026-06-10T20:00:00'), NOW)).toBe(0);
    expect(daysUntilDue(new Date('2026-06-08T09:00:00'), NOW)).toBe(-2);
  });
});

describe('planNotifications', () => {
  it('returns nothing for no schedules', () => {
    expect(planNotifications([], { now: NOW })).toEqual([]);
  });

  it('generates recurring occurrences within the window, soonest first', () => {
    const schedules: ActiveSchedule[] = [
      { plantId: 'a', nextDueAt: new Date(NOW.getTime() + 2 * DAY), intervalDays: 7 },
    ];
    const planned = planNotifications(schedules, { now: NOW, windowDays: 30 });
    // due at +2, +9, +16, +23, +30 days → 5 occurrences within 30 days
    expect(planned).toHaveLength(5);
    expect(planned.every((p) => p.plantId === 'a')).toBe(true);
    const times = planned.map((p) => p.fireAt.getTime());
    expect(times).toEqual([...times].sort((x, y) => x - y));
    expect(planned[0]?.fireAt.getTime()).toBe(NOW.getTime() + 2 * DAY);
  });

  it('advances an overdue schedule to its next future occurrence', () => {
    const schedules: ActiveSchedule[] = [
      { plantId: 'a', nextDueAt: new Date(NOW.getTime() - 3 * DAY), intervalDays: 7 },
    ];
    const planned = planNotifications(schedules, { now: NOW, windowDays: 30 });
    expect(planned[0]?.fireAt.getTime()).toBe(NOW.getTime() + 4 * DAY); // -3 + 7
    expect(planned.every((p) => p.fireAt.getTime() > NOW.getTime())).toBe(true);
  });

  it('skips non-positive intervals', () => {
    const schedules: ActiveSchedule[] = [
      { plantId: 'bad', nextDueAt: new Date(NOW.getTime() + DAY), intervalDays: 0 },
    ];
    expect(planNotifications(schedules, { now: NOW })).toEqual([]);
  });

  it('never exceeds the pending cap and keeps the soonest, with many plants', () => {
    // 100 plants, each due daily for 30 days → 3000 occurrences, capped at 64.
    const schedules: ActiveSchedule[] = Array.from({ length: 100 }, (_, i) => ({
      plantId: `p${i}`,
      nextDueAt: new Date(NOW.getTime() + DAY),
      intervalDays: 1,
    }));
    const planned = planNotifications(schedules, {
      now: NOW,
      windowDays: DEFAULT_WINDOW_DAYS,
      maxPending: MAX_PENDING_NOTIFICATIONS,
    });

    expect(planned.length).toBe(MAX_PENDING_NOTIFICATIONS);
    const windowEnd = NOW.getTime() + DEFAULT_WINDOW_DAYS * DAY;
    expect(planned.every((p) => p.fireAt.getTime() > NOW.getTime())).toBe(true);
    expect(planned.every((p) => p.fireAt.getTime() <= windowEnd)).toBe(true);
    // All 64 are the soonest possible (the first day, since 100 plants all due then).
    expect(planned.every((p) => p.fireAt.getTime() === NOW.getTime() + DAY)).toBe(true);
  });
});
