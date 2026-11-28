'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RegisterSchema, type RegisterInput } from '@channel-manager/shared';
import { useRegisterMutation } from '@/store/api/authApi';
import { useAppDispatch } from '@/store/hooks';
import { setAuth } from '@/store/slices/authSlice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';

export function RegisterForm() {
  const router   = useRouter();
  const dispatch = useAppDispatch();
  const [registerUser, { isLoading }] = useRegisterMutation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(RegisterSchema),
  });

  async function onSubmit(data: RegisterInput) {
    try {
      const result  = await registerUser(data).unwrap();
      const payload = result.data!;
      dispatch(setAuth({ accessToken: payload.accessToken, user: payload.user }));
      router.push('/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ?? 'Registration failed';
      toast.error(msg);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

      {/* Name */}
      <div className="space-y-1.5">
        <Label htmlFor="name" style={{ color: 'var(--foreground)' }}>Full name</Label>
        <Input
          id="name"
          autoComplete="name"
          placeholder="Your name"
          {...register('name')}
          style={{
            backgroundColor: 'var(--input)',
            borderColor: errors.name ? 'var(--destructive)' : 'var(--border)',
          }}
        />
        {errors.name && (
          <p className="text-xs" style={{ color: 'var(--destructive)' }}>{errors.name.message}</p>
        )}
      </div>

      {/* Email */}
      <div className="space-y-1.5">
        <Label htmlFor="email" style={{ color: 'var(--foreground)' }}>Email address</Label>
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
          <p className="text-xs" style={{ color: 'var(--destructive)' }}>{errors.email.message}</p>
        )}
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <Label htmlFor="password" style={{ color: 'var(--foreground)' }}>Password</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Min 8 characters"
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
          <p className="text-xs" style={{ color: 'var(--destructive)' }}>{errors.password.message}</p>
        )}
      </div>

      {/* Submit */}
      <Button
        type="submit"
        className="w-full font-semibold"
        disabled={isLoading}
        style={{
          backgroundColor: 'var(--primary)',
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
            Creating account…
          </span>
        ) : (
          'Create account'
        )}
      </Button>

      <p className="text-center text-sm" style={{ color: 'var(--muted-foreground)' }}>
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-medium hover:underline"
          style={{ color: 'var(--primary)' }}
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
