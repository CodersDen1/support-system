import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// GET /api/tickets/[id] — Get ticket details (customer view)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const result = await query(
      `SELECT t.*, w.name as website_name, w.slug as website_slug,
              a.name as assigned_agent_name
       FROM tickets t
       LEFT JOIN websites w ON t.website_id = w.id
       LEFT JOIN agents a ON t.assigned_agent_id = a.id
       WHERE t.id::text = $1 OR t.ticket_number = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const ticket = result.rows[0];

    // Get non-internal comments only (customer view)
    const comments = await query(
      `SELECT id, author_type, author_name, content, created_at
       FROM ticket_comments
       WHERE ticket_id = $1 AND is_internal = false
       ORDER BY created_at ASC`,
      [ticket.id]
    );

    return NextResponse.json({
      ticket,
      comments: comments.rows,
    });
  } catch (error) {
    console.error('Error fetching ticket:', error);
    return NextResponse.json({ error: 'Failed to fetch ticket' }, { status: 500 });
  }
}
