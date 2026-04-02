'use client';

import { useState, useEffect } from 'react';
import { Globe, Plus, X, ExternalLink } from 'lucide-react';
import type { Website } from '@/lib/validations';

interface WebsiteWithStats extends Website {
  ticket_count: string;
  active_ticket_count: string;
}

export default function AdminWebsitesPage() {
  const [websites, setWebsites] = useState<WebsiteWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', slug: '', url: '' });

  useEffect(() => { fetchWebsites(); }, []);

  const fetchWebsites = async () => {
    try {
      const res = await fetch('/api/admin/websites');
      if (res.status === 401) { window.location.href = '/admin'; return; }
      const data = await res.json();
      setWebsites(data.websites);
    } catch { /* */ } finally { setLoading(false); }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true); setError('');
    try {
      const res = await fetch('/api/admin/websites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed'); return; }
      setShowModal(false); setForm({ name: '', slug: '', url: '' }); fetchWebsites();
    } catch { setError('Network error'); } finally { setCreating(false); }
  };

  const autoSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="admin-topbar">
        <div><h1>Websites / Services</h1><p style={{ color: '#a1a1aa', fontSize: '0.88rem', marginTop: 2 }}>{websites.length} registered services</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Add Website</button>
      </div>

      {websites.length === 0 ? (
        <div className="empty-state"><Globe size={48} /><h3>No websites registered</h3><p>Add your SaaS services to start receiving tickets.</p></div>
      ) : (
        <div className="manage-grid">
          {websites.map(website => (
            <div key={website.id} className="manage-card">
              <div className="manage-card-header">
                <div className="manage-card-icon"><Globe size={18} /></div>
                <div>
                  <div className="manage-card-title">{website.name}</div>
                  <div className="manage-card-subtitle">
                    {website.url ? (
                      <a href={website.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        {website.url} <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span>slug: {website.slug}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="manage-card-stats">
                <div className="manage-card-stat">
                  <span className="manage-card-stat-value">{website.ticket_count}</span>
                  <span className="manage-card-stat-label">Total Tickets</span>
                </div>
                <div className="manage-card-stat">
                  <span className="manage-card-stat-value">{website.active_ticket_count}</span>
                  <span className="manage-card-stat-label">Active</span>
                </div>
                <div className="manage-card-stat">
                  <span className="manage-card-stat-value" style={{ color: website.is_active ? '#34d399' : '#f87171' }}>
                    {website.is_active ? 'Active' : 'Disabled'}
                  </span>
                  <span className="manage-card-stat-label">Status</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Add Website</h2><button className="modal-close" onClick={() => setShowModal(false)}><X size={20} /></button></div>
            <form className="modal-form" onSubmit={handleCreate}>
              {error && <div className="login-error">{error}</div>}
              <div className="form-group">
                <label className="form-label">Service Name</label>
                <input type="text" className="form-input" placeholder="My SaaS App" value={form.name} onChange={e => { setForm(f => ({ ...f, name: e.target.value, slug: autoSlug(e.target.value) })); }} required />
              </div>
              <div className="form-group">
                <label className="form-label">Slug (URL-friendly identifier)</label>
                <input type="text" className="form-input" placeholder="my-saas-app" value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} required pattern="^[a-z0-9-]+$" />
              </div>
              <div className="form-group">
                <label className="form-label">Website URL (optional)</label>
                <input type="url" className="form-input" placeholder="https://example.com" value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? 'Creating...' : 'Add Website'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
