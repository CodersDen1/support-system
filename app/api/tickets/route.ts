import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { createTicketSchema } from '@/lib/validations';
import { verifyAppLink } from '@/lib/appLink';

// POST /api/tickets — Create a new support ticket
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // If the caller presents a signed app link, the signature — not the posted
    // website_id — decides which app this ticket belongs to.
    const link = await verifyAppLink(body?.app, body?.app_expires, body?.app_signature);
    if (link.status === 'invalid') {
      return NextResponse.json(
        { error: link.reason, details: { website_id: [link.reason] } },
        { status: 400 }
      );
    }

    const parsed = createTicketSchema.safeParse(
      link.status === 'verified'
        ? { ...body, website_id: link.website.id }
        : body
    );

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { website_id, user_name, user_email, user_phone, subject, description, category, priority } = parsed.data;

    const result = await query(
      `INSERT INTO tickets (website_id, user_name, user_email, user_phone, subject, description, category, priority)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, ticket_number, status, priority, category, created_at`,
      [website_id, user_name, user_email, user_phone || null, subject, description, category, priority]
    );

    const ticket = result.rows[0];

    return NextResponse.json(
      {
        success: true,
        message: 'Ticket created successfully',
        ticket: {
          id: ticket.id,
          ticket_number: ticket.ticket_number,
          status: ticket.status,
          priority: ticket.priority,
          category: ticket.category,
          created_at: ticket.created_at,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating ticket:', error);
    return NextResponse.json(
      { error: 'Failed to create ticket' },
      { status: 500 }
    );
  }
}
