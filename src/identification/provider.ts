/**
 * Resolves the identification provider for the running app. With a Worker URL
 * configured it uses the real Claude-backed provider; otherwise it falls back to
 * the mock so the flow is usable in development (CLAUDE.md / ADR-006).
 */
import { ClaudeWorkerProvider } from '@/identification/claude-worker-provider';
import { IDENTIFY_URL } from '@/identification/config';
import { MockProvider } from '@/identification/mock-provider';
import type { IdentificationProvider } from '@/identification/types';

let provider: IdentificationProvider | null = null;

export function getIdentificationProvider(): IdentificationProvider {
  if (!provider) {
    provider = IDENTIFY_URL ? new ClaudeWorkerProvider(IDENTIFY_URL) : new MockProvider();
  }
  return provider;
}

/** Whether identification is backed by the real Worker (vs the dev mock). */
export const isIdentificationConfigured = IDENTIFY_URL !== null;
