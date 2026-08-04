import crypto from 'crypto';
import { query } from '@/lib/db';
import { normalizeApp } from '@/lib/validations';

/**
 * Signed app links — proving a ticket really came from the app it claims.
 *
 * A calling app links to the support form as:
 *
 *   /?a=<app>&s=<sig>                 (never expires — safe for footer links)
 *   /?a=<app>&t=<unix-seconds>&s=<sig>  (expires at t — for per-session links)
 *
 * where sig = HMAC-SHA256(secret, "<normalized-app>" | "<normalized-app>.<t>")
 *
 * When a valid signature is presented, the server derives website_id from the
 * signature alone and ignores whatever the browser posted — so a tampered form
 * cannot file a ticket against a different app while claiming verified origin.
 *
 * Links with no signature still work; they are simply unverified, exactly like
 * someone who walked up to the support site and picked a service by hand.
 */

const SECRET = process.env.APP_LINK_SECRET || '';

// A type alias (not an interface) so it satisfies query()'s Record constraint
export type LinkedWebsite = {
  id: string;
  name: string;
  slug: string;
};

export type AppLinkResult =
  /** No signature supplied — caller should fall back to the unsigned flow. */
  | { status: 'unsigned' }
  /** Signature checked out; `website` is authoritative. */
  | { status: 'verified'; website: LinkedWebsite }
  /** Signature supplied but unusable. `reason` is safe to show a user. */
  | { status: 'invalid'; reason: string };

export function isSigningConfigured() {
  return SECRET.length > 0;
}

/** Produce the `s` value for an app link. `expiresAt` is unix *seconds*. */
export function signApp(app: string, expiresAt?: number): string {
  if (!SECRET) {
    throw new Error('APP_LINK_SECRET is not set — cannot sign app links');
  }
  const canonical = normalizeApp(app);
  const payload = expiresAt ? `${canonical}.${expiresAt}` : canonical;
  return crypto.createHmac('sha256', SECRET).update(payload).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  // timingSafeEqual throws on length mismatch, so gate on it first. Length is
  // not a secret here (the digest is always 64 hex chars).
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verify an app link and resolve it to a website row.
 * Fails closed: anything present-but-wrong comes back as `invalid`.
 */
export async function verifyAppLink(
  app: string | null | undefined,
  expires: string | number | null | undefined,
  signature: string | null | undefined
): Promise<AppLinkResult> {
  const sig = typeof signature === 'string' ? signature.trim() : '';
  if (!sig) return { status: 'unsigned' };

  if (!SECRET) {
    console.error('APP_LINK_SECRET is not set — rejecting signed app link. Set it in .env.');
    return { status: 'invalid', reason: 'Signed links are not configured on the server' };
  }

  const canonical = app ? normalizeApp(app) : '';
  if (!canonical) return { status: 'invalid', reason: 'Missing application name' };

  let expiresAt: number | undefined;
  if (expires !== undefined && expires !== null && `${expires}`.trim() !== '') {
    expiresAt = Number(expires);
    if (!Number.isInteger(expiresAt) || expiresAt <= 0) {
      return { status: 'invalid', reason: 'Malformed expiry in link' };
    }
  }

  const expected = crypto
    .createHmac('sha256', SECRET)
    .update(expiresAt ? `${canonical}.${expiresAt}` : canonical)
    .digest('hex');

  if (!safeEqual(sig.toLowerCase(), expected)) {
    return { status: 'invalid', reason: 'This support link could not be verified' };
  }

  // Expiry is checked only after the signature, so an attacker cannot learn
  // anything by fiddling with `t` alone.
  if (expiresAt !== undefined && Date.now() > expiresAt * 1000) {
    return { status: 'invalid', reason: 'This support link has expired' };
  }

  const website = await findWebsiteByApp(canonical);
  if (!website) {
    return { status: 'invalid', reason: 'This application is no longer supported' };
  }

  return { status: 'verified', website };
}

/**
 * Look up an active website whose slug or name matches the canonical key.
 * Normalization happens in SQL so it matches `normalizeApp` exactly.
 */
export async function findWebsiteByApp(canonical: string): Promise<LinkedWebsite | null> {
  if (!canonical) return null;
  const result = await query<LinkedWebsite>(
    `SELECT id, name, slug
       FROM websites
      WHERE is_active = true
        AND (
          regexp_replace(lower(slug), '[^a-z0-9]', '', 'g') = $1
          OR regexp_replace(lower(name), '[^a-z0-9]', '', 'g') = $1
        )
      LIMIT 1`,
    [canonical]
  );
  return result.rows[0] ?? null;
}
