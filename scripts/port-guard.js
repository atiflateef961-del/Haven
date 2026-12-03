#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { createRequire } = require('node:module');
const os = require('node:os');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const APPS = {
  web: { directory: path.join(ROOT, 'apps', 'web'), defaultPort: 3000 },
  api: { directory: path.join(ROOT, 'apps', 'api'), defaultPort: 4000 },
};
const OWNER_PREFIX = `haven-dev-${crypto.createHash('sha256').update(ROOT).digest('hex').slice(0, 12)}`;

function ownerMarkerPath(appName) {
  return path.join(os.tmpdir(), `${OWNER_PREFIX}-${appName}.json`);
}

function processStartTime(pid) {
  if (process.platform === 'win32') {
    const result = run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${pid} -ErrorAction Stop).StartTime.ToUniversalTime().Ticks`]);
    return result.status === 0 ? result.stdout.trim() : null;
  }
  const result = run('ps', ['-p', String(pid), '-o', 'lstart=']);
  return result.status === 0 ? result.stdout.trim() : null;
}

function markedRepoProcess(pid, appName, port) {
  const marker = ownerMarkerPath(appName);
  try {
    const owner = JSON.parse(fs.readFileSync(marker, 'utf8'));
    if (owner.pid !== pid || owner.app !== appName || owner.port !== port || owner.root !== ROOT) return null;
    const currentStart = processStartTime(pid);
    if (!currentStart || currentStart !== owner.startTime) return null;
    return { name: 'node (Haven dev launcher)', commandLine: owner.commandLine, _verifiedOwner: true };
  } catch { return null; }
}

function parseEnvFile(contents) {
  const values = {};
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
      if (match[2].trim().startsWith('"')) value = value.replace(/\\n/g, '\n').replace(/\\r/g, '\r');
    } else {
      value = value.replace(/\s+#.*$/, '').trim();
    }
    values[match[1]] = value;
  }
  return values;
}

function loadEnvironment(appDirectory, mode) {
  const fileNames = [
    '.env', '.env.local', `.env.${mode}`, `.env.${mode}.local`,
  ];
  const fileValues = {};
  for (const directory of [ROOT, appDirectory]) {
    for (const fileName of fileNames) {
      const filePath = path.join(directory, fileName);
      if (fs.existsSync(filePath)) Object.assign(fileValues, parseEnvFile(fs.readFileSync(filePath, 'utf8')));
    }
  }
  const env = { ...fileValues, ...process.env };
  if (!env.API_PORT && env.PORT) env.API_PORT = env.PORT;
  if (!env.API_PORT) env.API_PORT = '4000';
  if (!env.WEB_PORT) env.WEB_PORT = '3000';
  if (!env.API_HOST) env.API_HOST = 'localhost';
  if (!env.API_PROTOCOL) env.API_PROTOCOL = 'http';
  return env;
}

function lanAddress() {
  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family === 'IPv4' && !address.internal && !address.address.startsWith('169.254.')) {
        return address.address;
      }
    }
  }
  return 'localhost';
}

function validPort(value, name) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be an integer between 1 and 65535; received ${JSON.stringify(value)}.`);
  }
  return port;
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, ...options });
  if (result.error) return { status: 1, stdout: '', stderr: result.error.message };
  return { status: result.status ?? 1, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

function listeningPids(port) {
  if (process.platform === 'win32') {
    const result = run('netstat', ['-ano', '-p', 'tcp']);
    return [...new Set(result.stdout.split(/\r?\n/).flatMap((line) => {
      const columns = line.trim().split(/\s+/);
      if (columns.length < 5 || columns[0].toUpperCase() !== 'TCP' || columns[3].toUpperCase() !== 'LISTENING') return [];
      const localPort = Number(columns[1].slice(columns[1].lastIndexOf(':') + 1));
      const pid = Number(columns[4]);
      return localPort === port && Number.isInteger(pid) && pid > 0 ? [pid] : [];
    }))];
  }
  const lsof = run('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t']);
  if (lsof.status === 0) return [...new Set(lsof.stdout.split(/\s+/).map(Number).filter((pid) => Number.isInteger(pid) && pid > 0))];
  const ss = run('ss', ['-ltnp']);
  if (ss.status !== 0) return [];
  return [...new Set(ss.stdout.split(/\r?\n/).flatMap((line) => {
    const match = line.match(new RegExp(`(?:\\]|:|\\*)${port}\\s`));
    const pid = line.match(/pid=(\d+)/);
    return match && pid ? [Number(pid[1])] : [];
  }))];
}

function processDetails(pid) {
  if (process.platform === 'win32') {
    const command = `$p=Get-CimInstance Win32_Process -Filter 'ProcessId = ${pid}' -ErrorAction Stop; if($p){[pscustomobject]@{Name=$p.Name;CommandLine=$p.CommandLine}|ConvertTo-Json -Compress}`;
    const result = run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command]);
    if (result.status === 0 && result.stdout.trim()) {
      try { return JSON.parse(result.stdout.trim()); } catch { /* use the fallback below */ }
    }
    const wmic = run('wmic.exe', ['process', 'where', `processid=${pid}`, 'get', 'Name,CommandLine', '/format:list']);
    const values = Object.fromEntries(wmic.stdout.split(/\r?\n/).map((line) => {
      const split = line.indexOf('=');
      return split < 0 ? [] : [[line.slice(0, split), line.slice(split + 1)]];
    }));
    return values.Name && values.CommandLine ? { name: values.Name, commandLine: values.CommandLine } : null;
  }
  const result = run('ps', ['-p', String(pid), '-o', 'comm=', '-o', 'args=']);
  const commandLine = result.stdout.trim();
  return result.status === 0 && commandLine ? { name: commandLine.split(/\s+/)[0], commandLine } : null;
}

function repoDevProcess(details, appName) {
  if (!details) return false;
  const command = String(details.commandLine ?? details.CommandLine ?? '').replace(/\\/g, '/').toLowerCase();
  const root = ROOT.replace(/\\/g, '/').toLowerCase();
  if (!command.includes(root)) return false;
  if (appName === 'web') {
    const webWorkingDirectory = command.includes(`${root}/apps/web/`) || command.includes(`${root}/apps/web)`);
    const webCli = webWorkingDirectory && /(?:next(?:\.js)?(?:\/dist\/bin\/next)?\s+dev|next\/dist\/server\/lib\/start-server)/.test(command);
    // Next 16 runs the dev HTTP server in a child whose command line points at
    // the shared root node_modules tree, not apps/web. This is the sole Next
    // app in this workspace, and start-server.js is forked by `next dev`.
    const repoNextDevChild = command.includes(`${root}/node_modules/.pnpm/next@`) &&
      /\/node_modules\/next\/dist\/server\/lib\/start-server\.js(?:\s|$)/.test(command);
    return webCli || repoNextDevChild;
  }
  const name = String(details.name ?? details.Name ?? command.trim().split(/\s+/)[0])
    .replace(/^['"]|['"]$/g, '')
    .split('/')
    .pop();
  const isNode = /^node(?:\.exe)?$/i.test(name);
  const apiDevCli = command.includes(`${root}/apps/api/`) &&
    /(?:@nestjs\/cli|\/nest(?:\.js)?\s+start)/.test(command) &&
    /(?:--watch|\bstart:dev\b)/.test(command);
  const apiMain = `${root}/apps/api/dist/src/main`;
  const apiMainIndex = command.indexOf(apiMain);
  const apiMainSuffix = apiMainIndex < 0 ? null : command.slice(apiMainIndex + apiMain.length);
  const repoApiBuild = isNode && apiMainSuffix !== null &&
    (apiMainSuffix === '' || /^\.js(?:\s|$)/.test(apiMainSuffix) || /^\s/.test(apiMainSuffix));
  return apiDevCli || repoApiBuild;
}

function displayDetails(port, pid, details, repoMatch) {
  const name = details?.name ?? details?.Name ?? 'unknown';
  const commandLine = details?.commandLine ?? details?.CommandLine ?? '[command line unavailable]';
  console.error(`  port ${port} | PID ${pid} | ${name}${repoMatch ? ' | matching repository dev process' : ' | not verified as a repository dev process'}`);
  console.error(`    ${commandLine}`);
}

function killProcess(pid) {
  if (process.platform === 'win32') {
    const graceful = run('taskkill.exe', ['/PID', String(pid), '/T']);
    if (graceful.status === 0) return true;
    return run('taskkill.exe', ['/PID', String(pid), '/T', '/F']).status === 0;
  }
  try { process.kill(pid, 'SIGTERM'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
  return true;
}

async function waitForPortToFree(port, timeoutMs = 4000) {
  const endAt = Date.now() + timeoutMs;
  while (Date.now() < endAt) {
    if (listeningPids(port).length === 0) return true;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return listeningPids(port).length === 0;
}

function clearStaleNextDev(appName, port, isDevAction) {
  if (appName !== 'web' || !isDevAction) return;
  const devDirectory = path.resolve(APPS.web.directory, '.next', 'dev');
  const relative = path.relative(APPS.web.directory, devDirectory);
  if (relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Refusing to clean a .next/dev directory outside apps/web.');
  const lockFile = path.join(devDirectory, 'lock');
  if (!fs.existsSync(lockFile)) return;

  const nextProcesses = process.platform === 'win32'
    ? run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "$ErrorActionPreference='Stop'; try { Get-CimInstance Win32_Process -Filter \"Name = 'node.exe'\" | Select-Object ProcessId,Name,CommandLine | ConvertTo-Json -Compress } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 2 }"])
    : run('ps', ['-eo', 'pid=,comm=,args=']);
  if (nextProcesses.status !== 0) {
    throw new Error(`A Next.js dev lock exists at ${lockFile}, but active process state could not be verified. Close the matching repo process, then remove apps/web/.next/dev if it is stale.`);
  }

  let hasRepoDev = false;
  if (process.platform === 'win32' && nextProcesses.stdout.trim()) {
    let processes;
    try {
      const parsed = JSON.parse(nextProcesses.stdout.trim());
      processes = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      throw new Error('Could not parse Windows process inventory while checking the Next.js dev lock; refusing to delete .next/dev.');
    }
    const hiddenNodeProcess = processes.some((item) => /node\.exe$/i.test(item.Name ?? '') && !item.CommandLine);
    if (hiddenNodeProcess) throw new Error('A Node process command line could not be read; refusing to delete .next/dev while an active process cannot be ruled out.');
    hasRepoDev = processes.some((item) => repoDevProcess({ name: item.Name, commandLine: item.CommandLine }, 'web'));
  } else if (process.platform !== 'win32') {
    hasRepoDev = nextProcesses.stdout.split(/\r?\n/).some((line) => repoDevProcess({ commandLine: line }, 'web'));
  }
  if (hasRepoDev) {
    throw new Error(`A Next.js dev lock exists and a Haven web dev process is still running. Check its port before starting another instance (configured port ${port}).`);
  }

  fs.rmSync(devDirectory, { recursive: true, force: true });
  console.log('Removed stale apps/web/.next/dev cache (lock remained but no Haven Next dev process is running).');
}

async function prepare(appName, options) {
  const app = APPS[appName];
  const portKey = appName === 'web' ? 'WEB_PORT' : 'API_PORT';
  const port = validPort(options.env[portKey], portKey);
  let pids = listeningPids(port);
  if (pids.length > 0) {
    const holders = pids.map((pid) => ({ pid, details: processDetails(pid) ?? markedRepoProcess(pid, appName, port) }));
    const allRepoProcesses = holders.every((holder) => repoDevProcess(holder.details, appName));
    const restartRepoDev = (options.action === 'dev' ||
      (appName === 'api' && ['start:dev', 'start:debug'].includes(options.action))) && allRepoProcesses;
    if (!options.kill) {
      if (options.allowRepo && allRepoProcesses) {
        console.log(`Detected the existing Haven ${appName} server on port ${port}.`);
        return true;
      }
    }
    if (!options.kill && !restartRepoDev) {
      console.error(`${appName} startup blocked: port ${port} is already in use.`);
      for (const holder of holders) displayDetails(port, holder.pid, holder.details, repoDevProcess(holder.details, appName));
      console.error(`To stop only a matching Haven ${appName} process, rerun with: corepack pnpm --filter @hms/${appName} ${appName === 'web' ? 'dev' : 'start:dev'} -- --kill`);
      console.error('Unknown or unverified listeners are left untouched.');
      process.exitCode = 1;
      return false;
    }
    if (restartRepoDev && !options.kill) console.log(`Restarting the existing Haven ${appName} server on port ${port}.`);
    for (const holder of holders) {
      if (!repoDevProcess(holder.details, appName)) {
        console.error(`Refusing to kill PID ${holder.pid}: it could not be positively identified as this repository's ${appName} dev process.`);
        process.exitCode = 1;
        return false;
      }
      console.log(`Stopping matching Haven ${appName} dev process PID ${holder.pid}.`);
      killProcess(holder.pid);
    }
    if (!(await waitForPortToFree(port))) {
      console.error(`Port ${port} is still occupied after stopping the matching repository process.`);
      process.exitCode = 1;
      return false;
    }
    pids = [];
  }
  if (pids.length === 0 && appName === 'web') clearStaleNextDev(appName, port, options.action === 'dev');
  options.env[portKey] = String(port);
  return true;
}

function resolveCommand(appName, action, env) {
  const app = APPS[appName];
  const appRequire = createRequire(path.join(app.directory, 'package.json'));
  if (appName === 'web') {
    const nextCli = appRequire.resolve('next/dist/bin/next');
    const port = validPort(env.WEB_PORT, 'WEB_PORT');
    const args = action === 'dev'
      ? ['dev', '--hostname', '0.0.0.0', '--port', String(port)]
      : ['start', '--hostname', '0.0.0.0', '--port', String(port)];
    return { command: process.execPath, args: [nextCli, ...args] };
  }
  if (action === 'start:prod') {
    return { command: process.execPath, args: [path.join(app.directory, 'dist', 'src', 'main.js')] };
  }
  const nestCli = appRequire.resolve('@nestjs/cli/bin/nest.js');
  const args = action === 'start:dev'
    ? ['start', '--watch']
    : action === 'start:debug'
      ? ['start', '--debug', '--watch']
      : ['start'];
  return { command: process.execPath, args: [nestCli, ...args] };
}

function runChild(appName, action, env) {
  const { command, args } = resolveCommand(appName, action, env);
  const markReady = appName === 'web' && action === 'dev';
  const child = spawn(command, args, { cwd: APPS[appName].directory, env, stdio: markReady ? ['inherit', 'pipe', 'pipe'] : 'inherit', windowsHide: true });
  let startupOutput = '';
  const ownedMarkers = [];
  const relayOutput = (stream, target) => {
    if (!stream) return;
    let pending = '';
    stream.on('data', (chunk) => {
      pending += chunk.toString();
      const lines = pending.split(/(?<=\n)/);
      pending = lines.pop() ?? '';
      const output = lines.join('').replaceAll('http://0.0.0.0:', `http://${lanAddress()}:`);
      if (output) target.write(output);
      if (!markReady || ownedMarkers.length || !/ready/i.test(startupOutput + chunk.toString())) return;
      startupOutput += chunk.toString();
      const port = Number(env.WEB_PORT);
      for (const pid of listeningPids(port)) {
        const startTime = processStartTime(pid);
        if (!startTime) continue;
        const markerPath = ownerMarkerPath(appName);
        const owner = { pid, startTime, app: appName, port, root: ROOT, commandLine: `${command} ${args.join(' ')} (cwd ${APPS.web.directory})` };
        try {
          fs.writeFileSync(markerPath, JSON.stringify(owner), 'utf8');
          ownedMarkers.push({ markerPath, pid });
        } catch { /* marker is an optional Windows fallback */ }
      }
    });
    stream.on('end', () => {
      if (pending) target.write(pending.replaceAll('http://0.0.0.0:', `http://${lanAddress()}:`));
    });
  };
  relayOutput(child.stdout, process.stdout);
  relayOutput(child.stderr, process.stderr);
  let stopping = false;
  let shutdownTimer;
  const shutdown = (signal) => {
    if (stopping) return;
    stopping = true;
    if (child.exitCode !== null || child.signalCode !== null) return;
    if (process.platform === 'win32' && child.pid) {
      // Next's CLI forks the HTTP server; terminate the entire owned tree so
      // Ctrl+C cannot leave start-server.js listening after the CLI exits.
      const stopped = killProcess(child.pid);
      if (!stopped) console.error(`Could not stop the ${appName} child process tree cleanly.`);
    } else {
      try { child.kill(signal === 'SIGHUP' ? 'SIGTERM' : signal); } catch { /* exit event handles an already stopped child */ }
    }
    shutdownTimer = setTimeout(() => {
      if (child.exitCode === null && child.signalCode === null) {
        if (process.platform === 'win32' && child.pid) run('taskkill.exe', ['/PID', String(child.pid), '/T', '/F']);
        else child.kill('SIGTERM');
      }
    }, 5000);
    shutdownTimer.unref();
  };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
    try { process.on(signal, () => shutdown(signal)); } catch { /* unsupported signal on this platform */ }
  }
  child.on('error', (error) => {
    console.error(`Could not start ${appName}: ${error.message}`);
    process.exitCode = 1;
  });
  child.on('exit', (code, signal) => {
    for (const { markerPath, pid } of ownedMarkers) {
      try {
        const owner = JSON.parse(fs.readFileSync(markerPath, 'utf8'));
        if (owner.pid === pid) fs.rmSync(markerPath, { force: true });
      } catch { /* no marker was written */ }
    }
    if (shutdownTimer) clearTimeout(shutdownTimer);
    process.exitCode = code ?? (signal ? 1 : 0);
  });
}

async function main(argv) {
  const appName = argv.shift();
  if (!APPS[appName]) throw new Error('Usage: node scripts/port-guard.js <web|api> [--check|--run <action>] [--kill]');
  const kill = argv.includes('--kill');
  const runIndex = argv.indexOf('--run');
  const action = runIndex >= 0 ? argv[runIndex + 1] : null;
  const mode = action === 'start:prod' || (appName === 'web' && action === 'start')
    ? 'production'
    : (process.env.NODE_ENV ?? 'development');
  const env = loadEnvironment(APPS[appName].directory, mode);
  const checkOnly = argv.includes('--check');
  const guardedAction = action ?? (argv.includes('--dev') ? 'dev' : null);
  const ok = await prepare(appName, { env, kill, allowRepo: checkOnly, action: guardedAction });
  if (!ok || checkOnly || !action || ok === 'already-running') return;
  env.NODE_ENV = mode;
  if (appName === 'web') env.PORT = env.WEB_PORT;
  runChild(appName, action, env);
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`Startup guard failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { parseEnvFile, validPort, repoDevProcess };
