/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseTreemapChart from '@/components/echarts/components/treemap-chart/base/BaseTreemapChart';
import type { TreemapChartEffect } from '@/components/echarts/components/treemap-chart/TreemapChart.types';
import { TreemapChart } from '@/components/echarts/components/treemap-chart';

const data = {
  series: [
    {
      label: 'Revenue',
      data: [
        {
          name: 'A',
          value: 60,
          children: [
            { name: 'A1', value: 35 },
            { name: 'A2', value: 25 },
          ],
        },
        { name: 'B', value: 40 },
      ],
    },
  ],
};
const getChart = () => cy.get('[data-testid="echarts-treemap-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('ECharts TreemapChart — Integration', () => {
  const effects: TreemapChartEffect[] = [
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
      cy.customMount(<TreemapChart data={data} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getCanvas().should('exist');
    });
  });
  it('renders single item', () => {
    cy.customMount(
      <TreemapChart data={{ series: [{ label: 'Revenue', data: [{ name: 'A', value: 10 }] }] }} />,
    );
    getCanvas().should('exist');
  });
  it('renders custom options and colors', () => {
    cy.customMount(
      <TreemapChart
        data={data}
        chartId="custom-treemap-id"
        colors={{ series: ['#2563eb', '#16a34a'], tooltipText: '#111827' }}
        options={{
          animation: false,
          showBreadcrumb: false,
          roam: false,
          nodeClick: false,
          showUpperLabels: false,
          spacing: 4,
          borderWidth: 2,
          showLabels: false,
          showDataLabels: false,
          boldLabels: true,
          minimumLabelValue: 5,
          valueSuffix: '%',
          showTooltipValue: false,
          isBoxVisible: false,
        }}
      />,
    );
    getCanvas().should('exist');
  });
  it('renders empty palette', () => {
    cy.customMount(<TreemapChart data={data} colors={{ series: [] }} />);
    getCanvas().should('exist');
  });
  it('merges wrapper and renderer styles', () => {
    cy.customMount(
      <TreemapChart
        data={data}
        className="custom-treemap"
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
    getChart()
      .should('have.class', 'custom-treemap')
      .and('have.css', 'padding', '8px')
      .and('have.css', 'margin-top', '4px');
    getCanvas().should('exist');
  });
  it('renders base defaults', () => {
    cy.customMount(<BaseTreemapChart data={data} />);
    getChart().should('have.attr', 'data-effect', 'none');
    getCanvas().should('exist');
  });
  it('renders base with explicit styles and hidden download', () => {
    cy.customMount(
      <BaseTreemapChart
        data={data}
        effect="none"
        showDownload={false}
        downloadPlacement="bottom-left"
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
    cy.get('[data-testid="chart-download-popover"]').should('not.exist');
  });
  (['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const).forEach(
    (downloadPlacement) => {
      it(`renders download at ${downloadPlacement}`, () => {
        cy.customMount(<TreemapChart data={data} downloadPlacement={downloadPlacement} />);
        cy.get('[data-testid="chart-download-popover"]').should('be.visible');
      });
    },
  );
});
