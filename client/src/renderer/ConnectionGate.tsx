import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useHealthQuery } from './api';

const POLL_MS = 5000;

/**
 * Holds the app back until the API first answers. After that an outage only adds a banner:
 * unmounting the app would throw away half-filled forms.
 */
export function ConnectionGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { data, isError, isFetching, refetch } = useHealthQuery(undefined, {
    pollingInterval: POLL_MS,
  });

  const unreachable = isError && (
    <Alert
      severity="error"
      action={
        <Button color="inherit" disabled={isFetching} onClick={() => void refetch()}>
          {t('connection.retry')}
        </Button>
      }
    >
      <AlertTitle>{t('connection.unreachableTitle')}</AlertTitle>
      {t('connection.unreachableBody')}
    </Alert>
  );

  if (data) {
    return (
      <>
        {unreachable}
        {children}
      </>
    );
  }

  return (
    <Stack sx={{ height: '100vh', alignItems: 'center', justifyContent: 'center', gap: 2, p: 3 }}>
      {unreachable || (
        <>
          <CircularProgress aria-label={t('connection.connecting')} />
          <Typography>{t('connection.connecting')}</Typography>
        </>
      )}
    </Stack>
  );
}
