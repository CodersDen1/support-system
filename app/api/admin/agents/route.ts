import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { adminAuth } from '@/lib/auth';
import { createAgentSchema } from '@/lib/validations';
import bcrypt from 'bcryptjs';

// GET /api/admin/agents — List all agents
export async function GET(request: NextRequest) {
  const { error } = adminAuth(request);
  if (error) return error;

  try {
    const result = await query(
      `SELECT id, name, email, role, is_active, created_at
       FROM agents
       ORDER BY created_at DESC`
    );

    return NextResponse.json({ agents: result.rows });
  } catch (error) {
    console.error('Error listing agents:', error);
    return NextResponse.json({ error: 'Failed to list agents' }, { status: 500 });
  }
}

// POST /api/admin/agents — Create a new agent
export async function POST(request: NextRequest) {
  const { error, session } = adminAuth(request);
  if (error) return error;

  // Only admins can create agents
  if (session!.role !== 'admin') {
    return NextResponse.json({ error: 'Only admins can create agents' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createAgentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { name, email, password, role } = parsed.data;

    // Check if email already exists
    const existing = await query('SELECT id FROM agents WHERE LOWER(email) = LOWER($1)', [email]);
    if (existing.rows.length > 0) {
      return NextResponse.json({ error: 'An agent with this email already exists' }, { status: 409 });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const result = await query(
      `INSERT INTO agents (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, is_active, created_at`,
      [name, email, password_hash, role]
    );

    return NextResponse.json(
      { success: true, agent: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating agent:', error);
    return NextResponse.json({ error: 'Failed to create agent' }, { status: 500 });
  }
}
