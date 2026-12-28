import { spawnSync } from 'node:child_process';

import { suites } from './browser-regression-suites.mjs';

const suite = process.argv[2];
if (!Object.hasOwn(suites, suite)) throw Error('Choose boot, legacy or unified as the browser suite');
const results = [];
for (const name of suites[suite]) {
  console.log('\n=== ' + name + ' ===');
  const result = spawnSync(process.execPath, ['scripts/' + name + '.mjs'], {
    stdio: 'inherit',
    timeout: 300_000
  });
  if (result.error) console.error(result.error.message);
  results.push({ suite: name, status: result.status === 0 ? 'PASS' : 'FAIL' });
}
for (const {suite, status} of results) console.log('BROWSER RESULT', status, suite);
if (results.some(result => result.status === 'FAIL')) process.exitCode = 1;
