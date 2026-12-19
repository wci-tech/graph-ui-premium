/**
 * Creates a cached text-color resolver for heatmap cells.
 * Composites translucent fills against the chart surface before comparing
 * the contrast of black and white labels.
 */
export const createHeatmapLabelColorResolver = (
  element: HTMLElement,
  resolveTextColor: (backgroundColor: string) => string,
  nativeBackground?: string,
): ((fill: string, opacity?: number) => string) => {
  const canvas = element.ownerDocument.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;

  const context = canvas.getContext('2d', { willReadFrequently: true });

  if (!context) return resolveTextColor;

  const backgrounds: string[] = [];

  for (let current: HTMLElement | null = element; current; current = current.parentElement) {
    backgrounds.unshift(getComputedStyle(current).backgroundColor);
  }

  // Start with the browser's default opaque canvas surface and apply ancestor
  // backgrounds in paint order, including the renderer's own background.
  context.fillStyle = 'var(--wci-white)';
  context.fillRect(0, 0, 1, 1);

  for (const background of backgrounds) {
    context.fillStyle = 'transparent';
    context.fillStyle = background;
    context.fillRect(0, 0, 1, 1);
  }

  if (nativeBackground) {
    context.fillStyle = 'transparent';
    context.fillStyle = nativeBackground;
    context.fillRect(0, 0, 1, 1);
  }

  const surface = context.getImageData(0, 0, 1, 1);
  const cache = new Map<string, string>();

  return (fill, opacity = 1) => {
    const key = `${fill}|${opacity}`;
    const cached = cache.get(key);

    if (cached !== undefined) return cached;

    context.putImageData(surface, 0, 0);
    context.fillStyle = 'transparent';
    context.fillStyle = fill;
    context.globalAlpha = opacity;
    context.fillRect(0, 0, 1, 1);
    context.globalAlpha = 1;

    const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;

    const labelColor = resolveTextColor(`rgb(${red}, ${green}, ${blue})`);

    cache.set(key, labelColor);

    return labelColor;
  };
};
