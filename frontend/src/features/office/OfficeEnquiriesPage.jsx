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
import {
  bookTrialFromLead,
  createLead,
  enrollFromLead,
  fetchLeads,
  updateLead,
} from '../../api/officeApi';
import { Button } from '../../components/Button';
import { DrawerSheet } from '../../components/DrawerSheet';
import { ErrorState } from '../../components/ErrorState';
import { InputField } from '../../components/InputField';
import { SelectField } from '../../components/SelectField';
import { Skeleton } from '../../components/Skeleton';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { StaffLayout } from '../../layouts/StaffLayout';
import { ENQUIRY_STAGES, ENQUIRY_STAGE_LABELS } from '../../utils/constants';
import { cn } from '../../utils/cn';

function DraggableLeadCard({ lead, onBookTrial, onEnroll, busyId }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `lead-${lead.id}`,
    data: { lead },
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
        'fg-card cursor-grab p-3 active:cursor-grabbing',
        isDragging && 'opacity-70 shadow-lg',
      )}
    >
      <p className="font-semibold text-[var(--color-navy)]">{lead.name}</p>
      <p className="fg-tabular mt-0.5 text-[13px] text-[var(--color-muted)]">
        {lead.course_id.replace('_', ' ')} · {lead.mobile}
      </p>

      {lead.stage !== 'enrolled' && lead.stage !== 'lost' ? (
        <div className="mt-3 flex flex-wrap gap-1.5" onPointerDown={(e) => e.stopPropagation()}>
          {lead.stage === 'new' || lead.stage === 'contacted' ? (
            <Button
              variant="secondary"
              size="sm"
              loading={busyId === lead.id}
              onClick={() => onBookTrial(lead.id)}
            >
              Trial
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="sm"
            loading={busyId === lead.id}
            onClick={() => onEnroll(lead.id)}
          >
            Convert
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function KanbanColumn({ stage, leads, onBookTrial, onEnroll, busyId }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-w-[240px] flex-col gap-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-white)] p-3',
        isOver && 'border-[var(--color-teal)] bg-[var(--color-teal-08)]',
      )}
    >
      <div className="flex items-center justify-between">
        <h2 className="fg-font-display text-[15px] font-bold text-[var(--color-navy)]">
          {ENQUIRY_STAGE_LABELS[stage]}
        </h2>
        <span className="fg-tabular rounded-[var(--radius-chip)] bg-[var(--color-soft-grey)] px-2 py-0.5 text-[12px] font-semibold text-[var(--color-navy)]">
          {leads.length}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {leads.map((lead) => (
          <DraggableLeadCard
            key={lead.id}
            lead={lead}
            onBookTrial={onBookTrial}
            onEnroll={onEnroll}
            busyId={busyId}
          />
        ))}
      </div>
    </div>
  );
}

export default function OfficeEnquiriesPage() {
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [newLead, setNewLead] = useState({
    name: '',
    mobile: '',
    vehicle: 'car',
    course_id: 'car_learner',
    address: 'Kothrud, Pune',
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const leadsQuery = useQuery({
    queryKey: ['office', 'leads'],
    queryFn: fetchLeads,
  });

  const moveMutation = useMutation({
    mutationFn: ({ id, stage }) => updateLead({ id, patch: { stage } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['office'] });
      showToast('Stage updated.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not update stage.', 'error'),
  });

  const addMutation = useMutation({
    mutationFn: (payload) => createLead(payload),
    onSuccess: () => {
      setAddOpen(false);
      setNewLead({
        name: '',
        mobile: '',
        vehicle: 'car',
        course_id: 'car_learner',
        address: 'Kothrud, Pune',
      });
      queryClient.invalidateQueries({ queryKey: ['office'] });
      showToast('Lead added.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not add lead.', 'error'),
  });

  const trialMutation = useMutation({
    mutationFn: (id) => {
      setBusyId(id);
      return bookTrialFromLead(id);
    },
    onSuccess: () => {
      setBusyId(null);
      queryClient.invalidateQueries({ queryKey: ['office'] });
      showToast('Trial slot booked.', 'success');
    },
    onError: (err) => {
      setBusyId(null);
      showToast(err.message || 'Could not book trial.', 'error');
    },
  });

  const enrollMutation = useMutation({
    mutationFn: (id) => {
      setBusyId(id);
      return enrollFromLead(id);
    },
    onSuccess: (res) => {
      setBusyId(null);
      queryClient.invalidateQueries({ queryKey: ['office'] });
      showToast(
        `Converted ${res.learner.name} · Invoice ${res.invoice.number} created.`,
        'success',
      );
    },
    onError: (err) => {
      setBusyId(null);
      showToast(err.message || 'Could not convert lead.', 'error');
    },
  });

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over) return;
    const lead = active.data.current?.lead;
    const targetStage = String(over.id);
    if (lead && ENQUIRY_STAGES.includes(targetStage) && lead.stage !== targetStage) {
      moveMutation.mutate({ id: lead.id, stage: targetStage });
    }
  };

  return (
    <StaffLayout role="office">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
              Enquiries kanban
            </h1>
            <p className="text-[15px] text-[var(--color-muted)]">
              Drag cards across stages or convert directly into a learner enrollment without
              retyping.
            </p>
          </div>
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            Add enquiry
          </Button>
        </div>

        {leadsQuery.isLoading ? (
          <Skeleton variant="card" count={3} />
        ) : leadsQuery.isError ? (
          <ErrorState message={leadsQuery.error?.message} onRetry={() => leadsQuery.refetch()} />
        ) : (
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <div className="flex gap-3 overflow-x-auto pb-3">
              {ENQUIRY_STAGES.map((stage) => (
                <KanbanColumn
                  key={stage}
                  stage={stage}
                  leads={(leadsQuery.data?.leads ?? []).filter((l) => l.stage === stage)}
                  onBookTrial={(id) => trialMutation.mutate(id)}
                  onEnroll={(id) => enrollMutation.mutate(id)}
                  busyId={busyId}
                />
              ))}
            </div>
          </DndContext>
        )}
      </div>

      <DrawerSheet open={addOpen} title="Quick-add enquiry" onClose={() => setAddOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMutation.mutate(newLead);
          }}
          className="flex flex-col gap-4"
        >
          <InputField
            label="Full name"
            minLength={2} // FIXED: match backend LeadCreate.name min_length=2
            maxLength={60} // FIXED: match backend LeadCreate.name max_length=60
            value={newLead.name}
            onChange={(e) => setNewLead((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <InputField
            label="Mobile (10 digits)"
            type="tel" // FIXED: mobile input semantics
            maxLength={10} // FIXED: cap mobile length
            pattern="[6-9][0-9]{9}" // FIXED: match backend Indian mobile validation
            value={newLead.mobile}
            onChange={(e) => setNewLead((p) => ({ ...p, mobile: e.target.value }))}
            required
          />
          <SelectField
            label="Course"
            value={newLead.course_id}
            onChange={(e) =>
              setNewLead((p) => ({
                ...p,
                course_id: e.target.value,
                vehicle: e.target.value === 'two_wheeler' ? 'scooter' : 'car',
              }))
            }
            options={(leadsQuery.data?.courses ?? []).map((c) => ({
              value: c.id,
              label: c.name,
            }))}
          />
          <InputField
            label="Address / Area"
            maxLength={300} // FIXED: match backend LeadCreate.address max_length=300
            value={newLead.address}
            onChange={(e) => setNewLead((p) => ({ ...p, address: e.target.value }))}
          />
          <Button type="submit" variant="primary" fullWidth loading={addMutation.isPending}>
            Save enquiry
          </Button>
        </form>
      </DrawerSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </StaffLayout>
  );
}
