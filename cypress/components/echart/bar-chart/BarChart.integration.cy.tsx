/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseBarChart from '@/components/echarts/components/bar-chart/base/BaseBarChart';
import type { BarChartEffect } from '@/components/echarts/components/bar-chart/BarChart.types';

import { BarChart } from '@/components/echarts/components';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];
const mockData = { data: { labels, series } };
const getBarChart = () => cy.get('[data-testid="echarts-bar-chart-test-id"]');
const getRenderedChart = () => getBarChart().find('canvas, svg').first();

const effects: BarChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

describe('ECharts BarChart — Integration', () => {
  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<BarChart {...mockData} effect={effect} />);
      getBarChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });

  it('renders multiple series', () => {
    cy.customMount(<BarChart {...mockData} />);
    getRenderedChart().should('exist');
  });

  it('renders a single point', () => {
    cy.customMount(
      <BarChart data={{ labels: ['Jan'], series: [{ label: 'Revenue', data: [30] }] }} />,
    );
    getRenderedChart().should('exist');
  });

  it('renders empty data safely', () => {
    cy.customMount(<BarChart data={{ labels: [], series: [] }} />);
    getBarChart().should('exist');
  });

  it('renders horizontal bars', () => {
    cy.customMount(<BarChart {...mockData} options={{ horizontal: true }} />);
    getBarChart().should('have.attr', 'data-orientation', 'horizontal');
    getRenderedChart().should('exist');
  });

  it('renders vertical bars', () => {
    cy.customMount(<BarChart {...mockData} options={{ horizontal: false }} />);
    getBarChart().should('have.attr', 'data-orientation', 'vertical');
    getRenderedChart().should('exist');
  });

  it('applies wrapper and renderer styles', () => {
    cy.customMount(
      <BarChart
        {...mockData}
        className="custom-bar-chart"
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
    getBarChart().should('have.class', 'custom-bar-chart').and('have.css', 'padding', '20px');
    getRenderedChart().should('exist');
  });

  it('renders custom series and semantic colors', () => {
    cy.customMount(
      <BarChart
        data={{
          labels: labels,
          series: [
            {
              ...series[0]!,
              color: 'var(--bar-test-color)',
              borderRadius: 4,
              barWidth: 18,
              stack: 'total',
            },
          ],
        }}
        customStyles={{
          wrapper: css`
            --bar-test-color: #e11d48;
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

  it('renders with empty palette', () => {
    cy.customMount(<BarChart {...mockData} colors={{ series: [] }} />);
    getRenderedChart().should('exist');
  });

  it('renders custom options and crosshair', () => {
    cy.customMount(
      <BarChart
        {...mockData}
        effect="bounce"
        options={{
          animation: false,
          dataZoom: [{ type: 'inside' }],
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: false,
          crosshair: true,
          barWidth: 20,
          chartBackground: '#f8fafc',
        }}
      />,
    );
    getRenderedChart().should('exist');
  });

  it('supports explicit download placement', () => {
    cy.customMount(<BarChart {...mockData} showDownload downloadPlacement="top-right" />);
    cy.contains('Download').should('be.visible');
  });

  it('renders base component without optional props', () => {
    cy.customMount(<BaseBarChart {...mockData} />);
    getBarChart().should('have.attr', 'data-effect', 'none');
    getRenderedChart().should('exist');
  });

  it('renders base component with explicit options and styles', () => {
    cy.customMount(
      <BaseBarChart
        {...mockData}
        effect="bounce"
        options={{ horizontal: true }}
        customStyles={{
          wrapper: css`
            padding: 8px;
          `,
          chart: css`
            opacity: 1;
          `,
        }}
        rendererCustomStyles={{
          chart: css`
            opacity: 0.9;
          `,
        }}
      />,
    );
    getRenderedChart().should('exist');
  });

  it('renders with explicit chartId', () => {
    cy.customMount(<BarChart {...mockData} chartId="custom-bar-chart" />);
    getRenderedChart().should('exist');
  });
});
