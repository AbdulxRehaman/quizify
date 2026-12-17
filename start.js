import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = process.argv.includes('--dev');
const shouldOpenBrowser = process.argv.includes('--open');
const serverDir = path.join(__dirname, 'server');
const clientDir = path.join(__dirname, 'client');

const serverScript = isDev
  ? path.join(serverDir, 'node_modules', 'nodemon', 'bin', 'nodemon.js')
  : path.join(serverDir, 'server.js');
const serverArgs = isDev ? ['server.js'] : [];

const clientScript = path.join(clientDir, 'node_modules', 'vite', 'bin', 'vite.js');

let serverReady = false;
let clientReady = false;
let browserOpened = false;
let shuttingDown = false;

const maybeOpenBrowser = () => {
  if (!shouldOpenBrowser || browserOpened || !serverReady || !clientReady) return;
  browserOpened = true;
  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', 'http://localhost:5173'], { stdio: 'ignore' });
  }
};

const prefixStream = (stream, label, writer, onLine) => {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        writer.write(`[${label}] ${line}\n`);
        onLine?.(line);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      writer.write(`[${label}] ${buffer}\n`);
      onLine?.(buffer);
    }
  });
};

console.log('==============================================');
console.log('  Starting Quizify (Backend + Frontend)...');
console.log('  Backend : http://localhost:5000');
console.log('  Frontend: http://localhost:5173');
console.log('==============================================\n');

const serverProc = spawn(process.execPath, [serverScript, ...serverArgs], {
  cwd: serverDir,
  stdio: ['inherit', 'pipe', 'pipe']
});

const clientProc = spawn(process.execPath, [clientScript], {
  cwd: clientDir,
  stdio: ['inherit', 'pipe', 'pipe']
});

prefixStream(serverProc.stdout, 'SERVER', process.stdout, (line) => {
  if (line.includes('Quizify Server')) {
    serverReady = true;
    maybeOpenBrowser();
  }
});
prefixStream(serverProc.stderr, 'SERVER', process.stderr);

prefixStream(clientProc.stdout, 'CLIENT', process.stdout, (line) => {
  if (line.includes('Local:')) {
    clientReady = true;
    maybeOpenBrowser();
  }
});
prefixStream(clientProc.stderr, 'CLIENT', process.stderr);

const killTree = (proc) => {
  if (!proc || !proc.pid) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
  } else if (!proc.killed) {
    proc.kill('SIGTERM');
  }
};

const shutdown = (signal, exitCode = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nStopping Quizify processes (${signal})...`);
  killTree(serverProc);
  killTree(clientProc);
  process.exit(exitCode);
};

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));

serverProc.on('exit', (code) => {
  if (!shuttingDown && code !== 0) {
    console.error(
      `\n[LAUNCHER] Backend server exited with code ${code}. Stopping frontend so errors are visible.`
    );
    shutdown('SERVER_EXIT', code || 1);
  }
});

clientProc.on('exit', (code) => {
  if (!shuttingDown && code !== 0) {
    console.error(`\n[LAUNCHER] Frontend exited with code ${code}.`);
    shutdown('CLIENT_EXIT', code || 1);
  }
});
