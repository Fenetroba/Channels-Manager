import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata: Metadata = { title: 'Sign in — Channel Manager' };

export default function LoginPage() {
  return (
    <div className="w-full max-w-sm space-y-8">
      {/* Mobile logo — only visible when the left panel is hidden */}
      <div className="flex items-center gap-2 lg:hidden">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
            <rect x="2" y="5" width="11" height="10" rx="2" fill="white" fillOpacity="0.9" />
            <path d="M15 7.5L18 10L15 12.5V7.5Z" fill="white" fillOpacity="0.9" />
          </svg>
        </div>
        <span className="text-base font-semibold">Channel Manager</span>
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Sign in to your account to continue.</p>
      </div>

      <LoginForm />
    </div>
  );
}
