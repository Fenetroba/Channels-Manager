'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[AppError]', error);
  }, [error]);

  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flex: 1, minHeight: '50vh',
      }}
    >
      <div
        style={{
          maxWidth: 380, padding: '32px 24px', borderRadius: 12,
          border: '1px dashed var(--border)', backgroundColor: 'var(--card)',
          textAlign: 'center',
        }}
      >
        <AlertTriangle size={28} style={{ color: '#ef4444', margin: '0 auto 12px' }} />
        <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--foreground)', margin: '0 0 6px' }}>
          Page error
        </p>
        <p style={{ fontSize: 12, color: 'var(--muted-foreground)', margin: '0 0 20px', lineHeight: 1.5 }}>
          {error.message || 'Something failed loading this page.'}
        </p>
        <Button size="sm" onClick={reset}>
          <RefreshCw size={12} className="mr-1" /> Retry
        </Button>
      </div>
    </div>
  );
}
