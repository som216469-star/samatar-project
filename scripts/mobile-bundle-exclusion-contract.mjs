import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assetsDir = path.join(root, 'dist-mobile', 'assets');

assert.ok(fs.existsSync(assetsDir), 'Mobile bundle must be built before running this contract');

const files = fs.readdirSync(assetsDir);
const clerkAssets = files.filter((name) => /clerk|ClerkAuthPOC/i.test(name));

assert.deepEqual(
  clerkAssets,
  [],
  `The web-only Clerk POC must not be packaged in the native build: ${clerkAssets.join(', ')}`
);

console.log('Mobile bundle exclusion contract passed: Clerk POC assets are absent.');
