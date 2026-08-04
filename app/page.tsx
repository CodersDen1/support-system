'use client';

import { useState, useEffect } from 'react';
import { CATEGORIES, PRIORITIES } from '@/lib/validations';
import PublicLayout from '@/components/PublicLayout';
import CustomSelect from '@/components/CustomSelect';
import { Send, CheckCircle, AlertCircle, ChevronRight, Headset, Lock, ShieldCheck } from 'lucide-react';

interface Website {
  id: string;
  name: string;
  slug: string;
}

// Credentials from the incoming app link: ?a=<app>&t=<expiry>&s=<signature>
interface AppLink {
  app: string;
  app_expires: string | null;
  app_signature: string | null;
}

export default function SubmitTicketPage() {
  const [websites, setWebsites] = useState<Website[]>([]);
  // The app the user came from; locks the Service field
  const [appName, setAppName] = useState<string | null>(null);
  const [signedLink, setSignedLink] = useState<AppLink | null>(null);
  const [lockedWebsite, setLockedWebsite] = useState<Website | null>(null);
  const [appError, setAppError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ticketInfo, setTicketInfo] = useState<{ ticket_number: string; id: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [globalError, setGlobalError] = useState('');

  const [form, setForm] = useState({
    website_id: '',
    user_name: '',
    user_email: '',
    user_phone: '',
    subject: '',
    description: '',
    category: 'general_inquiry',
    priority: 'medium',
  });

  useEffect(() => {
    fetch('/api/websites')
      .then(res => res.json())
      .then(data => setWebsites(data.websites || []))
      .catch(() => {});
  }, []);

  // Read the app link off the URL and let the server resolve it. Reading on the
  // client keeps this page statically renderable (no useSearchParams/Suspense).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // tolerate a='app-name' — quotes sometimes survive the redirect
    const strip = (v: string | null) => v?.trim().replace(/^['"]+|['"]+$/g, '') ?? '';
    const app = strip(params.get('a'));
    if (!app) return;

    const expires = strip(params.get('t'));
    const signature = strip(params.get('s'));
    setAppName(app);

    const qs = new URLSearchParams({ a: app });
    if (expires) qs.set('t', expires);
    if (signature) qs.set('s', signature);

    fetch(`/api/app-link?${qs.toString()}`)
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'lookup failed');
        return data;
      })
      .then((data: { verified?: boolean; website?: Website; reason?: string }) => {
        if (data.website) {
          setLockedWebsite(data.website);
          setForm(prev => ({ ...prev, website_id: data.website!.id }));
          setErrors(prev => {
            const next = { ...prev };
            delete next.website_id;
            return next;
          });
        }
        // Only carry the signature forward once the server has accepted it —
        // posting one it already rejected would just fail the submit.
        if (data.verified) {
          setSignedLink({ app, app_expires: expires || null, app_signature: signature });
        } else if (data.reason) {
          setAppError(data.reason);
        }
      })
      .catch(() => setAppError('Could not verify the application you came from'));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setGlobalError('');

    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signedLink ? { ...form, ...signedLink } : form),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.details) {
          setErrors(data.details);
        } else {
          setGlobalError(data.error || 'Failed to submit ticket');
        }
        return;
      }

      setTicketInfo(data.ticket);
      setSubmitted(true);
    } catch {
      setGlobalError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted && ticketInfo) {
    return (
      <PublicLayout>
        <div className="success-container">
          <div className="success-icon">
            <CheckCircle size={36} color="#10b981" />
          </div>
          <h2 className="success-title">Ticket Submitted Successfully</h2>
          <p className="success-message">
            Your support request has been received. Save your ticket number for tracking.
          </p>
          <div className="success-ticket-number">{ticketInfo.ticket_number}</div>
          <p className="success-message" style={{ marginBottom: 24 }}>
            You can track your ticket status anytime using this number and your email.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href={`/ticket/${ticketInfo.id}`} className="btn btn-primary">
              View Ticket <ChevronRight size={16} />
            </a>
            <button onClick={() => { setSubmitted(false); setForm({ website_id: lockedWebsite?.id ?? '', user_name: '', user_email: '', user_phone: '', subject: '', description: '', category: 'general_inquiry', priority: 'medium' }); }} className="btn btn-secondary">
              Submit Another
            </button>
          </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="hero-split">
        {/* Left hero panel */}
        <div className="hero-left">
          <div className="hero-left-content">
            <div className="hero-badge">
              <Headset size={14} />
              Support Center
            </div>
            <h1 className="hero-title">
              You Have Questions,<br />
              <span>We Have Answers</span>
            </h1>
            <p className="hero-subtitle">
              Discover support you won&apos;t find anywhere else — thoughtfully
              designed to resolve your issues fast. Our team is standing by.
            </p>
            <div className="hero-services">
              <span className="hero-services-label">Services we support</span>
              <div className="hero-services-list">
                {websites.map(w => (
                  <span
                    key={w.id}
                    className={`hero-service-chip ${lockedWebsite?.id === w.id ? 'hero-service-chip-active' : ''}`}
                  >
                    {w.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div className="hero-right">
          <form onSubmit={handleSubmit} className="submit-form" id="ticket-form">
            <div className="submit-form-header">
              <h2>Tell Us What You Need</h2>
              <p>Our team is ready to assist you with every detail, big or small.</p>
            </div>

            {globalError && (
              <div className="form-alert form-alert-error">
                <AlertCircle size={14} />
                {globalError}
              </div>
            )}

            <div className="submit-form-body">
              {/* Service Selection */}
              <div className="form-group form-group-full">
                <label className="form-label">Service</label>
                <CustomSelect
                  id="website_id"
                  placeholder="Select a service..."
                  options={
                    lockedWebsite
                      ? [{ value: lockedWebsite.id, label: lockedWebsite.name }]
                      : websites.map(w => ({ value: w.id, label: w.name }))
                  }
                  value={form.website_id}
                  disabled={!!lockedWebsite}
                  onChange={(val) => {
                    setForm(prev => ({ ...prev, website_id: val }));
                    if (errors.website_id) {
                      setErrors(prev => { const next = { ...prev }; delete next.website_id; return next; });
                    }
                  }}
                />
                {lockedWebsite && (
                  <span className="form-hint">
                    {signedLink ? <ShieldCheck size={11} /> : <Lock size={11} />}
                    This ticket will be raised for {lockedWebsite.name}
                    {signedLink ? ' (verified link).' : '.'}
                  </span>
                )}
                {appError && !lockedWebsite && (
                  <span className="form-hint form-hint-warning">
                    <AlertCircle size={11} />
                    {appName ? `${appError} ("${appName}") — please pick your service.` : appError}
                  </span>
                )}
                {appError && lockedWebsite && (
                  <span className="form-hint form-hint-warning">
                    <AlertCircle size={11} />
                    {appError}
                  </span>
                )}
                {errors.website_id && <span className="form-error">{errors.website_id[0]}</span>}
              </div>

              {/* Name & Email */}
              <div className="form-group">
                <label className="form-label" htmlFor="user_name">First Name</label>
                <input
                  id="user_name"
                  name="user_name"
                  type="text"
                  className="form-input"
                  placeholder="First Name"
                  value={form.user_name}
                  onChange={handleChange}
                  required
                />
                {errors.user_name && <span className="form-error">{errors.user_name[0]}</span>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user_email">Email Address</label>
                <input
                  id="user_email"
                  name="user_email"
                  type="email"
                  className="form-input"
                  placeholder="Email Address"
                  value={form.user_email}
                  onChange={handleChange}
                  required
                />
                {errors.user_email && <span className="form-error">{errors.user_email[0]}</span>}
              </div>

              {/* Phone & Subject */}
              <div className="form-group">
                <label className="form-label" htmlFor="user_phone">Phone Number</label>
                <input
                  id="user_phone"
                  name="user_phone"
                  type="tel"
                  className="form-input"
                  placeholder="Phone Number"
                  value={form.user_phone}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="subject">Subject</label>
                <input
                  id="subject"
                  name="subject"
                  type="text"
                  className="form-input"
                  placeholder="Brief summary of your issue"
                  value={form.subject}
                  onChange={handleChange}
                  required
                />
                {errors.subject && <span className="form-error">{errors.subject[0]}</span>}
              </div>

              {/* Category Selection as chips */}
              <div className="form-group form-group-full">
                <label className="form-label">Type of Inquiry</label>
                <div className="chip-group">
                  {CATEGORIES.map(c => (
                    <button
                      key={c.value}
                      type="button"
                      className={`chip ${form.category === c.value ? 'chip-active' : ''}`}
                      onClick={() => setForm(prev => ({ ...prev, category: c.value }))}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Priority */}
              <div className="form-group form-group-full">
                <label className="form-label">Priority</label>
                <CustomSelect
                  id="priority"
                  options={PRIORITIES.map(p => ({ value: p.value, label: p.label }))}
                  value={form.priority}
                  onChange={(val) => setForm(prev => ({ ...prev, priority: val }))}
                />
              </div>

              {/* Description */}
              <div className="form-group form-group-full">
                <label className="form-label" htmlFor="description">Message</label>
                <textarea
                  id="description"
                  name="description"
                  className="form-textarea"
                  placeholder="Tell us more about your inquiry..."
                  value={form.description}
                  onChange={handleChange}
                  required
                  rows={5}
                />
                {errors.description && <span className="form-error">{errors.description[0]}</span>}
              </div>

              <div className="form-group form-group-full">
                <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={loading} id="submit-ticket-btn">
                  {loading ? <span className="spinner" /> : <Send size={16} />}
                  {loading ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
}
