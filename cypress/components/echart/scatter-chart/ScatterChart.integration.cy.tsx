/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import ScatterChart from '@/components/echarts/components/scatter-chart/ScatterChart';
import type {
  ScatterChartProps,
  ScatterChartEffect,
} from '@/components/echarts/components/scatter-chart/ScatterChart.types';
import BaseScatterChart from '@/components/echarts/components/scatter-chart/base/BaseScatterChart';

const data: ScatterChartProps['data'] = {
  series: [
    {
      label: 'Series A',
      data: [
        [1, 2],
        [3, 4],
        [5, 6],
      ],
    },
    { label: 'Series B', data: [[2, 4]] },
  ],
};
const getChart = () => cy.get('[data-testid="echarts-scatter-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

const effects: ScatterChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

describe('ScatterChart — Integration', () => {
  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<ScatterChart data={data} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getCanvas().should('exist');
    });
  });
  it('renders multiple series', () => {
    cy.customMount(<ScatterChart data={data} />);
    getCanvas().should('exist');
  });
  it('renders a single point', () => {
    const single: ScatterChartProps['data'] = { series: [{ label: 'Single', data: [[1, 2]] }] };
    cy.customMount(<ScatterChart data={single} />);
    getCanvas().should('exist');
  });
  it('handles empty data', () => {
    cy.customMount(<ScatterChart data={{ series: [] }} />);
    getChart().should('exist');
  });
  it('supports custom colors and point options', () => {
    cy.customMount(
      <ScatterChart
        data={data}
        colors={{
          series: ['#2563eb', '#16a34a'],
          axisText: '#333333',
          axisLine: '#555555',
          grid: '#dddddd',
          tooltipBackground: '#222222',
          tooltipText: '#ffffff',
          tooltipBorder: '#444444',
        }}
        options={{
          pointRadius: 6,
          pointHoverRadius: 9,
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: true,
          chartBackground: '#ffffff',
          crosshair: true,
        }}
      />,
    );
    getCanvas().should('exist');
    getChart().should('have.attr', 'data-crosshair', 'true');
  });
  it('supports an empty palette', () => {
    cy.customMount(<ScatterChart data={data} colors={{ series: [] }} />);
    getCanvas().should('exist');
  });
  it('merges custom wrapper and renderer styles', () => {
    cy.customMount(
      <ScatterChart
        data={data}
        effect="bounce"
        className="custom-scatter"
        customStyles={{
          wrapper: css`
            padding: 20px;
          `,
          chart: css`
            opacity: 0.9;
          `,
        }}
        rendererCustomStyles={{
          container: css`
            margin-top: 12px;
          `,
          chart: css`
            opacity: 1;
          `,
        }}
      />,
    );
    getChart().should('have.class', 'custom-scatter').and('have.css', 'padding-top', '20px');
    getChart().should('have.css', 'margin-top', '12px');
    getCanvas().should('exist');
  });
  it('mounts the base with default props', () => {
    cy.customMount(<BaseScatterChart data={data} />);
    getCanvas().should('exist');
  });
  it('mounts the base with explicit props', () => {
    cy.customMount(
      <BaseScatterChart
        data={data}
        effect="none"
        showDownload={false}
        downloadPlacement="top-right"
        options={{ crosshair: false }}
        customStyles={{
          wrapper: css`
            padding: 8px;
          `,
          chart: css`
            opacity: 1;
          `,
        }}
        rendererCustomStyles={{
          container: css`
            margin-top: 4px;
          `,
          chart: css`
            opacity: 1;
          `,
        }}
      />,
    );
    getChart().should('have.attr', 'data-crosshair', 'false');
    getCanvas().should('exist');
  });
  it('supports a custom chart id and disabled animation', () => {
    cy.customMount(
      <ScatterChart data={data} chartId="custom-scatter" options={{ animation: false }} />,
    );
    getCanvas().should('exist');
  });
});
