import DateTimePicker from '@react-native-community/datetimepicker';

export type PickerProps = {
  mode: 'date' | 'time';
  value: Date;
  onChange: (date: Date) => void;
};

export default function Picker({ mode, value, onChange }: PickerProps) {
  return <DateTimePicker
    mode={mode}
    display="spinner"
    style={{ alignSelf: 'center', maxWidth: '100%' }}
    value={value}
    themeVariant="light"
    minimumDate={mode === 'date' ? new Date(new Date().setHours(0, 0, 0, 0)) : undefined}
    onChange={(_, date) => { if (date) onChange(date); }}
  />;
}
