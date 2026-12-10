// Local Next.js runner. No deployment, Cloudflare runtime, or telemetry.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const [command = 'dev', ...passed] = process.argv.slice(2);
if (!['dev', 'build', 'start'].includes(command)) throw new Error('Unsupported Next.js command');
// The preview manager may use Vite-style host/port flags; translate only those.
const flags = passed.flatMap((arg) => arg === '--host' ? ['--hostname'] : arg === '--strictPort' ? [] : [arg]);
const defaults = command === 'build' ? [] : ['--hostname', '127.0.0.1', '--port', '5173'];
const child = spawn(process.execPath, [require.resolve('next/dist/bin/next'), command, ...defaults, ...flags], {
  stdio: 'inherit',
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => process.exit(code ?? 1));
child.on('error', (error) => { console.error(error.message); process.exit(1); });
