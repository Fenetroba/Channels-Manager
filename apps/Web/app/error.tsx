'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[GlobalError]', error);
  }, [error]);

  return (
    <div
      style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center',
        justifyContent: 'center', backgroundColor: 'var(--background)',
      }}
    >
      <div
        style={{
          maxWidth: 420, width: '100%', padding: '40px 32px',
          borderRadius: 16, border: '1px solid var(--border)',
          backgroundColor: 'var(--card)', textAlign: 'center',
        }}
      >
        <div
          style={{
            width: 52, height: 52, borderRadius: '50%',
            backgroundColor: 'rgba(239,68,68,0.1)', margin: '0 auto 16px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <AlertTriangle size={24} style={{ color: '#ef4444' }} />
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--foreground)', margin: '0 0 8px' }}>
          Something went wrong
        </h2>
        <p style={{ fontSize: 13, color: 'var(--muted-foreground)', margin: '0 0 24px', lineHeight: 1.5 }}>
          An unexpected error occurred. You can try again or refresh the page.
          {error.digest && (
            <span style={{ display: 'block', marginTop: 8, fontFamily: 'monospace', fontSize: 11, opacity: 0.6 }}>
              Error ID: {error.digest}
            </span>
          )}
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <Button variant="outline" onClick={reset}>
            <RefreshCw size={13} className="mr-1" /> Try again
          </Button>
          <Button onClick={() => { window.location.href = '/dashboard'; }}>
            Go to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
