import { describe, expect, it } from 'vitest';

import { ThemeModeContext } from '@/context/theme-mode/ThemeModeContext';

describe('ThemeModeContext', () => {
  it('creates the theme mode context', () => {
    expect(ThemeModeContext).toBeDefined();
  });

  it('provides a context provider and consumer', () => {
    expect(ThemeModeContext.Provider).toBeDefined();
    expect(ThemeModeContext.Consumer).toBeDefined();
  });
});
