import { useState } from 'react';
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchTimetable, moveTimetableLesson } from '../../api/officeApi';
import { Card } from '../../components/Card';
import { ErrorState } from '../../components/ErrorState';
import { Skeleton } from '../../components/Skeleton';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { StaffLayout } from '../../layouts/StaffLayout';
import { cn } from '../../utils/cn';
import { addDaysToKey, formatDate, toIstDateKey } from '../../utils/format';

function DraggableLessonChip({ lesson }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `tt-${lesson.id}`,
    data: { lesson },
    disabled: lesson.state !== 'booked',
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        'rounded-[6px] border px-2 py-1 text-[12px] leading-tight select-none',
        lesson.state === 'booked'
          ? 'cursor-grab border-[var(--color-navy)] bg-[var(--color-navy)] text-[var(--color-white)] active:cursor-grabbing'
          : 'border-[var(--color-teal-32)] bg-[var(--color-teal-16)] text-[var(--color-navy)]',
        isDragging && 'opacity-70 shadow-lg z-20',
      )}
    >
      <p className="truncate font-semibold">{lesson.learner.name}</p>
      <p className="truncate opacity-80">{lesson.vehicle.code}</p>
    </div>
  );
}

function TimetableCell({ rowId, hour, lessons }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `cell-${rowId}-${hour}`,
    data: { rowId, hour },
  });

  return (
    <td
      ref={setNodeRef}
      className={cn(
        'min-w-[110px] border border-[var(--color-border)] p-1 align-top',
        isOver ? 'bg-[var(--color-teal-16)]' : 'bg-[var(--color-white)]',
      )}
    >
      <div className="flex min-h-[42px] flex-col gap-1">
        {lessons.map((l) => (
          <DraggableLessonChip key={l.id} lesson={l} />
        ))}
      </div>
    </td>
  );
}

function formatHourLabel(hour) {
  if (hour === 12) return '12 PM';
  return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

export default function OfficeTimetablePage() {
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [dateKey, setDateKey] = useState(() => toIstDateKey());
  const [groupBy, setGroupBy] = useState('instructor');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const ttQuery = useQuery({
    queryKey: ['office', 'timetable', dateKey, groupBy],
    queryFn: () => fetchTimetable({ dateKey, groupBy }),
  });

  const moveMutation = useMutation({
    mutationFn: (payload) => moveTimetableLesson(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['office', 'timetable'] });
      showToast('Lesson moved.', 'success');
    },
    onError: (err) => {
      showToast(err.message || 'Move blocked: timetable clash.', 'error');
    },
  });

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over) return;
    const lesson = active.data.current?.lesson;
    const target = over.data.current;
    if (!lesson || !target) return;

    const lessonHour = Number(
      new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        hour12: false,
        timeZone: 'Asia/Kolkata',
      }).format(new Date(lesson.start)),
    );
    const currentRowId = groupBy === 'instructor' ? lesson.instructor.id : lesson.vehicle.id;
    if (lessonHour === target.hour && currentRowId === target.rowId) {
      return;
    }

    moveMutation.mutate({
      lessonId: lesson.id,
      targetHour: target.hour,
      targetRowId: target.rowId,
      groupBy,
      dateKey,
    });
  };

  const hours = ttQuery.data?.hours ?? [];
  const rows =
    groupBy === 'instructor'
      ? (ttQuery.data?.instructors ?? []).map((i) => ({ id: i.id, label: i.name }))
      : (ttQuery.data?.vehicles ?? []).map((v) => ({ id: v.id, label: v.code }));
  const lessons = ttQuery.data?.lessons ?? [];

  const getHourIst = (iso) =>
    Number(
      new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        hour12: false,
        timeZone: 'Asia/Kolkata',
      }).format(new Date(iso)),
    );

  const todayKey = toIstDateKey();
  const dateNavState = dateKey < todayKey ? 'prev' : dateKey > todayKey ? 'next' : 'today';

  const segBtnClass = (active) =>
    cn(
      'fg-transition min-h-[40px] cursor-pointer rounded-[8px] border-0 px-3 text-[13px] font-semibold',
      active
        ? 'bg-[var(--color-navy)] text-[var(--color-white)] shadow-sm'
        : 'bg-transparent text-[var(--color-navy)] hover:bg-[var(--color-navy-04)]',
    );

  return (
    <StaffLayout role="office">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
              Timetable (6 AM – 8 PM)
            </h1>
            <p className="fg-tabular text-[15px] text-[var(--color-muted)]">
              {formatDate(dateKey)} · Drag booked lessons to move; clashes snap back.
            </p>
          </div>

          <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
            <div
              role="group"
              aria-label="Timetable date navigation"
              className="inline-flex items-center gap-1 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] p-1"
            >
              <button
                type="button"
                aria-pressed={dateNavState === 'prev'}
                onClick={() => setDateKey((d) => addDaysToKey(d, -1))}
                className={segBtnClass(dateNavState === 'prev')}
              >
                Prev day
              </button>
              <button
                type="button"
                aria-pressed={dateNavState === 'today'}
                onClick={() => setDateKey(todayKey)}
                className={segBtnClass(dateNavState === 'today')}
              >
                Today
              </button>
              <button
                type="button"
                aria-pressed={dateNavState === 'next'}
                onClick={() => setDateKey((d) => addDaysToKey(d, 1))}
                className={segBtnClass(dateNavState === 'next')}
              >
                Next day
              </button>
            </div>
            <div
              role="group"
              aria-label="Timetable grouping"
              className="inline-flex items-center gap-1 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] p-1"
            >
              <button
                type="button"
                aria-pressed={groupBy === 'instructor'}
                onClick={() => setGroupBy('instructor')}
                className={segBtnClass(groupBy === 'instructor')}
              >
                By instructor
              </button>
              <button
                type="button"
                aria-pressed={groupBy === 'vehicle'}
                onClick={() => setGroupBy('vehicle')}
                className={segBtnClass(groupBy === 'vehicle')}
              >
                By vehicle
              </button>
            </div>
          </div>
        </div>

        {ttQuery.isLoading ? (
          <Skeleton variant="card" count={3} />
        ) : ttQuery.isError ? (
          <ErrorState message={ttQuery.error?.message} onRetry={() => ttQuery.refetch()} />
        ) : (
          <Card>
            <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-[var(--color-soft-grey)]">
                      <th className="sticky left-0 z-10 border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3 py-2 text-left font-semibold text-[var(--color-navy)]">
                        {groupBy === 'instructor' ? 'Instructor' : 'Vehicle'}
                      </th>
                      {hours.map((hr) => (
                        <th
                          key={hr}
                          className="fg-tabular border border-[var(--color-border)] px-2 py-2 text-center font-semibold text-[var(--color-navy)]"
                        >
                          {formatHourLabel(hr)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id}>
                        <th
                          scope="row"
                          className="sticky left-0 z-10 border border-[var(--color-border)] bg-[var(--color-white)] px-3 py-2 text-left font-semibold whitespace-nowrap text-[var(--color-navy)]"
                        >
                          {row.label}
                        </th>
                        {hours.map((hr) => {
                          const cellLessons = lessons.filter(
                            (l) =>
                              getHourIst(l.start) === hr &&
                              (groupBy === 'instructor'
                                ? l.instructor.id === row.id
                                : l.vehicle.id === row.id),
                          );
                          return (
                            <TimetableCell
                              key={`${row.id}-${hr}`}
                              rowId={row.id}
                              hour={hr}
                              lessons={cellLessons}
                            />
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </DndContext>
          </Card>
        )}
      </div>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </StaffLayout>
  );
}
