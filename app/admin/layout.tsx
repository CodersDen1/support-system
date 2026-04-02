'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Headset, LayoutDashboard, Ticket, Users, Globe,
  LogOut, Menu, X
} from 'lucide-react';

interface AgentInfo {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [agent, setAgent] = useState<AgentInfo | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // Login page doesn't need auth check
    if (pathname === '/admin') {
      setChecked(true);
      return;
    }

    // Verify session via httpOnly cookie
    fetch('/api/admin/me')
      .then(res => {
        if (!res.ok) throw new Error('Unauthorized');
        return res.json();
      })
      .then(data => {
        setAgent(data.agent);
        // Keep localStorage in sync for display purposes
        localStorage.setItem('admin_agent', JSON.stringify(data.agent));
        setChecked(true);
      })
      .catch(() => {
        localStorage.removeItem('admin_agent');
        router.push('/admin');
      });
  }, [pathname, router]);

  const handleLogout = async () => {
    await fetch('/api/admin/login', { method: 'DELETE' });
    localStorage.removeItem('admin_agent');
    setAgent(null);
    router.push('/admin');
  };

  // Login page - no sidebar
  if (pathname === '/admin') {
    return <>{children}</>;
  }

  // Still checking auth
  if (!checked || !agent) {
    return <div className="page-loading"><div className="spinner" /></div>;
  }

  const navLinks = [
    { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/tickets', label: 'All Tickets', icon: Ticket },
    { href: '/admin/agents', label: 'Agents', icon: Users },
    { href: '/admin/websites', label: 'Websites', icon: Globe },
  ];

  return (
    <div className="admin-layout">
      {/* Mobile menu toggle */}
      <button
        className="btn btn-ghost"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        style={{
          position: 'fixed', top: 12, left: 12, zIndex: 300,
          display: 'none',
        }}
        id="mobile-menu-toggle"
      >
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-header">
          <Link href="/admin/dashboard" className="admin-sidebar-logo">
            <span className="logo-icon"><Headset size={16} /></span>
            Support Admin
          </Link>
        </div>

        <nav className="admin-sidebar-nav">
          <div className="admin-sidebar-label">Navigation</div>
          {navLinks.map(link => {
            const Icon = link.icon;
            const isActive = pathname === link.href || (link.href !== '/admin/dashboard' && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`admin-sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                {link.label}
              </Link>
            );
          })}

          <div className="admin-sidebar-label" style={{ marginTop: 8 }}>Public</div>
          <Link href="/" className="admin-sidebar-link" target="_blank">
            <Globe size={18} />
            View Public Site
          </Link>
        </nav>

        <div className="admin-sidebar-footer">
          {agent && (
            <div className="admin-sidebar-user">
              <div className="admin-sidebar-avatar">
                {agent.name.charAt(0).toUpperCase()}
              </div>
              <div className="admin-sidebar-user-info">
                <div className="admin-sidebar-user-name">{agent.name}</div>
                <div className="admin-sidebar-user-role">{agent.role.replace('_', ' ')}</div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout} title="Logout" style={{ padding: 6 }}>
                <LogOut size={16} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Content */}
      <main className="admin-content">
        {children}
      </main>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            zIndex: 199, display: 'none',
          }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <style jsx>{`
        @media (max-width: 768px) {
          #mobile-menu-toggle { display: flex !important; }
          div[style*="display: none"][style*="zIndex: 199"] { display: block !important; }
        }
      `}</style>
    </div>
  );
}
