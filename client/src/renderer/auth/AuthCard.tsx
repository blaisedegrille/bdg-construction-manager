import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { FormEventHandler, ReactNode } from 'react';
import { ErrorAlert } from '../components/ErrorAlert';

interface Props {
  title: string;
  description?: string;
  submitLabel: string;
  busy: boolean;
  error: unknown;
  onSubmit: FormEventHandler;
  children: ReactNode;
}

export function AuthCard({ title, description, submitLabel, busy, error, onSubmit, children }: Props) {
  return (
    <Box
      component="main"
      sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'action.hover', p: 2 }}
    >
      <Paper sx={{ p: 4, width: 420, maxWidth: '100%' }}>
        <Stack component="form" noValidate onSubmit={onSubmit} sx={{ gap: 2 }}>
          <Typography variant="h5" component="h1">
            {title}
          </Typography>
          {description && <Typography color="text.secondary">{description}</Typography>}
          {children}
          <ErrorAlert error={error} />
          <Button type="submit" variant="contained" size="large" loading={busy}>
            {submitLabel}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}
