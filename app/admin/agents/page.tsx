'use client';

import { useState, useEffect } from 'react';
import { Users, Plus, X, Shield, UserCheck, UserCog } from 'lucide-react';
import type { Agent } from '@/lib/validations';

export default function AdminAgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'agent' });

  useEffect(() => { fetchAgents(); }, []);

  const fetchAgents = async () => {
    try {
      const res = await fetch('/api/admin/agents');
      if (res.status === 401) { window.location.href = '/admin'; return; }
      const data = await res.json();
      setAgents(data.agents);
    } catch { /* */ } finally { setLoading(false); }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true); setError('');
    try {
      const res = await fetch('/api/admin/agents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed'); return; }
      setShowModal(false); setForm({ name: '', email: '', password: '', role: 'agent' }); fetchAgents();
    } catch { setError('Network error'); } finally { setCreating(false); }
  };

  const getRoleIcon = (role: string) => {
    if (role === 'admin') return <Shield size={18} />;
    if (role === 'senior_agent') return <UserCog size={18} />;
    return <UserCheck size={18} />;
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div>
      <div className="admin-topbar">
        <div><h1>Agents</h1><p style={{ color: '#a1a1aa', fontSize: '0.88rem', marginTop: 2 }}>{agents.length} team members</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Add Agent</button>
      </div>

      {agents.length === 0 ? (
        <div className="empty-state"><Users size={48} /><h3>No agents yet</h3></div>
      ) : (
        <div className="manage-grid">
          {agents.map(agent => (
            <div key={agent.id} className="manage-card">
              <div className="manage-card-header">
                <div className="manage-card-icon">{getRoleIcon(agent.role)}</div>
                <div><div className="manage-card-title">{agent.name}</div><div className="manage-card-subtitle">{agent.email}</div></div>
              </div>
              <div className="manage-card-stats">
                <div className="manage-card-stat"><span className="manage-card-stat-value" style={{ textTransform: 'capitalize' }}>{agent.role.replace('_', ' ')}</span><span className="manage-card-stat-label">Role</span></div>
                <div className="manage-card-stat"><span className="manage-card-stat-value" style={{ color: agent.is_active ? '#34d399' : '#f87171' }}>{agent.is_active ? 'Active' : 'Inactive'}</span><span className="manage-card-stat-label">Status</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Add New Agent</h2><button className="modal-close" onClick={() => setShowModal(false)}><X size={20} /></button></div>
            <form className="modal-form" onSubmit={handleCreate}>
              {error && <div className="login-error">{error}</div>}
              <div className="form-group"><label className="form-label">Full Name</label><input type="text" className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></div>
              <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required /></div>
              <div className="form-group"><label className="form-label">Password</label><input type="password" className="form-input" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={6} /></div>
              <div className="form-group"><label className="form-label">Role</label><select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}><option value="agent">Agent</option><option value="senior_agent">Senior Agent</option><option value="admin">Admin</option></select></div>
              <div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={creating}>{creating ? 'Creating...' : 'Create Agent'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
