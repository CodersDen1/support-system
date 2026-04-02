'use client';

import { useState } from 'react';
import PublicLayout from '@/components/PublicLayout';
import { Search, ExternalLink, Headset } from 'lucide-react';
import Link from 'next/link';

interface TicketResult {
  id: string;
  ticket_number: string;
  subject: string;
  status: string;
  priority: string;
  category: string;
  created_at: string;
  website_name: string;
}

export default function TrackTicketPage() {
  const [ticketNumber, setTicketNumber] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TicketResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch(`/api/tickets/lookup?ticket_number=${encodeURIComponent(ticketNumber)}&email=${encodeURIComponent(email)}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Ticket not found');
        return;
      }

      setResult(data.ticket);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <PublicLayout>
      <div className="hero-split">
        {/* Left hero panel */}
        <div className="hero-left">
          <div className="hero-left-content">
            <div className="hero-badge">
              <Headset size={14} />
              Ticket Tracker
            </div>
            <h1 className="hero-title">
              Track Your<br />
              <span>Support Request</span>
            </h1>
            <p className="hero-subtitle">
              Enter your ticket number and email address to check the current status
              of your support request.
            </p>
          </div>
        </div>

        {/* Right form panel */}
        <div className="hero-right">
          <div className="submit-form">
            <div className="submit-form-header">
              <h2>Find Your Ticket</h2>
              <p>Use the details you received when you submitted your ticket.</p>
            </div>

            <form onSubmit={handleSubmit} className="submit-form-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group form-group-full">
                <label className="form-label" htmlFor="track-ticket-number">Ticket Number</label>
                <input
                  id="track-ticket-number"
                  type="text"
                  className="form-input"
                  placeholder="TKT-01000"
                  value={ticketNumber}
                  onChange={(e) => setTicketNumber(e.target.value)}
                  required
                />
              </div>
              <div className="form-group form-group-full">
                <label className="form-label" htmlFor="track-email">Email Address</label>
                <input
                  id="track-email"
                  type="email"
                  className="form-input"
                  placeholder="The email you used to submit the ticket"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              {error && <div className="form-alert form-alert-error">{error}</div>}

              <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={loading} id="track-btn">
                {loading ? <span className="spinner" /> : <Search size={16} />}
                {loading ? 'Searching...' : 'Find Ticket'}
              </button>
            </form>

            {result && (
              <div className="tracker-result">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div>
                    <span className="table-ticket-number">{result.ticket_number}</span>
                    <h3 style={{ marginTop: 6, fontSize: '1rem' }}>{result.subject}</h3>
                  </div>
                  <span className={`badge badge-${result.status}`}>
                    {result.status.replace('_', ' ')}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <div>
                    <span className="ticket-meta-label">Priority</span>
                    <div style={{ marginTop: 4 }}>
                      <span className={`badge badge-${result.priority}`}>{result.priority}</span>
                    </div>
                  </div>
                  <div>
                    <span className="ticket-meta-label">Category</span>
                    <div style={{ marginTop: 4 }}>
                      <span className="ticket-meta-value">{result.category.replace('_', ' ')}</span>
                    </div>
                  </div>
                  <div>
                    <span className="ticket-meta-label">Service</span>
                    <div style={{ marginTop: 4 }}>
                      <span className="ticket-meta-value">{result.website_name}</span>
                    </div>
                  </div>
                  <div>
                    <span className="ticket-meta-label">Submitted</span>
                    <div style={{ marginTop: 4 }}>
                      <span className="ticket-meta-value">{formatDate(result.created_at)}</span>
                    </div>
                  </div>
                </div>
                <Link href={`/ticket/${result.id}`} className="btn btn-primary btn-full">
                  View Full Ticket <ExternalLink size={16} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
