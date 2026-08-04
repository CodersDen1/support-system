/**
 * Drop this file into any app that needs a "Contact Support" button.
 * Works in any Node backend (Next.js, Express, Nest, Fastify, plain Node).
 *
 * SETUP — in that app's .env, add the two lines below. APP_LINK_SECRET must be
 * character-for-character identical to the one in the support system's .env:
 *
 *   SUPPORT_APP=bayyn-ai
 *   APP_LINK_SECRET=<same secret as the support system>
 *
 * Valid SUPPORT_APP values: go-ly, to-ly, offplanproperties-global,
 * offplanproperties, restudio, bayyn-ai, theexecos, proptracks
 *
 * SERVER-SIDE ONLY. If APP_LINK_SECRET ever reaches the browser, anyone can
 * view-source it and forge support links for every one of your apps.
 */

const crypto = require('crypto');

const SUPPORT_URL = (process.env.SUPPORT_URL || 'https://tickets.supportticketer.io').replace(/\/+$/, '');
const APP = process.env.SUPPORT_APP || '';
const SECRET = process.env.APP_LINK_SECRET || '';

/**
 * Build a signed support link.
 *
 * @param {object}  [opts]
 * @param {string}  [opts.app]         Override the app (defaults to SUPPORT_APP)
 * @param {number}  [opts.ttlSeconds]  Link lifetime. Omit for a link that never expires.
 * @returns {string} Full URL to the support form, with the Service field locked.
 */
function buildSupportLink(opts = {}) {
  const app = opts.app || APP;
  if (!app) throw new Error('SUPPORT_APP is not set');
  if (!SECRET) throw new Error('APP_LINK_SECRET is not set');

  // Must match the support system's normalizer exactly — it signs this form.
  const canonical = app.toLowerCase().replace(/[^a-z0-9]/g, '');

  const expiresAt = opts.ttlSeconds
    ? Math.floor(Date.now() / 1000) + Math.round(opts.ttlSeconds)
    : null;

  const signature = crypto
    .createHmac('sha256', SECRET)
    .update(expiresAt ? `${canonical}.${expiresAt}` : canonical)
    .digest('hex');

  const params = new URLSearchParams({ a: app });
  if (expiresAt) params.set('t', String(expiresAt));
  params.set('s', signature);

  return `${SUPPORT_URL}/?${params.toString()}`;
}

module.exports = { buildSupportLink };
