import { fireEvent, render } from '@testing-library/react-native';

import { SuggestionView, type SuggestionViewProps } from '@/identification/suggestion-view';
import type { IdentificationOutcome } from '@/identification/types';

// expo-image pulls in a native module; a host-component stub is enough here.
jest.mock('expo-image', () => ({ Image: 'Image' }));

// Note: this file keeps a single async render. RNTL 14's async render commits
// only the first render per test under jest-expo + React 19 (overlapping act),
// so the degraded branches (not_plant / offline / rate_limited) are covered at
// the logic level in outcome.test.ts rather than re-rendered here.

const identified: IdentificationOutcome = {
  status: 'identified',
  candidates: [
    { commonName: 'Monstera', botanicalName: 'Monstera deliciosa', confidence: 'high' },
    { commonName: 'Philodendron', botanicalName: null, confidence: 'low' },
  ],
  careProfile: {
    commonName: 'Monstera',
    botanicalName: 'Monstera deliciosa',
    family: 'Araceae',
    light: 'Bright, indirect',
    waterFrequencyDays: 7,
    waterAmount: null,
    soil: null,
    tips: null,
    background: null,
  },
};

const props: SuggestionViewProps = {
  outcome: identified,
  photoUri: 'file:///x.jpg',
  selected: 0,
  onSelect: jest.fn(),
  onApply: jest.fn(),
  onApplyAndEdit: jest.fn(),
  onManual: jest.fn(),
  onRetry: jest.fn(),
  onTryAnother: jest.fn(),
};

it('shows candidates and care, and wires apply / edit / select', async () => {
  const view = await render(<SuggestionView {...props} />);

  expect(view.getByText('Monstera')).toBeOnTheScreen();
  expect(view.getByText('Monstera deliciosa')).toBeOnTheScreen();
  expect(view.getByText('Philodendron')).toBeOnTheScreen();
  expect(view.getByText('7 days')).toBeOnTheScreen(); // care preview

  fireEvent.press(view.getByText('Apply'));
  expect(props.onApply).toHaveBeenCalledTimes(1);

  fireEvent.press(view.getByText('Apply & edit'));
  expect(props.onApplyAndEdit).toHaveBeenCalledTimes(1);

  fireEvent.press(view.getByText('Not my plant'));
  expect(props.onManual).toHaveBeenCalledTimes(1);

  fireEvent.press(view.getAllByRole('radio')[1]!);
  expect(props.onSelect).toHaveBeenCalledWith(1);
});
