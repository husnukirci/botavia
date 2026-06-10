import { httpToOutcome, resultToOutcome } from '@/identification/outcome';
import type { IdentificationResult } from '@/identification/schema';

const identified: IdentificationResult = {
  isPlant: true,
  candidates: [{ commonName: 'Pothos', botanicalName: 'Epipremnum aureum', confidence: 'high' }],
  careProfile: null,
};

describe('resultToOutcome', () => {
  it('maps a not-a-plant result', () => {
    expect(resultToOutcome({ isPlant: false, candidates: [], careProfile: null })).toEqual({
      status: 'not_plant',
    });
  });

  it('treats a plant with no candidates as an error', () => {
    expect(resultToOutcome({ isPlant: true, candidates: [], careProfile: null })).toEqual({
      status: 'error',
    });
  });

  it('maps a plant with candidates to identified', () => {
    const outcome = resultToOutcome(identified);
    expect(outcome.status).toBe('identified');
  });
});

describe('httpToOutcome', () => {
  it('validates and maps a 200 body', () => {
    expect(httpToOutcome(200, identified, null).status).toBe('identified');
  });

  it('returns error when the 200 body fails validation', () => {
    expect(httpToOutcome(200, { isPlant: 'yes' }, null)).toEqual({ status: 'error' });
  });

  it('maps 429 with a Retry-After header', () => {
    expect(httpToOutcome(429, { error: 'rate_limited' }, '3600')).toEqual({
      status: 'rate_limited',
      retryAfterSeconds: 3600,
    });
  });

  it('maps 429 without a usable Retry-After to null', () => {
    expect(httpToOutcome(429, {}, null)).toEqual({
      status: 'rate_limited',
      retryAfterSeconds: null,
    });
  });

  it('maps other statuses to error', () => {
    expect(httpToOutcome(502, { error: 'identification_failed' }, null)).toEqual({
      status: 'error',
    });
  });
});
