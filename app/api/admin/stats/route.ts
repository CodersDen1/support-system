import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { adminAuth } from '@/lib/auth';

// GET /api/admin/stats — Dashboard statistics
export async function GET(request: NextRequest) {
  const { error } = adminAuth(request);
  if (error) return error;

  try {
    const statsResult = await query(`
      SELECT
        COUNT(*) as total_tickets,
        COUNT(*) FILTER (WHERE status = 'open') as open_tickets,
        COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress_tickets,
        COUNT(*) FILTER (WHERE status = 'escalated') as escalated_tickets,
        COUNT(*) FILTER (WHERE status = 'awaiting_customer') as awaiting_customer_tickets,
        COUNT(*) FILTER (WHERE status = 'resolved') as resolved_tickets,
        COUNT(*) FILTER (WHERE status = 'closed') as closed_tickets,
        COUNT(*) FILTER (WHERE status = 'resolved' AND resolved_at >= CURRENT_DATE) as resolved_today,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE) as created_today,
        COALESCE(
          ROUND(
            AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600)
            FILTER (WHERE resolved_at IS NOT NULL),
            1
          ),
          0
        ) as avg_resolution_hours
      FROM tickets
    `);

    // Tickets by category
    const categoryResult = await query(`
      SELECT category, COUNT(*) as count
      FROM tickets
      WHERE status NOT IN ('closed')
      GROUP BY category
      ORDER BY count DESC
    `);

    // Tickets by website
    const websiteResult = await query(`
      SELECT w.name as website_name, COUNT(*) as count
      FROM tickets t
      JOIN websites w ON t.website_id = w.id
      WHERE t.status NOT IN ('closed')
      GROUP BY w.name
      ORDER BY count DESC
    `);

    // Recent tickets
    const recentResult = await query(`
      SELECT t.id, t.ticket_number, t.subject, t.status, t.priority,
             t.created_at, w.name as website_name
      FROM tickets t
      LEFT JOIN websites w ON t.website_id = w.id
      ORDER BY t.created_at DESC
      LIMIT 5
    `);

    return NextResponse.json({
      stats: statsResult.rows[0],
      by_category: categoryResult.rows,
      by_website: websiteResult.rows,
      recent_tickets: recentResult.rows,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
