'use client';

import { useEffect, useState } from 'react';
import {
  useGetPreferencesQuery,
  useUpdatePreferencesMutation,
  useLinkTelegramMutation,
} from '@/store/api/notificationsApi';
import {
  useLogoutMutation,
  useGetMeQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
} from '@/store/api/authApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearAuth, setUser } from '@/store/slices/authSlice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import {
  User, Lock, Bell, LogOut, Shield,
  Check, Eye, EyeOff, Globe,
} from 'lucide-react';

// ── Timezone list (common zones) ─────────────────────────────────────────────
const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Istanbul',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Bangkok',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Australia/Sydney',
  'Pacific/Auckland',
];

// ── Avatar ───────────────────────────────────────────────────────────────────
const AVATAR_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6',
];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]!;
}

function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const bg = getAvatarColor(name);
  return (
    <div
      style={{
        width: size, height: size, borderRadius: '50%',
        background: bg, color: 'white',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.36, fontWeight: 700, flexShrink: 0,
        letterSpacing: 0.5,
      }}
    >
      {initials}
    </div>
  );
}

// ── Tab navigation ───────────────────────────────────────────────────────────
type Tab = 'profile' | 'security' | 'notifications';

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'profile',       label: 'Profile',       icon: User   },
  { id: 'security',      label: 'Security',      icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell   },
];

// ── Section card wrapper ─────────────────────────────────────────────────────
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        borderRadius: 12,
        border: '1px solid var(--border)',
        backgroundColor: 'var(--card)',
        overflow: 'hidden',
      }}
    >
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
        <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--foreground)', margin: 0 }}>{title}</p>
        {description && (
          <p style={{ fontSize: 12, color: 'var(--muted-foreground)', margin: '2px 0 0' }}>{description}</p>
        )}
      </div>
      <div style={{ padding: '20px' }}>{children}</div>
    </div>
  );
}

// ── Toggle switch ─────────────────────────────────────────────────────────────
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        width: 40, height: 22, borderRadius: 11, border: 'none',
        backgroundColor: checked ? '#6366f1' : 'var(--border)',
        cursor: 'pointer', position: 'relative', flexShrink: 0,
        transition: 'background-color 0.2s ease',
      }}
    >
      <span
        style={{
          position: 'absolute', top: 3, borderRadius: '50%',
          width: 16, height: 16, background: 'white',
          left: checked ? 21 : 3,
          transition: 'left 0.2s ease',
          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        }}
      />
    </button>
  );
}

// ── Profile tab ───────────────────────────────────────────────────────────────
function ProfileTab() {
  const dispatch = useAppDispatch();
  const { data: meData, isLoading } = useGetMeQuery();
  const [updateProfile, { isLoading: saving }] = useUpdateProfileMutation();

  const me = meData?.data;

  const [name, setName]         = useState('');
  const [timezone, setTimezone] = useState('UTC');

  useEffect(() => {
    if (me) {
      setName(me.name);
      setTimezone(me.timezone);
    }
  }, [me]);

  async function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) { toast.error('Name cannot be empty'); return; }
    try {
      const res = await updateProfile({ name: trimmed, timezone }).unwrap();
      if (res.data) {
        dispatch(setUser({
          id: res.data.id,
          name: res.data.name,
          email: res.data.email,
          timezone: res.data.timezone,
          role: res.data.role,
        }));
      }
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to update profile');
    }
  }

  if (isLoading) {
    return <p style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Loading…</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Avatar row */}
      <Section title="Avatar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Avatar name={name || me?.name || '?'} size={64} />
          <div>
            <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--foreground)', margin: 0 }}>
              {me?.name}
            </p>
            <p style={{ fontSize: 12, color: 'var(--muted-foreground)', margin: '2px 0 0' }}>
              {me?.email}
            </p>
            <p style={{ fontSize: 11, color: 'var(--muted-foreground)', margin: '6px 0 0' }}>
              Avatar is generated from your name initials.
            </p>
          </div>
        </div>
      </Section>

      {/* Name + timezone */}
      <Section title="Personal information" description="Update your display name and timezone.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <Label htmlFor="profile-name">Full name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              maxLength={100}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              value={me?.email ?? ''}
              disabled
              style={{ opacity: 0.6 }}
            />
            <p style={{ fontSize: 11, color: 'var(--muted-foreground)', margin: 0 }}>
              Email cannot be changed.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <Label htmlFor="profile-tz">
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Globe size={12} /> Timezone
              </span>
            </Label>
            <select
              id="profile-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              style={{
                height: 36, borderRadius: 6, border: '1px solid var(--border)',
                backgroundColor: 'var(--background)', color: 'var(--foreground)',
                fontSize: 13, padding: '0 10px', outline: 'none', cursor: 'pointer',
              }}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>

          <div>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </div>
      </Section>
    </div>
  );
}

// ── Security tab ──────────────────────────────────────────────────────────────
function SecurityTab() {
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [current, setCurrent]   = useState('');
  const [next, setNext]         = useState('');
  const [confirm, setConfirm]   = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext]       = useState(false);

  const passwordsMatch = next === confirm;
  const strong = next.length >= 8;

  async function handleChange() {
    if (!current)             { toast.error('Enter your current password'); return; }
    if (!strong)              { toast.error('New password must be at least 8 characters'); return; }
    if (!passwordsMatch)      { toast.error('Passwords do not match'); return; }
    try {
      await changePassword({ currentPassword: current, newPassword: next }).unwrap();
      toast.success('Password changed');
      setCurrent(''); setNext(''); setConfirm('');
    } catch (err: unknown) {
      const msg = (err as { data?: { error?: string } })?.data?.error ?? 'Failed to change password';
      toast.error(msg);
    }
  }

  // Password strength indicator
  const strength = !next
    ? 0
    : [/.{8,}/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((r) => r.test(next)).length;

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength] ?? '';
  const strengthColor = ['', '#ef4444', '#f97316', '#eab308', '#22c55e'][strength] ?? '';

  return (
    <Section title="Change password" description="Use a strong password you don't use elsewhere.">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 400 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <Label htmlFor="pw-current">Current password</Label>
          <div style={{ position: 'relative' }}>
            <Input
              id="pw-current"
              type={showCurrent ? 'text' : 'password'}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              placeholder="••••••••"
              style={{ paddingRight: 36 }}
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', display: 'flex' }}
            >
              {showCurrent ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <Label htmlFor="pw-new">New password</Label>
          <div style={{ position: 'relative' }}>
            <Input
              id="pw-new"
              type={showNext ? 'text' : 'password'}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder="••••••••"
              style={{ paddingRight: 36 }}
            />
            <button
              type="button"
              onClick={() => setShowNext((v) => !v)}
              style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', display: 'flex' }}
            >
              {showNext ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          {next && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ flex: 1, height: 3, borderRadius: 2, background: 'var(--border)', overflow: 'hidden' }}>
                <div style={{ width: `${(strength / 4) * 100}%`, height: '100%', background: strengthColor, transition: 'width 0.3s ease, background 0.3s ease' }} />
              </div>
              <span style={{ fontSize: 11, color: strengthColor, fontWeight: 500, minWidth: 36 }}>{strengthLabel}</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <Label htmlFor="pw-confirm">Confirm new password</Label>
          <div style={{ position: 'relative' }}>
            <Input
              id="pw-confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
              style={{
                paddingRight: 36,
                borderColor: confirm && !passwordsMatch ? '#ef4444' : undefined,
              }}
            />
            {confirm && passwordsMatch && (
              <Check size={14} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#22c55e' }} />
            )}
          </div>
          {confirm && !passwordsMatch && (
            <p style={{ fontSize: 11, color: '#ef4444', margin: 0 }}>Passwords don't match</p>
          )}
        </div>

        <div>
          <Button
            onClick={handleChange}
            disabled={isLoading || !passwordsMatch || !strong}
          >
            <Lock size={13} />
            {isLoading ? 'Updating…' : 'Update password'}
          </Button>
        </div>
      </div>
    </Section>
  );
}

// ── Notifications tab ─────────────────────────────────────────────────────────
function NotificationsTab() {
  const { data: prefsData } = useGetPreferencesQuery();
  const [updatePreferences, { isLoading: saving }] = useUpdatePreferencesMutation();
  const [linkTelegram] = useLinkTelegramMutation();

  const [form, setForm] = useState({
    email: true,
    telegram: false,
    inApp: true,
    digestTime: '08:00',
  });

  const prefs = prefsData?.data;

  useEffect(() => {
    if (prefs) {
      setForm({
        email: prefs.email,
        telegram: prefs.telegram,
        inApp: prefs.inApp,
        digestTime: prefs.digestTime,
      });
    }
  }, [prefs]);

  async function handleSave() {
    try {
      await updatePreferences(form).unwrap();
      toast.success('Preferences saved');
    } catch {
      toast.error('Failed to save preferences');
    }
  }

  async function handleTelegramLink() {
    try {
      const result = await linkTelegram().unwrap();
      const code = result.data?.code;
      if (code) {
        toast.info(`Send this code to your Telegram bot: ${code}`, { duration: 15000 });
      }
    } catch {
      toast.error('Failed to generate code');
    }
  }

  function PrefRow({
    id, label, description, checked, onChange,
  }: {
    id: string; label: string; description: string;
    checked: boolean; onChange: (v: boolean) => void;
  }) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
        <div>
          <Label htmlFor={id} style={{ cursor: 'pointer' }}>{label}</Label>
          <p style={{ fontSize: 11, color: 'var(--muted-foreground)', margin: '2px 0 0' }}>{description}</p>
        </div>
        <Toggle checked={checked} onChange={onChange} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Section title="Delivery channels" description="Choose how you receive notifications.">
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <PrefRow
            id="pref-inapp" label="In-app" description="Show notifications inside the app"
            checked={form.inApp} onChange={(v) => setForm({ ...form, inApp: v })}
          />
          <PrefRow
            id="pref-email" label="Email" description="Requires RESEND_API_KEY to be configured"
            checked={form.email} onChange={(v) => setForm({ ...form, email: v })}
          />
          <PrefRow
            id="pref-tg" label="Telegram" description="Link your account below first"
            checked={form.telegram} onChange={(v) => setForm({ ...form, telegram: v })}
          />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0 4px' }}>
            <div>
              <Label htmlFor="digest">Daily digest time (UTC)</Label>
              <p style={{ fontSize: 11, color: 'var(--muted-foreground)', margin: '2px 0 0' }}>
                Receive a summary at this time each day
              </p>
            </div>
            <Input
              id="digest"
              type="time"
              value={form.digestTime}
              onChange={(e) => setForm({ ...form, digestTime: e.target.value })}
              style={{ width: 110 }}
            />
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save preferences'}
          </Button>
        </div>
      </Section>

      <Section title="Telegram" description="Link your Telegram account to receive bot notifications.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p style={{ fontSize: 13, color: 'var(--muted-foreground)', margin: 0 }}>
            Generate a one-time code, then send it to your bot on Telegram.
          </p>
          <div>
            <Button variant="outline" onClick={handleTelegramLink}>
              Generate link code
            </Button>
          </div>
        </div>
      </Section>
    </div>
  );
}

// ── Session section ───────────────────────────────────────────────────────────
function SessionSection() {
  const [logout] = useLogoutMutation();
  const dispatch = useAppDispatch();
  const router   = useRouter();

  async function handleLogout() {
    try { await logout().unwrap(); } catch { /* ignore */ }
    dispatch(clearAuth());
    router.push('/login');
  }

  return (
    <Section title="Session" description="Sign out of your account on this device.">
      <Button variant="destructive" onClick={handleLogout}>
        <LogOut size={13} />
        Sign out
      </Button>
    </Section>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const { data: meData } = useGetMeQuery();
  const me = meData?.data;

  return (
    <div style={{ maxWidth: 680 }}>
      {/* Page header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {me && <Avatar name={me.name} size={44} />}
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--foreground)', margin: 0 }}>
              {me?.name ?? 'Settings'}
            </h2>
            {me && (
              <p style={{ fontSize: 12, color: 'var(--muted-foreground)', margin: '2px 0 0' }}>
                {me.email} · {me.timezone}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div
        style={{
          display: 'flex', gap: 2, marginBottom: 20,
          borderBottom: '1px solid var(--border)', paddingBottom: 0,
        }}
      >
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 14px', fontSize: 13, fontWeight: activeTab === id ? 600 : 400,
              color: activeTab === id ? 'var(--foreground)' : 'var(--muted-foreground)',
              background: 'none', border: 'none', cursor: 'pointer',
              borderBottom: `2px solid ${activeTab === id ? '#6366f1' : 'transparent'}`,
              marginBottom: -1,
              transition: 'color 0.15s ease',
            }}
          >
            <Icon size={13} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {activeTab === 'profile'       && <ProfileTab />}
        {activeTab === 'security'      && <SecurityTab />}
        {activeTab === 'notifications' && <NotificationsTab />}

        {/* Session section always visible */}
        <SessionSection />
      </div>
    </div>
  );
}
