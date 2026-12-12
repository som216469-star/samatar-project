import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const pkg = JSON.parse(read('package.json'));
const main = read('src/main.tsx');
const server = read('server.ts');
const poc = read('src/features/auth/ClerkAuthPOC.tsx');
const envExample = read('.env.example');

assert.equal(pkg.dependencies['@clerk/react'], '6.20.1', 'React SDK must stay pinned');
assert.equal(pkg.dependencies['@clerk/express'], '2.1.106', 'Express SDK must stay pinned');
assert.equal(pkg.scripts['test:clerk-auth-poc'], 'node scripts/clerk-auth-poc-contract.mjs');

assert.match(main, /VITE_CLERK_AUTH_POC_ENABLED/);
assert.match(main, /import\.meta\.env\.MODE !== 'mobile'/);
assert.match(main, /\/auth-poc/);

assert.match(poc, /<ClerkProvider/);
assert.match(poc, /<SignIn/);
assert.match(poc, /<SignUp/);
assert.match(poc, /\/api\/auth\/clerk-poc\/verify/);
assert.doesNotMatch(poc, /CLERK_SECRET_KEY|sk_test_/i, 'Server secret must never enter browser source');

assert.match(server, /import \{ clerkMiddleware, getAuth \} from "@clerk\/express"/);
assert.match(server, /process\.env\.CLERK_AUTH_POC_ENABLED !== "true"/);
assert.match(server, /process\.env\.CLERK_SECRET_KEY/);
assert.match(server, /process\.env\.CLERK_PUBLISHABLE_KEY/);
assert.match(server, /process\.env\.VITE_CLERK_PUBLISHABLE_KEY/);
assert.match(server, /app\.use\([\s\S]*?\/api\/auth\/clerk-poc[\s\S]*?clerkMiddleware\(\)/);
assert.match(server, /app\.post\("\/api\/auth\/clerk-poc\/verify"/);
assert.match(server, /auth\.isAuthenticated/);
assert.match(server, /app\.post\("\/api\/auth\/login"/, 'Legacy Quantora login must remain available');

assert.match(envExample, /VITE_CLERK_PUBLISHABLE_KEY/);
assert.match(envExample, /CLERK_PUBLISHABLE_KEY/);
assert.match(envExample, /CLERK_SECRET_KEY/);
assert.match(envExample, /VITE_CLERK_AUTH_POC_ENABLED=false/);
assert.match(envExample, /CLERK_AUTH_POC_ENABLED=false/);
assert.doesNotMatch(envExample, /sk_test_[A-Za-z0-9]{10,}/, 'Do not commit a real Clerk secret');

const clerkMiddlewareMount = server.indexOf('"/api/auth/clerk-poc"');
const downstreamMiddleware = server.indexOf('// Security headers');
assert.ok(
  clerkMiddlewareMount >= 0 && downstreamMiddleware > clerkMiddlewareMount,
  'Clerk middleware must be mounted before downstream middleware'
);

const gitignore = read('.gitignore');
assert.ok(gitignore.split(/\r?\n/).includes('.env*'), 'Local environment files must remain ignored');

console.log('Clerk auth POC contract passed.');
