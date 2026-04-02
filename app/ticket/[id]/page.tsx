'use client';

import { useState, useEffect, use } from 'react';
import PublicLayout from '@/components/PublicLayout';
import { Clock, Send, ArrowLeft, Tag, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import type { Ticket, TicketComment } from '@/lib/validations';
import { CATEGORIES, STATUSES, PRIORITIES } from '@/lib/validations';

export default function TicketViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<TicketComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [replyName, setReplyName] = useState('');
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState('');

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const fetchTicket = async () => {
    try {
      const res = await fetch(`/api/tickets/${id}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Ticket not found');
        return;
      }
      setTicket(data.ticket);
      setComments(data.comments);
      setReplyName(data.ticket.user_name);
    } catch {
      setError('Failed to load ticket');
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim()) return;
    setReplying(true);
    setReplyError('');

    try {
      const res = await fetch(`/api/tickets/${id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: replyContent,
          author_name: replyName || ticket?.user_name,
          author_email: ticket?.user_email,
        }),
      });

      if (res.ok) {
        setReplyContent('');
        fetchTicket();
      } else {
        const data = await res.json();
        setReplyError(data.error || 'Failed to send reply');
      }
    } catch {
      setReplyError('Network error. Please try again.');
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
  const getStatusLabel = (val: string) => STATUSES.find(s => s.value === val)?.label || val;
  const getPriorityLabel = (val: string) => PRIORITIES.find(p => p.value === val)?.label || val;

  if (loading) {
    return (
      <PublicLayout>
        <div className="page-loading"><div className="spinner" /></div>
      </PublicLayout>
    );
  }

  if (error || !ticket) {
    return (
      <PublicLayout>
        <div className="empty-state">
          <AlertCircle size={48} />
          <h3>{error || 'Ticket not found'}</h3>
          <p>The ticket you&apos;re looking for doesn&apos;t exist or may have been removed.</p>
          <Link href="/" className="btn btn-primary" style={{ marginTop: 16 }}>Go Home</Link>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <Link href="/track" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 20, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        <ArrowLeft size={16} /> Back to Tracker
      </Link>

      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
          <span className="table-ticket-number" style={{ fontSize: '0.9rem' }}>{ticket.ticket_number}</span>
          <span className={`badge badge-${ticket.status}`}>{getStatusLabel(ticket.status)}</span>
          <span className={`badge badge-${ticket.priority}`}>{getPriorityLabel(ticket.priority)}</span>
        </div>
        <h1 style={{ fontSize: '1.6rem', marginBottom: 4 }}>{ticket.subject}</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          <Clock size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
          Submitted on {formatDate(ticket.created_at)}
          {ticket.website_name && <> · <Tag size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 2 }} /> {ticket.website_name}</>}
        </p>
      </div>

      <div className="ticket-detail-layout">
        <div className="ticket-main">
          {/* Description */}
          <div className="ticket-description">
            <h3 style={{ marginBottom: 12, fontSize: '0.95rem' }}>Issue Description</h3>
            <p className="ticket-description-text">{ticket.description}</p>
          </div>

          {/* Comments */}
          <div>
            <h3 style={{ marginBottom: 16 }}>Conversation ({comments.length})</h3>
            {comments.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                No replies yet. Our team will respond shortly.
              </div>
            ) : (
              <div className="comment-thread">
                {comments.map(comment => (
                  <div key={comment.id} className="comment-item">
                    <div className={`comment-avatar ${comment.author_type}`}>
                      {comment.author_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="comment-body">
                      <div className="comment-meta">
                        <span className="comment-author">{comment.author_name}</span>
                        <span className={`comment-badge ${comment.author_type}`}>
                          {comment.author_type}
                        </span>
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
          {ticket.status !== 'closed' && (
            <div className="comment-box">
              <form onSubmit={handleReply}>
                {replyError && (
                  <div className="login-error" style={{ marginBottom: 10 }}>{replyError}</div>
                )}
                <textarea
                  placeholder="Type your reply..."
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  required
                />
                <div className="comment-box-actions">
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Replying as {ticket.user_name}
                  </span>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={replying || !replyContent.trim()}>
                    {replying ? <span className="spinner" /> : <Send size={14} />}
                    Send Reply
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="ticket-sidebar">
          <div className="ticket-meta-card">
            <h3>Ticket Details</h3>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Status</span>
              <span className={`badge badge-${ticket.status}`}>{getStatusLabel(ticket.status)}</span>
            </div>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Priority</span>
              <span className={`badge badge-${ticket.priority}`}>{getPriorityLabel(ticket.priority)}</span>
            </div>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Category</span>
              <span className="ticket-meta-value">{getCategoryLabel(ticket.category)}</span>
            </div>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Service</span>
              <span className="ticket-meta-value">{ticket.website_name || 'N/A'}</span>
            </div>
            {ticket.assigned_agent_name && (
              <div className="ticket-meta-row">
                <span className="ticket-meta-label">Agent</span>
                <span className="ticket-meta-value">{ticket.assigned_agent_name}</span>
              </div>
            )}
          </div>

          <div className="ticket-meta-card">
            <h3>Timeline</h3>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Created</span>
              <span className="ticket-meta-value" style={{ fontSize: '0.78rem' }}>{formatDate(ticket.created_at)}</span>
            </div>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Updated</span>
              <span className="ticket-meta-value" style={{ fontSize: '0.78rem' }}>{formatDate(ticket.updated_at)}</span>
            </div>
            {ticket.resolved_at && (
              <div className="ticket-meta-row">
                <span className="ticket-meta-label">Resolved</span>
                <span className="ticket-meta-value" style={{ fontSize: '0.78rem' }}>{formatDate(ticket.resolved_at)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
