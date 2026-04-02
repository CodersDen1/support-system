import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { adminAuth } from '@/lib/auth';
import { createWebsiteSchema } from '@/lib/validations';

// GET /api/admin/websites — List all websites
export async function GET(request: NextRequest) {
  const { error } = adminAuth(request);
  if (error) return error;

  try {
    const result = await query(
      `SELECT w.*, 
              (SELECT COUNT(*) FROM tickets t WHERE t.website_id = w.id) as ticket_count,
              (SELECT COUNT(*) FROM tickets t WHERE t.website_id = w.id AND t.status NOT IN ('resolved', 'closed')) as active_ticket_count
       FROM websites w
       ORDER BY w.name ASC`
    );

    return NextResponse.json({ websites: result.rows });
  } catch (error) {
    console.error('Error listing websites:', error);
    return NextResponse.json({ error: 'Failed to list websites' }, { status: 500 });
  }
}

// POST /api/admin/websites — Register a new website/service
export async function POST(request: NextRequest) {
  const { error, session } = adminAuth(request);
  if (error) return error;

  if (session!.role !== 'admin') {
    return NextResponse.json({ error: 'Only admins can add websites' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createWebsiteSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { name, slug, url } = parsed.data;

    const existing = await query('SELECT id FROM websites WHERE slug = $1', [slug]);
    if (existing.rows.length > 0) {
      return NextResponse.json({ error: 'A website with this slug already exists' }, { status: 409 });
    }

    const result = await query(
      `INSERT INTO websites (name, slug, url)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name, slug, url || null]
    );

    return NextResponse.json(
      { success: true, website: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating website:', error);
    return NextResponse.json({ error: 'Failed to create website' }, { status: 500 });
  }
}
