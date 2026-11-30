import { dayKey, localDate, timeKey } from './habit';
import type { PickerProps } from './Picker';

export default function Picker({ mode, value, onChange }: PickerProps) {
  return <input
    aria-label={mode === 'date' ? 'Pick date' : 'Pick time'}
    type={mode}
    min={mode === 'date' ? dayKey(new Date()) : undefined}
    value={mode === 'date' ? dayKey(value) : timeKey(value)}
    style={{ alignSelf: 'center', boxSizing: 'border-box', maxWidth: '100%', padding: 14, fontSize: 18, marginBlock: 12 }}
    onChange={event => {
      if (!event.target.value) return;
      onChange(mode === 'date' ? localDate(event.target.value) : localDate(dayKey(value), event.target.value));
    }}
  />;
}
