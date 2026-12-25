/** @jsxImportSource @emotion/react */
import { useState } from 'react';
import ScatterChart from '@/components/echarts/components/scatter-chart/ScatterChart';
import type { ScatterChartProps } from '@/components/echarts/components/scatter-chart/ScatterChart.types';

const data: ScatterChartProps['data'] = {
  series: [
    {
      label: 'Series A',
      data: [
        [1, 2],
        [3, 4],
        [5, 6],
      ],
    },
    { label: 'Series B', data: [[2, 4]] },
  ],
};
const getChart = () => cy.get('[data-testid="echarts-scatter-chart-test-id"]');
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
