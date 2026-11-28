import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, GripVertical, Pencil, Trash2 } from 'lucide-react';
import type { TaskPriority } from '@channel-manager/shared';

export interface TaskItem {
  _id: string;
  title: string;
  description?: string;
  status: string;
  priority: TaskPriority;
  dueAt?: string;
  labels: string[];
}

const priorityVariant: Record<
  string,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  low: 'outline',
  medium: 'secondary',
  high: 'default',
  urgent: 'destructive',
};

interface Props {
  task: TaskItem;
  onEdit: (task: TaskItem) => void;
  onDelete: (id: string) => void;
  onComplete: (id: string) => void;
}

export function TaskCard({ task, onEdit, onDelete, onComplete }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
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
          className="mt-0.5 text-muted-foreground hover:text-foreground cursor-grab"
          aria-label="Drag"
        >
          <GripVertical size={14} />
        </button>
        <p className="text-sm font-medium flex-1 leading-snug">{task.title}</p>
      </div>

      <div className="flex flex-wrap gap-1 pl-5">
        <Badge
          variant={priorityVariant[task.priority] ?? 'outline'}
          className="text-xs capitalize"
        >
          {task.priority}
        </Badge>
        {task.dueAt && (
          <Badge variant="outline" className="text-xs">
            {new Date(task.dueAt).toLocaleDateString()}
          </Badge>
        )}
        {task.labels.map((l) => (
          <Badge key={l} variant="secondary" className="text-xs">
            {l}
          </Badge>
        ))}
      </div>

      <div className="flex gap-1 pl-5">
        {task.status !== 'done' && (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs"
            onClick={() => onComplete(task._id)}
          >
            <Check size={12} className="mr-1" /> Done
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-xs"
          onClick={() => onEdit(task)}
        >
          <Pencil size={12} />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-xs text-destructive hover:text-destructive"
          onClick={() => onDelete(task._id)}
        >
          <Trash2 size={12} />
        </Button>
      </div>
    </div>
  );
}
