import { useState } from 'react';
import { FunnelChart } from '@/components/echarts/components';

const labels = ['Visitors', 'Leads', 'Qualified', 'Customers'];
const values = [100, 75, 50, 25];
const mockData = { data: { labels, series: [{ label: 'Conversion', data: values }] } };
const getFunnelChart = () => cy.get('[data-testid="echarts-funnel-chart-test-id"]');
const getRenderedChart = () => getFunnelChart().find('canvas, svg').first();

describe('ECharts FunnelChart — Interaction', () => {
  it('handles repeated chart clicks', () => {
    cy.customMount(<FunnelChart {...mockData} />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().click('center', { force: true });
    getFunnelChart().should('be.visible');
  });

  it('handles pointer movement with crosshair disabled', () => {
    cy.customMount(<FunnelChart {...mockData} options={{ crosshair: false }} />);
    getRenderedChart().should('exist');
    getFunnelChart().trigger('pointermove', {
      eventConstructor: 'PointerEvent',
      clientX: 100,
      clientY: 100,
    });
    getFunnelChart().trigger('pointerout', {
      eventConstructor: 'PointerEvent',
      relatedTarget: null,
    });
    getFunnelChart().should('have.attr', 'data-crosshair', 'false');
  });

  it('handles pointer movement with crosshair enabled', () => {
    cy.customMount(<FunnelChart {...mockData} options={{ crosshair: true }} />);
    getRenderedChart().should('exist');
    getFunnelChart().trigger('pointermove', {
      eventConstructor: 'PointerEvent',
      clientX: 100,
      clientY: 100,
    });
    getFunnelChart().trigger('mousemove', { clientX: 100, clientY: 100 });
    getFunnelChart().trigger('pointerout', {
      eventConstructor: 'PointerEvent',
      relatedTarget: null,
    });
    getFunnelChart().trigger('mouseout');
    getFunnelChart().should('have.attr', 'data-crosshair', 'true');
  });

  it('unmounts and remounts the chart', () => {
    const Example = () => {
      const [mounted, setMounted] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setMounted((value) => !value)}>
            Toggle chart
          </button>
          {mounted && <FunnelChart {...mockData} />}
        </>
      );
    };
    cy.customMount(<Example />);
    getRenderedChart().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getFunnelChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getRenderedChart().should('exist');
  });

  it('shows and hides both crosshair overlays', () => {
    cy.customMount(<FunnelChart {...mockData} options={{ crosshair: true }} />);
    getRenderedChart().should('exist');
    getFunnelChart()
      .children()
      .its('length')
      .then((initialCount) => {
        getFunnelChart().trigger('pointermove', {
          eventConstructor: 'PointerEvent',
          clientX: 100,
          clientY: 100,
        });
        getFunnelChart()
          .children()
          .should('have.length', initialCount + 2);
        getFunnelChart().trigger('pointerout', {
          eventConstructor: 'PointerEvent',
          relatedTarget: null,
        });
        getFunnelChart().children().should('have.length', initialCount);
      });
  });

  it('does not show crosshair overlays when tooltip is disabled', () => {
    cy.customMount(
      <FunnelChart {...mockData} options={{ crosshair: true, tooltip: { show: false } }} />,
    );
    getRenderedChart().should('exist');
    getFunnelChart().should('have.attr', 'data-crosshair', 'false');
    getFunnelChart()
      .children()
      .its('length')
      .then((count) => {
        getFunnelChart().trigger('pointermove', {
          eventConstructor: 'PointerEvent',
          clientX: 100,
          clientY: 100,
        });
        getFunnelChart().children().should('have.length', count);
      });
  });
});
