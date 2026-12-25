/** @jsxImportSource @emotion/react */
import { HeatmapChart } from '@/components/echarts/components';
import BaseHeatmapChart from '@/components/echarts/components/heatmap-chart/base/BaseHeatmapChart';
import { css } from '@emotion/react';
import type { HeatmapChartProps } from '@/components/echarts/components/heatmap-chart/HeatmapChart.types';

const mockData: HeatmapChartProps = {
  data: {
    xLabels: ['Mon', 'Tue'],
    yLabels: ['AM', 'PM'],
    series: [
      {
        label: 'Activity',
        data: [[0, 0, 10], [1, 0, 20], [0, 1, 30], { value: [1, 1, 40], color: '#2563eb' }],
      },
    ],
  },
};
const getChart = () => cy.get('[data-testid="echarts-heatmap-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('HeatmapChart — Integration', () => {
  const effects = [
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const;
  effects.forEach((effect) => {
    it(`renders the ${effect} effect`, () => {
      cy.customMount(<HeatmapChart {...mockData} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getCanvas().should('exist');
    });
  });
  it('renders the base with default props', () => {
    cy.customMount(<BaseHeatmapChart {...mockData} />);
    getChart().should('have.attr', 'data-effect', 'none');
    getCanvas().should('exist');
  });
  it('renders custom styles and colors', () => {
    cy.customMount(
      <HeatmapChart
        {...mockData}
        className="custom-heatmap"
        colors={{
          series: ['#2563eb', '#16a34a'],
          axisText: '#333333',
          axisLine: '#555555',
          grid: '#dddddd',
          tooltipBackground: '#ffffff',
          tooltipText: '#111111',
          tooltipBorder: '#cccccc',
        }}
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
    getChart().should('have.class', 'custom-heatmap').and('have.css', 'padding-top', '20px');
    getChart().should('have.css', 'margin-top', '12px');
    getCanvas().should('exist');
  });
  it('supports an empty palette', () => {
    cy.customMount(<HeatmapChart {...mockData} colors={{ series: [] }} />);
    getCanvas().should('exist');
  });
  it('supports custom cell options', () => {
    cy.customMount(
      <HeatmapChart
        {...mockData}
        options={{
          cellSizeMode: 'value',
          cellMinSizeRatio: 0.5,
          cellGap: 4,
          cellBorderRadius: 6,
          usePalette: true,
          showLabels: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: true,
          chartBackground: '#ffffff',
          crosshair: true,
        }}
      />,
    );
    getChart().should('have.attr', 'data-crosshair', 'true');
    getCanvas().should('exist');
  });
  it('supports equal cells without hover or labels', () => {
    cy.customMount(
      <BaseHeatmapChart
        {...mockData}
        effect="none"
        showDownload={false}
        downloadPlacement="top-right"
        options={{
          cellSizeMode: 'equal',
          enableHover: false,
          crosshair: true,
          showLabels: false,
          usePalette: false,
        }}
      />,
    );
    getChart().should('have.attr', 'data-crosshair', 'false');
    getCanvas().should('exist');
  });
  it('renders a single cell', () => {
    cy.customMount(
      <HeatmapChart
        data={{ xLabels: ['Mon'], yLabels: ['AM'], series: [{ data: [[0, 0, 10]] }] }}
      />,
    );
    getCanvas().should('exist');
  });
  it('handles empty data', () => {
    cy.customMount(<HeatmapChart data={{ xLabels: [], yLabels: [], series: [] }} />);
    getChart().should('exist');
  });
  it('supports a custom chart id', () => {
    cy.customMount(<HeatmapChart {...mockData} chartId="activity-heatmap" />);
    getCanvas().should('exist');
  });
});
