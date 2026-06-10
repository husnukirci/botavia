/**
 * A provider that returns a fixed outcome after a short, cancellable delay. Used
 * in tests to drive every branch, and as the default in development so the whole
 * identification flow works without a deployed Worker.
 */
import type {
  IdentificationOutcome,
  IdentificationProvider,
  IdentifyInput,
} from '@/identification/types';

const DEFAULT_OUTCOME: IdentificationOutcome = {
  status: 'identified',
  candidates: [
    { commonName: 'Swiss cheese plant', botanicalName: 'Monstera deliciosa', confidence: 'high' },
    {
      commonName: 'Split-leaf philodendron',
      botanicalName: 'Thaumatophyllum bipinnatifidum',
      confidence: 'low',
    },
  ],
  careProfile: {
    commonName: 'Swiss cheese plant',
    botanicalName: 'Monstera deliciosa',
    family: 'Araceae',
    light: 'Bright, indirect',
    waterFrequencyDays: 7,
    waterAmount: 'Until it drains',
    soil: 'Well-draining aroid mix',
    tips: 'Let the top inch of soil dry out before watering.',
    background: 'A climbing aroid from Central American rainforests.',
  },
};

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

export class MockProvider implements IdentificationProvider {
  constructor(
    private readonly outcome: IdentificationOutcome = DEFAULT_OUTCOME,
    private readonly delayMs = 600,
  ) {}

  async identify(input: IdentifyInput): Promise<IdentificationOutcome> {
    await sleep(this.delayMs, input.signal);
    if (input.signal?.aborted) return { status: 'canceled' };
    return this.outcome;
  }
}
