/** @jsxImportSource @emotion/react */
import { RadarChart } from '@/components/echarts/components';
import { useState } from 'react';

const mockData = {
  data: {
    labels: ['Speed', 'Power', 'Accuracy'],
    series: [
      { label: 'Team A', data: [70, 85, 90] },
      { label: 'Team B', data: [60, 75, 80] },
    ],
  },
};
const getRadarChart = () => cy.get('[data-testid="echarts-radar-chart-test-id"]');
const getRenderedChart = () => getRadarChart().find('canvas, svg').filter('canvas, svg').first();

describe('RadarChart — interaction', () => {
  it('handles repeated clicks', () => {
    cy.customMount(<RadarChart {...mockData} />);
    getRenderedChart().click('center', { force: true }).click('center', { force: true });
    getRadarChart().should('exist');
  });
  it('handles pointer movement with crosshair enabled', () => {
    cy.customMount(<RadarChart {...mockData} options={{ crosshair: true }} />);
    getRadarChart().should('have.attr', 'data-crosshair', 'true');
    getRenderedChart()
      .trigger('pointermove', { clientX: 100, clientY: 100, force: true })
      .trigger('mousemove', { force: true });
    getRadarChart().trigger('pointerleave', { force: true });
    getRadarChart().trigger('pointercancel', { force: true });
  });
  it('handles pointer movement with crosshair disabled', () => {
    cy.customMount(<RadarChart {...mockData} options={{ crosshair: false }} />);
    getRenderedChart().trigger('pointermove', { force: true });
    getRadarChart().should('have.attr', 'data-crosshair', 'false');
  });
  it('updates effect and remounts', () => {
    const Harness = () => {
      const [visible, setVisible] = useState(true);
      const [animated, setAnimated] = useState(false);
      return (
        <>
          <button onClick={() => setVisible(!visible)}>Toggle chart</button>
          <button onClick={() => setAnimated(!animated)}>Toggle effect</button>
          {visible && <RadarChart {...mockData} effect={animated ? 'bounce' : 'none'} />}
        </>
      );
    };
    cy.customMount(<Harness />);
    getRenderedChart().should('exist');
    cy.contains('button', 'Toggle effect').click();
    getRadarChart().should('have.attr', 'data-effect', 'bounce');
    cy.contains('button', 'Toggle chart').click();
    getRadarChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getRenderedChart().should('exist');
  });
  it('clears crosshair when moving outside the surface', () => {
    cy.customMount(
      <RadarChart {...mockData} options={{ crosshair: true }} colors={{ axisLine: '#334455' }} />,
    );
    getRadarChart()
      .find('canvas, svg')
      .first()
      .trigger('pointermove', { clientX: 100, clientY: 100, force: true });
    getRadarChart().trigger('pointermove', { force: true });
    getRadarChart().trigger('pointercancel', { force: true });
  });
});
