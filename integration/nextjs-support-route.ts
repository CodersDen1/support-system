/**
 * COPY THIS FILE INTO EACH APP AS:  app/support/route.ts
 *
 * Then point any support button at it — no JavaScript, no fetch, no exposed secret:
 *
 *   <a href="/support">Contact Support</a>
 *   <button onClick={() => (window.location.href = '/support')}>Contact Support</button>
 *
 * Every click mints a fresh 1-hour signed link and redirects to the support
 * form with the Service field locked to this app.
 *
 * Required in the app's .env (secret must match the support system's exactly):
 *   SUPPORT_APP=bayyn-ai
 *   APP_LINK_SECRET=<same secret as the support system>
 *
 * Valid SUPPORT_APP values: go-ly, to-ly, offplanproperties-global,
 * offplanproperties, restudio, bayyn-ai, theexecos, proptracks
 */

import crypto from 'crypto';
import { NextResponse } from 'next/server';

// Never prerender this — a build-time signature would freeze the expiry.
export const dynamic = 'force-dynamic';

const SUPPORT_URL = (process.env.SUPPORT_URL || 'https://tickets.supportticketer.io').replace(/\/+$/, '');
const TTL_SECONDS = 60 * 60; // set to 0 for links that never expire

export async function GET() {
  const app = process.env.SUPPORT_APP;
  const secret = process.env.APP_LINK_SECRET;

  if (!app || !secret) {
    console.error('SUPPORT_APP or APP_LINK_SECRET is not set — sending user to the support form unsigned');
    return NextResponse.redirect(`${SUPPORT_URL}/?a=${app || ''}`);
  }

  // Must match the support system's normalizer exactly — it signs this form.
  const canonical = app.toLowerCase().replace(/[^a-z0-9]/g, '');
  const expiresAt = TTL_SECONDS ? Math.floor(Date.now() / 1000) + TTL_SECONDS : null;

  const signature = crypto
    .createHmac('sha256', secret)
    .update(expiresAt ? `${canonical}.${expiresAt}` : canonical)
    .digest('hex');

  const params = new URLSearchParams({ a: app });
  if (expiresAt) params.set('t', String(expiresAt));
  params.set('s', signature);

  return NextResponse.redirect(`${SUPPORT_URL}/?${params.toString()}`);
}
