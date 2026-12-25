/** @jsxImportSource @emotion/react */
import type { ComponentProps } from 'react';

import { css } from '@emotion/react';

import { BubbleChart } from '@/components/echarts/components';
import BaseBubbleChart from '@/components/echarts/components/bubble-chart/base/BaseBubbleChart';
import type { BubbleChartEffect } from '@/components/echarts/components/bubble-chart/BubbleChart.types';

const series: NonNullable<ComponentProps<typeof BubbleChart>['data']>['series'] = [
  {
    label: 'Revenue',
    data: [
      [10, 20, 8],
      [20, 35, 12],
    ],
  },
  {
    label: 'Forecast',
    data: [
      [15, 25, 10],
      [30, 40, 16],
    ],
  },
];

const mockData = { data: { series } };

const getBubbleChart = () => cy.get('[data-testid="echarts-bubble-chart-test-id"]');

const getRenderedChart = () => getBubbleChart().find('canvas').first();

const effects: BubbleChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

describe('ECharts BubbleChart — Integration', () => {
  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<BubbleChart {...mockData} effect={effect} />);

      getBubbleChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });

  it('renders base with omitted defaults', () => {
    cy.customMount(<BaseBubbleChart {...mockData} />);

    getBubbleChart().should('have.attr', 'data-effect', 'none');
    getRenderedChart().should('exist');
  });

  it('renders multiple datasets', () => {
    cy.customMount(<BubbleChart {...mockData} />);

    getRenderedChart().should('exist');
  });

  it('renders single point', () => {
    cy.customMount(
      <BubbleChart
        data={{
          series: [
            {
              label: 'Single',
              data: [[1, 2, 3]],
            },
          ],
        }}
      />,
    );

    getRenderedChart().should('exist');
  });

  it('handles empty data', () => {
    cy.customMount(<BubbleChart data={{ series: [] }} />);

    getBubbleChart().should('exist');
  });

  it('merges wrapper and renderer styles', () => {
    cy.customMount(
      <BubbleChart
        {...mockData}
        className="custom-bubble"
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
            opacity: 0.9;
          `,
        }}
      />,
    );

    getBubbleChart().should('have.class', 'custom-bubble');
    getBubbleChart().should('have.css', 'padding', '20px');
    getBubbleChart().should('have.css', 'margin-top', '12px');
    getRenderedChart().should('exist');
  });

  it('renders custom colors', () => {
    cy.customMount(
      <BubbleChart
        {...mockData}
        colors={{
          series: ['#2563eb', '#e11d48'],
          axisText: '#111827',
          axisLine: '#64748b',
          grid: '#e2e8f0',
          tooltipBackground: '#ffffff',
          tooltipText: '#111827',
          tooltipBorder: '#64748b',
        }}
      />,
    );

    getRenderedChart().should('exist');
  });

  it('renders empty palette', () => {
    cy.customMount(<BubbleChart {...mockData} colors={{ series: [] }} />);

    getRenderedChart().should('exist');
  });

  it('renders custom options', () => {
    cy.customMount(
      <BubbleChart
        {...mockData}
        effect="bounce"
        options={{
          animation: false,
          crosshair: true,
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: false,
          sizeMultiplier: 4,
          xAxisTitle: 'X',
          yAxisTitle: 'Y',
        }}
      />,
    );

    getBubbleChart().should('have.attr', 'data-crosshair', 'true');
    getRenderedChart().should('exist');
  });

  it('supports explicit download placement', () => {
    cy.customMount(<BubbleChart {...mockData} showDownload downloadPlacement="top-right" />);

    cy.contains('Download').should('be.visible');
  });

  it('renders explicit chartId and series', () => {
    cy.customMount(<BubbleChart series={series} chartId="custom-bubble" sizeMultiplier={5} />);

    getRenderedChart().should('exist');
  });

  it('renders datasets alias', () => {
    cy.customMount(<BubbleChart data={{ datasets: series, sizeMultiplier: 3 }} />);

    getRenderedChart().should('exist');
  });
});
