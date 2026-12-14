import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const pkg = JSON.parse(read('package.json'));
const main = read('src/main.tsx');
const server = read('server.ts');
const app = read('src/App.tsx');
const poc = read('src/features/auth/ClerkAuthPOC.tsx');
const envExample = read('.env.example');

assert.equal(pkg.dependencies['@clerk/react'], '6.20.1', 'React SDK must stay pinned');
assert.equal(pkg.dependencies['@clerk/express'], '2.1.106', 'Express SDK must stay pinned');
assert.equal(pkg.scripts['test:clerk-auth-poc'], 'node scripts/clerk-auth-poc-contract.mjs');

assert.match(main, /VITE_CLERK_AUTH_POC_ENABLED/);
assert.match(main, /import\.meta\.env\.MODE !== 'mobile'/);
assert.match(main, /\/auth-poc/);
assert.match(main, /'\/login'/);
assert.match(main, /'\/auth-poc\/sign-up'/);
assert.match(main, /'\/auth-poc\/sign-out'/);
assert.doesNotMatch(main, /'\/signup'/, 'Public school registration must remain in the main app');

assert.match(app, /clerkWebAuthEnabled && route === 'login'/);
assert.match(app, /window\.location\.assign\('\/login'\)/);
assert.match(app, /clerkWebAuthEnabled && publicRoute === 'signup'/);
assert.match(app, /window\.location\.assign\('\/auth-poc\/sign-up'\)/);
assert.match(app, /window\.location\.assign\('\/auth-poc\/sign-out'\)/);
assert.match(app, /clerkWebAuthEnabled/);

assert.match(poc, /<ClerkProvider/);
assert.match(poc, /<SignIn/);
assert.match(poc, /<SignUp/);
assert.equal((poc.match(/routing="hash"/g) || []).length, 2, 'Both Clerk React SPA auth components must use hash routing');
assert.match(poc, /href="\/auth-poc\/sign-up"/, 'A visible Clerk identity sign-up link must be available');
assert.match(poc, /\/api\/auth\/clerk-poc\/connect/);
assert.match(poc, /connectionError &&/);
assert.match(poc, /Dashboard-ka lama furin/);
assert.match(poc, /HTTP \$\{response\.status\}/);
assert.match(poc, /href="\/login"/);
assert.match(poc, /signInUrl="\/login"/);
assert.match(poc, /signUpUrl="\/auth-poc\/sign-up"/);
assert.match(poc, /fallbackRedirectUrl="\/auth-poc\/sign-up"/);
assert.match(poc, /autoSignOut/);
assert.doesNotMatch(poc, /Web Auth POC|Tijaabada gelitaanka Clerk/);
assert.doesNotMatch(poc, /CLERK_SECRET_KEY|sk_test_/i, 'Server secret must never enter browser source');

assert.match(server, /import \{ clerkClient, clerkMiddleware, getAuth \} from "@clerk\/express"/);
assert.match(server, /process\.env\.CLERK_AUTH_POC_ENABLED !== "true"/);
assert.match(server, /process\.env\.CLERK_SECRET_KEY/);
assert.match(server, /process\.env\.CLERK_PUBLISHABLE_KEY/);
assert.match(server, /process\.env\.VITE_CLERK_PUBLISHABLE_KEY/);
assert.match(server, /app\.use\([\s\S]*?\/api\/auth\/clerk-poc[\s\S]*?clerkMiddleware\(\)/);
assert.match(server, /app\.post\("\/api\/auth\/clerk-poc\/verify"/);
assert.match(server, /app\.post\("\/api\/auth\/clerk-poc\/connect"/);
assert.match(server, /app\.post\("\/api\/auth\/signup"/, 'School registration must continue to provision the Supabase Admin account');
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


assert.match(server, /app\.post\("\/api\/auth\/clerk-poc\/connect"/);
const clerkConnectStart = server.indexOf('app.post("/api/auth/clerk-poc/connect"');
const clerkConnectEnd = server.indexOf('app.post("/api/auth/login"', clerkConnectStart);
const clerkConnectRoute = server.slice(clerkConnectStart, clerkConnectEnd);
assert.ok(clerkConnectStart >= 0 && clerkConnectEnd > clerkConnectStart, 'Clerk account-link route must exist');
assert.match(clerkConnectRoute, /clerkClient\.users\.getUser\(auth\.userId\)/);
assert.match(clerkConnectRoute, /primaryEmailAddressId/);
assert.match(clerkConnectRoute, /verification\?\.status !== "verified"/);
assert.match(clerkConnectRoute, /\.eq\("email", email\)/);
assert.match(clerkConnectRoute, /\.eq\("school_id", schoolId\)/);
assert.match(clerkConnectRoute, /\.is\("clerk_user_id", null\)/);
assert.match(clerkConnectRoute, /createSessionToken\(appUser\)/);
assert.match(clerkConnectRoute, /setSessionCookie\(req, res, appSessionToken\)/);
assert.doesNotMatch(clerkConnectRoute, /\.insert\(/, 'Clerk identity linking must not create a second school account');
assert.doesNotMatch(clerkConnectRoute, /generatedPassword|registrationMode/, 'Clerk linking must not replace the existing school password');
const signupRouteStart = server.indexOf('app.post("/api/auth/signup"');
const signupRouteEnd = server.indexOf('app.post("/api/auth/verify"', signupRouteStart);
const schoolSignupRoute = server.slice(signupRouteStart, signupRouteEnd);
assert.ok(signupRouteStart >= 0 && signupRouteEnd > signupRouteStart, 'School registration route must exist');
assert.match(schoolSignupRoute, /password: passwordHash/);
assert.match(schoolSignupRoute, /role: "admin"/);
assert.match(schoolSignupRoute, /school_id: cleanEmail/);
assert.match(clerkConnectRoute, /\.from\("dugsiga_teachers"\)/);
assert.match(clerkConnectRoute, /\.eq\("id", account\.teacher_id\)/);
assert.match(poc, /\/api\/auth\/clerk-poc\/connect/);
assert.match(poc, /credentials: 'same-origin'/);
assert.match(poc, /window\.location\.assign\('\/dashboard'\)/);
assert.match(poc, /\/api\/auth\/logout/);

console.log('Quantora production web Clerk auth contract passed.');

