const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const lockPath = path.join(os.tmpdir(), 'reusable-forms-test.lock');
const ngCli = require.resolve('@angular/cli/bin/ng.js');
const extraArgs = process.argv.slice(2);
let lockFd;
let child;
let stopping = false;

function processIsAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

function acquireLock() {
  try {
    lockFd = fs.openSync(lockPath, 'wx');
    fs.writeFileSync(lockFd, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }));
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;

    try {
      const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
      if (Number.isInteger(lock.pid) && processIsAlive(lock.pid)) {
        console.error(`Another reusable-forms test runner is already active (pid ${lock.pid}).`);
        process.exitCode = 1;
        return false;
      }
    } catch {
      // A partial lock left by a forced termination is safe to replace.
    }
    fs.rmSync(lockPath, { force: true });
    return acquireLock();
  }
  return true;
}

function releaseLock() {
  if (lockFd === undefined) return;
  try {
    fs.closeSync(lockFd);
  } catch {
    // The descriptor may already be closed during process shutdown.
  }
  fs.rmSync(lockPath, { force: true });
  lockFd = undefined;
}

function stopChild(signal = 'SIGTERM') {
  if (stopping || !child || child.exitCode !== null) return;
  stopping = true;
  terminateChildGroup(signal);
}

function terminateChildGroup(signal = 'SIGTERM') {
  if (!child?.pid) return;
  try {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
    } else {
      process.kill(-child.pid, signal);
    }
  } catch {
    // The child can exit between the check and the signal.
  }
}

if (acquireLock()) {
  const args = [
    ngCli,
    'test',
    ...extraArgs,
    '--watch=false',
    '--browsers=ChromeHeadless',
    '--progress=false',
    '--source-map=false',
    '--karma-config=karma.ci.conf.cjs',
  ];

  child = spawn(process.execPath, args, {
    detached: process.platform !== 'win32',
    env: { ...process.env, CI: 'true', NG_CLI_ANALYTICS: 'false' },
    stdio: 'inherit',
  });

  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.once(signal, () => stopChild(signal));
  }

  child.once('error', (error) => {
    console.error(error);
    terminateChildGroup();
    releaseLock();
    process.exitCode = 1;
  });

  child.once('exit', (code, signal) => {
    terminateChildGroup();
    releaseLock();
    process.exitCode = code ?? (signal ? 1 : 0);
  });
}

process.once('exit', releaseLock);
