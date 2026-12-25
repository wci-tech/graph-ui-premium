/** @jsxImportSource @emotion/react */
import { useState } from 'react';
import ScatterChart from '@/components/chartjs/components/scatter-chart/ScatterChart';
import type { ScatterChartProps } from '@/components/chartjs/components/scatter-chart/ScatterChart.types';

const data: ScatterChartProps['data'] = [
  {
    label: 'Series A',
    data: [
      { x: 1, y: 2 },
      { x: 3, y: 4 },
      { x: 5, y: 6 },
    ],
  },
  { label: 'Series B', data: [{ x: 2, y: 4 }] },
];
const getChart = () => cy.get('[data-testid="scatter-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('ScatterChart — Interaction', () => {
  it('handles repeated clicks', () => {
    cy.customMount(<ScatterChart data={data} />);
    getCanvas().click('center', { force: true });
    getCanvas().click('center', { force: true });
    getCanvas().should('exist');
  });
  it('handles pointer movement with crosshair', () => {
    cy.customMount(<ScatterChart data={data} options={{ crosshair: true }} />);
    getCanvas().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getCanvas().trigger('mouseout', { force: true });
    getChart().should('have.attr', 'data-crosshair', 'true');
  });
  it('updates effect and crosshair', () => {
    const Harness = () => {
      const [active, setActive] = useState(false);
      return (
        <>
          <button onClick={() => setActive(!active)}>Toggle</button>
          <ScatterChart
            data={data}
            effect={active ? 'bounce' : 'none'}
            options={{ crosshair: active }}
          />
        </>
      );
    };
    cy.customMount(<Harness />);
    cy.contains('button', 'Toggle').click();
    getChart().should('have.attr', 'data-effect', 'bounce');
    getChart().should('have.attr', 'data-crosshair', 'true');
    cy.contains('button', 'Toggle').click();
    getChart().should('have.attr', 'data-effect', 'none');
  });
  it('unmounts and remounts the chart', () => {
    const Harness = () => {
      const [visible, setVisible] = useState(true);
      return (
        <>
          <button onClick={() => setVisible(!visible)}>Toggle chart</button>
          {visible && <ScatterChart data={data} />}
        </>
      );
    };
    cy.customMount(<Harness />);
    getCanvas().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getCanvas().should('exist');
  });
});
