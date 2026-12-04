import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';

interface Proc {
  name: string;
  command: string;
  args: string[];
  env?: Record<string, string>;
}

const servicesOnly = process.argv.includes('--services-only');
const nodeArgs = ['--disable-warning=ExperimentalWarning'];

const shared = {
  TEST_HOOKS: process.env.TEST_HOOKS ?? '1',
  LOG_LEVEL: process.env.LOG_LEVEL ?? 'info',
};

const procs: Proc[] = [
  {
    name: 'catalog',
    command: process.execPath,
    args: [...nodeArgs, 'services/catalog/src/server.ts'],
    env: { PORT: '4001', CATALOG_LATENCY_MS: process.env.CATALOG_LATENCY_MS ?? '0-1200' },
  },
  { name: 'accounts', command: process.execPath, args: [...nodeArgs, 'services/accounts/src/server.ts'], env: { PORT: '4002' } },
  { name: 'playback', command: process.execPath, args: [...nodeArgs, 'services/playback/src/server.ts'], env: { PORT: '4003' } },
];

if (!servicesOnly) {
  procs.push({ name: 'web', command: 'npm', args: ['run', 'dev', '--workspace', '@streamlite/web'] });
}

const colors = ['\x1b[36m', '\x1b[35m', '\x1b[33m', '\x1b[32m'];
const reset = '\x1b[0m';
const children: ChildProcess[] = [];

procs.forEach((proc, i) => {
  const prefix = `${colors[i % colors.length]}${proc.name.padEnd(8)}${reset} | `;
  const child = spawn(proc.command, proc.args, {
    env: { ...process.env, ...shared, ...proc.env },
    shell: proc.command === 'npm' && process.platform === 'win32',
  });
  children.push(child);

  const pipe = (stream: NodeJS.ReadableStream | null, out: NodeJS.WriteStream) => {
    let buffer = '';
    stream?.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) out.write(prefix + line + '\n');
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);

  child.on('exit', (code) => {
    process.stdout.write(`${prefix}exited with code ${code}\n`);
    shutdown(code ?? 1);
  });
});

let stopping = false;
function shutdown(code: number) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill('SIGTERM');
  setTimeout(() => process.exit(code), 500);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
