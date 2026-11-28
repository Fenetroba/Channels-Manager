import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { TaskCard, type TaskItem } from './TaskCard';
import { Badge } from '@/components/ui/badge';

interface Props {
  id: string;
  title: string;
  tasks: TaskItem[];
  onEdit: (task: TaskItem) => void;
  onDelete: (id: string) => void;
  onComplete: (id: string) => void;
}

export function KanbanColumn({ id, title, tasks, onEdit, onDelete, onComplete }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div className="flex flex-col gap-3 min-h-[300px]">
      <div className="flex items-center gap-2 px-1">
        <h3 className="text-sm font-semibold capitalize">{title}</h3>
        <Badge variant="secondary" className="text-xs">
          {tasks.length}
        </Badge>
      </div>
      <div
        ref={setNodeRef}
        className={`flex-1 rounded-xl p-2 space-y-2 transition-colors ${
          isOver ? 'bg-accent/50' : 'bg-muted/40'
        }`}
      >
        <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              onEdit={onEdit}
              onDelete={onDelete}
              onComplete={onComplete}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-8">Drop tasks here</p>
        )}
      </div>
    </div>
  );
}
