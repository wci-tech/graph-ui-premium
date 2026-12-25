import path from 'node:path';
import { existsSync } from 'node:fs';
import open from 'open';

const reportPath = path.resolve('coverage/combined/index.html');

if (!existsSync(reportPath)) {
  throw new Error('[Coverage Error]: Combined coverage report not found.');
}

await open(reportPath);
