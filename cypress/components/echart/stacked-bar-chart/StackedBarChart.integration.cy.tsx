/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseStackedBarChart from '@/components/echarts/components/stacked-bar-chart/base/BaseStackedBarChart';
import StackedBarChart from '@/components/echarts/components/stacked-bar-chart/StackedBarChart';

const labels = ['Jan', 'Feb', 'Mar'];
const series = [
  { label: 'Sales', data: [12, 24, 18] },
  { label: 'Revenue', data: [8, 16, 22] },
];
const mockData = { data: { labels, series } };
const getChart = () => cy.get('[data-testid="echarts-stacked-bar-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('StackedBarChart — Integration', () => {
  it('renders none effect', () => {
    cy.customMount(<StackedBarChart {...mockData} effect="none" />);
    getChart().should('have.attr', 'data-effect', 'none');
    getCanvas().should('exist');
  });

  it('renders bounce effect', () => {
    cy.customMount(<StackedBarChart {...mockData} effect="bounce" />);
    getChart().should('have.attr', 'data-effect', 'bounce');
    getCanvas().should('exist');
  });

  it('renders wobble effect', () => {
    cy.customMount(<StackedBarChart {...mockData} effect="wobble" />);
    getChart().should('have.attr', 'data-effect', 'wobble');
    getCanvas().should('exist');
  });

  it('renders elastic effect', () => {
    cy.customMount(<StackedBarChart {...mockData} effect="elastic" />);
    getChart().should('have.attr', 'data-effect', 'elastic');
    getCanvas().should('exist');
  });

  it('renders progressive-trace effect', () => {
    cy.customMount(<StackedBarChart {...mockData} effect="progressive-trace" />);
    getChart().should('have.attr', 'data-effect', 'progressive-trace');
    getCanvas().should('exist');
  });

  it('renders elastic-glide effect', () => {
    cy.customMount(<StackedBarChart {...mockData} effect="elastic-glide" />);
    getChart().should('have.attr', 'data-effect', 'elastic-glide');
    getCanvas().should('exist');
  });

  it('renders staggered-reveal effect', () => {
    cy.customMount(<StackedBarChart {...mockData} effect="staggered-reveal" />);
    getChart().should('have.attr', 'data-effect', 'staggered-reveal');
    getCanvas().should('exist');
  });

  it('renders single point', () => {
    cy.customMount(
      <StackedBarChart
        {...mockData}
        data={{ labels: ['Jan'], series: [{ label: 'Sales', data: [12] }] }}
      />,
    );
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders empty data', () => {
    cy.customMount(<StackedBarChart {...mockData} data={{ labels: [], series: [] }} />);
    getChart().should('exist');
  });

  it('renders empty palette', () => {
    cy.customMount(<StackedBarChart {...mockData} colors={{ series: [] }} />);
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders semantic colors', () => {
    cy.customMount(
      <StackedBarChart
        {...mockData}
        colors={{
          series: ['#123456', '#abcdef'],
          axisText: '#222222',
          axisLine: '#333333',
          grid: '#dddddd',
          tooltipBackground: '#ffffff',
          tooltipText: '#111111',
          tooltipBorder: '#cccccc',
        }}
      />,
    );
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders custom options', () => {
    cy.customMount(
      <StackedBarChart
        {...mockData}
        options={{
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: true,
          chartBackground: '#ffffff',
          crosshair: true,
        }}
      />,
    );
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders explicit download placement', () => {
    cy.customMount(<StackedBarChart {...mockData} showDownload downloadPlacement="top-right" />);
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders custom animation', () => {
    cy.customMount(
      <StackedBarChart {...mockData} effect="bounce" options={{ animationDuration: 100 }} />,
    );
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('applies wrapper and renderer styles', () => {
    cy.customMount(
      <StackedBarChart
        {...mockData}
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
    getChart()
      .should('have.class', 'custom-chart')
      .and('have.css', 'padding-top', '20px')
      .and('have.css', 'margin-top', '12px');
    getCanvas().should('exist');
  });

  it('renders base defaults', () => {
    cy.customMount(<BaseStackedBarChart {...mockData} />);
    getChart()
      .should('have.attr', 'data-effect', 'none')
      .and('have.attr', 'data-crosshair', 'false');
    getCanvas().should('exist');
  });

  it('renders base with explicit props', () => {
    cy.customMount(
      <BaseStackedBarChart
        {...mockData}
        effect="bounce"
        showDownload={false}
        customStyles={{
          chart: css`
            opacity: 1;
          `,
        }}
        rendererCustomStyles={{
          chart: css`
            opacity: 1;
          `,
        }}
      />,
    );
    getCanvas().should('exist');
  });

  it('renders custom chart ID', () => {
    cy.customMount(<StackedBarChart {...mockData} chartId="stacked-custom" />);
    getCanvas().should('exist');
  });

  it('disables animation', () => {
    cy.customMount(<StackedBarChart {...mockData} options={{ animation: false }} />);
    getCanvas().should('exist');
  });

  it('renders horizontal stacked bars with custom sizing', () => {
    cy.customMount(
      <StackedBarChart
        {...mockData}
        options={{
          horizontal: true,
          stackId: 'sales',
          barWidth: 20,
          maxBarWidth: 40,
          showDataLabels: true,
          crosshair: true,
        }}
      />,
    );
    getChart().should('have.attr', 'data-crosshair', 'true');
    getChart().find('canvas').should('exist');
  });
  it('renders vertical stacked bars without crosshair', () => {
    cy.customMount(
      <StackedBarChart
        {...mockData}
        options={{ horizontal: false, showDataLabels: false, crosshair: false }}
      />,
    );
    getChart().should('have.attr', 'data-crosshair', 'false');
    getChart().find('canvas').should('exist');
  });
});
