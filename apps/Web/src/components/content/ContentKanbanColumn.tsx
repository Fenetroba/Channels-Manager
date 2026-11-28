'use client';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ContentCard, type ContentItemCard } from './ContentCard';
import { Badge } from '@/components/ui/badge';

export const CONTENT_STAGES = [
  'idea',
  'script',
  'filming',
  'editing',
  'scheduled',
  'published',
] as const;
export type ContentStageKey = (typeof CONTENT_STAGES)[number];

const STAGE_DOT: Record<ContentStageKey, string> = {
  idea: 'bg-slate-400',
  script: 'bg-blue-400',
  filming: 'bg-amber-400',
  editing: 'bg-purple-400',
  scheduled: 'bg-cyan-400',
  published: 'bg-emerald-400',
};

interface Props {
  stage: ContentStageKey;
  items: ContentItemCard[];
  onEdit: (item: ContentItemCard) => void;
  onDelete: (id: string) => void;
}

export function ContentKanbanColumn({ stage, items, onEdit, onDelete }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });

  return (
    <div className="flex flex-col gap-3 min-h-[300px]">
      <div className="flex items-center gap-2 px-1">
        <span className={`h-2 w-2 rounded-full shrink-0 ${STAGE_DOT[stage]}`} />
        <h3 className="text-sm font-semibold capitalize">{stage}</h3>
        <Badge variant="secondary" className="text-xs">{items.length}</Badge>
      </div>

      <div
        ref={setNodeRef}
        className={`flex-1 rounded-xl p-2 space-y-2 transition-colors min-h-[200px] ${
          isOver ? 'bg-accent/60' : 'bg-muted/40'
        }`}
      >
        <SortableContext
          items={items.map((i) => i._id)}
          strategy={verticalListSortingStrategy}
        >
          {items.map((item) => (
            <ContentCard
              key={item._id}
              item={item}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </SortableContext>

        {items.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-8">
            Drop here
          </p>
        )}
      </div>
    </div>
  );
}
