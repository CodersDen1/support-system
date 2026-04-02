import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// GET /api/websites — Public list of active websites (for ticket form dropdown)
export async function GET(request: NextRequest) {
  void request;
  try {
    const result = await query(
      'SELECT id, name, slug FROM websites WHERE is_active = true ORDER BY name ASC'
    );
    return NextResponse.json({ websites: result.rows });
  } catch (error) {
    console.error('Error fetching websites:', error);
    return NextResponse.json({ error: 'Failed to fetch websites' }, { status: 500 });
  }
}
