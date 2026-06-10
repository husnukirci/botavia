import { MockProvider } from '@/identification/mock-provider';
import type { IdentificationOutcome } from '@/identification/types';

describe('MockProvider', () => {
  it('returns its configured outcome', async () => {
    const outcome: IdentificationOutcome = { status: 'not_plant' };
    const provider = new MockProvider(outcome, 0);
    expect(await provider.identify({ imageUri: 'file:///x.jpg' })).toEqual(outcome);
  });

  it('returns canceled when the signal aborts', async () => {
    const provider = new MockProvider(
      { status: 'identified', candidates: [], careProfile: null },
      50,
    );
    const controller = new AbortController();
    const pending = provider.identify({ imageUri: 'file:///x.jpg', signal: controller.signal });
    controller.abort();
    expect(await pending).toEqual({ status: 'canceled' });
  });
});
