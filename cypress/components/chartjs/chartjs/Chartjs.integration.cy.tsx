/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react';
import { DOWNLOAD_ITEMS } from '@/components/chartjs/utils/ChartJS.constants';
import { Chartjs } from '@/components/chartjs/Chartjs';

const mockData = {
  labels: ['Jan', 'Feb', 'Mar'],
  datasets: [
    {
      label: 'Sales',
      data: [12, 24, 18],
      backgroundColor: '#4054d1',
    },
  ],
};

const getCanvas = () => cy.get('canvas');
const getDownload = () => cy.get('[role="button"][aria-label="Download chart"]');

describe('Chartjs — Integration', () => {
  it('renders chart with default props', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} />);

    getCanvas().should('be.visible');
    getDownload().should('be.visible').and('contain.text', 'Download');
  });

  it('renders chart with custom options', () => {
    cy.customMount(
      <Chartjs
        type="bar"
        data={mockData}
        options={{
          height: 400,
          responsive: true,
          maintainAspectRatio: false,
        }}
      />,
    );

    getCanvas().should('be.visible');
  });

  it('renders chart with explicit plugins', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} plugins={[]} />);

    getCanvas().should('be.visible');
  });

  it('renders download by default', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} />);

    getDownload().should('be.visible');
  });

  it('hides download when disabled', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} showDownload={false} />);

    getDownload().should('not.exist');
    getCanvas().should('be.visible');
  });

  it('renders custom download text', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} downloadText="Export chart" />);

    getDownload().should('contain.text', 'Export chart');
  });

  it('renders custom aria label', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} ariaLable="Export sales report" />);

    cy.get('[role="button"][aria-label="Export sales report"]').should('be.visible');
  });

  it('uses fallback text and aria label for empty strings', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} ariaLable="" downloadText="" />);

    getDownload().should('contain.text', 'Download');
  });

  it('renders top-right download placement', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} downloadPlacement="top-right" />);

    getDownload().should('be.visible');
  });

  it('renders top-left download placement', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} downloadPlacement="top-left" />);

    getDownload().should('be.visible');
  });

  it('renders bottom-right download placement', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} downloadPlacement="bottom-right" />);

    getDownload().should('be.visible');
  });

  it('renders bottom-left download placement', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} downloadPlacement="bottom-left" />);

    getDownload().should('be.visible');
  });

  it('applies custom renderer styles', () => {
    cy.customMount(
      <Chartjs
        type="bar"
        data={mockData}
        customStyles={{
          container: css`
            padding: 20px;
          `,
          downloadWrapper: css`
            margin-bottom: 10px;
          `,
          downloadTrigger: css`
            cursor: pointer;
          `,
          downloadMenu: css`
            min-width: 150px;
          `,
          downloadLabel: css`
            color: rgb(255, 0, 0);
          `,
          downloadIcon: css`
            opacity: 0.8;
          `,
          chartWrapper: css`
            padding: 12px;
          `,
          chart: css`
            opacity: 0.9;
          `,
        }}
      />,
    );

    getCanvas().should('have.css', 'opacity', '0.9');
    getDownload().should('have.css', 'color', 'rgb(255, 0, 0)');
  });

  it('opens download menu', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} />);

    cy.get('[data-testid="chart-download-popover"]')
      .find('[role="button"][aria-label="Download chart"]')
      .click();

    DOWNLOAD_ITEMS.forEach((item) => {
      cy.contains(item.label).should('be.visible');
    });
  });

  it('downloads chart as PNG', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} />);

    cy.window().then((win) => {
      cy.stub(win.HTMLAnchorElement.prototype, 'click').as('downloadClick');
    });

    cy.get('[data-testid="chart-download-popover"]')
      .find('[role="button"][aria-label="Download chart"]')
      .click();

    cy.contains(/PNG/i).should('be.visible').click();

    cy.get('@downloadClick').should('have.been.called');
  });

  it('downloads chart as JPG', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} />);

    cy.window().then((win) => {
      cy.stub(win.HTMLAnchorElement.prototype, 'click').as('downloadClick');
    });

    cy.get('[data-testid="chart-download-popover"]')
      .find('[role="button"][aria-label="Download chart"]')
      .click();

    cy.contains(/JPG|JPEG/i)
      .should('be.visible')
      .click();

    cy.get('@downloadClick').should('have.been.called');
  });

  it('downloads chart as SVG', () => {
    cy.customMount(<Chartjs type="bar" data={mockData} />);

    cy.window().then((win) => {
      cy.stub(win.HTMLAnchorElement.prototype, 'click').as('downloadClick');
    });

    cy.get('[data-testid="chart-download-popover"]')
      .find('[role="button"][aria-label="Download chart"]')
      .click();

    cy.contains(/SVG/i).should('be.visible').click();

    cy.get('@downloadClick').should('have.been.called');
  });
});
