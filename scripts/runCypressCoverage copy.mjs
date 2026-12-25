import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const coverageDir = path.join(rootDir, 'coverage', 'cypress');
const nycOutputDir = path.join(rootDir, '.nyc_output');
const nycCliPath = path.join(rootDir, 'node_modules', 'nyc', 'bin', 'nyc.js');
const cypressCliPath = path.join(rootDir, 'node_modules', 'cypress', 'bin', 'cypress');
const isCombinedCoverage = process.env.COMBINED_COVERAGE === 'true';

/**
 * Ensure a required CLI file exists before running it.
 */
const assertFileExists = (filePath, name) => {
  if (!existsSync(filePath)) {
    throw new Error(`[Coverage Error]: ${name} was not found:\n${filePath}`);
  }
};

assertFileExists(cypressCliPath, 'Cypress CLI');
assertFileExists(nycCliPath, 'NYC CLI');

/**
 * Remove only the previous Cypress coverage output.
 *
 * Do not remove the complete coverage directory because
 * Vitest coverage may already exist during the combined run.
 */
rmSync(coverageDir, { recursive: true, force: true });
rmSync(nycOutputDir, { recursive: true, force: true });
mkdirSync(coverageDir, { recursive: true });

console.log('\nRunning Cypress component tests...\n');

/**
 * Run all Cypress component specs first.
 *
 * @cypress/code-coverage collects coverage from every spec
 * and stores the accumulated Istanbul data in .nyc_output.
 */
execFileSync(process.execPath, [cypressCliPath, 'run', '--component'], {
  cwd: rootDir,
  stdio: 'inherit',
});

console.log('\nAll Cypress component tests completed.\n');
console.log('Generating final Cypress coverage report...\n');

/**
 * Show the standalone coverage table only when Cypress
 * is not running as part of the combined coverage pipeline.
 */
const coverageReporters = [
  ...(!isCombinedCoverage ? ['--reporter=text'] : []),
  '--reporter=html',
  '--reporter=json',
  '--reporter=json-summary',
  '--reporter=lcov',
];

/**
 * Generate coverage only once after the entire Cypress
 * run has completed.
 */
execFileSync(
  process.execPath,
  [
    nycCliPath,
    'report',
    '--temp-dir',
    nycOutputDir,
    '--report-dir',
    coverageDir,
    ...coverageReporters,
  ],
  {
    cwd: rootDir,
    stdio: 'inherit',
  },
);

const coverageJsonPath = path.join(coverageDir, 'coverage-final.json');

if (!existsSync(coverageJsonPath)) {
  throw new Error(
    `[Coverage Error]: Cypress coverage JSON was not generated:\n${coverageJsonPath}`,
  );
}

console.log('\nCypress coverage created successfully.\n');
console.log(`HTML: ${path.join(coverageDir, 'index.html')}`);
console.log(`JSON: ${coverageJsonPath}`);
console.log(`Summary: ${path.join(coverageDir, 'coverage-summary.json')}`);
console.log(`LCOV: ${path.join(coverageDir, 'lcov.info')}`);
