import { useEffect, useState } from 'react';
import type { Mode } from './useTimer';

export const durationBounds = (mode: Mode) => mode === 'focus' ? [25, 60] : [5, 10];

export function clampDuration(mode: Mode, value: number) {
  const [min, max] = durationBounds(mode);
  return Math.min(max, Math.max(min, Math.round(value)));
}

export default function DurationInput({ mode, value, onChange, label }: {
  mode: Mode;
  value: number;
  onChange: (value: number) => void;
  label: string;
}) {
  const [min, max] = durationBounds(mode);
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  function commit() {
    const next = draft.trim() && Number.isFinite(Number(draft)) ? clampDuration(mode, Number(draft)) : value;
    setDraft(String(next)); onChange(next);
  }
  return <span className="duration-input"><input aria-label={label} type="number" inputMode="numeric" min={min} max={max} step="1" value={draft} onChange={event => setDraft(event.target.value)} onBlur={commit} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } }} /><span aria-hidden="true">min</span></span>;
}
