import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const scriptPath = path.join(repoRoot, 'scripts', 'openclaw-china-channels.js');

function runHelper(...args) {
  return execFileSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
}

test('helper examples command reads shared example data through catalog', () => {
  const stdout = runHelper('examples', 'feishu', '--json');
  const payload = JSON.parse(stdout);

  assert.equal(payload.id, 'feishu');
  assert.ok(Array.isArray(payload.queryCommands));
  assert.ok(payload.queryCommands.length > 0);
});

test('helper docs command reads shared detail data through catalog', () => {
  const stdout = runHelper('docs', 'wecom', '--json');
  const payload = JSON.parse(stdout);

  assert.equal(payload.id, 'wecom');
  assert.ok(Array.isArray(payload.features));
  assert.ok(Array.isArray(payload.fields));
});
