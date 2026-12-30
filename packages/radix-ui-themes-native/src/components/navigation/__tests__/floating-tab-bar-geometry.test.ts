import {
  detectTabZone,
  detectEnabledTabZone,
  clampPillCenter,
  pillTranslateFor,
  computeCapsuleWidth,
  getNextEnabledTabValue,
  type FloatingTabBarZone,
} from '../FloatingTabBar';
import {
  FLOATING_TAB_BAR_METRICS,
  computeInnerPillRadius,
} from '../floatingTabBarShared';

// Pure geometry & keyboard helpers (no React required)

const zones = (
  specs: Array<number | { width: number; disabled?: boolean }>,
  start = 0
): FloatingTabBarZone[] => {
  let x = start;
  return specs.map((spec, i) => {
    const width = typeof spec === 'number' ? spec : spec.width;
    const disabled = typeof spec === 'number' ? false : Boolean(spec.disabled);
    const z: FloatingTabBarZone = { value: `tab${i}`, x, width, disabled };
    x += width;
    return z;
  });
};

describe('detectTabZone & detectEnabledTabZone', () => {
  const layouts = zones([80, { width: 80, disabled: true }, 80]);

  it('finds the zone containing the finger', () => {
    expect(detectTabZone(layouts, 40)).toBe(0);
    expect(detectTabZone(layouts, 120)).toBe(1);
    expect(detectTabZone(layouts, 200)).toBe(2);
  });

  it('skips disabled zones in detectEnabledTabZone', () => {
    expect(detectEnabledTabZone(layouts, 40)).toBe(0);
    expect(detectEnabledTabZone(layouts, 120)).toBe(-1);
    expect(detectEnabledTabZone(layouts, 200)).toBe(2);
  });

  it('treats shared boundaries as belonging to the earlier zone', () => {
    expect(detectTabZone(layouts, 80)).toBe(0);
    expect(detectTabZone(layouts, 159.9)).toBe(1);
  });

  it('returns -1 outside the bar or when empty', () => {
    expect(detectTabZone(layouts, -5)).toBe(-1);
    expect(detectTabZone(layouts, 241)).toBe(-1);
    expect(detectTabZone([], 10)).toBe(-1);
  });

  it('handles offset bars cleanly', () => {
    const offset = zones([60, 60], 100);
    expect(detectTabZone(offset, 130)).toBe(0);
    expect(detectTabZone(offset, 99)).toBe(-1);
  });
});

describe('clampPillCenter & pillTranslateFor', () => {
  it('keeps a position between the first and last centers', () => {
    expect(clampPillCenter(120, 40, 200)).toBe(120);
    expect(clampPillCenter(10, 40, 200)).toBe(40);
    expect(clampPillCenter(999, 40, 200)).toBe(200);
  });

  it('collapses a degenerate/inverted range to the last center', () => {
    expect(clampPillCenter(100, 200, 40)).toBe(40);
    expect(clampPillCenter(100, 40, 40)).toBe(40);
  });

  it('centers the pill on a tab center', () => {
    expect(pillTranslateFor(100, 40)).toBe(80);
    expect(pillTranslateFor(40, 30)).toBe(25);
    expect(pillTranslateFor(10, 40)).toBe(-10);
  });
});

describe('computeCapsuleWidth & computeInnerPillRadius', () => {
  const m3 = FLOATING_TAB_BAR_METRICS[3];

  it('uses full tab width for dock and pill variants', () => {
    expect(computeCapsuleWidth(85, 'dock', m3)).toBe(85);
    expect(computeCapsuleWidth(85, 'pill', m3)).toBe(85);
  });

  it('caps wide icon rails proportionally in icons variant', () => {
    expect(computeCapsuleWidth(170, 'icons', m3)).toBe(Math.round(m3.iconOnlyHeight * 1.75));
    expect(computeCapsuleWidth(60, 'icons', m3)).toBe(60);
  });

  it('computes concentric inner radius from outer radius and bar padding', () => {
    expect(computeInnerPillRadius('full', 9999, 5)).toBe(9999);
    expect(computeInnerPillRadius('none', 0, 5)).toBe(0);
    expect(computeInnerPillRadius('large', 16, 5)).toBe(11);
    expect(computeInnerPillRadius('small', 6, 5)).toBe(4);
  });
});

describe('getNextEnabledTabValue', () => {
  const layouts = zones([80, { width: 80, disabled: true }, 80, 80]);

  it('skips disabled tabs and wraps around', () => {
    expect(getNextEnabledTabValue(layouts, 'tab0', 'next')).toBe('tab2');
    expect(getNextEnabledTabValue(layouts, 'tab2', 'prev')).toBe('tab0');
    expect(getNextEnabledTabValue(layouts, 'tab3', 'next')).toBe('tab0');
    expect(getNextEnabledTabValue(layouts, 'tab0', 'prev')).toBe('tab3');
    expect(getNextEnabledTabValue(layouts, 'tab2', 'first')).toBe('tab0');
    expect(getNextEnabledTabValue(layouts, 'tab0', 'last')).toBe('tab3');
  });

  it('returns null if every tab is disabled', () => {
    const allDisabled = zones([{ width: 80, disabled: true }]);
    expect(getNextEnabledTabValue(allDisabled, 'tab0', 'next')).toBeNull();
  });
});
