import type { Mode } from './useTimer';

export const durationBounds = (mode: Mode) => mode === 'focus' ? [25, 60] : [5, 10];

export function clampDuration(mode: Mode, value: number) {
  const [min, max] = durationBounds(mode);
  return Math.min(max, Math.max(min, Math.round(value)));
}

export default function DurationSelect({ mode, value, onChange, label }: {
  mode: Mode;
  value: number;
  onChange: (value: number) => void;
  label: string;
}) {
  const [min, max] = durationBounds(mode);
  return <select aria-label={label} value={value} onChange={event => onChange(+event.target.value)}>
    {Array.from({ length: max - min + 1 }, (_, i) => min + i).map(minutes =>
      <option key={minutes} value={minutes}>{minutes} min</option>
    )}
  </select>;
}
