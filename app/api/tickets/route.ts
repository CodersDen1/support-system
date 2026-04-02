import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { createTicketSchema } from '@/lib/validations';

// POST /api/tickets — Create a new support ticket
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createTicketSchema.safeParse(body);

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
