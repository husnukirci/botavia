/**
 * The real provider: resizes the photo, base64-encodes it, and posts it to the
 * Worker (the only thing that talks to Claude — invariant #2/#5). Network and
 * cancellation failures normalize to typed outcomes so the flow can fall through
 * to manual entry (invariant #4).
 */
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { DEFAULT_LANGUAGE } from '@/identification/config';
import { getDeviceId } from '@/identification/device-id';
import { httpToOutcome } from '@/identification/outcome';
import type {
  IdentificationOutcome,
  IdentificationProvider,
  IdentifyInput,
} from '@/identification/types';

// Claude's vision sweet spot; also keeps the upload small and cheap.
const MAX_WIDTH = 1568;

async function toBase64Jpeg(uri: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  context.resize({ width: MAX_WIDTH });
  const image = await context.renderAsync();
  const result = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
  if (!result.base64) throw new Error('image encoding produced no base64');
  return result.base64;
}

export class ClaudeWorkerProvider implements IdentificationProvider {
  constructor(private readonly url: string) {}

  async identify(input: IdentifyInput): Promise<IdentificationOutcome> {
    if (input.signal?.aborted) return { status: 'canceled' };

    let image: string;
    try {
      image = await toBase64Jpeg(input.imageUri);
    } catch {
      return { status: 'error' };
    }

    const deviceId = await getDeviceId();

    try {
      const response = await fetch(this.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-device-id': deviceId },
        body: JSON.stringify({
          image,
          mediaType: 'image/jpeg',
          language: input.language ?? DEFAULT_LANGUAGE,
        }),
        signal: input.signal,
      });

      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }
      return httpToOutcome(response.status, body, response.headers.get('retry-after'));
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return { status: 'canceled' };
      // No network, DNS failure, timeout — treat as offline.
      return { status: 'offline' };
    }
  }
}
