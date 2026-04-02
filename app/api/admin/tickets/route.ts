import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { adminAuth } from '@/lib/auth';

// GET /api/admin/tickets — List tickets with filters and pagination
export async function GET(request: NextRequest) {
  const { error } = adminAuth(request);
  if (error) return error;

  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const offset = (page - 1) * limit;
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const priority = searchParams.get('priority');
    const website_id = searchParams.get('website_id');
    const assigned_agent_id = searchParams.get('assigned_agent_id');
    const search = searchParams.get('search');
    const sort_by = searchParams.get('sort_by') || 'created_at';
    const sort_order = searchParams.get('sort_order') === 'asc' ? 'ASC' : 'DESC';

    const conditions: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (status) {
      conditions.push(`t.status = $${paramIndex++}`);
      values.push(status);
    }
    if (category) {
      conditions.push(`t.category = $${paramIndex++}`);
      values.push(category);
    }
    if (priority) {
      conditions.push(`t.priority = $${paramIndex++}`);
      values.push(priority);
    }
    if (website_id) {
      conditions.push(`t.website_id = $${paramIndex++}`);
      values.push(website_id);
    }
    if (assigned_agent_id) {
      if (assigned_agent_id === 'unassigned') {
        conditions.push('t.assigned_agent_id IS NULL');
      } else {
        conditions.push(`t.assigned_agent_id = $${paramIndex++}`);
        values.push(assigned_agent_id);
      }
    }
    if (search) {
      conditions.push(`(t.subject ILIKE $${paramIndex} OR t.ticket_number ILIKE $${paramIndex} OR t.user_name ILIKE $${paramIndex} OR t.user_email ILIKE $${paramIndex})`);
      values.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const allowedSortColumns = ['created_at', 'updated_at', 'priority', 'status', 'ticket_number'];
    const sortColumn = allowedSortColumns.includes(sort_by) ? `t.${sort_by}` : 't.created_at';

    // Count total
    const countResult = await query(
      `SELECT COUNT(*) as total FROM tickets t ${whereClause}`,
      values
    );
    const total = parseInt(countResult.rows[0].total as string);

    // Fetch tickets
    const ticketsResult = await query(
      `SELECT t.*, w.name as website_name, w.slug as website_slug,
              a.name as assigned_agent_name
       FROM tickets t
       LEFT JOIN websites w ON t.website_id = w.id
       LEFT JOIN agents a ON t.assigned_agent_id = a.id
       ${whereClause}
       ORDER BY ${sortColumn} ${sort_order}
       LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...values, limit, offset]
    );

    return NextResponse.json({
      tickets: ticketsResult.rows,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error listing tickets:', error);
    return NextResponse.json({ error: 'Failed to list tickets' }, { status: 500 });
  }
}
