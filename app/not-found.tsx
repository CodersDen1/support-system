import Link from 'next/link';
import PublicLayout from '@/components/PublicLayout';
import { AlertCircle } from 'lucide-react';

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="empty-state">
        <AlertCircle size={48} />
        <h3>Page Not Found</h3>
        <p>The page you&apos;re looking for doesn&apos;t exist or may have been moved.</p>
        <Link href="/" className="btn btn-primary" style={{ marginTop: 16 }}>Go Home</Link>
      </div>
    </PublicLayout>
  );
}
