import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';

const componentName = process.argv[2];

if (!componentName) {
  console.error('Usage: yarn coverage:cypress:component <component-name>');
  process.exit(1);
}

const rootDirectory = process.cwd();

const coverageDirectory = path.join(rootDirectory, 'coverage', 'cypress');
const nycOutputDirectory = path.join(rootDirectory, '.nyc_output');

const cypressExecutable = path.join(rootDirectory, 'node_modules', 'cypress', 'bin', 'cypress');

const nycExecutable = path.join(rootDirectory, 'node_modules', 'nyc', 'bin', 'nyc.js');

// Remove previous Cypress coverage so this report contains only this component.
if (existsSync(coverageDirectory)) {
  rmSync(coverageDirectory, { recursive: true, force: true });
}

if (existsSync(nycOutputDirectory)) {
  rmSync(nycOutputDirectory, { recursive: true, force: true });
}

const specPattern = `cypress/components/${componentName}/*.cy.tsx`;

console.log(`\nRunning Cypress coverage for: ${componentName}`);
console.log(`Specs: ${specPattern}\n`);

execFileSync(process.execPath, [cypressExecutable, 'run', '--component', '--spec', specPattern], {
  stdio: 'inherit',
  cwd: rootDirectory,
});

console.log(`\nGenerating coverage report for: ${componentName}\n`);

execFileSync(
  process.execPath,
  [
    nycExecutable,
    'report',
    '--reporter=text',
    '--reporter=html',
    '--reporter=json',
    '--reporter=json-summary',
    '--reporter=lcov',
    '--report-dir=coverage/cypress',
  ],
  {
    stdio: 'inherit',
    cwd: rootDirectory,
  },
);

console.log('\nCoverage report generated:');
console.log('coverage/cypress/index.html');
