import { color, radius, space, tokens, typography } from './tokens';

describe('design tokens', () => {
  it('exposes the core semantic color roles', () => {
    expect(color.background).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(color.text).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(color.brand).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it('uses a 4-point spacing scale that grows monotonically', () => {
    const scale = [space.xs, space.sm, space.md, space.lg, space.xl, space.xxl];
    const sorted = [...scale].sort((a, b) => a - b);
    expect(scale).toEqual(sorted);
    expect(scale.every((n) => n % 4 === 0)).toBe(true);
  });

  it('pairs every type style with a line height no smaller than its font size', () => {
    for (const style of Object.values(typography)) {
      expect(style.lineHeight).toBeGreaterThanOrEqual(style.fontSize);
    }
  });

  it('re-exports the grouped token set', () => {
    expect(tokens.color).toBe(color);
    expect(tokens.space).toBe(space);
    expect(tokens.radius).toBe(radius);
    expect(tokens.typography).toBe(typography);
  });
});
