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

  // Bars are scaled against the largest bucket, so the shape of the
  // distribution is readable without needing an axis.
  const peak = (rows: { count: string }[]) =>
    Math.max(1, ...rows.map(r => Number(r.count) || 0));
  const categoryPeak = peak(byCategory);
  const websitePeak = peak(byWebsite);

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <h1>Dashboard</h1>
          <p className="admin-topbar-sub">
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
            <Inbox size={14} />
            Open Tickets
          </div>
          <div className="stat-card-value">{stats?.open_tickets || 0}</div>
          <div className="stat-card-change">{stats?.created_today || 0} new today</div>
        </div>
        <div className="stat-card" style={{ '--stat-accent': 'linear-gradient(135deg, #f59e0b, #fbbf24)' } as React.CSSProperties}>
          <div className="stat-card-label">
            <Clock size={14} />
            In Progress
          </div>
          <div className="stat-card-value">{stats?.in_progress_tickets || 0}</div>
          <div className="stat-card-change">{stats?.awaiting_customer_tickets || 0} awaiting customer</div>
        </div>
        <div className="stat-card" style={{ '--stat-accent': 'linear-gradient(135deg, #ef4444, #f87171)' } as React.CSSProperties}>
          <div className="stat-card-label">
            <AlertTriangle size={14} />
            Escalated
          </div>
          <div className="stat-card-value">{stats?.escalated_tickets || 0}</div>
          <div className="stat-card-change">Needs attention</div>
        </div>
        <div className="stat-card" style={{ '--stat-accent': 'linear-gradient(135deg, #10b981, #34d399)' } as React.CSSProperties}>
          <div className="stat-card-label">
            <CheckCircle size={14} />
            Resolved Today
          </div>
          <div className="stat-card-value">{stats?.resolved_today || 0}</div>
          <div className="stat-card-change">{stats?.total_tickets || 0} total tickets</div>
        </div>
        <div className="stat-card" style={{ '--stat-accent': 'linear-gradient(135deg, #8b5cf6, #a78bfa)' } as React.CSSProperties}>
          <div className="stat-card-label">
            <TrendingUp size={14} />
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
              <h3 className="card-title"><BarChart3 size={16} />By Category</h3>
            </div>
            {byCategory.length === 0 ? (
              <p className="card-empty">No active tickets</p>
            ) : (
              <div className="breakdown-list">
                {byCategory.map(item => (
                  <div key={item.category} className="breakdown-row">
                    <span className="breakdown-label breakdown-label-cap">
                      {item.category.replace('_', ' ')}
                    </span>
                    <span className="breakdown-count">{item.count}</span>
                    <span
                      className="breakdown-bar"
                      style={{ '--fill': `${(Number(item.count) / categoryPeak) * 100}%` } as React.CSSProperties}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card card-stacked">
            <div className="card-header">
              <h3 className="card-title"><BarChart3 size={16} />By Service</h3>
            </div>
            {byWebsite.length === 0 ? (
              <p className="card-empty">No active tickets</p>
            ) : (
              <div className="breakdown-list">
                {byWebsite.map(item => (
                  <div key={item.website_name} className="breakdown-row">
                    <span className="breakdown-label">{item.website_name}</span>
                    <span className="breakdown-count">{item.count}</span>
                    <span
                      className="breakdown-bar"
                      style={{ '--fill': `${(Number(item.count) / websitePeak) * 100}%` } as React.CSSProperties}
                    />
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
            <Link href="/admin/tickets" className="card-header-link">
              View all <ArrowUpRight size={14} />
            </Link>
          </div>
          {recentTickets.length === 0 ? (
            <div className="empty-state">
              <Ticket size={36} />
              <h3>No tickets yet</h3>
              <p>Tickets will appear here when submitted.</p>
            </div>
          ) : (
            <div className="recent-list">
              {recentTickets.map(ticket => (
                <Link
                  key={ticket.id}
                  href={`/admin/tickets/${ticket.id}`}
                  className="recent-item"
                >
                  <div className="recent-item-body">
                    <div className="recent-item-tags">
                      <span className="table-ticket-number">{ticket.ticket_number}</span>
                      <span className={`badge badge-${ticket.priority} badge-xs`}>{ticket.priority}</span>
                    </div>
                    <div className="table-ticket-subject">{ticket.subject}</div>
                    <span className="recent-item-meta">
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
