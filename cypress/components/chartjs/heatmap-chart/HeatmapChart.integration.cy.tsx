/** @jsxImportSource @emotion/react */
import { HeatmapChart } from '@/components/chartjs/components';
import BaseHeatmapChart from '@/components/chartjs/components/heatmap-chart/base/BaseHeatmapChart';
import { css } from '@emotion/react';
import type { HeatmapChartProps } from '@/components/chartjs/components/heatmap-chart/HeatmapChart.types';

const mockData: HeatmapChartProps = {
  xLabels: ['Mon', 'Tue'],
  yLabels: ['AM', 'PM'],
  data: [
    { x: 'Mon', y: 'AM', v: 10 },
    { x: 'Tue', y: 'AM', v: 20 },
    { x: 'Mon', y: 'PM', v: 30 },
    { x: 'Tue', y: 'PM', v: 40, color: '#2563eb' },
  ],
};
const getChart = () => cy.get('[data-testid="heatmap-chart-test-id"]');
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
      <HeatmapChart xLabels={['Mon']} yLabels={['AM']} data={[{ x: 'Mon', y: 'AM', v: 10 }]} />,
    );
    getCanvas().should('exist');
  });
  it('handles empty data', () => {
    cy.customMount(<HeatmapChart xLabels={[]} yLabels={[]} data={[]} />);
    getChart().should('exist');
  });
  it('supports a custom dataset label', () => {
    cy.customMount(<HeatmapChart {...mockData} label="Activity" />);
    getCanvas().should('exist');
  });
});
