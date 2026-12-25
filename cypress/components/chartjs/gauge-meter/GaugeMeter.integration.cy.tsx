/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseGaugeMeter from '@/components/chartjs/components/gauge-meter/base/BaseGaugeMeter';
import type {
  GaugeMeterEffect,
  GaugeMeterOptions,
} from '@/components/chartjs/components/gauge-meter/GaugeMeter.types';
import GaugeMeter from '@/components/chartjs/components/gauge-meter/GaugeMeter';

const mockData = { labels: ['Low', 'Medium', 'High'], data: [30, 40, 30] };
const getChart = () => cy.get('[data-testid="gauge-meter-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

const effects: GaugeMeterEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

describe('GaugeMeter — Integration', () => {
  effects.forEach((effect) => {
    it(`renders the ${effect} effect`, () => {
      cy.customMount(<GaugeMeter {...mockData} effect={effect} />);
      getChart().should('have.attr', 'data-effect', effect);
      getCanvas().should('exist');
    });
  });
  it('renders a single segment', () => {
    cy.customMount(<GaugeMeter labels={['Score']} data={[100]} value={65} />);
    getCanvas().should('exist');
  });
  it('renders empty data', () => {
    cy.customMount(<GaugeMeter labels={[]} data={[]} />);
    getChart().should('exist');
  });
  it('supports custom values, labels and range', () => {
    cy.customMount(
      <GaugeMeter
        {...mockData}
        value={75}
        options={{
          min: 0,
          max: 100,
          unit: '%',
          label: 'Performance',
          splitNumber: 5,
          boldScore: true,
          showBoundaryLabels: true,
          showSegmentLabels: true,
          pointerLength: '60%',
          pointerWidth: 5,
        }}
      />,
    );
    getCanvas().should('exist');
    getChart().contains('75%').should('be.visible');
    getChart().contains('Performance').should('be.visible');
  });
  it('supports options value and hidden labels', () => {
    cy.customMount(
      <GaugeMeter
        {...mockData}
        options={{ value: 45, showBoundaryLabels: false, showSegmentLabels: false }}
      />,
    );
    getCanvas().should('exist');
  });
  it('supports semantic colors', () => {
    cy.customMount(
      <GaugeMeter
        {...mockData}
        colors={{
          series: ['#22c55e', '#eab308', '#ef4444'],
          needle: '#334155',
          label: '#64748b',
          score: '#334155',
          scoreLabel: '#64748b',
          axisLine: '#cbd5e1',
          tooltipBackground: '#ffffff',
          tooltipText: '#111827',
          tooltipBorder: '#cbd5e1',
        }}
      />,
    );
    getCanvas().should('exist');
  });
  it('supports an empty color palette', () => {
    cy.customMount(<GaugeMeter {...mockData} colors={{ series: [] }} />);
    getCanvas().should('exist');
  });
  it('merges custom wrapper and renderer styles', () => {
    cy.customMount(
      <GaugeMeter
        {...mockData}
        className="custom-gauge"
        customStyles={{
          wrapper: css({ padding: 20 }),
          chart: css({ opacity: 0.9 }),
          score: css({ marginTop: 4 }),
          scoreValue: css({ fontSize: 24 }),
          scoreLabel: css({ fontSize: 14 }),
        }}
        rendererCustomStyles={{ container: css({ marginTop: 12 }), chart: css({ minHeight: 100 }) }}
      />,
    );
    getChart().should('have.class', 'custom-gauge').and('have.css', 'padding-top', '20px');
    getChart().should('have.css', 'margin-top', '12px');
    getCanvas().should('exist');
  });
  it('supports explicit download placement', () => {
    cy.customMount(<GaugeMeter {...mockData} showDownload downloadPlacement="top-right" />);
    getChart().contains('Download').should('exist');
  });
  it('renders the base with default optional props', () => {
    cy.customMount(<BaseGaugeMeter {...mockData} />);
    getCanvas().should('exist');
    getChart().contains('Low').should('exist');
  });
  it('renders the base with explicit props', () => {
    cy.customMount(
      <BaseGaugeMeter
        {...mockData}
        effect="bounce"
        showDownload={false}
        downloadPlacement="top-right"
        customStyles={{ chart: css({ opacity: 0.9 }) }}
        rendererCustomStyles={{ chart: css({ minHeight: 100 }) }}
      />,
    );
    getCanvas().should('exist');
    getChart().should('have.attr', 'data-effect', 'bounce');
  });
  it('supports disabled animation', () => {
    const options = { animation: false } as unknown as GaugeMeterOptions;
    cy.customMount(<GaugeMeter {...mockData} options={options} />);
    getCanvas().should('exist');
  });
  it('merges explicit animation settings', () => {
    cy.customMount(
      <GaugeMeter {...mockData} effect="bounce" options={{ animation: { duration: 100 } }} />,
    );
    getCanvas().should('exist');
  });
  it('uses Score when labels and label option are absent', () => {
    cy.customMount(<BaseGaugeMeter labels={[]} data={[100]} value={25} />);
    getChart().contains('Score').should('exist');
    getCanvas().should('exist');
  });
});
