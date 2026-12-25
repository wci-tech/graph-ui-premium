/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseFunnelChart from '@/components/echarts/components/funnel-chart/base/BaseFunnelChart';
import type { FunnelChartEffect } from '@/components/echarts/components/funnel-chart/FunnelChart.types';
import { FunnelChart } from '@/components/echarts/components';

const labels = ['Visitors', 'Leads', 'Qualified', 'Customers'];
const values = [100, 75, 50, 25];
const mockData = { data: { labels, series: [{ label: 'Conversion', data: values }] } };
const getFunnelChart = () => cy.get('[data-testid="echarts-funnel-chart-test-id"]');
const getRenderedChart = () => getFunnelChart().find('canvas, svg').first();

describe('ECharts FunnelChart — Integration', () => {
  const effects: FunnelChartEffect[] = [
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ];

  effects.forEach((effect) => {
    it(`renders ${effect} effect`, () => {
      cy.customMount(<FunnelChart {...mockData} effect={effect} />);
      getFunnelChart().should('have.attr', 'data-effect', effect);
      getRenderedChart().should('exist');
    });
  });

  (['left', 'center', 'right'] as const).forEach((alignment) => {
    it(`renders ${alignment} alignment`, () => {
      cy.customMount(<FunnelChart {...mockData} options={{ funnelAlign: alignment }} />);
      getRenderedChart().should('exist');
    });
  });

  it('renders single stage', () => {
    cy.customMount(
      <FunnelChart
        data={{ labels: ['Visitors'], series: [{ label: 'Conversion', data: [100] }] }}
      />,
    );
    getRenderedChart().should('exist');
  });

  it('renders empty data safely', () => {
    cy.customMount(<FunnelChart data={{ labels: [], series: [] }} />);
    getFunnelChart().should('exist');
  });

  it('applies wrapper and renderer styles', () => {
    cy.customMount(
      <FunnelChart
        {...mockData}
        className="custom-funnel"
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
    getFunnelChart()
      .should('have.class', 'custom-funnel')
      .and('have.css', 'padding', '20px')
      .and('have.css', 'margin-top', '12px');
    getRenderedChart().should('exist');
  });

  it('renders custom semantic colors', () => {
    cy.customMount(
      <FunnelChart
        {...mockData}
        customStyles={{
          wrapper: css`
            --funnel-test-color: #2563eb;
          `,
        }}
        colors={{
          series: ['var(--funnel-test-color)', '#16a34a'],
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
    cy.customMount(<FunnelChart {...mockData} colors={{ series: [] }} />);
    getRenderedChart().should('exist');
  });

  it('renders custom options and crosshair', () => {
    cy.customMount(
      <FunnelChart
        {...mockData}
        effect="bounce"
        options={{
          animation: false,
          sort: 'ascending',
          gap: 4,
          minSize: '10%',
          maxSize: '90%',
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: false,
          crosshair: true,
        }}
      />,
    );
    getFunnelChart().should('have.attr', 'data-crosshair', 'true');
    getRenderedChart().should('exist');
  });

  it('supports explicit download placement', () => {
    cy.customMount(<FunnelChart {...mockData} showDownload downloadPlacement="top-right" />);
    cy.contains('Download').should('be.visible');
  });

  it('renders base component with default parameters', () => {
    cy.customMount(<BaseFunnelChart {...mockData} />);
    getFunnelChart().should('have.attr', 'data-effect', 'none');
    getRenderedChart().should('exist');
  });

  it('renders explicit chartId', () => {
    cy.customMount(<FunnelChart {...mockData} chartId="custom-funnel-id" />);
    getRenderedChart().should('exist');
  });

  it('renders horizontal funnel with custom labels and hidden download', () => {
    cy.customMount(
      <FunnelChart
        {...mockData}
        showDownload={false}
        testId="horizontal-funnel"
        options={{
          horizontal: true,
          showDataLabels: false,
          showLegend: false,
          boldLabels: true,
          boldLegends: true,
        }}
      />,
    );
    cy.get('[data-testid="horizontal-funnel"]')
      .should('have.attr', 'data-effect', 'none')
      .find('canvas, svg')
      .should('exist');
    cy.get('[data-testid="horizontal-funnel"]')
      .find('[data-testid="chart-download-popover"]')
      .should('not.exist');
  });

  it('renders base with custom styles and explicit options', () => {
    cy.customMount(
      <BaseFunnelChart
        {...mockData}
        effect="none"
        showDownload={false}
        downloadPlacement="bottom-left"
        testId="base-custom"
        className="base-custom"
        options={{ horizontal: true, crosshair: true }}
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
    cy.get('[data-testid="base-custom"]')
      .should('have.class', 'base-custom')
      .and('have.attr', 'data-crosshair', 'true')
      .find('canvas, svg')
      .should('exist');
  });
});
