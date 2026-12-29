import { cpSync, rmSync } from 'node:fs';

rmSync('artifacts/site', { recursive: true, force: true });
cpSync('site', 'artifacts/site', { recursive: true });
