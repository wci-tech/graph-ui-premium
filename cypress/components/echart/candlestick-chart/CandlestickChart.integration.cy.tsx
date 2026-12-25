/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import { CandlestickChart } from '@/components/echarts/components';

const labels = ['2026-01-05', '2026-01-06', '2026-01-07'];
const points = [
  { t: labels[0]!, o: 100, h: 120, l: 95, c: 115, v: 1000 },
  { t: labels[1]!, o: 115, h: 125, l: 100, c: 105, v: 1500 },
  { t: labels[2]!, o: 105, h: 110, l: 98, c: 105, v: 800 },
];
const mockData = { data: { labels, series: points } };
const getChart = () => cy.get('[data-testid="echarts-candlestick-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas, svg').first();

import BaseCandlestickChart from '@/components/echarts/components/candlestick-chart/base/BaseCandlestickChart';
import type { CandlestickChartEffect } from '@/components/echarts/components/candlestick-chart/CandlestickChart.types';

const effects: CandlestickChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

describe('ECharts CandlestickChart — Integration', () => {
  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<CandlestickChart {...mockData} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });

  it('renders BaseCandlestickChart directly with defaults', () => {
    cy.customMount(<BaseCandlestickChart {...mockData} />);
    getRenderedChart().should('exist');
    getChart().should('have.attr', 'data-effect', 'none');
  });

  it('renders a single candle', () => {
    cy.customMount(
      <CandlestickChart data={{ labels: labels.slice(0, 1), series: points.slice(0, 1) }} />,
    );
    getRenderedChart().should('exist');
  });

  it('handles empty data', () => {
    cy.customMount(<CandlestickChart data={{ labels: [], series: [] }} />);
    getChart().should('exist');
  });

  it('applies custom wrapper and renderer styles', () => {
    cy.customMount(
      <CandlestickChart
        {...mockData}
        className="custom-candlestick"
        customStyles={{
          wrapper: css`
            padding: 20px;
          `,
          chart: css`
            opacity: 1;
          `,
        }}
        rendererCustomStyles={{
          container: css`
            margin-top: 12px;
          `,
          chart: css`
            min-width: 100px;
          `,
        }}
      />,
    );
    getChart().should('have.class', 'custom-candlestick');
    getChart().should('have.css', 'padding', '20px');
    getChart().should('have.css', 'margin-top', '12px');
    getRenderedChart().should('exist');
  });

  it('renders custom semantic colors', () => {
    cy.customMount(
      <CandlestickChart
        {...mockData}
        customStyles={{
          wrapper: css`
            --candle-up: #16a34a;
          `,
        }}
        colors={{
          up: 'var(--candle-up)',
          down: '#dc2626',
          unchanged: '#64748b',
          volumeUp: '#16a34a',
          volumeDown: '#dc2626',
          axisText: '#111827',
          axisLine: '#64748b',
          grid: '#e2e8f0',
          crosshair: '#334155',
          crosshairLabelBackground: '#334155',
          crosshairLabelText: '#ffffff',
          tooltipBackground: '#ffffff',
          tooltipText: '#111827',
          tooltipBorder: '#64748b',
        }}
      />,
    );
    getRenderedChart().should('exist');
  });

  it('renders custom options with animation and crosshair', () => {
    cy.customMount(
      <CandlestickChart
        {...mockData}
        effect="bounce"
        options={{
          animation: false,
          crosshair: true,
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: false,
          timeUnit: 'day',
          fontSize: { x: 12, y: 14 },
        }}
      />,
    );
    getRenderedChart().should('exist');
  });

  it('renders custom animation without an effect', () => {
    cy.customMount(<CandlestickChart {...mockData} options={{ animation: false }} />);
    getRenderedChart().should('exist');
  });

  it('supports explicit download placement', () => {
    cy.customMount(<CandlestickChart {...mockData} showDownload downloadPlacement="top-right" />);
    cy.contains('Download').should('be.visible');
  });

  it('renders with explicit chartId', () => {
    cy.customMount(<CandlestickChart {...mockData} chartId="custom-candlestick" />);
    getRenderedChart().should('exist');
  });
});
