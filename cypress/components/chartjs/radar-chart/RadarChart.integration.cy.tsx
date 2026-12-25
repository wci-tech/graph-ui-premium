/** @jsxImportSource @emotion/react */
import { RadarChart } from '@/components/chartjs/components';
import { css } from '@emotion/react';
import BaseRadarChart from '@/components/chartjs/components/radar-chart/base/BaseRadarChart';
import type { RadarChartOptions } from '@/components/chartjs/components/radar-chart/RadarChart.types';

const mockData = {
  labels: ['Speed', 'Power', 'Accuracy'],
  data: [
    { label: 'Team A', data: [70, 85, 90] },
    { label: 'Team B', data: [60, 75, 80] },
  ],
};
const getRadarChart = () => cy.get('[data-testid="radar-chart-test-id"]');
const getRenderedChart = () => getRadarChart().find('canvas, svg').filter('canvas, svg').first();

describe('RadarChart — integration', () => {
  it('renders none', () => {
    cy.customMount(<RadarChart {...mockData} effect="none" />);
    getRadarChart().should('have.attr', 'data-effect', 'none');
    getRenderedChart().should('exist');
  });
  it('renders bounce', () => {
    cy.customMount(<RadarChart {...mockData} effect="bounce" />);
    getRadarChart().should('have.attr', 'data-effect', 'bounce');
    getRenderedChart().should('exist');
  });
  it('renders wobble', () => {
    cy.customMount(<RadarChart {...mockData} effect="wobble" />);
    getRadarChart().should('have.attr', 'data-effect', 'wobble');
    getRenderedChart().should('exist');
  });
  it('renders elastic', () => {
    cy.customMount(<RadarChart {...mockData} effect="elastic" />);
    getRadarChart().should('have.attr', 'data-effect', 'elastic');
    getRenderedChart().should('exist');
  });
  it('renders progressive-trace', () => {
    cy.customMount(<RadarChart {...mockData} effect="progressive-trace" />);
    getRadarChart().should('have.attr', 'data-effect', 'progressive-trace');
    getRenderedChart().should('exist');
  });
  it('renders elastic-glide', () => {
    cy.customMount(<RadarChart {...mockData} effect="elastic-glide" />);
    getRadarChart().should('have.attr', 'data-effect', 'elastic-glide');
    getRenderedChart().should('exist');
  });
  it('renders staggered-reveal', () => {
    cy.customMount(<RadarChart {...mockData} effect="staggered-reveal" />);
    getRadarChart().should('have.attr', 'data-effect', 'staggered-reveal');
    getRenderedChart().should('exist');
  });
  it('custom colors', () => {
    cy.customMount(
      <RadarChart
        {...mockData}
        colors={{
          series: ['#123456', '#abcdef'],
          axisLine: '#334455',
          axisText: '#112233',
          grid: '#cccccc',
          tooltipBackground: '#ffffff',
          tooltipText: '#111111',
          tooltipBorder: '#dddddd',
        }}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('empty palette', () => {
    cy.customMount(<RadarChart {...mockData} colors={{ series: [] }} />);
    getRenderedChart().should('exist');
  });
  it('custom options', () => {
    cy.customMount(
      <RadarChart
        {...mockData}
        options={{
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: true,
          crosshair: true,
          chartBackground: '#ffffff',
        }}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('custom styles', () => {
    cy.customMount(
      <RadarChart
        {...mockData}
        className="custom-radar"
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
            min-height: 200px;
          `,
        }}
      />,
    );
    getRenderedChart().should('exist');
    getRadarChart().should('have.class', 'custom-radar').and('have.css', 'padding-top', '20px');
  });
  it('explicit download placement', () => {
    cy.customMount(<RadarChart {...mockData} showDownload downloadPlacement="top-right" />);
    getRenderedChart().should('exist');
  });
  it('animation disabled', () => {
    cy.customMount(
      <RadarChart {...mockData} options={{ animation: false } as unknown as RadarChartOptions} />,
    );
    getRenderedChart().should('exist');
  });
  it('custom animation', () => {
    cy.customMount(
      <RadarChart {...mockData} effect="bounce" options={{ animation: { duration: 300 } }} />,
    );
    getRenderedChart().should('exist');
  });
  it('mounts the base directly', () => {
    cy.customMount(<BaseRadarChart {...mockData} />);
    getRenderedChart().should('exist');
  });
  it('mounts base with renderer styles', () => {
    cy.customMount(
      <BaseRadarChart
        {...mockData}
        effect="bounce"
        rendererCustomStyles={{
          chart: css`
            opacity: 0.9;
          `,
        }}
      />,
    );
    getRenderedChart().should('exist');
  });
  it('disables crosshair with empty events', () => {
    cy.customMount(<RadarChart {...mockData} options={{ crosshair: true, events: [] }} />);
    getRadarChart().should('have.attr', 'data-crosshair', 'false');
  });
  it('renders empty data', () => {
    cy.customMount(<RadarChart {...mockData} labels={[]} data={[]} />);
    getRadarChart().should('exist');
  });
});
