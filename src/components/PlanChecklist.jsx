// PlanChecklist — on Today, shows the planned exercises for the current workout
// type as an UNORDERED checklist: target sets × rep-range (+ RPE), live progress
// toward the target, and an "add weight" nudge when you beat the plan.
//
// Exercises tagged into the same superset (plan editor) render bracketed under a
// "Superset A" header so you know to run them back-to-back. Order is otherwise
// irrelevant — do them in whatever order a machine is free.
//
// Tapping an un-started planned exercise adds it to today's workout so you can log
// it (opens an ExerciseCard below).

import { Check, Plus, TrendingUp } from 'lucide-react';
import { cn } from 'cn';
import { planChecklist, planSummary, formatRepRange } from '@/lib/planProgress';
import { buildSupersetLayout } from '@/lib/supersets';

export function PlanChecklist({ plan, exercises, history = [], nameById = null, inWorkoutIds = [], onAdd }) {
  if (!plan || plan.exercises.length === 0) return null;

  const checklist = planChecklist(plan, exercises, history, nameById);
  const summary = planSummary(checklist);
  const inWorkout = new Set(inWorkoutIds);
  const blocks = buildSupersetLayout(checklist, (c) => c.supersetGroup, (c) => c.exerciseId);

  const renderRow = (c) => {
    const added = inWorkout.has(c.exerciseId);
    return (
      <li
        key={c.exerciseId}
        className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5"
      >
        <span className="flex min-w-0 flex-col">
          <span
            className={cn(
              'truncate text-sm',
              c.met ? 'text-muted-foreground line-through' : 'text-foreground',
            )}
          >
            {c.name}
          </span>
          <span className="text-xs text-muted-foreground">
            {c.targetSets} × {formatRepRange(c.repMin, c.repMax)} reps
            {c.rpe != null ? ` @${c.rpe}` : ''}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-2">
          {c.increaseSets.length > 0 && (
            <span
              className="flex items-center gap-0.5 text-xs font-medium text-amber-600"
              title={
                (c.increaseFromPrior
                  ? `Last ${plan.type} session, ${c.increaseSets.length === 1 ? 'that set' : 'those sets'} came in under your RPE ${c.rpe} target`
                  : `${c.increaseSets.length === 1 ? 'That set' : 'Those sets'} came in under your RPE ${c.rpe} target`) +
                ' — go heavier'
              }
            >
              <TrendingUp className="size-3.5" />{' '}
              {c.increaseSets.length === 1 ? 'set' : 'sets'} {c.increaseSets.join(', ')}
            </span>
          )}
          {c.met ? (
            <span className="flex items-center gap-0.5 text-xs text-emerald-600">
              <Check className="size-4" />
            </span>
          ) : (
            <span className="text-xs tabular-nums text-muted-foreground">
              {c.doneSets}/{c.targetSets}
            </span>
          )}
          {!added && (
            <button
              type="button"
              aria-label={`Add ${c.name} to today`}
              onClick={() => onAdd?.({ id: c.exerciseId, name: c.name })}
              className="rounded-full border border-border p-1 text-muted-foreground hover:bg-muted"
            >
              <Plus className="size-3.5" />
            </button>
          )}
        </span>
      </li>
    );
  };

  return (
    <div className="rounded-lg border border-border bg-muted/40 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {plan.type} plan
        </p>
        <p className={cn('text-xs', summary.allDone ? 'text-emerald-600' : 'text-muted-foreground')}>
          {summary.complete}/{summary.total} done
        </p>
      </div>

      <ul className="flex flex-col gap-1.5">
        {blocks.map((b) =>
          b.isSuperset ? (
            <li key={b.key} className="rounded-md border border-border/60 bg-background/40 p-1.5">
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Superset {b.label}
              </p>
              <ul className="flex flex-col gap-1">{b.items.map(renderRow)}</ul>
            </li>
          ) : (
            renderRow(b.items[0])
          ),
        )}
      </ul>
    </div>
  );
}
