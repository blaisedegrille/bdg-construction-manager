import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import type { FormEventHandler, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from './ErrorAlert';

interface Props {
  title: string;
  submitLabel?: string;
  busy: boolean;
  error: unknown;
  maxWidth?: 'sm' | 'md';
  onSubmit: FormEventHandler;
  onClose: () => void;
  children: ReactNode;
}

/** Mount it only while open, so every opening starts from fresh form state. */
export function FormDialog(props: Props) {
  const { t } = useTranslation();
  const { title, submitLabel, busy, error, maxWidth = 'sm', onSubmit, onClose, children } = props;
  return (
    <Dialog
      open
      fullWidth
      maxWidth={maxWidth}
      // A stray click outside must not discard typed input; Escape and Cancel still close.
      onClose={(_, reason) => reason === 'escapeKeyDown' && onClose()}
    >
      <Box
        component="form"
        noValidate
        onSubmit={onSubmit}
        sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <Stack sx={{ gap: 2, pt: 1 }}>
            {children}
            <ErrorAlert error={error} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" loading={busy}>
            {submitLabel ?? t('common.save')}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
