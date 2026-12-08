// EditableStat — a single set value (weight/reps/rpe) with tap-to-edit.
// Collapsed: a compact chip showing "{value} {label}". Tapping it reveals the
// full Stepper (+/- icons) as an OVERLAY on top of the row — the chip keeps its
// slot so the row layout never shifts; the stepper floats over its neighbors.
// (design philosophy: fit the phone, adjust in place, no reflow)
//
// LONG-PRESS (opt-in, weight only): when a `parse` fn is supplied, press-and-hold
// the chip to open a numeric keypad input and type an exact value instead of
// stepping. Tap still opens the stepper. `parse(raw) -> number|null` validates +
// clamps the typed string (null = ignore). Needs `onForceOpen` to become the
// single open field so the outside-tap collapse logic still applies.
//
// Props:
//   label     string   — unit label ("lb", "reps", "RPE")
//   value     number
//   step/min/max        — passed through to Stepper
//   active    boolean   — is this stat the open one? (parent-controlled, single-open)
//   onActivate () => void  — toggle open/closed (tap)
//   onChange  (next:number) => void
//   parse     (raw:string) => number|null   — enables long-press keypad when set
//   onForceOpen () => void  — force this field active (used by long-press)

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { Stepper } from '@/components/Stepper';
import { Button } from '@/components/ui/button';

const HOLD_MS = 450;

export function EditableStat({
  label,
  value,
  step,
  min,
  max,
  active,
  onActivate,
  onChange,
  readOnly,
  parse,
  onForceOpen,
}) {
  const canType = !readOnly && typeof parse === 'function';
  // When true (and active), show the keypad input instead of the stepper.
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);
  const holdTimer = useRef(null);
  const heldRef = useRef(false); // long-press fired → suppress the trailing click

  // Keep only a focus effect (no setState) when we enter typing mode.
  useEffect(() => {
    if (active && typing) {
      const id = requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
      return () => cancelAnimationFrame(id);
    }
  }, [active, typing]);

  const startHold = () => {
    if (!canType) return;
    heldRef.current = false;
    holdTimer.current = setTimeout(() => {
      heldRef.current = true;
      setDraft(String(value)); // seed from current value on open
      onForceOpen?.();
      setTyping(true);
    }, HOLD_MS);
  };
  const cancelHold = () => clearTimeout(holdTimer.current);

  const handleClick = () => {
    if (heldRef.current) {
      heldRef.current = false; // this click is the tail of a long-press — ignore
      return;
    }
    setTyping(false); // a tap always opens the stepper, never the stale keypad
    onActivate();
  };

  // Same as handleClick but for the Stepper's value button (collapse on tap),
  // so a long-press on the OPEN stepper opens the keypad instead of collapsing.
  const handleValueClick = () => {
    if (heldRef.current) {
      heldRef.current = false;
      return;
    }
    onActivate();
  };

  const commit = () => {
    const next = parse?.(draft);
    if (next != null) onChange(next);
    setTyping(false);
    onActivate(); // collapse the field
  };

  // Read-only: static chip, not tappable, no stepper overlay.
  if (readOnly) {
    return (
      <div className="relative shrink-0">
        <div className="flex items-center gap-1 bg-muted px-3 py-2 rounded-2xl">
          <span className="text-foreground tabular-nums font-medium">{value}</span>
          <span className="text-muted-foreground text-sm">{label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative shrink-0">
      {/* Collapsed chip — always rendered to reserve layout space (no reflow). */}
      <button
        type="button"
        onClick={handleClick}
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        aria-label={`Edit ${label}`}
        aria-hidden={active}
        className={`flex items-center gap-1 bg-muted px-3 py-2 rounded-2xl ${active ? 'invisible' : ''}`}
      >
        <span className="text-foreground tabular-nums font-medium">{value}</span>
        <span className="text-muted-foreground text-sm">{label}</span>
      </button>

      {/* Active editor — overlays on top, centered over the chip, floats over neighbors. */}
      {active && typing && canType ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            commit();
          }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 origin-center animate-in zoom-in-75 fade-in duration-100 ease-out flex items-center justify-center gap-2 bg-muted px-3 py-2 w-fit rounded-2xl shadow-lg"
        >
          <input
            ref={inputRef}
            type="number"
            inputMode="decimal"
            step={step}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label={`Type ${label}`}
            className="w-16 bg-background text-foreground tabular-nums text-xl font-semibold text-center rounded-md px-1 py-0.5 outline-none"
          />
          <span className="text-muted-foreground">{label}</span>
          <Button type="submit" size="icon" aria-label={`Set ${label}`}>
            <Check className="size-4" />
          </Button>
        </form>
      ) : active ? (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 origin-center animate-in zoom-in-75 fade-in duration-100 ease-out">
          <Stepper
            label={label}
            value={value}
            step={step}
            min={min}
            max={max}
            onChange={onChange}
            onValueClick={handleValueClick}
            onValuePointerDown={canType ? startHold : undefined}
            onValuePointerUp={canType ? cancelHold : undefined}
            onValuePointerLeave={canType ? cancelHold : undefined}
            onValuePointerCancel={canType ? cancelHold : undefined}
            valueClassName="text-xl font-semibold"
          />
        </div>
      ) : null}
    </div>
  );
}
