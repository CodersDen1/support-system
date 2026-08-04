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
          <p>Check the ticket number and email you used, or submit a new request.</p>
          <div className="empty-state-actions">
            <Link href="/track" className="btn btn-primary">Track another ticket</Link>
            <Link href="/" className="btn btn-secondary">Submit a ticket</Link>
          </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <Link href="/track" className="back-link">
        <ArrowLeft size={16} /> Back to Tracker
      </Link>

      <header className="ticket-header">
        <div className="ticket-header-tags">
          <span className="ticket-ref">{ticket.ticket_number}</span>
          <span className={`badge badge-${ticket.status}`}>{getStatusLabel(ticket.status)}</span>
          <span className={`badge badge-${ticket.priority}`}>{getPriorityLabel(ticket.priority)}</span>
        </div>
        <h1 className="ticket-title">{ticket.subject}</h1>
        <p className="ticket-submeta">
          <span className="ticket-submeta-item">
            <Clock size={14} aria-hidden="true" />
            Submitted {formatDate(ticket.created_at)}
          </span>
          {ticket.website_name && (
            <span className="ticket-submeta-item">
              <Tag size={14} aria-hidden="true" />
              {ticket.website_name}
            </span>
          )}
        </p>
      </header>

      <div className="ticket-detail-layout">
        <div className="ticket-main">
          {/* Description */}
          <div className="ticket-description">
            <h2 className="section-heading">Issue Description</h2>
            <p className="ticket-description-text">{ticket.description}</p>
          </div>

          {/* Comments */}
          <section className="ticket-conversation">
            <h2 className="section-heading section-heading-lead">
              Conversation
              <span className="section-count">{comments.length}</span>
            </h2>
            {comments.length === 0 ? (
              <p className="conversation-empty">
                No replies yet. Our team will respond shortly.
              </p>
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
          </section>

          {/* Reply Box */}
          {ticket.status !== 'closed' && (
            <div className="comment-box">
              <form onSubmit={handleReply}>
                {replyError && (
                  <div className="form-alert form-alert-error comment-box-error">{replyError}</div>
                )}
                <label className="sr-only" htmlFor="reply-content">Your reply</label>
                <textarea
                  id="reply-content"
                  placeholder="Type your reply..."
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  required
                />
                <div className="comment-box-actions">
                  <span className="comment-box-hint">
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
              <span className="ticket-meta-value ticket-meta-value-date">{formatDate(ticket.created_at)}</span>
            </div>
            <div className="ticket-meta-row">
              <span className="ticket-meta-label">Updated</span>
              <span className="ticket-meta-value ticket-meta-value-date">{formatDate(ticket.updated_at)}</span>
            </div>
            {ticket.resolved_at && (
              <div className="ticket-meta-row">
                <span className="ticket-meta-label">Resolved</span>
                <span className="ticket-meta-value ticket-meta-value-date">{formatDate(ticket.resolved_at)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
