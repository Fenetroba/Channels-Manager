'use client';
import { useState } from 'react';
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  useListContentQuery,
  useUpdateContentStageMutation,
  useDeleteContentMutation,
} from '@/store/api/contentApi';
import {
  ContentKanbanColumn,
  CONTENT_STAGES,
  type ContentStageKey,
} from '@/components/content/ContentKanbanColumn';
import type { ContentItemCard } from '@/components/content/ContentCard';
import { ContentFormDialog } from '@/components/content/ContentFormDialog';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function ContentPage() {
  const { data, isLoading } = useListContentQuery({ limit: 200 });
  const [updateStage] = useUpdateContentStageMutation();
  const [deleteContent] = useDeleteContentMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ContentItemCard | null>(null);
  const [localItems, setLocalItems] = useState<ContentItemCard[] | null>(null);

  const serverItems: ContentItemCard[] = data?.data?.items ?? [];
  const items = localItems ?? serverItems;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const targetStage = over.id as ContentStageKey;
    if (!CONTENT_STAGES.includes(targetStage)) return;

    const itemId = active.id as string;
    const item = items.find((i) => i._id === itemId);
    if (!item || item.stage === targetStage) return;

    setLocalItems(items.map((i) => (i._id === itemId ? { ...i, stage: targetStage } : i)));
    try {
      await updateStage({ id: itemId, body: { stage: targetStage } }).unwrap();
    } catch {
      setLocalItems(null);
      toast.error('Failed to move item');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this content item?')) return;
    try {
      await deleteContent(id).unwrap();
      toast.success('Deleted');
    } catch {
      toast.error('Failed to delete');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Content Pipeline</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Drag cards between stages to move them through the pipeline.
          </p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
          <Plus size={16} className="mr-1" /> New Idea
        </Button>
      </div>

      {isLoading && (
        <p className="text-sm text-muted-foreground">Loading…</p>
      )}

      {!isLoading && (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div
            className="grid gap-3 overflow-x-auto pb-4"
            style={{
              gridTemplateColumns: `repeat(${CONTENT_STAGES.length}, minmax(200px, 1fr))`,
            }}
          >
            {CONTENT_STAGES.map((stage) => (
              <ContentKanbanColumn
                key={stage}
                stage={stage}
                items={items.filter((i) => i.stage === stage)}
                onEdit={(item) => {
                  setEditing(item);
                  setDialogOpen(true);
                }}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </DndContext>
      )}

      <ContentFormDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setLocalItems(null);
        }}
        editing={editing}
      />
    </div>
  );
}
