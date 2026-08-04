'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Headset, Mail, Phone, MapPin } from 'lucide-react';

interface PublicLayoutProps {
  children: React.ReactNode;
  /**
   * 'contained' (default) centres content in a max-width column with page
   * gutters. 'full' hands the full viewport width to the page — used by the
   * edge-to-edge hero split on Submit and Track.
   */
  variant?: 'contained' | 'full';
}

export default function PublicLayout({ children, variant = 'contained' }: PublicLayoutProps) {
  const pathname = usePathname();

  return (
    <div className="public-layout">
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="public-header">
        <Link href="/" className="public-header-logo">
          <span className="logo-icon"><Headset size={18} /></span>
          <span>Support Center</span>
        </Link>
        <nav className="public-header-nav">
          <Link href="/" className={pathname === '/' ? 'active' : ''}>
            Submit Ticket
          </Link>
          <Link href="/track" className={pathname === '/track' ? 'active' : ''}>
            Track Ticket
          </Link>
        </nav>
      </header>

      <main id="main" className={`public-main${variant === 'full' ? ' public-main-full' : ''}`}>
        {children}
      </main>

      <footer className="public-footer">
        <div className="footer-inner">
          <div className="footer-grid">
            <div className="footer-col">
              <Link href="/" className="footer-logo">
                <span className="logo-icon"><Headset size={16} /></span>
                <span>Support Center</span>
              </Link>
              <p className="footer-desc">
                Centralized support for all our services. Quick, reliable assistance when you need it.
              </p>
            </div>
            <div className="footer-col">
              <h4 className="footer-heading">Quick Links</h4>
              <Link href="/" className="footer-link">Submit a Ticket</Link>
              <Link href="/track" className="footer-link">Track Your Ticket</Link>
            </div>
            <div className="footer-col">
              <h4 className="footer-heading">Contact</h4>
              <span className="footer-contact-item">
                <Mail size={14} /> support@company.com
              </span>
              <span className="footer-contact-item">
                <Phone size={14} /> +971 4 000 0000
              </span>
              <span className="footer-contact-item">
                <MapPin size={14} /> Dubai, UAE
              </span>
            </div>
          </div>
          <div className="footer-bottom">
            <span>&copy; {new Date().getFullYear()} Support Center. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
