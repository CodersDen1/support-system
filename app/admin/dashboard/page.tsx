'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Ticket, Clock, AlertTriangle, CheckCircle, TrendingUp,
  BarChart3, ArrowUpRight, Inbox
} from 'lucide-react';

interface Stats {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  escalated_tickets: number;
  awaiting_customer_tickets: number;
  resolved_tickets: number;
  closed_tickets: number;
  resolved_today: number;
  created_today: number;
  avg_resolution_hours: number;
}

interface CategoryCount {
  category: string;
  count: string;
}

interface WebsiteCount {
  website_name: string;
  count: string;
}

interface RecentTicket {
  id: string;
  ticket_number: string;
  subject: string;
  status: string;
  priority: string;
  created_at: string;
  website_name: string;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [byCategory, setByCategory] = useState<CategoryCount[]>([]);
  const [byWebsite, setByWebsite] = useState<WebsiteCount[]>([]);
  const [recentTickets, setRecentTickets] = useState<RecentTicket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/admin/stats');
      if (res.status === 401) {
        window.location.href = '/admin';
        return;
      }
      const data = await res.json();
      setStats(data.stats);
      setByCategory(data.by_category);
      setByWebsite(data.by_website);
      setRecentTickets(data.recent_tickets);
    } catch {
      // error
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  if (loading) {
    return <div className="page-loading"><div className="spinner" /></div>;
  }

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <h1>Dashboard</h1>
          <p style={{ color: '#a1a1aa', fontSize: '0.88rem', marginTop: 2 }}>
            Overview of your support system
          </p>
        </div>
        <Link href="/admin/tickets" className="btn btn-primary">
          <Ticket size={16} /> View All Tickets
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card" style={{ '--stat-accent': 'linear-gradient(135deg, #3b82f6, #60a5fa)' } as React.CSSProperties}>
          <div className="stat-card-label">
            <Inbox size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
            Open Tickets
          </div>
          <div className="stat-card-value">{stats?.open_tickets || 0}</div>
          <div className="stat-card-change">{stats?.created_today || 0} new today</div>
        </div>
        <div className="stat-card" style={{ '--stat-accent': 'linear-gradient(135deg, #f59e0b, #fbbf24)' } as React.CSSProperties}>
          <div className="stat-card-label">
            <Clock size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
            In Progress
          </div>
          <div className="stat-card-value">{stats?.in_progress_tickets || 0}</div>
          <div className="stat-card-change">{stats?.awaiting_customer_tickets || 0} awaiting customer</div>
        </div>
        <div className="stat-card" style={{ '--stat-accent': 'linear-gradient(135deg, #ef4444, #f87171)' } as React.CSSProperties}>
          <div className="stat-card-label">
            <AlertTriangle size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
            Escalated
          </div>
          <div className="stat-card-value">{stats?.escalated_tickets || 0}</div>
          <div className="stat-card-change">Needs attention</div>
        </div>
        <div className="stat-card" style={{ '--stat-accent': 'linear-gradient(135deg, #10b981, #34d399)' } as React.CSSProperties}>
          <div className="stat-card-label">
            <CheckCircle size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
            Resolved Today
          </div>
          <div className="stat-card-value">{stats?.resolved_today || 0}</div>
          <div className="stat-card-change">{stats?.total_tickets || 0} total tickets</div>
        </div>
        <div className="stat-card" style={{ '--stat-accent': 'linear-gradient(135deg, #8b5cf6, #a78bfa)' } as React.CSSProperties}>
          <div className="stat-card-label">
            <TrendingUp size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
            Avg. Resolution
          </div>
          <div className="stat-card-value">{stats?.avg_resolution_hours || 0}h</div>
          <div className="stat-card-change">Average time to resolve</div>
        </div>
      </div>

      {/* Bottom Grid — Category breakdown + Recent Tickets */}
      <div className="dashboard-bottom-grid">
        {/* Breakdown */}
        <div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><BarChart3 size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />By Category</h3>
            </div>
            {byCategory.length === 0 ? (
              <p style={{ color: '#a1a1aa', fontSize: '0.88rem' }}>No active tickets</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {byCategory.map(item => (
                  <div key={item.category} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.88rem', color: '#52525b', textTransform: 'capitalize' }}>
                      {item.category.replace('_', ' ')}
                    </span>
                    <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1a1a2e' }}>{item.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div className="card-header">
              <h3 className="card-title"><BarChart3 size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />By Service</h3>
            </div>
            {byWebsite.length === 0 ? (
              <p style={{ color: '#a1a1aa', fontSize: '0.88rem' }}>No active tickets</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {byWebsite.map(item => (
                  <div key={item.website_name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.88rem', color: '#52525b' }}>{item.website_name}</span>
                    <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1a1a2e' }}>{item.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Tickets */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Tickets</h3>
            <Link href="/admin/tickets" style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 4 }}>
              View All <ArrowUpRight size={14} />
            </Link>
          </div>
          {recentTickets.length === 0 ? (
            <div className="empty-state">
              <Ticket size={36} />
              <h3>No tickets yet</h3>
              <p>Tickets will appear here when submitted.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {recentTickets.map(ticket => (
                <Link
                  key={ticket.id}
                  href={`/admin/tickets/${ticket.id}`}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '12px 0', borderBottom: '1px solid #f0f0f2',
                    textDecoration: 'none', color: 'inherit',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span className="table-ticket-number">{ticket.ticket_number}</span>
                      <span className={`badge badge-${ticket.priority}`} style={{ fontSize: '0.65rem' }}>{ticket.priority}</span>
                    </div>
                    <div className="table-ticket-subject">{ticket.subject}</div>
                    <span style={{ fontSize: '0.75rem', color: '#a1a1aa' }}>
                      {ticket.website_name} · {formatDate(ticket.created_at)}
                    </span>
                  </div>
                  <span className={`badge badge-${ticket.status}`}>{ticket.status.replace('_', ' ')}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
