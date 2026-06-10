/**
 * Client-generated UUIDs for primary keys. No native import, so this stays
 * usable from the Node-tested query layer.
 *
 * Web Crypto's `randomUUID` is used where available (Node — tests — and web),
 * but Expo Go's Hermes runtime ships no `crypto` global, so we fall back to an
 * RFC-4122 v4 generator. These are local row ids, not security tokens, so the
 * fallback's randomness is more than sufficient.
 */
export function newId(): string {
  const webCrypto = globalThis.crypto;
  if (webCrypto && typeof webCrypto.randomUUID === 'function') {
    return webCrypto.randomUUID();
  }
  return uuidV4Fallback();
}

function uuidV4Fallback(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}
