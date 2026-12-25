/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import BaseNetworkGraph from '@/components/chartjs/components/network-graph/base/BaseNetworkGraph';
import type { NetworkGraphEffect } from '@/components/chartjs/components/network-graph/NetworkGraph.types';
import NetworkGraph from '@/components/chartjs/components/network-graph/NetworkGraph';
const data = {
  label: 'Network',
  nodes: [
    { id: 'a', label: 'Alpha' },
    { id: 'b', label: 'Beta', size: 12, color: '#2563eb' },
  ],
  edges: [{ from: 'a', to: 'b', color: '#64748b' }],
};
const getGraph = () => cy.get('[data-testid="network-graph-test-id"]');
const getSurface = () => getGraph().find('canvas').first();

describe('chartjs NetworkGraph — integration', () => {
  const effects: NetworkGraphEffect[] = [
    'none',
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ];
  effects.forEach((effect) => {
    it(`renders ${effect}`, () => {
      cy.customMount(<NetworkGraph data={data} effect={effect} />);
      getGraph().should('have.attr', 'data-effect', effect);
      getSurface().should('exist');
    });
  });
  it('mounts base with defaults', () => {
    cy.customMount(<BaseNetworkGraph data={data} />);
    getSurface().should('exist');
  });
  it('mounts base with explicit effect', () => {
    cy.customMount(
      <BaseNetworkGraph
        data={data}
        effect="bounce"
        showDownload={false}
        rendererCustomStyles={{
          chart: css`
            opacity: 0.9;
          `,
        }}
      />,
    );
    getSurface().should('exist');
  });
  it('applies styles', () => {
    cy.customMount(
      <NetworkGraph
        data={data}
        className="custom-network"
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
          chart: css`
            opacity: 0.9;
          `,
        }}
      />,
    );
    getGraph().should('have.class', 'custom-network').and('have.css', 'padding', '20px');
    getSurface().should('exist');
  });
  it('supports semantic colors', () => {
    cy.customMount(
      <NetworkGraph
        data={data}
        colors={{
          series: ['#2563eb'],
          axisText: '#111827',
          axisLine: '#64748b',
          grid: '#e2e8f0',
          tooltipBackground: '#ffffff',
          tooltipText: '#111827',
          tooltipBorder: '#64748b',
        }}
      />,
    );
    getSurface().should('exist');
  });
  it('supports empty palette', () => {
    cy.customMount(<NetworkGraph data={data} colors={{ series: [] }} />);
    getSurface().should('exist');
  });
  it('supports graph options', () => {
    cy.customMount(
      <NetworkGraph
        data={data}
        options={{
          nodeRadius: 8,
          nodeHoverRadius: 12,
          edgeWidth: 2,
          linkDistance: 80,
          manyBodyStrength: -30,
          simulationIterations: 100,
          crosshair: true,
          showLegend: true,
          boldLabels: true,
          isBoxVisible: false,
          chartBackground: '#ffffff',
        }}
      />,
    );
    getGraph().should('have.attr', 'data-crosshair', 'true');
    getSurface().should('exist');
  });
  it('supports explicit download placement', () => {
    cy.customMount(<NetworkGraph data={data} downloadPlacement="top-right" />);
    getSurface().should('exist');
  });
  it('handles empty data', () => {
    cy.customMount(<NetworkGraph data={{ nodes: [], edges: [] }} />);
    getGraph().should('exist');
  });
  it('disables crosshair when events are empty', () => {
    cy.customMount(<NetworkGraph data={data} options={{ crosshair: true, events: [] }} />);
    getGraph().should('have.attr', 'data-crosshair', 'false');
  });
});
