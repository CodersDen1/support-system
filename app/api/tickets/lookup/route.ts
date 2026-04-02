import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { lookupTicketSchema } from '@/lib/validations';

// GET /api/tickets/lookup?ticket_number=TKT-01001&email=user@example.com
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const ticket_number = searchParams.get('ticket_number') || '';
    const email = searchParams.get('email') || '';

    const parsed = lookupTicketSchema.safeParse({ ticket_number, email });

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const result = await query(
      `SELECT t.id, t.ticket_number, t.subject, t.status, t.priority, t.category,
              t.created_at, t.updated_at, w.name as website_name
       FROM tickets t
       LEFT JOIN websites w ON t.website_id = w.id
       WHERE UPPER(t.ticket_number) = UPPER($1) AND LOWER(t.user_email) = LOWER($2)`,
      [parsed.data.ticket_number, parsed.data.email]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'No ticket found with that number and email combination' },
        { status: 404 }
      );
    }

    return NextResponse.json({ ticket: result.rows[0] });
  } catch (error) {
    console.error('Error looking up ticket:', error);
    return NextResponse.json({ error: 'Failed to lookup ticket' }, { status: 500 });
  }
}
