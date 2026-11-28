import { WEEKDAY_SHORT } from '@calis/domain';
import { WEEKDAY_FULL } from './labels';

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

/** Seven toggle buttons; value holds weekdays with 0 = Sunday. `suffix` disambiguates several pickers on one screen. */
export function WeekdayPicker({ value, onChange, suffix = '', disabled = false }:
  { value: number[]; onChange: (days: number[]) => void; suffix?: string; disabled?: boolean }) {
  const toggle = (d: number) => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort());
  return (
    <div className="wdays">
      {ORDER.map((d) => (
        <button key={d} type="button" className="wd" aria-pressed={value.includes(d)} disabled={disabled}
          aria-label={WEEKDAY_FULL[d] + suffix} onClick={() => toggle(d)}>{WEEKDAY_SHORT[d]}</button>
      ))}
    </div>
  );
}
