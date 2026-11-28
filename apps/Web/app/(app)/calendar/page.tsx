'use client';
import { useMemo } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { useGetCalendarQuery } from '@/store/api/calendarApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setRange } from '@/store/slices/calendarSlice';

const locales = { 'en-US': enUS };
const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales });

interface RBCEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: { type: string; status: string };
}

export default function CalendarPage() {
  const dispatch = useAppDispatch();
  const range = useAppSelector((s) => s.calendar);

  const { data: events, isLoading } = useGetCalendarQuery({
    from: range.rangeStart,
    to: range.rangeEnd,
  });

  const rbcEvents: RBCEvent[] = useMemo(() => {
    if (!events) return [];
    return events.map((e) => {
      const d = new Date(e.date);
      return {
        id: e.id,
        title: `${e.type === 'task' ? '✓' : '▶'} ${e.title}`,
        start: d,
        end: new Date(d.getTime() + 3600000), // 1-hour block
        resource: { type: e.type, status: e.status },
      };
    });
  }, [events]);

  function handleRangeChange(newRange: Date[] | { start: Date; end: Date }) {
    const start = Array.isArray(newRange) ? newRange[0] : newRange.start;
    const end = Array.isArray(newRange) ? newRange[newRange.length - 1] : newRange.end;
    if (start && end) {
      dispatch(setRange({ rangeStart: start.toISOString(), rangeEnd: end.toISOString() }));
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Calendar</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Tasks and scheduled content in one view.
        </p>
      </div>

      <div className="flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-indigo-500" /> Tasks
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-cyan-500" /> Content
        </span>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}

      <div className="rounded-xl border bg-card p-4" style={{ height: '70vh' }}>
        <Calendar
          localizer={localizer}
          events={rbcEvents}
          startAccessor="start"
          endAccessor="end"
          defaultView="month"
          views={['month', 'week', 'day', 'agenda']}
          style={{ height: '100%' }}
          onRangeChange={handleRangeChange}
          eventPropGetter={(event) => ({
            style: {
              backgroundColor:
                event.resource.type === 'task' ? '#6366f1' : '#06b6d4',
              borderRadius: '4px',
              border: 'none',
            },
          })}
        />
      </div>
    </div>
  );
}
