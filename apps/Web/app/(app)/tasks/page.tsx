'use client';
import { useState } from 'react';
import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import {
  useListTasksQuery,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useCompleteTaskMutation,
  useReorderTasksMutation,
} from '@/store/api/tasksApi';
import { KanbanColumn } from '@/components/tasks/KanbanColumn';
import { TaskCard, type TaskItem } from '@/components/tasks/TaskCard';
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

const COLUMNS = ['todo', 'doing', 'done'] as const;

export default function TasksPage() {
  const { data, isLoading } = useListTasksQuery({ limit: 100 });
  const [updateTask] = useUpdateTaskMutation();
  const [deleteTask] = useDeleteTaskMutation();
  const [completeTask] = useCompleteTaskMutation();
  const [reorderTasks] = useReorderTasksMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [defaultStatus, setDefaultStatus] = useState('todo');
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);

  // Local optimistic task list for smooth DnD
  const serverTasks: TaskItem[] =
    (data as { data?: { items?: TaskItem[] } } | undefined)?.data?.items ?? [];
  const [localTasks, setLocalTasks] = useState<TaskItem[] | null>(null);
  const tasks = localTasks ?? serverTasks;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  function getByStatus(status: string) {
    return tasks.filter((t) => t.status === status);
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Find which column was dropped over
    const targetStatus = COLUMNS.includes(overId as (typeof COLUMNS)[number])
      ? overId
      : tasks.find((t) => t._id === overId)?.status;

    if (!targetStatus) return;

    const sourceTask = tasks.find((t) => t._id === activeId);
    if (!sourceTask) return;

    // If moved to a different column, update status
    if (sourceTask.status !== targetStatus) {
      setLocalTasks(
        tasks.map((t) =>
          t._id === activeId ? { ...t, status: targetStatus } : t,
        ),
      );
      try {
        await updateTask({
          id: activeId,
          body: { status: targetStatus as 'todo' | 'doing' | 'done' },
        }).unwrap();
      } catch {
        setLocalTasks(null);
        toast.error('Failed to move task');
      }
      return;
    }

    // Reorder within column
    const colTasks = getByStatus(targetStatus);
    const oldIndex = colTasks.findIndex((t) => t._id === activeId);
    const newIndex = colTasks.findIndex((t) => t._id === overId);
    if (oldIndex === newIndex) return;

    const reordered = arrayMove(colTasks, oldIndex, newIndex);
    const newTasks = tasks.map((t) => {
      const idx = reordered.findIndex((r) => r._id === t._id);
      return idx >= 0 ? { ...t, order: idx } : t;
    });
    setLocalTasks(newTasks);

    try {
      await reorderTasks({ orderedIds: reordered.map((t) => t._id) }).unwrap();
    } catch {
      setLocalTasks(null);
    }
  }

  function handleDragOver(event: DragOverEvent) {
    const { active } = event;
    setActiveTask(tasks.find((t) => t._id === (active.id as string)) ?? null);
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this task?')) return;
    try {
      await deleteTask(id).unwrap();
      toast.success('Task deleted');
    } catch {
      toast.error('Failed to delete task');
    }
  }

  async function handleComplete(id: string) {
    try {
      await completeTask(id).unwrap();
      toast.success('Task completed');
    } catch {
      toast.error('Failed to complete task');
    }
  }

  function openCreate(status = 'todo') {
    setEditing(null);
    setDefaultStatus(status);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Tasks</h2>
        <Button onClick={() => openCreate()}>
          <Plus size={16} className="mr-1" /> Add Task
        </Button>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}

      {!isLoading && (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd} onDragOver={handleDragOver}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col}
                id={col}
                title={col}
                tasks={getByStatus(col)}
                onEdit={(t) => {
                  setEditing(t);
                  setDialogOpen(true);
                }}
                onDelete={handleDelete}
                onComplete={handleComplete}
              />
            ))}
          </div>
          <DragOverlay>
            {activeTask && (
              <TaskCard
                task={activeTask}
                onEdit={() => {}}
                onDelete={() => {}}
                onComplete={() => {}}
              />
            )}
          </DragOverlay>
        </DndContext>
      )}

      <TaskFormDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setLocalTasks(null);
        }}
        editing={editing}
        defaultStatus={defaultStatus}
      />
    </div>
  );
}
