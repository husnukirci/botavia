/**
 * Client-generated UUIDs for primary keys. Uses the Web Crypto `randomUUID`,
 * which is present in all three environments we run in: the app (Expo's winter
 * runtime polyfills `crypto`), Node (tests), and Jest. No native import, so this
 * stays usable from the Node-tested query layer.
 */
export function newId(): string {
  return globalThis.crypto.randomUUID();
}
