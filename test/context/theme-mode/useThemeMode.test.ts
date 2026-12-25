import { useContext } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ThemeModeContext } from '@/context/theme-mode/ThemeModeContext';
import type { ThemeModeContextType } from '@/context/theme-mode/ThemeMode.types';
import { useThemeMode } from '@/context/theme-mode/useThemeMode';

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof ReactModule>();

  return {
    ...actual,
    useContext: vi.fn(),
  };
});

import type * as ReactModule from 'react';

describe('useThemeMode', () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it('returns the theme mode context', () => {
    const context = {
      mode: 'light',
    } as ThemeModeContextType;

    vi.mocked(useContext).mockReturnValue(context);

    expect(useThemeMode()).toBe(context);
    expect(useContext).toHaveBeenCalledWith(ThemeModeContext);
  });

  it('returns the dark theme mode context', () => {
    const context = {
      mode: 'dark',
    } as ThemeModeContextType;

    vi.mocked(useContext).mockReturnValue(context);

    expect(useThemeMode()).toBe(context);
    expect(useContext).toHaveBeenCalledWith(ThemeModeContext);
  });

  it('throws an error when used outside ThemeModeProvider', () => {
    vi.mocked(useContext).mockReturnValue(null);

    expect(() => useThemeMode()).toThrow('useThemeMode must be used within ThemeModeProvider');

    expect(useContext).toHaveBeenCalledWith(ThemeModeContext);
  });
});
