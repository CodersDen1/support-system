'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { CATEGORIES, STATUSES, PRIORITIES } from '@/lib/validations';
import type { Ticket, TicketComment, Agent } from '@/lib/validations';
import {
  ArrowLeft, Send, Clock, Tag, User, AlertCircle,
  CheckCircle, RefreshCw
} from 'lucide-react';

export default function AdminTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<TicketComment[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [replying, setReplying] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);

  useEffect(() => {
    fetchTicket();
    fetchAgents();
  }, [id]);

  const fetchTicket = async () => {
    try {
      const res = await fetch(`/api/admin/tickets/${id}`);
      if (res.status === 401) { window.location.href = '/admin'; return; }
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setTicket(data.ticket);
      setComments(data.comments);
    } catch {
      setError('Failed to load ticket');
    } finally {
      setLoading(false);
    }
  };

  const fetchAgents = async () => {
    try {
      const res = await fetch('/api/admin/agents');
      if (res.ok) {
        const data = await res.json();
        setAgents(data.agents);
      }
    } catch {
      // ignore
    }
  };

  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const updateTicket = async (updates: Record<string, unknown>) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/tickets/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        const data = await res.json();
        setTicket(data.ticket);
        showToast('success', 'Ticket updated');
      } else {
        showToast('error', 'Failed to update');
      }
    } catch {
      showToast('error', 'Network error');
    } finally {
      setUpdating(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim()) return;
    setReplying(true);

    try {
      const res = await fetch(`/api/admin/tickets/${id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: replyContent,
          is_internal: isInternal,
        }),
      });

      if (res.ok) {
        setReplyContent('');
        setIsInternal(false);
        fetchTicket();
        showToast('success', isInternal ? 'Internal note added' : 'Reply sent');
      }
    } catch {
      showToast('error', 'Failed to send reply');
    } finally {
      setReplying(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const getCategoryLabel = (val: string) => CATEGORIES.find(c => c.value === val)?.label || val;

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  if (error || !ticket) {
    return (
      <div className="empty-state">
        <AlertCircle size={48} />
        <h3>{error || 'Ticket not found'}</h3>
        <Link href="/admin/tickets" className="btn btn-primary" style={{ marginTop: 16 }}>Back to Tickets</Link>
      </div>
    );
  }

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      {/* Top bar */}
      <div style={{ marginBottom: 24 }}>
        <Link href="/admin/tickets" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 16, color: '#71717a', fontSize: '0.88rem' }}>
          <ArrowLeft size={16} /> Back to Tickets
        </Link>

        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
              <span className="table-ticket-number" style={{ fontSize: '0.95rem' }}>{ticket.ticket_number}</span>
              <span className={`badge badge-${ticket.status}`}>
                {STATUSES.find(s => s.value === ticket.status)?.label || ticket.status}
              </span>
              <span className={`badge badge-${ticket.priority}`}>
                {PRIORITIES.find(p => p.value === ticket.priority)?.label || ticket.priority}
              </span>
            </div>
            <h1 style={{ fontSize: '1.4rem', marginBottom: 4 }}>{ticket.subject}</h1>
            <p style={{ color: '#a1a1aa', fontSize: '0.85rem' }}>
              <User size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 3 }} />
              {ticket.user_name} ({ticket.user_email})
              <span style={{ margin: '0 6px' }}>·</span>
              <Clock size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 3 }} />
              {formatDate(ticket.created_at)}
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={fetchTicket} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      <div className="ticket-detail-layout">
        {/* Main Content */}
        <div className="ticket-main">
          <div className="ticket-description">
            <h3 style={{ marginBottom: 12, fontSize: '0.95rem' }}>Description</h3>
            <p className="ticket-description-text">{ticket.description}</p>
          </div>

          {/* Comments */}
          <div>
            <h3 style={{ marginBottom: 16 }}>Activity ({comments.length})</h3>
            {comments.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 32, color: '#a1a1aa' }}>
                No activity yet.
              </div>
            ) : (
              <div className="comment-thread">
                {comments.map(comment => (
                  <div key={comment.id} className={`comment-item ${comment.is_internal ? 'internal' : ''}`}>
                    <div className={`comment-avatar ${comment.author_type}`}>
                      {comment.author_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="comment-body">
                      <div className="comment-meta">
                        <span className="comment-author">{comment.author_name}</span>
                        {comment.is_internal ? (
                          <span className="comment-badge internal-note">Internal Note</span>
                        ) : (
                          <span className={`comment-badge ${comment.author_type}`}>{comment.author_type}</span>
                        )}
                        <span className="comment-time">{formatDate(comment.created_at)}</span>
                      </div>
                      <div className="comment-content">{comment.content}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reply Box */}
          <div className="comment-box">
            <form onSubmit={handleReply}>
              <textarea
                placeholder={isInternal ? 'Write an internal note (not visible to customer)...' : 'Type your reply to customer...'}
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                required
              />
              <div className="comment-box-actions">
                <div className="comment-box-options">
                  <label>
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                    />
                    Internal note
                  </label>
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={replying || !replyContent.trim()}>
                  {replying ? <span className="spinner" /> : <Send size={14} />}
                  {isInternal ? 'Add Note' : 'Send Reply'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <div className="ticket-sidebar">
          {/* Quick Actions */}
          <div className="ticket-meta-card">
            <h3>Quick Actions</h3>
            {ticket.status !== 'resolved' && ticket.status !== 'closed' && (
              <button
                className="btn btn-sm btn-full"
                style={{ marginBottom: 8, background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0' }}
                onClick={() => updateTicket({ status: 'resolved' })}
                disabled={updating}
              >
                <CheckCircle size={14} /> Mark as Resolved
              </button>
            )}
            {ticket.status === 'resolved' && (
              <button
                className="btn btn-sm btn-secondary btn-full"
                style={{ marginBottom: 8 }}
                onClick={() => updateTicket({ status: 'closed' })}
                disabled={updating}
              >
                Close Ticket
              </button>
            )}
            {ticket.status === 'closed' && (
              <button
                className="btn btn-sm btn-secondary btn-full"
                style={{ marginBottom: 8 }}
                onClick={() => updateTicket({ status: 'open' })}
                disabled={updating}
              >
                Reopen Ticket
              </button>
            )}
          </div>

          {/* Properties */}
          <div className="ticket-meta-card">
            <h3>Properties</h3>

            <div className="form-group" style={{ marginBottom: 12 }}>
              <label className="form-label" style={{ fontSize: '0.78rem' }}>Status</label>
              <select
                className="form-select"
                style={{ padding: '6px 28px 6px 8px', fontSize: '0.82rem' }}
                value={ticket.status}
                onChange={(e) => updateTicket({ status: e.target.value })}
                disabled={updating}
              >
                {STATUSES.map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 12 }}>
              <label className="form-label" style={{ fontSize: '0.78rem' }}>Priority</label>
              <select
                className="form-select"
                style={{ padding: '6px 28px 6px 8px', fontSize: '0.82rem' }}
                value={ticket.priority}
                onChange={(e) => updateTicket({ priority: e.target.value })}
                disabled={updating}
              >
                {PRIORITIES.map(p => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 12 }}>
              <label className="form-label" style={{ fontSize: '0.78rem' }}>Assigned Agent</label>
              <select
                className="form-select"
                style={{ padding: '6px 28px 6px 8px', fontSize: '0.82rem' }}
                value={ticket.assigned_agent_id || ''}
                onChange={(e) => updateTicket({ assigned_agent_id: e.target.value || null })}
                disabled={updating}
              >
                <option value="">Unassigned</option>
                {agents.filter(a => a.is_active).map(a => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.78rem' }}>Category</label>
              <select
                className="form-select"
                style={{ padding: '6px 28px 6px 8px', fontSize: '0.82rem' }}
                value={ticket.category}
                onChange={(e) => updateTicket({ category: e.target.value })}
                disabled={updating}
              >
                {CATEGORIES.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Customer Details */}
          <div className="ticket-meta-card">
            <h3>Customer</h3>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Name</span>
              <span className="ticket-meta-value">{ticket.user_name}</span>
            </div>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Email</span>
              <span className="ticket-meta-value" style={{ fontSize: '0.78rem' }}>{ticket.user_email}</span>
            </div>
            {ticket.user_phone && (
              <div className="ticket-meta-row">
                <span className="ticket-meta-label">Phone</span>
                <span className="ticket-meta-value">{ticket.user_phone}</span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="ticket-meta-card">
            <h3>Details</h3>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Service</span>
              <span className="ticket-meta-value">{ticket.website_name || 'N/A'}</span>
            </div>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Category</span>
              <span className="ticket-meta-value">{getCategoryLabel(ticket.category)}</span>
            </div>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Created</span>
              <span className="ticket-meta-value" style={{ fontSize: '0.75rem' }}>{formatDate(ticket.created_at)}</span>
            </div>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Updated</span>
              <span className="ticket-meta-value" style={{ fontSize: '0.75rem' }}>{formatDate(ticket.updated_at)}</span>
            </div>
            {ticket.resolved_at && (
              <div className="ticket-meta-row">
                <span className="ticket-meta-label">Resolved</span>
                <span className="ticket-meta-value" style={{ fontSize: '0.75rem' }}>{formatDate(ticket.resolved_at)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
