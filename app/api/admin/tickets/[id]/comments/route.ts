import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { adminAuth } from '@/lib/auth';
import { createCommentSchema } from '@/lib/validations';

// POST /api/admin/tickets/[id]/comments — Agent adds a reply
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, session } = adminAuth(request);
  if (error) return error;

  try {
    const { id } = await params;
    const body = await request.json();

    const parsed = createCommentSchema.safeParse({
      ...body,
      author_type: 'agent',
      author_name: session!.name,
      author_email: session!.email,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    // Verify ticket exists — resolve by UUID or ticket_number
    const ticketResult = await query('SELECT id FROM tickets WHERE id::text = $1 OR ticket_number = $1', [id]);
    if (ticketResult.rows.length === 0) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const ticketId = (ticketResult.rows[0] as { id: string }).id;
    const { content, author_name, author_email, is_internal } = parsed.data;

    const result = await query(
      `INSERT INTO ticket_comments (ticket_id, author_type, author_name, author_email, content, is_internal)
       VALUES ($1, 'agent', $2, $3, $4, $5)
       RETURNING *`,
      [ticketId, author_name, author_email || null, content, is_internal]
    );

    // If it's a public reply, update ticket status to awaiting_customer
    if (!is_internal) {
      await query(
        "UPDATE tickets SET status = 'awaiting_customer' WHERE id = $1 AND status IN ('open', 'in_progress')",
        [ticketId]
      );
    }

    return NextResponse.json(
      { success: true, comment: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating admin comment:', error);
    return NextResponse.json({ error: 'Failed to add comment' }, { status: 500 });
  }
}
