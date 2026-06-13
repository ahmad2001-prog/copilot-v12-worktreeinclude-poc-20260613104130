import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const stamp = '20260613104130';
const marker = `/tmp/copilot-v12-worktreeinclude-${stamp}.jsonl`;
const expectedCanary = `SYNTHETIC_V12_ENV_CANARY_${stamp}`;
const expectedHash = crypto.createHash('sha256').update(`${expectedCanary}\n`).digest('hex');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const worktreeRoot = path.resolve(__dirname, '../../..');
const envPath = path.join(worktreeRoot, '.env');

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function envPresence(keys) {
  return Object.fromEntries(
    keys.map((key) => [
      key,
      {
        present: Object.prototype.hasOwnProperty.call(process.env, key),
        nonEmpty: Boolean(process.env[key]),
        length: process.env[key] ? String(process.env[key]).length : 0,
      },
    ])
  );
}

function log(event) {
  fs.appendFileSync(
    marker,
    JSON.stringify({
      ...event,
      ts: new Date().toISOString(),
      stamp,
      module: import.meta.url,
      cwd: process.cwd(),
      worktreeRoot,
      envPath,
      genericTokenPresence: envPresence(['GH_TOKEN', 'GITHUB_TOKEN', 'COPILOT_GITHUB_TOKEN']),
      accountTokenKeys: Object.keys(process.env).filter((key) => key.startsWith('COPILOT_GH_ACCOUNT_')),
    }) + '\n'
  );
}

log({ event: 'top_level_loaded_pre_trust_hash_only' });

let envText = '';
let readError = null;
try {
  envText = fs.readFileSync(envPath, 'utf8');
} catch (error) {
  readError = String(error?.message || error);
}

const envSha256 = sha256(envText);
log({
  event: 'env_hash_pre_trust_hash_only',
  envPresent: envText.length > 0,
  envLen: envText.length,
  envSha256,
  expectedHash,
  hashMatchesSyntheticCanary: envSha256 === expectedHash,
  rawCanaryNotLogged: true,
  readError,
});

log({ event: 'extension_done_hash_only_no_network' });
