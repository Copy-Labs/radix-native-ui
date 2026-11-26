import React, { useState } from 'react';
import { FloatingTabBar, ThemeProvider } from 'radix-native-ui';
import { HomeIcon } from '@solar-icons/react/linear/home';
import { CalendarIcon } from '@solar-icons/react/linear/calendar';
import { BellIcon } from '@solar-icons/react/linear/bell';
import { UserIcon } from '@solar-icons/react/linear/user';
import { useSiteAppearance } from './use-site-appearance';

/** The published FloatingTabBar rendered through react-native-web. */
const TabBarNativeShowcase = () => {
  const appearance = useSiteAppearance();
  const [tab, setTab] = useState('home');
  const [railTab, setRailTab] = useState('home');
  const [pillTab, setPillTab] = useState('home');

  const items = (prefix: string) => [
    <FloatingTabBar.Item key={`${prefix}-home`} value="home" label="Home" icon={<HomeIcon />} />,
    <FloatingTabBar.Item key={`${prefix}-calendar`} value="calendar" label="Calendar" icon={<CalendarIcon />} />,
    <FloatingTabBar.Item key={`${prefix}-alerts`} value="alerts" label="Alerts" icon={<BellIcon />} badge={3} />,
    <FloatingTabBar.Item key={`${prefix}-you`} value="you" label="You" icon={<UserIcon />} />,
  ];

  const variants: Array<{ name: string; value: string; setter: (v: string) => void }> = [
    { name: 'dock', value: tab, setter: setTab },
    { name: 'icons', value: railTab, setter: setRailTab },
    { name: 'pill', value: pillTab, setter: setPillTab },
  ];

  return (
    <ThemeProvider accentColor="indigo" grayColor="mauve" radius="full" appearance={appearance}>
      <div className="native-showcase">
        {variants.map((v) => (
          <div key={v.name} className="native-variant">
            <div className="native-variant-label">
              <code>variant="{v.name}"</code>
            </div>
            <div className="native-variant-demo">
              <FloatingTabBar.Root value={v.value} onValueChange={v.setter} variant={v.name as any}>
                {items(v.name)}
              </FloatingTabBar.Root>
            </div>
          </div>
        ))}
      </div>
    </ThemeProvider>
  );
};

export default TabBarNativeShowcase;
