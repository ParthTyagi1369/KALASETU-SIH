/**
 * Runs the API and the Vite dev server together, with prefixed output.
 * No extra dependency — `npm run dev:all` from the project root.
 */
import { spawn } from 'node:child_process';

const procs = [
  { name: 'api', color: '\x1b[36m', cmd: 'npm', args: ['start', '--silent'], cwd: 'server' },
  { name: 'web', color: '\x1b[35m', cmd: 'npm', args: ['run', 'dev', '--silent'], cwd: '.' },
];

const children = [];
let shuttingDown = false;

const stop = (code = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    try { child.kill('SIGTERM'); } catch { /* already gone */ }
  }
  setTimeout(() => process.exit(code), 300);
};

for (const { name, color, cmd, args, cwd } of procs) {
  const child = spawn(cmd, args, { cwd, shell: process.platform === 'win32' });
  children.push(child);

  const prefix = `${color}[${name}]\x1b[0m `;
  const pipe = (stream, out) => {
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) out.write(`${prefix}${line}\n`);
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);

  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    const how = signal ? `killed by ${signal}` : `exited with ${code}`;
    process.stderr.write(`${prefix}${how} — stopping the other process\n`);
    if (code !== 0) {
      process.stderr.write(
        `${prefix}see the ${name} output above for the reason ` +
        `(a port already in use is the usual one)\n`,
      );
    }
    stop(code ?? 1);
  });
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
