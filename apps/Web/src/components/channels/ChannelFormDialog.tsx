'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateChannelSchema,
  type CreateChannelInput,
  Platform,
  ChannelCategory,
  ChannelPurpose,
  MonetizationType,
  AdvertisingType,
} from '@channel-manager/shared';
import { useCreateChannelMutation, useUpdateChannelMutation } from '@/store/api/channelsApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import type { ChannelItem } from '@/store/api/channelsApi';
import { CATEGORY_META } from '@/lib/channelCategories';
import { getPlatformMeta } from '@/lib/platformMeta';
import { PURPOSE_META, MONETIZATION_TYPE_META, ADVERTISING_TYPE_META } from '@/lib/channelPurpose';

type Tab = 'basics' | 'purpose' | 'details';

const TABS: { id: Tab; label: string; emoji: string }[] = [
  { id: 'basics',  label: 'Basics',   emoji: '📋' },
  { id: 'purpose', label: 'Purpose',  emoji: '🎯' },
  { id: 'details', label: 'Details',  emoji: '⚙️' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  editing?: ChannelItem | null;
}

export function ChannelFormDialog({ open, onClose, editing }: Props) {
  const [createChannel, { isLoading: creating }] = useCreateChannelMutation();
  const [updateChannel, { isLoading: updating }] = useUpdateChannelMutation();
  const isLoading = creating || updating;

  const [tab, setTab]              = useState<Tab>('basics');
  const [platform, setPlatform]    = useState<Platform>('youtube');
  const [category, setCategory]    = useState<ChannelCategory | ''>('');
  const [catSearch, setCatSearch]  = useState('');
  const [catOpen, setCatOpen]      = useState(false);
  const [purpose, setPurpose]      = useState<ChannelPurpose | ''>('');
  const [monType, setMonType]      = useState<MonetizationType | ''>('');
  const [advType, setAdvType]      = useState<AdvertisingType | ''>('');

  const { register, handleSubmit, reset, setValue, formState: { errors } } =
    useForm<CreateChannelInput>({
      resolver: zodResolver(CreateChannelSchema),
      defaultValues: { platform: 'youtube', status: 'active', tags: [], postingGoal: { perWeek: 0 } },
    });

  useEffect(() => {
    if (!open) return;
    setTab('basics');
    setCatSearch('');
    setCatOpen(false);
    if (editing) {
      reset({
        name: editing.name,
        platform: editing.platform as CreateChannelInput['platform'],
        handle: editing.handle ?? '',
        contactEmail: editing.contactEmail ?? '',
        channelCreatedAt: editing.channelCreatedAt
          ? new Date(editing.channelCreatedAt).toISOString().slice(0, 10)
          : '',
        status: editing.status as CreateChannelInput['status'],
        tags: editing.tags,
        postingGoal: editing.postingGoal,
        niche: editing.niche as CreateChannelInput['niche'],
      });
      setPlatform(editing.platform as Platform);
      setCategory((editing.niche as ChannelCategory) ?? '');
      setPurpose((editing.purpose as ChannelPurpose) ?? '');
      setMonType((editing.monetizationType as MonetizationType) ?? '');
      setAdvType((editing.advertisingType as AdvertisingType) ?? '');
    } else {
      reset({ platform: 'youtube', status: 'active', tags: [], postingGoal: { perWeek: 0 } });
      setPlatform('youtube'); setCategory(''); setPurpose(''); setMonType(''); setAdvType('');
    }
  }, [open, editing, reset]);

  function selectPurpose(p: ChannelPurpose) {
    if (purpose === p) { setPurpose(''); return; }
    setPurpose(p);
    if (p === ChannelPurpose.monetization) setAdvType('');
    else setMonType('');
  }

  async function onSubmit(data: CreateChannelInput) {
    const payload: CreateChannelInput = {
      ...data,
      platform,
      niche: category || undefined,
      purpose: purpose || undefined,
      monetizationType: purpose === 'monetization' && monType ? monType : undefined,
      advertisingType:  purpose === 'advertising'  && advType ? advType : undefined,
    };
    try {
      if (editing) {
        await updateChannel({ id: editing._id, body: payload }).unwrap();
        toast.success('Channel updated');
      } else {
        await createChannel(payload).unwrap();
        toast.success('Channel created');
      }
      onClose();
    } catch {
      toast.error('Something went wrong');
    }
  }

  const selectedCat = CATEGORY_META.find((c) => c.value === category);
  const filteredCats = CATEGORY_META.filter((c) =>
    c.label.toLowerCase().includes(catSearch.toLowerCase()),
  );

  // ── input helpers ─────────────────────────────────────────────────────────
  const fieldStyle: React.CSSProperties = {
    height: 36, borderRadius: 7, border: '1px solid var(--border)',
    backgroundColor: 'var(--background)', color: 'var(--foreground)',
    fontSize: 13, padding: '0 10px', outline: 'none', width: '100%',
    boxSizing: 'border-box',
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="max-w-lg"
        style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
      >
        <DialogHeader>
          <DialogTitle style={{ fontSize: 16 }}>
            {editing ? '✏️ Edit Channel' : '➕ Add Channel'}
          </DialogTitle>
        </DialogHeader>

        {/* ── Tab bar ── */}
        <div style={{ display: 'flex', gap: 2, borderBottom: '1px solid var(--border)', marginBottom: 16 }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '7px 14px', fontSize: 12, fontWeight: tab === t.id ? 600 : 400,
                color: tab === t.id ? 'var(--foreground)' : 'var(--muted-foreground)',
                background: 'none', border: 'none', cursor: 'pointer',
                borderBottom: `2px solid ${tab === t.id ? '#6366f1' : 'transparent'}`,
                marginBottom: -1, transition: 'color 0.15s',
              }}
            >
              <span>{t.emoji}</span> {t.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}
        >

          {/* ════════════════════════ BASICS TAB ════════════════════════ */}
          {tab === 'basics' && (
            <>
              {/* Channel name */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <Label htmlFor="ch-name" style={{ fontSize: 12 }}>Channel name *</Label>
                <input
                  id="ch-name"
                  placeholder="My Gaming Channel"
                  style={fieldStyle}
                  autoFocus
                  {...register('name')}
                />
                {errors.name && <p style={{ fontSize: 11, color: '#ef4444', margin: 0 }}>{errors.name.message}</p>}
              </div>

              {/* Platform pills */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <Label style={{ fontSize: 12 }}>Platform</Label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {Object.values(Platform).map((p) => {
                    const pm     = getPlatformMeta(p);
                    const active = platform === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => { setPlatform(p); setValue('platform', p); }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 5,
                          padding: '5px 12px', borderRadius: 20, fontSize: 12,
                          fontWeight: active ? 600 : 400, cursor: 'pointer',
                          border: `1.5px solid ${active ? pm.color : 'var(--border)'}`,
                          backgroundColor: active ? `${pm.color}15` : 'transparent',
                          color: active ? pm.color : 'var(--muted-foreground)',
                          transition: 'all 0.15s',
                        }}
                      >
                        <span>{pm.emoji}</span> {pm.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Handle */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <Label htmlFor="ch-handle" style={{ fontSize: 12 }}>
                  Handle <span style={{ color: 'var(--muted-foreground)', fontWeight: 400 }}>(optional)</span>
                </Label>
                <input id="ch-handle" placeholder="@handle" style={fieldStyle} {...register('handle')} />
              </div>

              {/* Contact email */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <Label htmlFor="ch-email" style={{ fontSize: 12 }}>
                  Contact email <span style={{ color: 'var(--muted-foreground)', fontWeight: 400 }}>(optional)</span>
                </Label>
                <input
                  id="ch-email"
                  type="email"
                  placeholder="contact@example.com"
                  style={fieldStyle}
                  {...register('contactEmail')}
                />
                {errors.contactEmail && <p style={{ fontSize: 11, color: '#ef4444', margin: 0 }}>{errors.contactEmail.message}</p>}
              </div>

              {/* Posts per week */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <Label htmlFor="ch-goal" style={{ fontSize: 12 }}>Posts per week goal</Label>
                <input
                  id="ch-goal"
                  type="number"
                  min={0}
                  style={{ ...fieldStyle, width: 100 }}
                  {...register('postingGoal.perWeek', { valueAsNumber: true })}
                />
              </div>
            </>
          )}

          {/* ════════════════════════ PURPOSE TAB ════════════════════════ */}
          {tab === 'purpose' && (
            <>
              <p style={{ fontSize: 12, color: 'var(--muted-foreground)', margin: 0 }}>
                What is this channel built for? This helps you track goals separately.
              </p>

              {/* Purpose cards */}
              <div style={{ display: 'flex', gap: 10 }}>
                {Object.values(ChannelPurpose).map((p) => {
                  const pm     = PURPOSE_META[p];
                  const active = purpose === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => selectPurpose(p)}
                      style={{
                        flex: 1, padding: '14px 10px', borderRadius: 10,
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
                        cursor: 'pointer', transition: 'all 0.15s',
                        border: `2px solid ${active ? pm.color : 'var(--border)'}`,
                        backgroundColor: active ? `${pm.color}10` : 'transparent',
                        color: active ? pm.color : 'var(--muted-foreground)',
                      }}
                    >
                      <span style={{ fontSize: 24 }}>{pm.emoji}</span>
                      <span style={{ fontSize: 13, fontWeight: active ? 700 : 500 }}>{pm.label}</span>
                      <span style={{ fontSize: 10, fontWeight: 400, lineHeight: 1.4, opacity: 0.75, textAlign: 'center' }}>
                        {pm.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Sub-type — Monetization */}
              {purpose === ChannelPurpose.monetization && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--foreground)', margin: 0 }}>
                    How do you monetize?
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {MONETIZATION_TYPE_META.map((m) => {
                      const active = monType === m.value;
                      return (
                        <button
                          key={m.value}
                          type="button"
                          onClick={() => setMonType(active ? '' : m.value)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 5,
                            padding: '4px 10px', borderRadius: 20, fontSize: 12,
                            cursor: 'pointer', transition: 'all 0.15s',
                            border: `1px solid ${active ? '#22c55e' : 'var(--border)'}`,
                            backgroundColor: active ? 'rgba(34,197,94,0.1)' : 'transparent',
                            color: active ? '#22c55e' : 'var(--muted-foreground)',
                            fontWeight: active ? 600 : 400,
                          }}
                        >
                          <span>{m.emoji}</span> {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sub-type — Advertising */}
              {purpose === ChannelPurpose.advertising && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--foreground)', margin: 0 }}>
                    What type of advertising?
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {ADVERTISING_TYPE_META.map((a) => {
                      const active = advType === a.value;
                      return (
                        <button
                          key={a.value}
                          type="button"
                          onClick={() => setAdvType(active ? '' : a.value)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 5,
                            padding: '4px 10px', borderRadius: 20, fontSize: 12,
                            cursor: 'pointer', transition: 'all 0.15s',
                            border: `1px solid ${active ? '#6366f1' : 'var(--border)'}`,
                            backgroundColor: active ? 'rgba(99,102,241,0.1)' : 'transparent',
                            color: active ? '#6366f1' : 'var(--muted-foreground)',
                            fontWeight: active ? 600 : 400,
                          }}
                        >
                          <span>{a.emoji}</span> {a.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ════════════════════════ DETAILS TAB ════════════════════════ */}
          {tab === 'details' && (
            <>
              {/* Category searchable dropdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <Label style={{ fontSize: 12 }}>
                  Content category <span style={{ color: 'var(--muted-foreground)', fontWeight: 400 }}>(optional)</span>
                </Label>
                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => setCatOpen((v) => !v)}
                    style={{
                      ...fieldStyle, display: 'flex', alignItems: 'center',
                      justifyContent: 'space-between', cursor: 'pointer',
                      color: selectedCat ? 'var(--foreground)' : 'var(--muted-foreground)',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {selectedCat
                        ? <><span>{selectedCat.emoji}</span><span style={{ color: selectedCat.color, fontWeight: 500 }}>{selectedCat.label}</span></>
                        : 'Select a category…'
                      }
                    </span>
                    <span style={{ fontSize: 10, opacity: 0.5 }}>▾</span>
                  </button>

                  {catOpen && (
                    <div style={{
                      position: 'absolute', top: 40, left: 0, right: 0, zIndex: 60,
                      borderRadius: 10, border: '1px solid var(--border)',
                      backgroundColor: 'var(--card)',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.12)', overflow: 'hidden',
                    }}>
                      <div style={{ padding: 6, borderBottom: '1px solid var(--border)' }}>
                        <input
                          autoFocus
                          placeholder="Search…"
                          value={catSearch}
                          onChange={(e) => setCatSearch(e.target.value)}
                          style={{ ...fieldStyle, height: 30, fontSize: 12 }}
                        />
                      </div>
                      <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                        <button
                          type="button"
                          onClick={() => { setCategory(''); setCatOpen(false); }}
                          style={{ width: '100%', padding: '7px 12px', fontSize: 12, background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', color: 'var(--muted-foreground)' }}
                        >
                          ✕ No category
                        </button>
                        {filteredCats.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => { setCategory(c.value); setCatOpen(false); }}
                            style={{
                              width: '100%', display: 'flex', alignItems: 'center', gap: 8,
                              padding: '7px 12px', fontSize: 12, cursor: 'pointer',
                              background: category === c.value ? 'var(--accent)' : 'none',
                              border: 'none', textAlign: 'left', color: 'var(--foreground)',
                            }}
                          >
                            <span>{c.emoji}</span>
                            <span style={{ color: c.color, fontWeight: category === c.value ? 600 : 400 }}>{c.label}</span>
                          </button>
                        ))}
                        {filteredCats.length === 0 && (
                          <p style={{ padding: 10, fontSize: 12, color: 'var(--muted-foreground)', margin: 0 }}>
                            No results for "{catSearch}"
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Channel URL */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <Label htmlFor="ch-url" style={{ fontSize: 12 }}>
                  Channel URL <span style={{ color: 'var(--muted-foreground)', fontWeight: 400 }}>(optional)</span>
                </Label>
                <input id="ch-url" placeholder="https://youtube.com/@channel" style={fieldStyle} {...register('url')} />
                {errors.url && <p style={{ fontSize: 11, color: '#ef4444', margin: 0 }}>{errors.url.message}</p>}
              </div>

              {/* Channel creation date */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <Label htmlFor="ch-created" style={{ fontSize: 12 }}>
                  Channel creation date <span style={{ color: 'var(--muted-foreground)', fontWeight: 400 }}>(optional)</span>
                </Label>
                <p style={{ fontSize: 11, color: 'var(--muted-foreground)', margin: 0 }}>
                  The date the channel was originally created on the platform. Used to calculate channel age.
                </p>
                <input
                  id="ch-created"
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  style={fieldStyle}
                  {...register('channelCreatedAt')}
                />
              </div>

              {/* Notes */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <Label htmlFor="ch-notes" style={{ fontSize: 12 }}>
                  Notes <span style={{ color: 'var(--muted-foreground)', fontWeight: 400 }}>(optional)</span>
                </Label>
                <textarea
                  id="ch-notes"
                  placeholder="Any notes about this channel…"
                  rows={3}
                  style={{ ...fieldStyle, height: 'auto', padding: '8px 10px', resize: 'vertical' }}
                  {...register('notes')}
                />
              </div>
            </>
          )}

          {/* ── Footer actions (always visible) ── */}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', paddingTop: 4, borderTop: '1px solid var(--border)', marginTop: 4 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {TABS.filter((t) => t.id !== tab).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  style={{
                    padding: '5px 12px', fontSize: 11, borderRadius: 7,
                    border: '1px solid var(--border)', background: 'transparent',
                    color: 'var(--muted-foreground)', cursor: 'pointer',
                  }}
                >
                  {t.emoji} {t.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button type="button" variant="outline" onClick={onClose} size="sm">Cancel</Button>
              <Button type="submit" disabled={isLoading} size="sm">
                {isLoading ? 'Saving…' : editing ? 'Save changes' : 'Create channel'}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
