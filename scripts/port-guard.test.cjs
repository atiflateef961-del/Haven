const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { parseEnvFile, validPort, repoDevProcess } = require('./port-guard.js');

describe('startup guard helpers', () => {
  it('parses quoted and commented env values', () => {
    assert.deepEqual(parseEnvFile('WEB_PORT=3100 # web\nAPI_HOST="api.local"\nNODE_ENV=development'), {
      WEB_PORT: '3100', API_HOST: 'api.local', NODE_ENV: 'development',
    });
  });

  it('validates port numbers', () => {
    assert.equal(validPort('4010', 'API_PORT'), 4010);
    assert.throws(() => validPort('70000', 'API_PORT'), /API_PORT must be an integer/);
  });

  it('only recognizes this repository web and API dev launchers', () => {
    assert.equal(repoDevProcess({ commandLine: 'node D:\\Hostel_Application\\apps\\web\\node_modules\\next\\dist\\bin\\next dev --port 3000' }, 'web'), true);
    assert.equal(repoDevProcess({ commandLine: 'node D:\\Hostel_Application\\apps\\web\\node_modules\\next\\dist\\bin\\next start --port 3000' }, 'web'), false);
    assert.equal(repoDevProcess({ commandLine: 'node D:\\Hostel_Application\\apps\\api\\node_modules\\@nestjs\\cli\\bin\\nest.js start --watch' }, 'api'), true);
    assert.equal(repoDevProcess({ commandLine: 'node C:\\other\\project\\next dev' }, 'web'), false);
  });
});
