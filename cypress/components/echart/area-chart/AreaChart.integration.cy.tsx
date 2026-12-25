/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';

import { AreaChart } from '@/components/echarts/components';
import type { AreaChartEffect } from '@/components/echarts/components/area-chart/AreaChart.types';
import BaseAreaChart from '@/components/echarts/components/area-chart/base/BaseAreaChart';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];

const mockData = { data: { labels, series } };

const getAreaChart = () => cy.get('[data-testid="echarts-area-chart-test-id"]');

const getRenderedChart = () => getAreaChart().find('canvas, svg').first();

const effects: AreaChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

describe('ECharts AreaChart — Integration', () => {
  (['basic', 'smooth'] as const).forEach((appearance) => {
    it(`renders ${appearance} appearance`, () => {
      cy.customMount(<AreaChart {...mockData} appearance={appearance} />);

      getAreaChart().should('have.attr', 'data-appearance', appearance);
      getRenderedChart().should('exist');
    });
  });

  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<AreaChart {...mockData} effect={effect} />);

      getAreaChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });

  it('renders multiple series', () => {
    cy.customMount(<AreaChart {...mockData} />);

    getRenderedChart().should('exist');
  });

  it('renders a single point', () => {
    cy.customMount(
      <AreaChart
        data={{
          labels: ['Jan'],
          series: [{ label: 'Revenue', data: [30] }],
        }}
      />,
    );

    getRenderedChart().should('exist');
  });

  it('renders empty data safely', () => {
    cy.customMount(<AreaChart data={{ labels: [], series: [] }} />);

    getAreaChart().should('exist');
  });

  it('applies wrapper and renderer styles', () => {
    cy.customMount(
      <AreaChart
        {...mockData}
        className="custom-area-chart"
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
        }}
      />,
    );

    getAreaChart()
      .should('have.class', 'custom-area-chart')
      .and('have.css', 'padding', '20px')
      .and('have.css', 'margin-top', '12px');

    getRenderedChart().should('exist');
  });

  it('renders custom series and semantic colors', () => {
    cy.customMount(
      <AreaChart
        data={{
          labels,
          series: [
            {
              ...series[0]!,
              color: 'var(--area-test-line)',
              pointColor: '#ffffff',
              pointRadius: 4,
              borderWidth: 3,
            },
          ],
        }}
        customStyles={{
          wrapper: css`
            --area-test-line: #e11d48;
          `,
        }}
        colors={{
          series: ['#2563eb'],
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

  it('renders with empty palette and default colors', () => {
    cy.customMount(<AreaChart {...mockData} colors={{ series: [] }} />);

    getRenderedChart().should('exist');
  });

  it('renders custom chart options and crosshair', () => {
    cy.customMount(
      <AreaChart
        {...mockData}
        effect="bounce"
        options={{
          animation: false,
          showLegend: true,
          boldLabels: true,
          isBoxVisible: false,
          crosshair: true,
          backgroundColor: '#f8fafc',
          dataZoom: [{ type: 'inside' }, { type: 'slider' }],
        }}
      />,
    );

    getRenderedChart().should('exist');
  });

  it('supports explicit download placement', () => {
    cy.customMount(<AreaChart {...mockData} showDownload downloadPlacement="top-right" />);

    cy.contains('Download').should('be.visible');
  });

  it('renders with explicit chartId', () => {
    cy.customMount(<AreaChart {...mockData} chartId="custom-area-chart" />);

    getRenderedChart().should('exist');
  });

  it('renders BaseAreaChart with default effect when effect is omitted', () => {
    cy.customMount(<BaseAreaChart {...mockData} />);

    getAreaChart().should('have.attr', 'data-effect', 'none');
    getRenderedChart().should('exist');
  });
});
