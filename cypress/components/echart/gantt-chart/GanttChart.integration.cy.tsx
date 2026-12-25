/** @jsxImportSource @emotion/react */
import { GanttChart } from '@/components/echarts/components';
import { css } from '@emotion/react';
import BaseGanttChart from '@/components/echarts/components/gantt-chart/base/BaseGanttChart';

const data = [
  { label: 'Planning', start: '2026-01-01', end: '2026-01-12' },
  { label: 'Development', start: '2026-01-13', end: '2026-02-15' },
  { label: 'Testing', start: '2026-02-16', end: '2026-03-01' },
];
const getChart = () => cy.get('[data-testid="echarts-gantt-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('GanttChart — Integration', () => {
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
      cy.customMount(<GanttChart data={data} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getCanvas().should('exist');
    });
  });
  const units = ['day', 'week', 'month'] as const;
  units.forEach((timeUnit) => {
    it(`renders the ${timeUnit} timeline`, () => {
      cy.customMount(<GanttChart data={data} options={{ timeUnit }} />);
      getCanvas().should('exist');
    });
  });
  it('supports a single task', () => {
    cy.customMount(<GanttChart data={data.slice(0, 1)} />);
    getCanvas().should('exist');
  });
  it('supports empty data', () => {
    cy.customMount(<GanttChart data={[]} />);
    getChart().should('exist');
  });
  it('supports Date and numeric timestamps', () => {
    cy.customMount(
      <GanttChart
        data={[
          { label: 'Date', start: new Date('2026-01-01'), end: new Date('2026-01-10') },
          { label: 'Timestamp', start: Date.UTC(2026, 0, 11), end: Date.UTC(2026, 0, 20) },
        ]}
      />,
    );
    getCanvas().should('exist');
  });
  it('supports custom colors', () => {
    cy.customMount(
      <GanttChart
        data={data.map((task) => ({ ...task, color: 'var(--task-color)' }))}
        colors={{
          series: ['#2563eb'],
          axisText: '#333333',
          axisLine: '#555555',
          grid: '#dddddd',
          tooltipBackground: '#111111',
          tooltipText: '#ffffff',
          tooltipBorder: '#777777',
        }}
        customStyles={{
          wrapper: css`
            --task-color: #16a34a;
          `,
        }}
      />,
    );
    getCanvas().should('exist');
  });
  it('supports an empty palette', () => {
    cy.customMount(<GanttChart data={data} colors={{ series: [] }} />);
    getCanvas().should('exist');
  });
  it('merges wrapper and renderer styles', () => {
    cy.customMount(
      <GanttChart
        data={data}
        className="custom-gantt"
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
      .should('have.class', 'custom-gantt')
      .and('have.css', 'padding-top', '20px')
      .and('have.css', 'margin-top', '12px');
    getCanvas().should('exist');
  });
  it('supports custom options and download placement', () => {
    cy.customMount(
      <GanttChart
        data={data}
        effect="bounce"
        showDownload
        downloadPlacement="top-right"
        options={{
          timeUnit: 'month',
          crosshair: true,
          boldLabels: true,
          boldLegends: true,
          isBoxVisible: true,
          chartBackground: '#ffffff',
          animationDuration: 100,
        }}
      />,
    );
    getCanvas().should('exist');
  });
  it('renders the base component with default props', () => {
    cy.customMount(<BaseGanttChart data={data} />);
    getChart().should('have.attr', 'data-effect', 'none');
    getCanvas().should('exist');
  });
  it('renders the base component with explicit props', () => {
    cy.customMount(
      <BaseGanttChart
        data={data}
        effect="none"
        showDownload={false}
        downloadPlacement="top-right"
        options={{ crosshair: false }}
        customStyles={{
          chart: css`
            opacity: 1;
          `,
        }}
        rendererCustomStyles={{
          chart: css`
            opacity: 0.9;
          `,
        }}
      />,
    );
    getCanvas().should('exist');
  });
  it('supports a custom chart ID', () => {
    cy.customMount(<GanttChart data={data} chartId="custom-gantt-chart" />);
    getCanvas().should('exist');
  });
});
