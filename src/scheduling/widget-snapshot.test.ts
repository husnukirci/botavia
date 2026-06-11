import { buildWidgetSnapshot, MAX_WIDGET_PLANTS } from '@/scheduling/widget-snapshot';

/** 2026-06-11 09:00 local — a fixed "now" for every case. */
const now = new Date(2026, 5, 11, 9, 0, 0);

function plant(id: string, name: string, dueOffsetDays: number) {
  return {
    plantId: id,
    displayName: name,
    nextDueAt: new Date(2026, 5, 11 + dueOffsetDays, 9, 0, 0),
  };
}

describe('buildWidgetSnapshot', () => {
  it('includes only overdue and due-today plants, most overdue first', () => {
    const snapshot = buildWidgetSnapshot(
      [
        plant('p-upcoming', 'Pothos', 2),
        plant('p-today', 'Monstera', 0),
        plant('p-overdue', 'Fern', -3),
      ],
      now,
    );

    expect(snapshot.plants.map((p) => p.id)).toEqual(['p-overdue', 'p-today']);
    expect(snapshot.dueCount).toBe(2);
  });

  it('carries each plant’s due date so the widget can re-derive "today" after midnight', () => {
    const snapshot = buildWidgetSnapshot([plant('p-overdue', 'Fern', -3)], now);

    expect(snapshot.plants[0]).toEqual({
      id: 'p-overdue',
      name: 'Fern',
      nextDueAt: new Date(2026, 5, 8, 9, 0, 0).toISOString(),
    });
  });

  it('breaks due-date ties by name', () => {
    const snapshot = buildWidgetSnapshot(
      [plant('b', 'Zebra plant', 0), plant('a', 'Aloe', 0)],
      now,
    );

    expect(snapshot.plants.map((p) => p.name)).toEqual(['Aloe', 'Zebra plant']);
  });

  it('caps the list but counts every due plant', () => {
    const many = Array.from({ length: MAX_WIDGET_PLANTS + 3 }, (_, i) =>
      plant(`p${i}`, `Plant ${String(i).padStart(2, '0')}`, -i),
    );

    const snapshot = buildWidgetSnapshot(many, now);

    expect(snapshot.plants).toHaveLength(MAX_WIDGET_PLANTS);
    expect(snapshot.dueCount).toBe(MAX_WIDGET_PLANTS + 3);
  });

  it('reports the soonest upcoming due date for the all-watered state', () => {
    const snapshot = buildWidgetSnapshot(
      [plant('far', 'Cactus', 9), plant('soon', 'Basil', 2)],
      now,
    );

    expect(snapshot.plants).toEqual([]);
    expect(snapshot.dueCount).toBe(0);
    expect(snapshot.nextUpcomingAt).toBe(new Date(2026, 5, 13, 9, 0, 0).toISOString());
  });

  it('is empty and serializable with no schedules', () => {
    const snapshot = buildWidgetSnapshot([], now);

    expect(snapshot).toEqual({
      generatedAt: now.toISOString(),
      dueCount: 0,
      plants: [],
      nextUpcomingAt: null,
    });
    // The Swift side decodes JSON — the whole snapshot must round-trip.
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);
  });
});
