'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Tv2, CheckSquare, FileText,
  Calendar, BarChart2, Bell, Settings, Menu, X,
  Sun, Moon, StickyNote,
} from 'lucide-react';
import { useState } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { useTheme } from '@/context/ThemeContext';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { toggleNotepad } from '@/store/slices/notepadSlice';
import { NotepadDrawer } from '@/components/notepad/NotepadDrawer';
import { useGetMeQuery } from '@/store/api/authApi';

const navItems = [
  { href: '/dashboard',     label: 'Dashboard',    icon: LayoutDashboard },
  { href: '/channels',      label: 'Channels',      icon: Tv2             },
  { href: '/tasks',         label: 'Tasks',         icon: CheckSquare     },
  { href: '/content',       label: 'Content',       icon: FileText        },
  { href: '/calendar',      label: 'Calendar',      icon: Calendar        },
  { href: '/analytics',     label: 'Analytics',     icon: BarChart2       },
  { href: '/notifications', label: 'Notifications', icon: Bell            },
  { href: '/settings',      label: 'Settings',      icon: Settings        },
];

function AppIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
      <rect x="2" y="5" width="11" height="10" rx="2" fill="white" fillOpacity="0.9" />
      <path d="M15 7.5L18.5 10L15 12.5V7.5Z" fill="var(--primary)" />
    </svg>
  );
}

function getAvatarColor(name: string): string {
  const palette = [
    '#6366f1','#8b5cf6','#ec4899','#ef4444',
    '#f97316','#22c55e','#14b8a6','#3b82f6',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return palette[Math.abs(hash) % palette.length]!;
}

function HeaderAvatar() {
  const { data } = useGetMeQuery();
  const name = data?.data?.name ?? '';
  if (!name) return null;
  const initials = name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <Link
      href="/settings"
      title="Profile & settings"
      style={{
        width: 32, height: 32, borderRadius: '50%',
        background: getAvatarColor(name),
        color: 'white', fontSize: 11, fontWeight: 700,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        textDecoration: 'none', flexShrink: 0, letterSpacing: 0.5,
        border: '2px solid var(--border)',
      }}
    >
      {initials}
    </Link>
  );
}

function AppShell({ children }: { children: React.ReactNode }) {
  const pathname    = usePathname();
  const [open, setOpen] = useState(true);
  const { theme, toggle } = useTheme();
  const dispatch    = useAppDispatch();
  const notepadOpen = useAppSelector((s) => s.notepad.open);
  const noteCount   = useAppSelector((s) => s.notepad.notes.length);

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ backgroundColor: 'var(--background)' }}
    >
      {/* ── Sidebar ──────────────────────────────────────────────────── */}
      <aside
        style={{
          width: open ? 220 : 56,
          backgroundColor: 'var(--sidebar)',
          borderRight: '1px solid var(--sidebar-border)',
          transition: 'width 0.2s ease',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Logo row */}
        <div
          style={{
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 10px',
            borderBottom: '1px solid var(--sidebar-border)',
          }}
        >
          {open && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <div
                style={{
                  width: 28, height: 28, flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: 8,
                  background: 'linear-gradient(135deg, var(--primary), var(--muted-foreground))',
                }}
              >
                <AppIcon />
              </div>
              <span
                style={{
                  fontSize: 13, fontWeight: 600,
                  color: 'var(--sidebar-foreground)',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}
              >
                Channel Manager
              </span>
            </div>
          )}
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle sidebar"
            style={{
              marginLeft: 'auto', flexShrink: 0,
              width: 28, height: 28,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: 6, border: 'none', cursor: 'pointer',
              background: 'transparent',
              color: 'var(--sidebar-foreground)',
            }}
          >
            {open ? <X size={15} /> : <Menu size={15} />}
          </button>
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  borderRadius: 8,
                  textDecoration: 'none',
                  fontSize: 13,
                  fontWeight: active ? 600 : 400,
                  color: active
                    ? 'var(--sidebar-primary)'
                    : 'var(--sidebar-foreground)',
                  backgroundColor: active ? 'var(--sidebar-accent)' : 'transparent',
                  borderLeft: `2px solid ${active ? 'var(--sidebar-primary)' : 'transparent'}`,
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={16} style={{ flexShrink: 0 }} />
                {open && (
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Theme toggle row */}
        <div
          style={{
            padding: '10px 8px 14px',
            borderTop: '1px solid var(--sidebar-border)',
          }}
        >
          <button
            onClick={toggle}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 10px',
              borderRadius: 8,
              border: '1px solid var(--sidebar-border)',
              cursor: 'pointer',
              backgroundColor: 'var(--sidebar-accent)',
              color: 'var(--sidebar-primary)',
              fontSize: 13,
              fontWeight: 500,
              transition: 'all 0.2s ease',
            }}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            {open && (
              <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            )}
          </button>
        </div>
      </aside>

      {/* ── Main area ────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Header */}
        <header
          style={{
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            borderBottom: '1px solid var(--border)',
            backgroundColor: 'var(--card)',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--muted-foreground)' }}>
            {navItems.find((n) => pathname.startsWith(n.href))?.label ?? 'Channel Manager'}
          </span>

          {/* Right side header actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>

            {/* Inline theme toggle — only shown when sidebar is collapsed */}
            {!open && (
              <button
                onClick={toggle}
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                style={{
                  width: 32, height: 32,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  backgroundColor: 'var(--accent)',
                  color: 'var(--primary)',
                }}
              >
                {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              </button>
            )}

            {/* Notepad toggle button */}
            <button
              onClick={() => dispatch(toggleNotepad())}
              title="Notepad (N)"
              style={{
                position: 'relative',
                width: 32, height: 32,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: 8,
                border: `1px solid ${notepadOpen ? '#6366f1' : 'var(--border)'}`,
                cursor: 'pointer',
                backgroundColor: notepadOpen ? 'rgba(99,102,241,0.08)' : 'var(--accent)',
                color: notepadOpen ? '#6366f1' : 'var(--muted-foreground)',
                transition: 'all 0.15s ease',
              }}
            >
              <StickyNote size={15} />
              {noteCount > 0 && (
                <span
                  style={{
                    position: 'absolute', top: -4, right: -4,
                    minWidth: 14, height: 14,
                    background: '#6366f1', color: 'white',
                    borderRadius: 7, fontSize: 9, fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '0 3px', lineHeight: 1,
                  }}
                >
                  {noteCount > 99 ? '99+' : noteCount}
                </span>
              )}
            </button>

            <HeaderAvatar />

          </div>
        </header>

        <main
          style={{ flex: 1, overflowY: 'auto', padding: 24, backgroundColor: 'var(--background)' }}
        >
          {children}
        </main>
      </div>

      {/* Notepad drawer — rendered outside main flow so it overlays everything */}
      <NotepadDrawer />
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
