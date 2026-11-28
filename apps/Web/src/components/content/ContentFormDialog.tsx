'use client';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateContentSchema, type CreateContentInput } from '@channel-manager/shared';
import { useCreateContentMutation, useUpdateContentMutation } from '@/store/api/contentApi';
import { useListChannelsQuery } from '@/store/api/channelsApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import type { ContentItemCard } from './ContentCard';

interface Props {
  open: boolean;
  onClose: () => void;
  editing?: ContentItemCard | null;
}

export function ContentFormDialog({ open, onClose, editing }: Props) {
  const { data: channelsData } = useListChannelsQuery({ limit: 100 });
  const channels = channelsData?.data?.items ?? [];

  const [createContent, { isLoading: creating }] = useCreateContentMutation();
  const [updateContent, { isLoading: updating }] = useUpdateContentMutation();
  const isLoading = creating || updating;

  const [selectedChannel, setSelectedChannel] = useState('');
  const [hashtagsRaw, setHashtagsRaw] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateContentInput>({
    resolver: zodResolver(CreateContentSchema),
    defaultValues: {
      stage: 'idea',
      hashtags: [],
      assets: [],
      checklist: [],
      order: 0,
    },
  });

  useEffect(() => {
    if (editing) {
      setSelectedChannel(editing.channelId);
      setHashtagsRaw(editing.hashtags.join(', '));
      reset({
        channelId: editing.channelId,
        title: editing.title,
        caption: editing.caption,
        hashtags: editing.hashtags,
        stage: editing.stage as CreateContentInput['stage'],
        scheduledAt: editing.scheduledAt
          ? new Date(editing.scheduledAt).toISOString().slice(0, 16)
          : undefined,
        assets: [],
        checklist: [],
        order: 0,
      });
    } else {
      setSelectedChannel('');
      setHashtagsRaw('');
      reset({ stage: 'idea', hashtags: [], assets: [], checklist: [], order: 0 });
    }
  }, [editing, reset]);

  async function onSubmit(data: CreateContentInput) {
    // Parse hashtags from raw input
    const hashtags = hashtagsRaw
      .split(',')
      .map((s) => s.trim().replace(/^#/, ''))
      .filter(Boolean);
    const payload = { ...data, hashtags };

    try {
      if (editing) {
        await updateContent({ id: editing._id, body: payload }).unwrap();
        toast.success('Content updated');
      } else {
        await createContent(payload).unwrap();
        toast.success('Content created');
      }
      onClose();
    } catch {
      toast.error('Something went wrong');
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit Content' : 'New Content Idea'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label>Channel</Label>
            <Select
              value={selectedChannel}
              onValueChange={(v) => {
                setSelectedChannel(v);
                setValue('channelId', v);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pick a channel" />
              </SelectTrigger>
              <SelectContent>
                {channels.map((c) => (
                  <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.channelId && (
              <p className="text-xs text-destructive">Channel is required</p>
            )}
          </div>

          <div className="space-y-1">
            <Label>Title</Label>
            <Input placeholder="Video / post title" {...register('title')} />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label>
              Caption{' '}
              <span className="text-muted-foreground text-xs">(optional)</span>
            </Label>
            <Textarea rows={3} placeholder="Caption or description…" {...register('caption')} />
          </div>

          <div className="space-y-1">
            <Label>
              Hashtags{' '}
              <span className="text-muted-foreground text-xs">(comma-separated)</span>
            </Label>
            <Input
              placeholder="marketing, tips, growth"
              value={hashtagsRaw}
              onChange={(e) => setHashtagsRaw(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label>
              Schedule for{' '}
              <span className="text-muted-foreground text-xs">(optional)</span>
            </Label>
            <Input type="datetime-local" {...register('scheduledAt')} />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || !selectedChannel}>
              {isLoading ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
