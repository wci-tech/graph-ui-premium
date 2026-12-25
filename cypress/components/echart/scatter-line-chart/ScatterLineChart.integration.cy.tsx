/** @jsxImportSource @emotion/react */
import { ScatterLineChart } from '@/components/echarts/components';
import type { ScatterLineChartProps } from '@/components/echarts/components/scatter-line-chart/ScatterLineChart.types';
import { css } from '@emotion/react';
import BaseScatterLineChart from '@/components/echarts/components/scatter-line-chart/base/BaseScatterLineChart';

const data: ScatterLineChartProps['data'] = {
  series: [
    {
      label: 'Series A',
      data: [
        [1, 12],
        [2, 20],
        [3, 15],
      ],
    },
  ],
};
const getChart = () => cy.get('[data-testid="echarts-scatter-line-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('ScatterLineChart — integration', () => {
  it('renders base defaults directly', () => {
    cy.customMount(<BaseScatterLineChart data={data} />);
    getCanvas().should('exist');
    getChart().should('have.attr', 'data-appearance', 'smooth');
    getChart().should('have.attr', 'data-effect', 'none');
  });

  (
    [
      'none',
      'bounce',
      'wobble',
      'elastic',
      'progressive-trace',
      'elastic-glide',
      'staggered-reveal',
    ] as const
  ).forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<ScatterLineChart data={data} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getCanvas().should('exist');
    });
  });

  it('renders multiple series', () => {
    cy.customMount(
      <ScatterLineChart
        data={{
          series: [
            ...data.series,
            {
              label: 'Series B',
              data: [
                [1, 8],
                [2, 16],
              ],
            },
          ],
        }}
      />,
    );
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders single point', () => {
    cy.customMount(<ScatterLineChart data={{ series: [{ label: 'Single', data: [[1, 12]] }] }} />);
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders empty data', () => {
    cy.customMount(<ScatterLineChart data={{ series: [] }} />);
    getChart().should('exist');
  });

  it('custom colors', () => {
    cy.customMount(
      <ScatterLineChart
        data={data}
        colors={{
          series: ['#2563eb'],
          axisText: '#333333',
          axisLine: '#555555',
          grid: '#dddddd',
          tooltipBackground: '#ffffff',
          tooltipText: '#111111',
          tooltipBorder: '#cccccc',
        }}
      />,
    );
    getCanvas().should('exist');
  });

  it('empty palette', () => {
    cy.customMount(<ScatterLineChart data={data} colors={{ series: [] }} />);
    getCanvas().should('exist');
  });

  it('custom styles', () => {
    cy.customMount(
      <ScatterLineChart
        data={data}
        className="custom-chart"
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
    getChart().should('have.class', 'custom-chart').and('have.css', 'padding-top', '20px');
  });

  it('custom options', () => {
    cy.customMount(
      <ScatterLineChart
        data={data}
        options={{
          crosshair: true,
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: true,
          pointRadius: 5,
          pointHoverRadius: 8,
          borderWidth: 3,
        }}
      />,
    );
    getChart().should('have.attr', 'data-crosshair', 'true');
    getCanvas().should('exist');
  });

  it('explicit download placement', () => {
    cy.customMount(<ScatterLineChart data={data} downloadPlacement="top-right" />);
    getChart().contains('Download').should('exist');
  });

  it('renders base with explicit props', () => {
    cy.customMount(
      <BaseScatterLineChart
        data={data}
        appearance="basic"
        effect="bounce"
        showDownload={false}
        rendererCustomStyles={{
          chart: css`
            opacity: 1;
          `,
        }}
      />,
    );
    getCanvas().should('exist');
  });

  it('supports custom chart id', () => {
    cy.customMount(
      <ScatterLineChart data={data} chartId="custom-scatter-line" options={{ animation: false }} />,
    );
    getCanvas().should('exist');
  });
});
