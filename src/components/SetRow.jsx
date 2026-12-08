// SetRow — one logged set within an exercise.
// Shows weight / reps / RPE, each adjusted in place via a Stepper. Plus a delete button.
// No expanding — everything is adjustable right here (design philosophy: adjust in place).
//
// A "set" object shape (see docs/DECISIONS.md data model):
//   { id, weight, reps, rpe }   — set_order is derived from array position for now
//
// Props:
//   set       object   — { id, weight, reps, rpe }
//   onChange  (patch:object) => void  — e.g. onChange({ weight: 105 }) to update one field
//   onDelete  () => void
//
// TODO (Charlie):
//   - render three Steppers: weight (label "lb"), reps (label "reps"), rpe (label "RPE")
//   - wire each Stepper's onChange to call onChange({ <field>: nextValue })
//   - pull step sizes + bounds from '@/lib/defaults' (STEP, BOUNDS) — don't hardcode
//   - a delete control (shadcn Button, variant ghost/destructive) → calls onDelete
//   - lay it out as a single tidy row for phone width

import { useEffect, useRef, useState } from 'react';
import { Trash2, TrendingUp } from 'lucide-react';
import { EditableStat } from '@/components/EditableStat';
import { Button } from '@/components/ui/button';
import { STEP, BOUNDS } from '@/lib/defaults';
import { weightStepsToAdd } from '@/lib/planProgress';
import { showsWeightNudge, weightFieldLabel, weightFieldMin } from '@/lib/logType';
import { useSettings } from '@/hooks/SettingsProvider';
import {
  fromDisplayWeight,
  parseWeightInput,
  toDisplayWeight,
  unitLabel,
  weightBounds,
  weightStep,
} from '@/lib/units';

export function SetRow({ set, onChange, onDelete, index, planExercise, readOnly, logType }) {
  const { unit } = useSettings();
  // Weight is stored in lb; show + step it in the chosen unit, convert back on edit.
  // log_type reinterprets the weight field: weighted = load, bodyweight = +added,
  // assisted = −assist (floor 0, unit label gets a +/− sign — see logType.js).
  const wBounds = { ...weightBounds(BOUNDS.weight, unit), min: weightFieldMin(logType, 0) };
  const wLabel = weightFieldLabel(logType, unitLabel(unit));
  // Did this set come in under the plan's target RPE? If so, nudge it heavier next
  // time (purely RPE-driven — see planProgress.weightStepsToAdd). 0 = no nudge.
  // Suppressed for assisted exercises, where "add weight" means MORE help (wrong way).
  const addSteps = showsWeightNudge(logType) ? weightStepsToAdd(set, planExercise) : 0;
  // Which stat is expanded into a Stepper (only one at a time). null = all collapsed.
  const [activeField, setActiveField] = useState(null);
  const rowRef = useRef(null);

  // Toggle a stat open/closed. Tapping the open one (or its number) collapses it.
  const toggleField = (field) => setActiveField((cur) => (cur === field ? null : field));

  // Collapse when the user taps anywhere outside this row.
  useEffect(() => {
    if (!activeField) return;
    const onPointerDown = (e) => {
      if (!rowRef.current?.contains(e.target)) setActiveField(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [activeField]);

  return (
    <div ref={rowRef} className="flex justify-start items-center gap-2 m-1">
      <span className="w-5 shrink-0">{index}.</span>
      <EditableStat
        label={wLabel}
        value={toDisplayWeight(set.weight, unit)}
        step={weightStep(unit)}
        min={wBounds.min}
        max={wBounds.max}
        active={activeField === 'weight'}
        onActivate={() => toggleField('weight')}
        onChange={(v) => onChange({ weight: fromDisplayWeight(v, unit) })}
        parse={(raw) => parseWeightInput(raw, unit, wBounds)}
        onForceOpen={() => setActiveField('weight')}
        readOnly={readOnly}
      />
      <EditableStat
        label="reps"
        value={set.reps}
        step={STEP.reps}
        min={BOUNDS.reps.min}
        max={BOUNDS.reps.max}
        active={activeField === 'reps'}
        onActivate={() => toggleField('reps')}
        onChange={(v) => onChange({ reps: v })}
        readOnly={readOnly}
      />
      <EditableStat
        label="RPE"
        value={set.rpe}
        step={STEP.rpe}
        min={BOUNDS.rpe.min}
        max={BOUNDS.rpe.max}
        active={activeField === 'rpe'}
        onActivate={() => toggleField('rpe')}
        onChange={(v) => onChange({ rpe: v })}
        readOnly={readOnly}
      />
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {addSteps > 0 && (
          <span
            className="flex items-center gap-0.5 whitespace-nowrap text-xs font-medium text-amber-600"
            title={`Logged under your RPE ${planExercise?.rpe} target — add weight next time`}
          >
            <TrendingUp className="size-3.5" />+{addSteps * weightStep(unit)} {unitLabel(unit)}
          </span>
        )}
        {!readOnly && (
          <Button
            type="button"
            size="icon"
            onClick={onDelete}
            aria-label={`Delete set ${index}`}
            className="shrink-0 bg-destructive text-white hover:bg-destructive/90"
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
