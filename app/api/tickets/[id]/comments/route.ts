import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { createCommentSchema } from '@/lib/validations';

// POST /api/tickets/[id]/comments — Customer adds a reply
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const parsed = createCommentSchema.safeParse({
      ...body,
      author_type: 'customer',
      is_internal: false,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    // Verify ticket exists — resolve by UUID or ticket_number
    const ticketResult = await query('SELECT id, status FROM tickets WHERE id::text = $1 OR ticket_number = $1', [id]);
    if (ticketResult.rows.length === 0) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const ticket = ticketResult.rows[0] as { id: string; status: string };
    if (ticket.status === 'closed') {
      return NextResponse.json({ error: 'Cannot reply to a closed ticket' }, { status: 400 });
    }

    const { content, author_name, author_email } = parsed.data;

    const result = await query(
      `INSERT INTO ticket_comments (ticket_id, author_type, author_name, author_email, content, is_internal)
       VALUES ($1, 'customer', $2, $3, $4, false)
       RETURNING id, author_type, author_name, content, created_at`,
      [ticket.id, author_name, author_email || null, content]
    );

    // Update ticket status back to open if it was awaiting customer
    if (ticket.status === 'awaiting_customer') {
      await query("UPDATE tickets SET status = 'open' WHERE id = $1", [ticket.id]);
    }

    return NextResponse.json(
      { success: true, comment: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating comment:', error);
    return NextResponse.json({ error: 'Failed to add comment' }, { status: 500 });
  }
}
