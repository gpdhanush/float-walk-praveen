import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const backendDirectory = dirname(fileURLToPath(import.meta.url));
const configuredRoot = process.env.LITESPEED_APP_ROOT || process.env.PASSENGER_APP_ROOT;
const applicationRoot = configuredRoot
  ? resolve(isAbsolute(configuredRoot) ? configuredRoot : join(homedir(), configuredRoot))
  : backendDirectory;
const restartFile = join(applicationRoot, 'tmp', 'restart.txt');
const healthUrl = process.env.LITESPEED_HEALTH_URL || 'https://api.floatwalktiruppur.in/health';

mkdirSync(dirname(restartFile), { recursive: true });

let previousStartedAt;
try {
  const response = await fetch(healthUrl, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (response.ok) {
    const health = await response.json();
    previousStartedAt = health.startedAt;
  }
} catch {
  // The app may be unavailable before the restart; the post-signal check will report failure if it stays unavailable.
}

writeFileSync(restartFile, `${new Date().toISOString()}\n`, 'utf8');

console.log(`LiteSpeed restart signal written to ${restartFile}; checking ${healthUrl} for a new app instance.`);

const deadline = Date.now() + 30000;
let lastError;

while (Date.now() < deadline) {
  try {
    const response = await fetch(healthUrl, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`Health check returned HTTP ${response.status}`);

    const health = await response.json();
    if (
      health.status === 'ok' &&
      typeof health.startedAt === 'string' &&
      health.startedAt !== previousStartedAt
    ) {
      console.log(`LiteSpeed app restart verified. New instance started at ${health.startedAt}.`);
      process.exit(0);
    }
  } catch (error) {
    lastError = error;
  }

  await new Promise((resolve) => setTimeout(resolve, 1000));
}

throw new Error(
  `Restart signal was written, but a new app instance was not confirmed within 30 seconds. ` +
  `Check the configured application root and LiteSpeed logs.${lastError instanceof Error ? ` Last health check error: ${lastError.message}` : ''}`,
);
