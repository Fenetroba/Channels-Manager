import type { ReactNode } from 'react';
import { AuthBranding } from '@/components/auth/AuthBranding';


export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      {/* Left — branded panel (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5">
      
        <AuthBranding />
      </div>

      {/* Right — form panel */}
      <div className="flex w-full flex-col items-center justify-center bg-background px-6 py-12 lg:w-1/2 xl:w-2/5">
        {children}
      </div>
    </div>
  );
}
