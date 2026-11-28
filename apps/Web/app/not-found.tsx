import Link from 'next/link';
import { FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center',
        justifyContent: 'center', backgroundColor: 'var(--background)',
      }}
    >
      <div
        style={{
          maxWidth: 380, width: '100%', padding: '40px 32px',
          borderRadius: 16, border: '1px solid var(--border)',
          backgroundColor: 'var(--card)', textAlign: 'center',
        }}
      >
        <FileQuestion size={36} style={{ color: 'var(--muted-foreground)', margin: '0 auto 16px' }} />
        <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--foreground)', margin: '0 0 8px' }}>
          Page not found
        </h2>
        <p style={{ fontSize: 13, color: 'var(--muted-foreground)', margin: '0 0 24px' }}>
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link
          href="/dashboard"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '8px 20px', borderRadius: 8, fontSize: 13, fontWeight: 500,
            backgroundColor: '#6366f1', color: 'white', textDecoration: 'none',
          }}
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
