import { describe, it, expect, vi, afterEach } from 'vitest';
afterEach(() => vi.restoreAllMocks());
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { useClickOutside } from '@/components/chartjs/hooks/useClickOutside';
it('handles outside clicks and removes listener', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const ref = { current: document.createElement('div') as HTMLDivElement | null };
  const callback = vi.fn();
  function Harness() {
    useClickOutside(ref, callback);
    return null;
  }
  try {
    act(() => root.render(createElement(Harness)));
    ref.current?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    document.dispatchEvent(new MouseEvent('mousedown'));
    expect(callback).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new MouseEvent('mousedown'));
    ref.current = null;
    document.dispatchEvent(new MouseEvent('mousedown'));
    expect(callback).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount());
    host.remove();
  }
  document.dispatchEvent(new MouseEvent('mousedown'));
  expect(callback).toHaveBeenCalledTimes(1);
});
