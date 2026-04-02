import { NextRequest, NextResponse } from 'next/server';
import { validateSession } from '@/lib/auth';

// GET /api/admin/me — Validate session and return agent info
export async function GET(request: NextRequest) {
  const token = request.cookies.get('admin_token')?.value || null;
  const session = validateSession(token);

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({
    agent: {
      id: session.agentId,
      name: session.name,
      email: session.email,
      role: session.role,
    },
  });
}
