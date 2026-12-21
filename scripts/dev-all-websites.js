const { spawn } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

const services = [
  { name: 'api', cmd: 'npm', args: ['run', 'dev:api'] },
  { name: 'customer', cmd: 'npm', args: ['run', 'dev:customer'] },
  { name: 'franchise', cmd: 'npm', args: ['run', 'dev:franchise'] },
  { name: 'technician', cmd: 'npm', args: ['run', 'dev:technician'] },
  { name: 'admin', cmd: 'npm', args: ['run', 'dev:admin'] },
];

const procs = services.map(({ name, cmd, args }) => {
  const child = spawn(cmd, args, { shell: true, stdio: 'pipe', cwd: rootDir });
  child.stdout.on('data', (d) => process.stdout.write(`[${name}] ${d}`));
  child.stderr.on('data', (d) => process.stderr.write(`[${name}] ${d}`));
  child.on('exit', (code) => console.log(`[${name}] exited with code ${code}`));
  return child;
});

function shutdown() {
  for (const p of procs) {
    if (!p.killed) p.kill();
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
