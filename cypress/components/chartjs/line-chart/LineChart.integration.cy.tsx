/** @jsxImportSource @emotion/react */
import BaseLineChart from '@/components/chartjs/components/line-chart/base/BaseLineChart';
import { css } from '@emotion/react';

import { LineChart } from '@/components/chartjs/components';
import type { LineChartEffect } from '@/components/chartjs/components/line-chart/LineChart.types';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];
const mockData = { labels, data: series };
const getLineChart = () => cy.get('[data-testid="line-chart-test-id"]');
const getRenderedChart = () => getLineChart().find('canvas').first();

const effects: LineChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

describe('ChartJS LineChart — Integration', () => {
  (['solid', 'smooth', 'dashed', 'dotted', 'stepped'] as const).forEach((appearance) => {
    it(`renders ${appearance} appearance`, () => {
      cy.customMount(<LineChart {...mockData} appearance={appearance} />);
      getLineChart().should('have.attr', 'data-appearance', appearance);
      getRenderedChart().should('exist');
    });
  });

  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<LineChart {...mockData} effect={effect} />);
      getLineChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });

  it('renders multiple series', () => {
    cy.customMount(<LineChart {...mockData} />);
    getRenderedChart().should('exist');
  });

  it('renders a single point', () => {
    cy.customMount(<LineChart labels={['Jan']} data={[{ label: 'Revenue', data: [30] }]} />);
    getRenderedChart().should('exist');
  });

  it('renders empty data safely', () => {
    cy.customMount(<LineChart labels={[]} data={[]} />);
    getLineChart().should('exist');
  });

  it('applies wrapper and renderer styles', () => {
    cy.customMount(
      <LineChart
        {...mockData}
        className="custom-line-chart"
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
    getLineChart()
      .should('have.class', 'custom-line-chart')
      .and('have.css', 'padding', '20px')
      .and('have.css', 'margin-top', '12px');
    getRenderedChart().should('exist');
  });

  it('renders custom series and semantic colors', () => {
    cy.customMount(
      <LineChart
        labels={labels}
        data={[
          {
            ...series[0]!,
            color: 'var(--line-test-line)',
            pointColor: '#ffffff',
            pointRadius: 4,
            borderWidth: 3,
            pointHoverRadius: 6,
            tension: 0.2,
          },
        ]}
        customStyles={{
          wrapper: css`
            --line-test-line: #e11d48;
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
    cy.customMount(<LineChart {...mockData} colors={{ series: [] }} />);
    getRenderedChart().should('exist');
  });

  it('renders custom chart options and crosshair', () => {
    cy.customMount(
      <LineChart
        {...mockData}
        effect="bounce"
        options={{
          animation: { duration: 0 },
          showLegend: true,
          boldLabels: true,
          isBoxVisible: false,
          crosshair: true,
          scales: { y: { stacked: true }, x: { grid: { display: false } } },
        }}
      />,
    );
    getRenderedChart().should('exist');
  });

  it('supports explicit download placement', () => {
    cy.customMount(<LineChart {...mockData} showDownload downloadPlacement="top-right" />);
    cy.contains('Download').should('be.visible');
  });

  it('renders base chart with default props', () => {
    cy.customMount(<BaseLineChart {...mockData} />);
    getLineChart().should('have.attr', 'data-appearance', 'solid');
    getRenderedChart().should('exist');
  });

  it('renders base chart with explicit renderer styles and effect', () => {
    cy.customMount(
      <BaseLineChart
        {...mockData}
        effect="bounce"
        appearance="stepped"
        options={{ crosshair: true }}
        customStyles={{
          chart: css`
            opacity: 1;
          `,
        }}
        rendererCustomStyles={{
          container: css`
            padding: 8px;
          `,
          chart: css`
            opacity: 1;
          `,
        }}
      />,
    );
    getLineChart().should('have.attr', 'data-effect', 'bounce');
    getLineChart().should('have.attr', 'data-crosshair', 'true');
    getRenderedChart().should('exist');
  });

  it('supports per-series appearance overrides', () => {
    cy.customMount(
      <LineChart
        labels={labels}
        data={[
          { ...series[0]!, appearance: 'dotted' },
          { ...series[1]!, appearance: 'stepped' },
        ]}
        appearance="smooth"
      />,
    );
    getRenderedChart().should('exist');
  });
});
