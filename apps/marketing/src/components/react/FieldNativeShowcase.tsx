import React, { useState } from 'react';
import { View } from 'react-native';
import { TextField, TextArea, ThemeProvider } from 'radix-native-ui';
import { MagnifierIcon } from '@solar-icons/react/linear/magnifier';
import { useSiteAppearance } from './use-site-appearance';

/** The library's real TextField/TextArea, rendered through react-native-web. */
const FieldNativeShowcase = () => {
  const appearance = useSiteAppearance();
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');

  return (
    <ThemeProvider accentColor="indigo" grayColor="mauve" appearance={appearance}>
      <View style={{ width: '100%', gap: 20, padding: 4 }}>
        <View style={{ flexDirection: 'row', gap: 20 }}>
          <View style={{ flex: 1 }}>
            <TextField variant="filled" label="Display name" placeholder="Junior" message="This is how people see you." />
          </View>
          <View style={{ flex: 1 }}>
            <TextField variant="filled" label="Email" defaultValue="junior@example.com" message="We'll only use this for account mail." />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 20 }}>
          <View style={{ flex: 1 }}>
            <TextField variant="floating" label="Project name" placeholder=" " />
          </View>
          <View style={{ flex: 1 }}>
            <TextField variant="floating" label="Project name" defaultValue="Design system" />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 20 }}>
          <View style={{ flex: 1 }}>
            <TextField variant="outline" label="Email" defaultValue="not-an-email" error="Enter a valid email address." />
          </View>
          <View style={{ flex: 1 }}>
            <TextField variant="outline" label="Username" defaultValue="junior" status="success" message="That username is available." />
          </View>
        </View>

        <TextField variant="underline" largeText label="What should we call you?" placeholder="Your name"
          value={name} onChangeText={setName} message="One question, one field. You can change it later." />

        <View style={{ flexDirection: 'row', gap: 20 }}>
          <View style={{ flex: 1 }}>
            <TextField variant="search" placeholder="Search components">
              <TextField.Slot>
                <View style={{ width: 20, alignItems: 'center', justifyContent: 'center' }}>
                  <MagnifierIcon size={16} color="currentColor" />
                </View>
              </TextField.Slot>
            </TextField>
          </View>
          <View style={{ flex: 1 }}>
            <TextArea variant="filled" label="Bio" placeholder="Write a short bio…" maxLength={280} counter />
          </View>
        </View>

        <TextArea variant="underline" label="Short bio" rows={2} value={bio} onChangeText={setBio}
          maxLength={120} counter message="One rule, no box." />
      </View>
    </ThemeProvider>
  );
};

export default FieldNativeShowcase;
