const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { buildTestArgs, createSpawnOptions, signalsFor } = require('./test-ci.cjs');

test('uses a deterministic non-watch test command', () => {
  const args = buildTestArgs(['--include=src/**/*.spec.ts']);

  assert.equal(args[1], 'test');
  assert.equal(args.at(-5), '--watch=false');
  assert.equal(args.at(-4), '--browsers=ChromeHeadlessCI');
  assert.equal(args.at(-3), '--progress=false');
  assert.equal(args.at(-2), '--source-map=false');
  assert.equal(args.at(-1), '--karma-config=karma.ci.conf.cjs');
});

test('uses detached process groups on POSIX and taskkill-compatible mode on Windows', () => {
  assert.equal(createSpawnOptions('darwin').detached, true);
  assert.equal(createSpawnOptions('linux').detached, true);
  assert.equal(createSpawnOptions('win32').detached, false);
});

test('registers only signals supported by each platform', () => {
  assert.deepEqual(signalsFor('win32'), ['SIGINT', 'SIGTERM']);
  assert.deepEqual(signalsFor('darwin'), ['SIGINT', 'SIGTERM', 'SIGHUP']);
  assert.deepEqual(signalsFor('linux'), ['SIGINT', 'SIGTERM', 'SIGHUP']);
});

test('keeps macOS runner acquisition outside the blocking CI workflow', () => {
  const workflowDir = path.join(__dirname, '..', '.github', 'workflows');
  const blockingWorkflow = fs.readFileSync(path.join(workflowDir, 'ci.yml'), 'utf8');
  const macosWorkflow = fs.readFileSync(path.join(workflowDir, 'ci-macos.yml'), 'utf8');

  assert.doesNotMatch(blockingWorkflow, /macos-15/);
  assert.match(blockingWorkflow, /os:\s*\[ubuntu-latest, windows-latest\]/);
  assert.match(macosWorkflow, /runs-on:\s*macos-15/);
  assert.match(macosWorkflow, /continue-on-error:\s*true/);
  assert.match(macosWorkflow, /chrome-headless-shell/);
  assert.match(macosWorkflow, /mac-arm64/);
  assert.match(macosWorkflow, /CHROME_BIN: \$\{\{ steps\.chrome\.outputs\.chrome-path \}\}/);
  assert.doesNotMatch(macosWorkflow, /^(\s*)(push|pull_request):/m);
  assert.match(macosWorkflow, /workflow_dispatch:/);
  assert.match(macosWorkflow, /schedule:/);
  assert.match(macosWorkflow, /cron:\s*['"]0 2 \* \* 1['"]/);
});
