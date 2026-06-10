import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Route components live in app/; their tests live here so Expo Router's
// require.context never treats a test file as a route (its ignore list only
// covers +api/+html/+middleware, not *.test.*).
import HomeScreen from '../app/index';

// Static frame so SafeAreaView resolves insets without a live native context.
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe('HomeScreen', () => {
  it('renders the Botavia placeholder', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <HomeScreen />
      </SafeAreaProvider>,
    );

    expect(screen.getByText('Botavia')).toBeOnTheScreen();
    expect(screen.getByText('The way of plants.')).toBeOnTheScreen();
  });
});
