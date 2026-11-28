'use client';
import { useState, useEffect, useRef } from 'react';
import { useListChannelsQuery, useDeleteChannelMutation, type ChannelItem } from '@/store/api/channelsApi';
import { ChannelCard } from '@/components/channels/ChannelCard';
import { ChannelFormDialog } from '@/components/channels/ChannelFormDialog';
import { Button } from '@/components/ui/button';
import { Plus, Search, SlidersHorizontal, X, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import type { ChannelCategory } from '@channel-manager/shared';
import { CATEGORY_META } from '@/lib/channelCategories';
import { Platform, ChannelPurpose } from '@channel-manager/shared';
import { getPlatformMeta } from '@/lib/platformMeta';
import { PURPOSE_META } from '@/lib/channelPurpose';

export default function ChannelsPage() {
  const [dialogOpen, setDialogOpen]         = useState(false);
  const [editing, setEditing]               = useState<ChannelItem | null>(null);
  const [search, setSearch]                 = useState('');
  const [activeCategory, setActiveCategory] = useState<ChannelCategory | null>(null);
  const [activePlatform, setActivePlatform] = useState<string | null>(null);
  const [activePurpose, setActivePurpose]   = useState<ChannelPurpose | null>(null);
  const [showFilters, setShowFilters]       = useState(false);
  const overdueNotified                     = useRef(false);

  const { data, isLoading } = useListChannelsQuery({
    ...(search         && { search }),
    ...(activeCategory && { category: activeCategory }),
    ...(activePlatform && { platform: activePlatform as Platform }),
    ...(activePurpose  && { purpose: activePurpose }),
    limit: 100,
  });

  const [deleteChannel] = useDeleteChannelMutation();

  const channelList: ChannelItem[] = data?.data?.items ?? [];
  const total                      = data?.data?.meta?.total ?? 0;
  const hasActiveFilters = !!activeCategory || !!activePlatform || !!activePurpose || !!search;

  // Fire a single bundled alert when overdue notes are found on first data load
  useEffect(() => {
    if (overdueNotified.current || channelList.length === 0) return;
    const overdue = channelList.filter(
      (c) => c.noteDueAt && !c.noteCompleted && new Date(c.noteDueAt).getTime() < Date.now(),
    );
    if (overdue.length === 0) return;
    overdueNotified.current = true;
    toast.error(
      overdue.length === 1
        ? `"${overdue[0]!.name}" has an overdue note`
        : `${overdue.length} channels have overdue notes`,
      {
        description: overdue.length === 1
          ? 'Open the channel card and mark the note done.'
          : overdue.map((c) => `• ${c.name}`).join('\n'),
        duration: 10_000,
        icon: <AlertTriangle size={16} />,
      },
    );
  }, [channelList]);

  function clearFilters() {
    setActiveCategory(null);
    setActivePlatform(null);
    setActivePurpose(null);
    setSearch('');
  }

  async function handleDelete(id: string) {
    if (!confirm('Archive this channel?')) return;
    try {
      await deleteChannel(id).unwrap();
      toast.success('Channel archived');
    } catch {
      toast.error('Failed to archive channel');
    }
  }

  function handleEdit(channel: ChannelItem) {
    setEditing(channel);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-5">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Channels</h2>
          {!isLoading && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {total} channel{total !== 1 ? 's' : ''}
              {hasActiveFilters ? ' (filtered)' : ''}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters((v) => !v)}
            style={{
              height: 36, padding: '0 12px', borderRadius: 8, fontSize: 13,
              display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer',
              border: `1px solid ${showFilters ? '#6366f1' : 'var(--border)'}`,
              backgroundColor: showFilters ? 'rgba(99,102,241,0.08)' : 'transparent',
              color: showFilters ? '#6366f1' : 'var(--muted-foreground)',
              transition: 'all 0.15s',
            }}
          >
            <SlidersHorizontal size={13} />
            Filters
            {hasActiveFilters && (
              <span style={{
                minWidth: 16, height: 16, borderRadius: 2,
                background: '#6366f1', color: 'white',
                fontSize: 9, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px',
              }}>
                {[!!activeCategory, !!activePlatform, !!activePurpose, !!search].filter(Boolean).length}
              </span>
            )}
          </button>
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus size={15} className="mr-1" /> Add Channel
          </Button>
        </div>
      </div>

      {/* ── Filter panel ───────────────────────────────────────────── */}
      {showFilters && (
        <div
          style={{
            borderRadius: 10, border: '1px solid var(--border)',
            backgroundColor: 'var(--card)', padding: 16,
            display: 'flex', flexDirection: 'column', gap: 14,
          }}
        >
          {/* Search */}
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted-foreground)' }} />
            <input
              placeholder="Search by name or handle…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%', height: 36, paddingLeft: 32, paddingRight: 12,
                borderRadius: 8, border: '1px solid var(--border)',
                backgroundColor: 'var(--background)', color: 'var(--foreground)',
                fontSize: 13, outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Platform filter */}
          <div>
            <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8 }}>
              Platform
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {Object.values(Platform).map((p) => {
                const pmeta  = getPlatformMeta(p);
                const active = activePlatform === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setActivePlatform(active ? null : p)}
                    style={{
                      padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: active ? 600 : 500,
                      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
                      border: `1px solid ${active ? pmeta.color : 'var(--border)'}`,
                      backgroundColor: active ? `${pmeta.color}18` : 'transparent',
                      color: active ? pmeta.color : 'var(--muted-foreground)',
                      transition: 'all 0.15s',
                    }}
                  >
                    <span>{pmeta.emoji}</span>
                    <span>{pmeta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Purpose filter */}
          <div>
            <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8 }}>
              Purpose
            </p>
            <div style={{ display: 'flex', gap: 6 }}>
              {Object.values(ChannelPurpose).map((p) => {
                const pm     = PURPOSE_META[p];
                const active = activePurpose === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setActivePurpose(active ? null : p)}
                    style={{
                      flex: 1, padding: '7px 10px', borderRadius: 8, fontSize: 12,
                      fontWeight: active ? 600 : 400, cursor: 'pointer',
                      border: `1px solid ${active ? pm.color : 'var(--border)'}`,
                      backgroundColor: active ? `${pm.color}12` : 'transparent',
                      color: active ? pm.color : 'var(--muted-foreground)',
                      transition: 'all 0.15s',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    }}
                  >
                    <span>{pm.emoji}</span>
                    {pm.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category filter */}
          <div>
            <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8 }}>
              Category
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {CATEGORY_META.map((cat) => {
                const isActive = activeCategory === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setActiveCategory(isActive ? null : cat.value)}
                    style={{
                      padding: '4px 10px', borderRadius: 20, fontSize: 12,
                      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
                      border: `1px solid ${isActive ? cat.color : 'var(--border)'}`,
                      backgroundColor: isActive ? `${cat.color}18` : 'transparent',
                      color: isActive ? cat.color : 'var(--muted-foreground)',
                      fontWeight: isActive ? 600 : 400,
                      transition: 'all 0.15s',
                    }}
                  >
                    <span>{cat.emoji}</span>
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clear */}
          {hasActiveFilters && (
            <div>
              <button
                type="button"
                onClick={clearFilters}
                style={{
                  display: 'flex', alignItems: 'center', gap: 4,
                  fontSize: 12, color: '#ef4444', background: 'none', border: 'none',
                  cursor: 'pointer', padding: 0,
                }}
              >
                <X size={12} /> Clear all filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Active filter chips ─────────────────────────────────────── */}
      {!showFilters && hasActiveFilters && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {activeCategory && (() => {
            const meta = CATEGORY_META.find((c) => c.value === activeCategory)!;
            return (
              <span key="cat" style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                padding: '3px 8px 3px 6px', borderRadius: 20, fontSize: 12,
                border: `1px solid ${meta.color}40`, color: meta.color,
                backgroundColor: `${meta.color}18`,
              }}>
                {meta.emoji} {meta.label}
                <button type="button" onClick={() => setActiveCategory(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'flex', padding: 0, marginLeft: 2 }}><X size={10} /></button>
              </span>
            );
          })()}
          {activePurpose && (() => {
            const pm = PURPOSE_META[activePurpose];
            return (
              <span key="purpose" style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                padding: '3px 8px 3px 6px', borderRadius: 20, fontSize: 12,
                border: `1px solid ${pm.color}55`, color: pm.color,
                backgroundColor: `${pm.color}18`,
              }}>
                {pm.emoji} {pm.label}
                <button type="button" onClick={() => setActivePurpose(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'flex', padding: 0, marginLeft: 2 }}><X size={10} /></button>
              </span>
            );
          })()}
          {activePlatform && (() => {
            const pmeta = getPlatformMeta(activePlatform);
            return (
              <span key="plat" style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                padding: '3px 8px 3px 6px', borderRadius: 20, fontSize: 12,
                border: `1px solid ${pmeta.color}55`, color: pmeta.color,
                backgroundColor: `${pmeta.color}18`,
              }}>
                {pmeta.emoji} {pmeta.label}
                <button type="button" onClick={() => setActivePlatform(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'flex', padding: 0, marginLeft: 2 }}><X size={10} /></button>
              </span>
            );
          })()}
          {search && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '3px 8px 3px 6px', borderRadius: 20, fontSize: 12,
              border: '1px solid var(--border)', color: 'var(--muted-foreground)',
              backgroundColor: 'var(--accent)',
            }}>
              "{search}"
              <button type="button" onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'flex', padding: 0, marginLeft: 2 }}><X size={10} /></button>
            </span>
          )}
          <button type="button" onClick={clearFilters} style={{ fontSize: 11, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}>
            Clear all
          </button>
        </div>
      )}

      {/* ── Empty states ───────────────────────────────────────────── */}
      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}

      {!isLoading && channelList.length === 0 && !hasActiveFilters && (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="text-muted-foreground text-sm">No channels yet.</p>
          <Button className="mt-4" onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus size={16} className="mr-1" /> Add your first channel
          </Button>
        </div>
      )}

      {!isLoading && channelList.length === 0 && hasActiveFilters && (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="text-muted-foreground text-sm">No channels match your filters.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 text-sm"
            style={{ color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            Clear filters
          </button>
        </div>
      )}

      {/* ── Grid ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {channelList.map((channel) => (
          <ChannelCard
            key={channel._id}
            channel={channel}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        ))}
      </div>

      <ChannelFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        editing={editing}
      />
    </div>
  );
}
