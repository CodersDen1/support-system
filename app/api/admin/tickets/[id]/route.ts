import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { adminAuth } from '@/lib/auth';
import { updateTicketSchema } from '@/lib/validations';

// GET /api/admin/tickets/[id] — Full ticket detail with all comments
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = adminAuth(request);
  if (error) return error;

  try {
    const { id } = await params;

    const result = await query(
      `SELECT t.*, w.name as website_name, w.slug as website_slug,
              a.name as assigned_agent_name, a.email as assigned_agent_email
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

    // Get ALL comments including internal ones (admin view)
    const comments = await query(
      `SELECT * FROM ticket_comments
       WHERE ticket_id = $1
       ORDER BY created_at ASC`,
      [ticket.id]
    );

    return NextResponse.json({ ticket, comments: comments.rows });
  } catch (error) {
    console.error('Error fetching ticket:', error);
    return NextResponse.json({ error: 'Failed to fetch ticket' }, { status: 500 });
  }
}

// PATCH /api/admin/tickets/[id] — Update ticket status, priority, assignment
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = adminAuth(request);
  if (error) return error;

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = updateTicketSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const updates = parsed.data;
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (updates.status !== undefined) {
      setClauses.push(`status = $${paramIndex++}`);
      values.push(updates.status);
      if (updates.status === 'resolved') {
        setClauses.push(`resolved_at = NOW()`);
      }
    }
    if (updates.priority !== undefined) {
      setClauses.push(`priority = $${paramIndex++}`);
      values.push(updates.priority);
    }
    if (updates.assigned_agent_id !== undefined) {
      setClauses.push(`assigned_agent_id = $${paramIndex++}`);
      values.push(updates.assigned_agent_id);
    }
    if (updates.category !== undefined) {
      setClauses.push(`category = $${paramIndex++}`);
      values.push(updates.category);
    }

    setClauses.push(`updated_at = NOW()`);

    if (setClauses.length === 1) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    values.push(id);

    const result = await query(
      `UPDATE tickets SET ${setClauses.join(', ')}
       WHERE id::text = $${paramIndex} OR ticket_number = $${paramIndex}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, ticket: result.rows[0] });
  } catch (error) {
    console.error('Error updating ticket:', error);
    return NextResponse.json({ error: 'Failed to update ticket' }, { status: 500 });
  }
}
