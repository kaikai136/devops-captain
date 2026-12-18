// M-CAPTAIN.1: internal-only Fierfly runtime. Never prints the bridge token.
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCaptainApp } from './app.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../..');
const dataDir = process.env.FIERFLY_DATA_DIR || resolve(root, 'backend/data/fierfly');
const tokenFile = process.env.FIERFLY_TOKEN_FILE || resolve(dataDir, 'api-token');
mkdirSync(dirname(tokenFile), { recursive: true, mode: 0o700 });
let token = process.env.FIERFLY_TOKEN || '';
if (!token) {
  try { token = readFileSync(tokenFile, 'utf8').trim(); } catch {
    token = randomBytes(32).toString('hex');
    try { writeFileSync(tokenFile, token, { mode: 0o600, flag: 'wx' }); }
    catch { token = readFileSync(tokenFile, 'utf8').trim(); }
  }
}
const app = await createCaptainApp(token, dataDir);
await app.listen({ host: process.env.FIERFLY_BIND || '127.0.0.1', port: Number(process.env.FIERFLY_PORT || 3002) });
console.log('Fierfly platform runtime ready (AI disabled)');
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { void app.close().then(() => process.exit(0)); });
// A backend terminated by a supervisor must not leave a desktop child behind.
const parentPid = Number(process.env.CAPTAIN_PARENT_PID || 0);
if (parentPid > 0) {
  const parentWatch = setInterval(() => {
    try { process.kill(parentPid, 0); }
    catch { clearInterval(parentWatch); void app.close().then(() => process.exit(0)); }
  }, 1000);
  parentWatch.unref();
}
