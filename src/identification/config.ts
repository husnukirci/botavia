/**
 * Identification configuration. The Worker URL is public (not a secret — the
 * key lives only in the Worker) and is injected at build time via an
 * EXPO_PUBLIC_ env var so it can differ per environment.
 *
 * When unset, the app uses the mock provider so the flow is fully exercisable in
 * development without a deployed Worker.
 */
const url = process.env.EXPO_PUBLIC_IDENTIFY_URL;

export const IDENTIFY_URL: string | null = url && url.length > 0 ? url : null;

export const DEFAULT_LANGUAGE = 'English';
