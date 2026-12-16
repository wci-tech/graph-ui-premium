import type { Plugin } from 'chart.js';

export const LegendSpacingPlugin: Plugin = {
  id: 'legendSpacing',

  beforeInit: (chart) => {
    const legend = chart.legend;

    if (!legend) {
      return;
    }

    const originalFit = legend.fit;

    legend.fit = function () {
      originalFit.call(this);

      if (this.options.display && this.options.position === 'top') {
        this.height += 16;
      }
    };
  },
};
