'use client';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateTaskSchema,
  type CreateTaskInput,
  TaskPriority,
  TaskStatus,
} from '@channel-manager/shared';
import { useCreateTaskMutation, useUpdateTaskMutation } from '@/store/api/tasksApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import type { TaskItem } from './TaskCard';

interface Props {
  open: boolean;
  onClose: () => void;
  editing?: TaskItem | null;
  defaultStatus?: string;
}

export function TaskFormDialog({ open, onClose, editing, defaultStatus = 'todo' }: Props) {
  const [createTask, { isLoading: creating }] = useCreateTaskMutation();
  const [updateTask, { isLoading: updating }] = useUpdateTaskMutation();
  const isLoading = creating || updating;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateTaskInput>({
    resolver: zodResolver(CreateTaskSchema),
    defaultValues: {
      status: defaultStatus as CreateTaskInput['status'],
      priority: 'medium',
      labels: [],
      remindAt: [],
      recurrence: null,
      order: 0,
    },
  });

  useEffect(() => {
    if (editing) {
      reset({
        title: editing.title,
        description: editing.description,
        status: editing.status as CreateTaskInput['status'],
        priority: editing.priority,
        dueAt: editing.dueAt
          ? new Date(editing.dueAt).toISOString().slice(0, 16)
          : undefined,
        labels: editing.labels,
        remindAt: [],
        recurrence: null,
        order: 0,
      });
    } else {
      reset({
        status: defaultStatus as CreateTaskInput['status'],
        priority: 'medium',
        labels: [],
        remindAt: [],
        recurrence: null,
        order: 0,
      });
    }
  }, [editing, reset, defaultStatus]);

  async function onSubmit(data: CreateTaskInput) {
    try {
      if (editing) {
        await updateTask({ id: editing._id, body: data }).unwrap();
        toast.success('Task updated');
      } else {
        await createTask(data).unwrap();
        toast.success('Task created');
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
          <DialogTitle>{editing ? 'Edit Task' : 'Add Task'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label>Title</Label>
            <Input placeholder="Task title" {...register('title')} />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label>
              Description{' '}
              <span className="text-muted-foreground text-xs">(optional)</span>
            </Label>
            <Textarea placeholder="Details…" rows={3} {...register('description')} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Priority</Label>
              <Select
                defaultValue="medium"
                onValueChange={(v) =>
                  setValue('priority', v as CreateTaskInput['priority'])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(TaskPriority).map((p) => (
                    <SelectItem key={p} value={p} className="capitalize">
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Status</Label>
              <Select
                defaultValue={defaultStatus}
                onValueChange={(v) =>
                  setValue('status', v as CreateTaskInput['status'])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(TaskStatus).map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label>
              Due date{' '}
              <span className="text-muted-foreground text-xs">(optional)</span>
            </Label>
            <Input type="datetime-local" {...register('dueAt')} />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
