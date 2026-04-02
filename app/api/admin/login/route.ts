import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { loginSchema } from '@/lib/validations';
import { sessions, validateSession } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

// POST /api/admin/login
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    const result = await query(
      'SELECT id, name, email, password_hash, role, is_active FROM agents WHERE LOWER(email) = LOWER($1)',
      [email]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const agent = result.rows[0] as { id: string; name: string; email: string; password_hash: string; role: string; is_active: boolean };

    if (!agent.is_active) {
      return NextResponse.json({ error: 'Account is deactivated' }, { status: 403 });
    }

    const isValid = await bcrypt.compare(password, agent.password_hash);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    // Create session token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    sessions.set(token, {
      agentId: agent.id,
      email: agent.email,
      name: agent.name,
      role: agent.role,
      expiresAt,
    });

    const response = NextResponse.json({
      success: true,
      agent: {
        id: agent.id,
        name: agent.name,
        email: agent.email,
        role: agent.role,
      },
    });

    const isSecure = process.env.COOKIE_SECURE === 'true';
    response.cookies.set('admin_token', token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      maxAge: 86400, // 24 hours
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}

// DELETE /api/admin/login — Logout
export async function DELETE(request: NextRequest) {
  const token = request.cookies.get('admin_token')?.value;
  if (token) {
    sessions.delete(token);
  }

  const response = NextResponse.json({ success: true });
  response.cookies.delete('admin_token');
  return response;
}
