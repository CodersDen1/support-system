import { NextRequest, NextResponse } from 'next/server';
import { verifyAppLink, findWebsiteByApp } from '@/lib/appLink';
import { normalizeApp } from '@/lib/validations';

// GET /api/app-link?a=<app>&t=<expiry>&s=<signature>
// Resolves the ?a= param the ticket form was opened with, so the form can lock
// the Service field up front instead of failing at submit time.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const app = params.get('a');
  const expires = params.get('t');
  const signature = params.get('s');

  if (!app) {
    return NextResponse.json({ error: 'Missing app parameter' }, { status: 400 });
  }

  try {
    const result = await verifyAppLink(app, expires, signature);

    if (result.status === 'verified') {
      return NextResponse.json({ verified: true, website: result.website });
    }

    if (result.status === 'invalid') {
      // 200, not 4xx: the form recovers by letting the user choose manually.
      return NextResponse.json({ verified: false, reason: result.reason });
    }

    // Unsigned link — still resolve the app so the field can be pre-filled,
    // but the ticket it produces carries no origin guarantee.
    const website = await findWebsiteByApp(normalizeApp(app));
    return NextResponse.json(
      website
        ? { verified: false, website }
        : { verified: false, reason: 'Unknown application' }
    );
  } catch (error) {
    console.error('Error resolving app link:', error);
    return NextResponse.json({ error: 'Failed to resolve application' }, { status: 500 });
  }
}
