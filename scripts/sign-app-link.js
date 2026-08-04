// Generate a signed support link for one of the apps.
//
// Usage:
//   node scripts/sign-app-link.js <app-slug> [ttl-hours]
//   npm run sign:link -- bayyn-ai
//   npm run sign:link -- bayyn-ai 24        (link stops working after 24h)
//
// Omit ttl-hours for a permanent link — the right choice for a "Support" item
// baked into an app's footer or help menu.

const crypto = require('crypto');

require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env' });

const SECRET = process.env.APP_LINK_SECRET;
const BASE_URL = process.env.SUPPORT_BASE_URL || 'https://tickets.supportticketer.io';

const normalizeApp = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const app = process.argv[2];
const ttlHours = process.argv[3] ? Number(process.argv[3]) : null;

if (!app) {
  console.error('Usage: node scripts/sign-app-link.js <app-slug> [ttl-hours]');
  process.exit(1);
}
if (!SECRET) {
  console.error('APP_LINK_SECRET is not set in .env — cannot sign links.');
  process.exit(1);
}
if (ttlHours !== null && (!Number.isFinite(ttlHours) || ttlHours <= 0)) {
  console.error('ttl-hours must be a positive number.');
  process.exit(1);
}

const canonical = normalizeApp(app);
const expiresAt = ttlHours ? Math.floor(Date.now() / 1000) + Math.round(ttlHours * 3600) : null;
const payload = expiresAt ? `${canonical}.${expiresAt}` : canonical;
const signature = crypto.createHmac('sha256', SECRET).update(payload).digest('hex');

const params = new URLSearchParams({ a: app });
if (expiresAt) params.set('t', String(expiresAt));
params.set('s', signature);

console.log('');
console.log(`  app        ${app}  (signed as "${canonical}")`);
console.log(`  expires    ${expiresAt ? new Date(expiresAt * 1000).toISOString() : 'never'}`);
console.log(`  signature  ${signature}`);
console.log('');
console.log(`  ${BASE_URL}/?${params.toString()}`);
console.log('');
console.log('  To generate these inside the calling app instead:');
console.log('');
console.log("    const canonical = app.toLowerCase().replace(/[^a-z0-9]/g, '');");
console.log("    const sig = crypto.createHmac('sha256', APP_LINK_SECRET)");
console.log('                     .update(canonical)   // or `${canonical}.${expiresAtUnixSeconds}`');
console.log("                     .digest('hex');");
console.log('');
