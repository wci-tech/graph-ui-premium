import { describe, it, expect, vi, afterEach } from 'vitest';
afterEach(() => vi.restoreAllMocks());
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { useChartDownload } from '@/components/chartjs/hooks/useChartDownload';
import { createSvgDownloadUrl } from '@/components/chartjs/utils/ChartJS.utils';
vi.mock('@/components/chartjs/utils/ChartJS.utils', () => ({
  createSvgDownloadUrl: vi.fn(() => 'blob:test'),
}));
it('downloads all formats and ignores missing canvas', () => {
  const root = createRoot(document.createElement('div'));
  const ref = { current: null as HTMLCanvasElement | null };
  let result: ReturnType<typeof useChartDownload> | undefined;
  function Harness() {
    result = useChartDownload(ref);
    return null;
  }
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const revoke = vi.fn();
  const original = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revoke });
  try {
    act(() => root.render(createElement(Harness)));
    result?.handleDownload('png');
    expect(click).not.toHaveBeenCalled();
    ref.current = document.createElement('canvas');
    const data = vi.spyOn(ref.current, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
    result?.handleDownload('png');
    result?.handleDownload('jpg');
    result?.handleDownload('svg');
    expect(data).toHaveBeenCalledWith('image/png');
    expect(data).toHaveBeenCalledWith('image/jpeg');
    expect(createSvgDownloadUrl).toHaveBeenCalledWith(ref.current);
    expect(click).toHaveBeenCalledTimes(3);
    expect(revoke).toHaveBeenCalledWith('blob:test');
  } finally {
    act(() => root.unmount());
    if (original) Object.defineProperty(URL, 'revokeObjectURL', original);
    else Reflect.deleteProperty(URL, 'revokeObjectURL');
  }
});
