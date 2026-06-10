/**
 * A stable, opaque per-install identifier sent to the Worker for rate limiting
 * (ADR-014). Not PII — just a random UUID persisted in the document directory.
 * Generated once on first use.
 */
import { File, Paths } from 'expo-file-system';

import { newId } from '@/db/ids';

const FILE_NAME = 'device-id.txt';

export async function getDeviceId(): Promise<string> {
  const file = new File(Paths.document, FILE_NAME);
  if (file.exists) {
    const existing = (await file.text()).trim();
    if (existing) return existing;
  }
  const id = newId();
  if (!file.exists) file.create();
  file.write(id);
  return id;
}
