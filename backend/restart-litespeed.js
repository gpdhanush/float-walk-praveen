import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDirectory = dirname(fileURLToPath(import.meta.url));
const restartFile = join(backendDirectory, 'tmp', 'restart.txt');

mkdirSync(dirname(restartFile), { recursive: true });
writeFileSync(restartFile, `${new Date().toISOString()}\n`, 'utf8');

console.log(`LiteSpeed restart signal written to ${restartFile}. Activation is deferred; verify the app separately.`);
