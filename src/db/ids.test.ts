import { newId } from './ids';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('newId', () => {
  it('returns a v4 UUID and is unique (Web Crypto path)', () => {
    const a = newId();
    const b = newId();
    expect(a).toMatch(UUID_V4);
    expect(a).not.toBe(b);
  });

  it('falls back to a v4 UUID when Web Crypto is unavailable (Hermes)', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      const id = newId();
      expect(id).toMatch(UUID_V4);
      expect(newId()).not.toBe(id);
    } finally {
      if (original) {
        Object.defineProperty(globalThis, 'crypto', original);
      } else {
        delete (globalThis as { crypto?: unknown }).crypto;
      }
    }
  });
});
