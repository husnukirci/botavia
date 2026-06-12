import { color, darkColor, lightColor, radius, space, tokens, typography } from './tokens';

const HEX = /^#[0-9A-Fa-f]{6}$/;

describe('design tokens', () => {
  it('defines every semantic role as a valid hex in both appearances', () => {
    expect(Object.keys(darkColor).sort()).toEqual(Object.keys(lightColor).sort());
    for (const [role, value] of Object.entries(lightColor)) {
      expect(value).toMatch(HEX);
      expect(darkColor[role as keyof typeof darkColor]).toMatch(HEX);
    }
  });

  it('exposes an adaptive color for every semantic role', () => {
    expect(Object.keys(color).sort()).toEqual(Object.keys(lightColor).sort());
    expect(color.background).toBeDefined();
    expect(color.text).toBeDefined();
    expect(color.brand).toBeDefined();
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
