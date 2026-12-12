import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { type Control, type FieldValues, type Path, useController } from 'react-hook-form';

interface Props<T extends FieldValues, Output> {
  control: Control<T, unknown, Output>;
  name: Path<T>;
  label: string;
  type?: 'text' | 'date' | 'number' | 'multiline';
  /** Turns the field into a select. */
  options?: readonly { value: string; label: string }[];
  suffix?: string;
  hint?: string;
  autoFocus?: boolean;
}

export function FormField<T extends FieldValues, Output>(props: Props<T, Output>) {
  const { control, name, label, type = 'text', options, suffix, hint, autoFocus } = props;
  const { field, fieldState } = useController({ control, name });
  return (
    <TextField
      {...field}
      inputRef={field.ref}
      value={field.value ?? ''}
      label={label}
      fullWidth
      autoFocus={autoFocus}
      select={!!options}
      type={type === 'date' ? 'date' : undefined}
      multiline={type === 'multiline'}
      minRows={type === 'multiline' ? 3 : undefined}
      error={!!fieldState.error}
      helperText={fieldState.error?.message ?? hint}
      slotProps={{
        // Date inputs always show their format, which would overlap a resting label.
        inputLabel: type === 'date' ? { shrink: true } : undefined,
        htmlInput: type === 'number' ? { inputMode: 'decimal' } : undefined,
        input: suffix
          ? { endAdornment: <InputAdornment position="end">{suffix}</InputAdornment> }
          : undefined,
      }}
    >
      {options?.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}
