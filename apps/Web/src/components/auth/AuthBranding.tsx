'use client';

import { useEffect, useState } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Palette
// #161715  near-black background
// #6C533F  medium warm brown
// #6F5845  mid brown
// #C89C7A  light sand / peach
// #D7AC8A  warm tan (highlights)
// #FFFFFF  white (text, accents)
// ─────────────────────────────────────────────────────────────────────────────

const P = {
  bg:       '#161715',
  brown:    '#6C533F',
  mid:      '#6F5845',
  sand:     '#C89C7A',
  tan:      '#D7AC8A',
  white:    '#FFFFFF',
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// SVG platform icons
// ─────────────────────────────────────────────────────────────────────────────

function YoutubeIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.75 15.5v-7l6.25 3.5-6.25 3.5z" />
    </svg>
  );
}

function InstagramIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
  );
}

function TiktokIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.14 8.14 0 0 0 4.77 1.52V6.76a4.85 4.85 0 0 1-1-.07z" />
    </svg>
  );
}

function FacebookIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
    </svg>
  );
}

function XIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Platform card data
// ─────────────────────────────────────────────────────────────────────────────

const PLATFORMS = [
  { label: 'YouTube',   Icon: YoutubeIcon,   stat: '2.1M views'  },
  { label: 'Instagram', Icon: InstagramIcon, stat: '48k follows'  },
  { label: 'TikTok',    Icon: TiktokIcon,    stat: '320k likes'  },
  { label: 'Facebook',  Icon: FacebookIcon,  stat: '12k reach'   },
  { label: 'X',         Icon: XIcon,         stat: '5.4k impr.'  },
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// Futuristic platform card
// ─────────────────────────────────────────────────────────────────────────────

function PlatformCard({ label, Icon, stat }: (typeof PLATFORMS)[number]) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered
          ? `linear-gradient(150deg, ${P.brown}70, ${P.mid}30)`
          : `linear-gradient(150deg, ${P.brown}30, ${P.mid}15)`,
        border: `1px solid ${hovered ? P.tan + '70' : P.mid + '60'}`,
        boxShadow: hovered
          ? `0 0 20px ${P.tan}28, inset 0 1px 0 rgba(255,255,255,0.07)`
          : `inset 0 1px 0 rgba(255,255,255,0.03)`,
        transition: 'all 0.22s ease',
      }}
      className="relative flex flex-col items-center gap-2.5 overflow-hidden rounded-2xl p-4 cursor-default"
    >
      {/* Top-left corner bracket */}
      <span
        className="absolute left-0 top-0 h-4 w-4"
        style={{
          borderTop: `1.5px solid ${P.sand}55`,
          borderLeft: `1.5px solid ${P.sand}55`,
          borderTopLeftRadius: '0.75rem',
        }}
      />
      {/* Bottom-right corner bracket */}
      <span
        className="absolute bottom-0 right-0 h-4 w-4"
        style={{
          borderBottom: `1.5px solid ${P.sand}30`,
          borderRight: `1.5px solid ${P.sand}30`,
          borderBottomRightRadius: '0.75rem',
        }}
      />

      {/* Outer glow ring */}
      <div
        style={{
          width: 54,
          height: 54,
          borderRadius: '14px',
          border: `1px solid ${P.mid}90`,
          background: `radial-gradient(circle at 38% 32%, ${P.brown}70, transparent 70%)`,
          boxShadow: hovered ? `0 0 16px ${P.tan}40` : `0 0 6px ${P.tan}18`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'box-shadow 0.22s ease',
        }}
      >
        {/* Inner icon tile */}
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: '10px',
            background: `linear-gradient(135deg, ${P.brown}90, ${P.mid}60)`,
            color: hovered ? P.white : P.tan,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'color 0.22s ease',
          }}
        >
          <Icon size={18} />
        </div>
      </div>

      {/* Label */}
      <span
        className="text-[11px] font-semibold tracking-wide"
        style={{ color: hovered ? P.white : `${P.sand}cc` }}
      >
        {label}
      </span>

      {/* Stat */}
      <span
        className="text-[10px] font-medium tabular-nums"
        style={{ color: `${P.tan}99` }}
      >
        {stat}
      </span>

      {/* Scanline overlay */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(215,172,138,0.015) 2px, rgba(215,172,138,0.015) 4px)',
        }}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Activity ticker
// ─────────────────────────────────────────────────────────────────────────────

const FEED = [
  { Icon: YoutubeIcon,   text: 'New video idea added',      time: '2m ago'  },
  { Icon: InstagramIcon, text: 'Post scheduled for 3 PM',   time: '5m ago'  },
  { Icon: TiktokIcon,    text: 'Script moved to editing',   time: '12m ago' },
  { Icon: XIcon,         text: 'Thread draft saved',        time: '18m ago' },
  { Icon: FacebookIcon,  text: 'Campaign task completed',   time: '31m ago' },
  { Icon: YoutubeIcon,   text: 'Thumbnail uploaded',        time: '45m ago' },
] as const;

function ActivityTicker() {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIndex((i) => (i + 1) % FEED.length);
        setVisible(true);
      }, 300);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const item = FEED[index];
  if (!item) return null;

  return (
    <div
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(5px)',
        transition: 'opacity 0.3s ease, transform 0.3s ease',
      }}
      className="flex items-center gap-3"
    >
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
        style={{
          color: P.tan,
          background: `${P.brown}60`,
          border: `1px solid ${P.mid}80`,
        }}
      >
        <item.Icon size={13} />
      </span>
      {/* White for the activity text — high readability */}
      <span className="flex-1 text-sm" style={{ color: `${P.white}cc` }}>
        {item.text}
      </span>
      <span className="shrink-0 text-xs" style={{ color: `${P.sand}55` }}>
        {item.time}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Avatar stack
// ─────────────────────────────────────────────────────────────────────────────

const AVATARS = [
  { shade: P.tan,   init: 'JL' },
  { shade: P.sand,  init: 'MA' },
  { shade: P.brown, init: 'SK' },
  { shade: P.mid,   init: 'TR' },
  { shade: P.tan,   init: 'PW' },
];

function AvatarStack() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex -space-x-2">
        {AVATARS.map(({ shade, init }) => (
          <div
            key={init}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold"
            style={{
              background: `linear-gradient(135deg, ${shade}, ${shade}99)`,
              border: `2px solid ${P.bg}`,
              /* White initials — readable on all avatar shades */
              color: P.white,
              boxShadow: `0 0 7px ${P.tan}28`,
            }}
          >
            {init}
          </div>
        ))}
      </div>
      <div>
        {/* White for primary line, sand/muted for sub-line */}
        <p className="text-sm font-semibold" style={{ color: P.white }}>
          1,200+ creators
        </p>
        <p className="text-xs" style={{ color: `${P.sand}66` }}>
          managing channels daily
        </p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// App logo icon
// ─────────────────────────────────────────────────────────────────────────────

function AppIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
      <rect x="2" y="5" width="11" height="10" rx="2" fill={P.white} fillOpacity="0.9" />
      <path d="M15 7.5L18.5 10L15 12.5V7.5Z" fill={P.tan} fillOpacity="0.95" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main panel
// ─────────────────────────────────────────────────────────────────────────────

export function AuthBranding() {
  return (
    <div
      className="relative flex w-full flex-col overflow-hidden"
      style={{ backgroundColor: P.bg }}
    >
      {/* Mesh grid — sand-tinted lines */}
      <svg className="absolute inset-0 h-full w-full" style={{ opacity: 0.055 }}>
        <defs>
          <pattern id="mesh" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke={P.sand} strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#mesh)" />
      </svg>

      {/* Diagonal accent stripe */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `linear-gradient(135deg, transparent 55%, ${P.brown}18 55%, ${P.brown}18 65%, transparent 65%)`,
        }}
      />

      {/* Warm depth blobs */}
      <div
        className="absolute -top-40 -left-20 h-[500px] w-[500px] rounded-full blur-[130px] pointer-events-none"
        style={{ background: `radial-gradient(circle, ${P.brown}60 0%, transparent 70%)` }}
      />
      <div
        className="absolute top-[45%] -right-20 h-80 w-80 rounded-full blur-[90px] pointer-events-none"
        style={{ background: `radial-gradient(circle, ${P.mid}50 0%, transparent 70%)` }}
      />
      <div
        className="absolute -bottom-20 left-[20%] h-72 w-72 rounded-full blur-[80px] pointer-events-none"
        style={{ background: `radial-gradient(circle, ${P.brown}40 0%, transparent 70%)` }}
      />

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">

        {/* Logo */}
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{
              background: `linear-gradient(135deg, ${P.brown}, ${P.mid})`,
              border: `1px solid ${P.sand}35`,
            }}
          >
            <AppIcon />
          </div>
          {/* White wordmark — most readable against dark bg */}
          <span className="text-base font-semibold tracking-tight" style={{ color: P.white }}>
            Channel Manager
          </span>
        </div>

        {/* Centre */}
        <div className="space-y-8">

          {/* Badge + headline */}
          <div className="space-y-3">
          

            {/* White headline — max impact */}
            <h1
              className="text-[3.5rem] font-bold leading-[1.15] tracking-tight uppercase"
              style={{ color: P.white }}
            >
              All your channels.<br />
              {/* Warm gradient on the punch line */}
              <span
                style={{
                  backgroundImage: `linear-gradient(90deg, ${P.tan}, ${P.sand})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                One place.
              </span>
            </h1>

         
          </div>

          {/* Platform cards */}
          <div className="grid grid-cols-5 gap-2">
            {PLATFORMS.map((p) => (
              <PlatformCard key={p.label} {...p} />
            ))}
          </div>

          {/* Live activity */}
          <div
            className="rounded-2xl p-4"
            style={{
              background: `${P.brown}18`,
              border: `1px solid ${P.mid}55`,
              backdropFilter: 'blur(12px)',
            }}
          >
            <div className="mb-3 flex items-center justify-between">
              <span
                className="text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: `${P.white}30` }}
              >
                Live activity
              </span>
              {/* White "Live" label with tan dot */}
              <span className="flex items-center gap-1.5 text-xs" style={{ color: P.white }}>
                <span className="relative flex h-1.5 w-1.5">
                  <span
                    className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
                    style={{ backgroundColor: P.tan }}
                  />
                  <span
                    className="relative inline-flex h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: 'green' }}
                  />
                </span>
                Live
              </span>
            </div>
            <ActivityTicker />
          </div>
        </div>

        {/* Footer */}
        <div
          className="rounded-2xl p-4"
          style={{
            background: `${P.brown}15`,
            border: `1px solid ${P.mid}40`,
          }}
        >
          <AvatarStack />
        </div>
      </div>
    </div>
  );
}
