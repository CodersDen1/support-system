import Link from 'next/link';
import PublicLayout from '@/components/PublicLayout';
import { AlertCircle } from 'lucide-react';

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="empty-state">
        <AlertCircle size={48} />
        <h3>Page not found</h3>
        <p>That page doesn&apos;t exist, or it has moved.</p>
        <div className="empty-state-actions">
          <Link href="/" className="btn btn-primary">Submit a ticket</Link>
          <Link href="/track" className="btn btn-secondary">Track a ticket</Link>
        </div>
      </div>
    </PublicLayout>
  );
}
