import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '../../../theme/ThemeProvider';
import { TextField } from '../TextField';
import { TextArea } from '../TextArea';

const wrap = (node: React.ReactElement) => <ThemeProvider>{node}</ThemeProvider>;

describe('modern TextField variants', () => {
  const variants = ['surface', 'soft', 'outline', 'filled', 'underline', 'floating', 'search'] as const;

  it.each(variants)('renders the %s variant with a label and helper message', (variant) => {
    const { getByPlaceholderText, getByText } = render(
      wrap(
        <TextField
          variant={variant}
          label="Display name"
          placeholder="Your name"
          message="This is how people see you."
        />
      )
    );

    expect(getByPlaceholderText('Your name')).toBeTruthy();
    expect(getByText('Display name')).toBeTruthy();
    expect(getByText('This is how people see you.')).toBeTruthy();
  });

  it('shows a character counter and semantic error message', () => {
    const { getByText } = render(
      wrap(
        <TextField
          variant="underline"
          label="Username"
          value="junior"
          maxLength={20}
          counter
          status="error"
          message="That name is taken."
        />
      )
    );

    expect(getByText('6 / 20')).toBeTruthy();
    expect(getByText('That name is taken.')).toBeTruthy();
  });
});

describe('modern TextArea variants', () => {
  const variants = ['surface', 'soft', 'outline', 'filled', 'underline', 'floating'] as const;

  it.each(variants)('renders the %s variant with a label and helper message', (variant) => {
    const { getByPlaceholderText, getByText } = render(
      wrap(
        <TextArea
          variant={variant}
          label="Bio"
          placeholder="Write a bio"
          message="Shown on your profile."
        />
      )
    );

    expect(getByPlaceholderText('Write a bio')).toBeTruthy();
    expect(getByText('Bio')).toBeTruthy();
    expect(getByText('Shown on your profile.')).toBeTruthy();
  });

  it('shows a character counter on the underline variant', () => {
    const { getByText } = render(
      wrap(<TextArea variant="underline" value="Hello" maxLength={280} counter />)
    );

    expect(getByText('5 / 280')).toBeTruthy();
  });
});
