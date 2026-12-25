import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const coverageDir = path.join(rootDir, 'coverage', 'cypress');
const nycOutputDir = path.join(rootDir, '.nyc_output');
const nycCliPath = path.join(rootDir, 'node_modules', 'nyc', 'bin', 'nyc.js');
const cypressCliPath = path.join(rootDir, 'node_modules', 'cypress', 'bin', 'cypress');

const isCombinedCoverage = process.env.COMBINED_COVERAGE === 'true';
const specPattern = process.argv[2];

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
 * Remove only previous Cypress coverage output.
 * Preserve existing Vitest coverage.
 */
rmSync(coverageDir, { recursive: true, force: true });
rmSync(nycOutputDir, { recursive: true, force: true });

mkdirSync(coverageDir, { recursive: true });

console.log('\nRunning Cypress component tests...\n');

if (specPattern) {
  console.log(`Specs: ${specPattern}\n`);
}

/**
 * Run Cypress with Istanbul instrumentation enabled.
 */
execFileSync(
  process.execPath,
  [cypressCliPath, 'run', '--component', ...(specPattern ? ['--spec', specPattern] : [])],
  {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      CYPRESS_COVERAGE: 'true',
    },
  },
);

console.log('\nCypress component tests completed.\n');

/**
 * Verify that Cypress collected coverage before running NYC.
 */
const hasCoverageData =
  existsSync(nycOutputDir) && readdirSync(nycOutputDir).some((file) => file.endsWith('.json'));

if (!hasCoverageData) {
  throw new Error(
    '[Coverage Error]: Cypress did not generate .nyc_output coverage data.\n' +
      'Check Istanbul instrumentation, Cypress coverage support and task registration.',
  );
}

console.log('Generating final Cypress coverage report...\n');

/**
 * Print the standalone coverage table only when Cypress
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
 * Generate the final coverage report.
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

assertFileExists(coverageJsonPath, 'Cypress coverage JSON');

const coverage = JSON.parse(readFileSync(coverageJsonPath, 'utf8'));

if (!Object.keys(coverage).length) {
  throw new Error('[Coverage Error]: Cypress did not collect any source coverage.');
}

console.log('\nCypress coverage created successfully.\n');
console.log(`HTML: ${path.join(coverageDir, 'index.html')}`);
console.log(`JSON: ${coverageJsonPath}`);
console.log(`Summary: ${path.join(coverageDir, 'coverage-summary.json')}`);
console.log(`LCOV: ${path.join(coverageDir, 'lcov.info')}`);
