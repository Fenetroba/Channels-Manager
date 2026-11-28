'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoginSchema, type LoginInput } from '@channel-manager/shared';
import { useLoginMutation } from '@/store/api/authApi';
import { useAppDispatch } from '@/store/hooks';
import { setAuth } from '@/store/slices/authSlice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function LoginForm() {
  const router   = useRouter();
  const dispatch = useAppDispatch();
  const [login, { isLoading }] = useLoginMutation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginSchema),
  });

  async function onSubmit(data: LoginInput) {
    try {
      const result  = await login(data).unwrap();
      const payload = result.data!;
      dispatch(setAuth({ accessToken: payload.accessToken, user: payload.user }));
      router.push('/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ?? 'Invalid email or password';
      toast.error(msg);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

      {/* Email */}
      <div className="space-y-1.5">
        <Label htmlFor="email" style={{ color: 'var(--foreground)' }}>
          Email address
        </Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...register('email')}
          style={{
            backgroundColor: 'var(--input)',
            borderColor: errors.email ? 'var(--destructive)' : 'var(--border)',
          }}
        />
        {errors.email && (
          <p className="text-xs" style={{ color: 'var(--destructive)' }}>
            {errors.email.message}
          </p>
        )}
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <Label htmlFor="password" style={{ color: 'var(--foreground)' }}>
          Password
        </Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            {...register('password')}
            style={{
              backgroundColor: 'var(--input)',
              borderColor: errors.password ? 'var(--destructive)' : 'var(--border)',
              paddingRight: '2.5rem',
            }}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--muted-foreground)', background: 'none', border: 'none', cursor: 'pointer' }}
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        {errors.password && (
          <p className="text-xs" style={{ color: 'var(--destructive)' }}>
            {errors.password.message}
          </p>
        )}
      </div>

      {/* Submit */}
      <Button
        type="submit"
        className="w-full font-semibold"
        disabled={isLoading}
        style={{
          backgroundColor: isLoading ? 'var(--primary)' : 'var(--primary)',
          color: 'var(--primary-foreground)',
          opacity: isLoading ? 0.75 : 1,
        }}
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <span
              className="h-4 w-4 animate-spin rounded-full border-2"
              style={{ borderColor: 'var(--primary-foreground)', borderTopColor: 'transparent' }}
            />
            Signing in…
          </span>
        ) : (
          'Sign in'
        )}
      </Button>

      <p className="text-center text-sm" style={{ color: 'var(--muted-foreground)' }}>
        No account?{' '}
        <Link
          href="/register"
          className="font-medium hover:underline"
          style={{ color: 'var(--primary)' }}
        >
          Create one
        </Link>
      </p>
    </form>
  );
}
