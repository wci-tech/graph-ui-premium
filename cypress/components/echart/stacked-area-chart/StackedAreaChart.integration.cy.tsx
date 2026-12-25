/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseStackedAreaChart from '@/components/echarts/components/stacked-area-chart/base/BaseStackedAreaChart';
import StackedAreaChart from '@/components/echarts/components/stacked-area-chart/StackedAreaChart';

const labels = ['Jan', 'Feb', 'Mar'];
const series = [
  { label: 'Sales', data: [12, 24, 18] },
  { label: 'Revenue', data: [8, 16, 22] },
];
const mockData = { data: { labels, series } };
const getChart = () => cy.get('[data-testid="echarts-stacked-area-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('StackedAreaChart — Integration', () => {
  it('renders none effect', () => {
    cy.customMount(<StackedAreaChart {...mockData} effect="none" />);
    getChart().should('have.attr', 'data-effect', 'none');
    getCanvas().should('exist');
  });

  it('renders bounce effect', () => {
    cy.customMount(<StackedAreaChart {...mockData} effect="bounce" />);
    getChart().should('have.attr', 'data-effect', 'bounce');
    getCanvas().should('exist');
  });

  it('renders wobble effect', () => {
    cy.customMount(<StackedAreaChart {...mockData} effect="wobble" />);
    getChart().should('have.attr', 'data-effect', 'wobble');
    getCanvas().should('exist');
  });

  it('renders elastic effect', () => {
    cy.customMount(<StackedAreaChart {...mockData} effect="elastic" />);
    getChart().should('have.attr', 'data-effect', 'elastic');
    getCanvas().should('exist');
  });

  it('renders progressive-trace effect', () => {
    cy.customMount(<StackedAreaChart {...mockData} effect="progressive-trace" />);
    getChart().should('have.attr', 'data-effect', 'progressive-trace');
    getCanvas().should('exist');
  });

  it('renders elastic-glide effect', () => {
    cy.customMount(<StackedAreaChart {...mockData} effect="elastic-glide" />);
    getChart().should('have.attr', 'data-effect', 'elastic-glide');
    getCanvas().should('exist');
  });

  it('renders staggered-reveal effect', () => {
    cy.customMount(<StackedAreaChart {...mockData} effect="staggered-reveal" />);
    getChart().should('have.attr', 'data-effect', 'staggered-reveal');
    getCanvas().should('exist');
  });

  it('renders basic appearance', () => {
    cy.customMount(<StackedAreaChart {...mockData} appearance="basic" />);
    getChart().should('have.attr', 'data-appearance', 'basic');
    getCanvas().should('exist');
  });

  it('renders smooth appearance', () => {
    cy.customMount(<StackedAreaChart {...mockData} appearance="smooth" />);
    getChart().should('have.attr', 'data-appearance', 'smooth');
    getCanvas().should('exist');
  });

  it('renders single point', () => {
    cy.customMount(
      <StackedAreaChart
        {...mockData}
        data={{ labels: ['Jan'], series: [{ label: 'Sales', data: [12] }] }}
      />,
    );
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders empty data', () => {
    cy.customMount(<StackedAreaChart {...mockData} data={{ labels: [], series: [] }} />);
    getChart().should('exist');
  });

  it('renders empty palette', () => {
    cy.customMount(<StackedAreaChart {...mockData} colors={{ series: [] }} />);
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders semantic colors', () => {
    cy.customMount(
      <StackedAreaChart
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
      <StackedAreaChart
        {...mockData}
        options={{
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: true,
          fillOpacity: 0.4,
          chartBackground: '#ffffff',
          crosshair: true,
        }}
      />,
    );
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders explicit download placement', () => {
    cy.customMount(<StackedAreaChart {...mockData} showDownload downloadPlacement="top-right" />);
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('renders custom animation', () => {
    cy.customMount(
      <StackedAreaChart {...mockData} effect="bounce" options={{ animationDuration: 100 }} />,
    );
    getChart().should('exist');
    getCanvas().should('exist');
  });

  it('applies wrapper and renderer styles', () => {
    cy.customMount(
      <StackedAreaChart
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
    cy.customMount(<BaseStackedAreaChart {...mockData} />);
    getChart()
      .should('have.attr', 'data-effect', 'none')
      .and('have.attr', 'data-appearance', 'smooth');
    getCanvas().should('exist');
  });

  it('renders base with explicit props', () => {
    cy.customMount(
      <BaseStackedAreaChart
        {...mockData}
        appearance="basic"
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
    cy.customMount(<StackedAreaChart {...mockData} chartId="stacked-custom" />);
    getCanvas().should('exist');
  });

  it('disables animation', () => {
    cy.customMount(<StackedAreaChart {...mockData} options={{ animation: false }} />);
    getCanvas().should('exist');
  });
});
