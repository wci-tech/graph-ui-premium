/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseWaterfallChart from '@/components/chartjs/components/waterfall-chart/base/BaseWaterfallChart';
import type { ComponentProps } from 'react';
import WaterfallChart from '@/components/chartjs/components/waterfall-chart/WaterfallChart';

const labels = ['Opening', 'Sales', 'Costs', 'Total'];
const values = [100, 40, -25, 115];
const mockData = { labels, data: values };
const getChart = () => cy.get('[data-testid="waterfall-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('WaterfallChart — integration', () => {
  it('renders none effect', () => {
    cy.customMount(<WaterfallChart {...mockData} effect="none" />);
    getChart().should('have.attr', 'data-effect', 'none');
    getCanvas().should('be.visible');
  });

  it('renders bounce effect', () => {
    cy.customMount(<WaterfallChart {...mockData} effect="bounce" />);
    getChart().should('have.attr', 'data-effect', 'bounce');
    getCanvas().should('be.visible');
  });

  it('renders wobble effect', () => {
    cy.customMount(<WaterfallChart {...mockData} effect="wobble" />);
    getChart().should('have.attr', 'data-effect', 'wobble');
    getCanvas().should('be.visible');
  });

  it('renders elastic effect', () => {
    cy.customMount(<WaterfallChart {...mockData} effect="elastic" />);
    getChart().should('have.attr', 'data-effect', 'elastic');
    getCanvas().should('be.visible');
  });

  it('renders progressive-trace effect', () => {
    cy.customMount(<WaterfallChart {...mockData} effect="progressive-trace" />);
    getChart().should('have.attr', 'data-effect', 'progressive-trace');
    getCanvas().should('be.visible');
  });

  it('renders elastic-glide effect', () => {
    cy.customMount(<WaterfallChart {...mockData} effect="elastic-glide" />);
    getChart().should('have.attr', 'data-effect', 'elastic-glide');
    getCanvas().should('be.visible');
  });

  it('renders staggered-reveal effect', () => {
    cy.customMount(<WaterfallChart {...mockData} effect="staggered-reveal" />);
    getChart().should('have.attr', 'data-effect', 'staggered-reveal');
    getCanvas().should('be.visible');
  });

  it('renders single value', () => {
    cy.customMount(<WaterfallChart {...mockData} labels={['Opening']} data={[100]} />);
    getChart().should('exist');
    getCanvas().should('be.visible');
  });

  it('renders empty data', () => {
    cy.customMount(<WaterfallChart {...mockData} labels={[]} data={[]} />);
    getChart().should('exist');
  });

  it('renders zero and negative values', () => {
    cy.customMount(<WaterfallChart {...mockData} labels={['A', 'B', 'C']} data={[0, -20, 10]} />);
    getChart().should('exist');
    getCanvas().should('be.visible');
  });

  it('supports totals and custom options', () => {
    cy.customMount(
      <WaterfallChart
        {...mockData}
        options={{
          totalIndices: [0, 3],
          showLegend: true,
          showDataLabels: true,
          boldLabels: true,
          boldLegends: true,
          barWidth: 24,
          barMaxWidth: 40,
          isBoxVisible: true,
          chartBackground: '#ffffff',
          crosshair: true,
        }}
      />,
    );
    getChart().should('have.attr', 'data-crosshair', 'true');
    getCanvas().should('be.visible');
  });

  it('supports semantic colors', () => {
    cy.customMount(
      <WaterfallChart
        {...mockData}
        colors={{
          series: ['#228833', '#cc3344', '#3355aa'],
          axisText: '#222222',
          axisLine: '#555555',
          grid: '#dddddd',
          tooltipBackground: '#ffffff',
          tooltipText: '#111111',
          tooltipBorder: '#cccccc',
        }}
      />,
    );
    getCanvas().should('be.visible');
  });

  it('supports empty palette', () => {
    cy.customMount(<WaterfallChart {...mockData} colors={{ series: [] }} />);
    getCanvas().should('be.visible');
  });

  it('merges custom styles', () => {
    cy.customMount(
      <WaterfallChart
        {...mockData}
        className="custom-waterfall"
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
            min-height: 100px;
          `,
        }}
      />,
    );
    getChart()
      .should('have.class', 'custom-waterfall')
      .and('have.css', 'padding-top', '20px')
      .and('have.css', 'margin-top', '12px');
    getCanvas().should('be.visible');
  });

  it('supports explicit download placement', () => {
    cy.customMount(<WaterfallChart {...mockData} downloadPlacement="top-right" />);
    getChart().contains('Download').should('exist');
  });

  it('mounts base with default props', () => {
    cy.customMount(<BaseWaterfallChart {...mockData} />);
    getCanvas().should('be.visible');
  });

  it('mounts base with custom props', () => {
    cy.customMount(
      <BaseWaterfallChart
        {...mockData}
        effect="bounce"
        showDownload={false}
        rendererCustomStyles={{
          chart: css`
            opacity: 0.9;
          `,
        }}
        customStyles={{
          wrapper: css`
            padding: 8px;
          `,
        }}
        options={{ crosshair: true }}
      />,
    );
    getCanvas().should('be.visible');
    getChart().should('have.attr', 'data-effect', 'bounce');
  });

  it('disables animation', () => {
    cy.customMount(
      <WaterfallChart
        {...mockData}
        options={
          { animation: false } as unknown as NonNullable<
            ComponentProps<typeof WaterfallChart>['options']
          >
        }
      />,
    );
    getCanvas().should('be.visible');
  });

  it('merges explicit animation options', () => {
    cy.customMount(
      <WaterfallChart {...mockData} effect="bounce" options={{ animation: { duration: 100 } }} />,
    );
    getCanvas().should('be.visible');
  });
});
