/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseTreemapChart from '@/components/chartjs/components/treemap-chart/base/BaseTreemapChart';
import type { TreemapChartEffect } from '@/components/chartjs/components/treemap-chart/TreemapChart.types';
import { TreemapChart } from '@/components/chartjs/components/treemap-chart';

const data = [
  { label: 'A', value: 60, group: 'Sales' },
  { label: 'B', value: 40, group: 'Sales' },
  { label: 'C', value: 20, color: '#2563eb' },
];
const getChart = () => cy.get('[data-testid="treemap-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('Chart.js TreemapChart — Integration', () => {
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
  it('renders empty data', () => {
    cy.customMount(<TreemapChart data={[]} />);
    getCanvas().should('exist');
  });
  it('renders single item', () => {
    cy.customMount(<TreemapChart data={[{ label: 'A', value: 10 }]} />);
    getCanvas().should('exist');
  });
  it('renders custom options and colors', () => {
    cy.customMount(
      <TreemapChart
        data={data}
        colors={{ series: ['#2563eb', '#16a34a'], tooltipText: '#111827' }}
        options={{
          animation: { duration: 0 },
          borderRadius: 4,
          showLegend: false,
          boldLegends: true,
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
