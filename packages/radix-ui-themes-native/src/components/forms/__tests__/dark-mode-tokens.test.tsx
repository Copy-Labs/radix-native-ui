import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '../../../theme/ThemeProvider';
import { Switch } from '../Switch';
import { Checkbox } from '../Checkbox';

/**
 * Regression guard for the dark-mode sweep: components must resolve gray alpha
 * through `getGrayAlpha(theme, mode)`. Omitting mode silently returns the light
 * ramp, which looks like a broken surface in dark mode.
 */
describe('component dark-mode token routing', () => {
  it('Switch uses the dark gray-alpha ramp for its unchecked track border', () => {
    const { toJSON } = render(
      <ThemeProvider appearance="dark">
        <Switch />
      </ThemeProvider>
    );

    // gray.alpha.dark[7]; the light ramp would be hsla(0, 0%, 0%, 0.33).
    expect(JSON.stringify(toJSON())).toContain('hsla(0, 0%, 100%, 0.23)');
  });

  it('renders both selection controls in dark mode without light-ramp borders', () => {
    const { toJSON } = render(
      <ThemeProvider appearance="dark">
        <Switch />
        <Checkbox />
      </ThemeProvider>
    );

    const output = JSON.stringify(toJSON());
    expect(output).toContain('hsla(0, 0%, 100%');
    expect(output).not.toContain('hsla(0, 0%, 0%, 0.33)');
  });
});
