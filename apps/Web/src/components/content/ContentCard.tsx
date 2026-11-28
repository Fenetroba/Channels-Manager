'use client';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CalendarClock, GripVertical, Pencil, Trash2 } from 'lucide-react';

export interface ContentItemCard {
  _id: string;
  channelId: string;
  title: string;
  stage: string;
  scheduledAt?: string;
  caption?: string;
  hashtags: string[];
}

interface Props {
  item: ContentItemCard;
  onEdit: (item: ContentItemCard) => void;
  onDelete: (id: string) => void;
}

export function ContentCard({ item, onEdit, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-lg border bg-card p-3 shadow-sm space-y-2 cursor-default"
    >
      <div className="flex items-start gap-2">
        <button
          {...attributes}
          {...listeners}
          className="mt-0.5 text-muted-foreground hover:text-foreground cursor-grab shrink-0"
          aria-label="Drag to reorder"
        >
          <GripVertical size={14} />
        </button>
        <p className="text-sm font-medium flex-1 leading-snug">{item.title}</p>
      </div>

      {item.scheduledAt && (
        <div className="flex items-center gap-1 pl-5 text-xs text-muted-foreground">
          <CalendarClock size={12} />
          <span>{new Date(item.scheduledAt).toLocaleString()}</span>
        </div>
      )}

      {item.hashtags.length > 0 && (
        <div className="flex flex-wrap gap-1 pl-5">
          {item.hashtags.slice(0, 3).map((h) => (
            <Badge key={h} variant="secondary" className="text-xs">
              #{h.replace(/^#/, '')}
            </Badge>
          ))}
          {item.hashtags.length > 3 && (
            <Badge variant="outline" className="text-xs">+{item.hashtags.length - 3}</Badge>
          )}
        </div>
      )}

      <div className="flex gap-1 pl-4">
        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-xs"
          onClick={() => onEdit(item)}
        >
          <Pencil size={12} />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-xs text-destructive hover:text-destructive"
          onClick={() => onDelete(item._id)}
        >
          <Trash2 size={12} />
        </Button>
      </div>
    </div>
  );
}
