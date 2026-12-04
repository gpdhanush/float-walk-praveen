import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDirectory = dirname(fileURLToPath(import.meta.url));
const applicationRoot = resolve(
  process.env.LITESPEED_APP_ROOT || process.env.PASSENGER_APP_ROOT || backendDirectory,
);
const restartFile = join(applicationRoot, 'tmp', 'restart.txt');

mkdirSync(dirname(restartFile), { recursive: true });
writeFileSync(restartFile, `${new Date().toISOString()}\n`, 'utf8');

console.log(`LiteSpeed restart signal written to ${restartFile}. Activation is deferred; verify the app separately.`);
