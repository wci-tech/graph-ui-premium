/** @jsxImportSource @emotion/react */
import { HeatmapChart } from '@/components/chartjs/components';
import { useState } from 'react';
import type { HeatmapChartProps } from '@/components/chartjs/components/heatmap-chart/HeatmapChart.types';

const mockData: HeatmapChartProps = {
  xLabels: ['Mon', 'Tue'],
  yLabels: ['AM', 'PM'],
  data: [
    { x: 'Mon', y: 'AM', v: 10 },
    { x: 'Tue', y: 'AM', v: 20 },
    { x: 'Mon', y: 'PM', v: 30 },
    { x: 'Tue', y: 'PM', v: 40, color: '#2563eb' },
  ],
};
const getChart = () => cy.get('[data-testid="heatmap-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('HeatmapChart — Interaction', () => {
  it('handles pointer movement with crosshair enabled', () => {
    cy.customMount(<HeatmapChart {...mockData} options={{ crosshair: true, enableHover: true }} />);
    getChart().should('have.attr', 'data-crosshair', 'true');
    getCanvas().trigger('mousemove', { position: 'center' });
    getCanvas().trigger('mouseout');
    getCanvas().should('exist');
  });
  it('handles repeated clicks', () => {
    cy.customMount(<HeatmapChart {...mockData} />);
    getCanvas().click('center').click('center');
    getCanvas().should('exist');
  });
  it('updates the effect and crosshair', () => {
    const Harness = () => {
      const [active, setActive] = useState(false);
      return (
        <>
          <button onClick={() => setActive(!active)}>Update chart</button>
          <HeatmapChart
            {...mockData}
            effect={active ? 'bounce' : 'none'}
            options={{ crosshair: active }}
          />
        </>
      );
    };
    cy.customMount(<Harness />);
    getChart().should('have.attr', 'data-crosshair', 'false');
    cy.contains('button', 'Update chart').click();
    getChart()
      .should('have.attr', 'data-effect', 'bounce')
      .and('have.attr', 'data-crosshair', 'true');
    getCanvas().should('exist');
  });
  it('unmounts and remounts the chart', () => {
    const Harness = () => {
      const [visible, setVisible] = useState(true);
      return (
        <>
          <button onClick={() => setVisible(!visible)}>Toggle chart</button>
          {visible && <HeatmapChart {...mockData} />}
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
