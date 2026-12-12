import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { errorCodes } from '@bdg/contracts';
import { useTranslation } from 'react-i18next';

/** Maps an RTK Query error to a translation key. */
function errorKey(error: unknown) {
  const { status, data } = error as { status?: unknown; data?: { code?: string } };
  const code = errorCodes.find((known) => known === data?.code);
  if (code) return `errors.${code}` as const;
  return status === 'FETCH_ERROR' || status === 'TIMEOUT_ERROR'
    ? 'errors.UNREACHABLE'
    : 'errors.UNKNOWN';
}

export function ErrorAlert({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  if (!error) return null;
  return (
    <Alert
      severity="error"
      action={
        onRetry && (
          <Button color="inherit" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        )
      }
    >
      {t(errorKey(error))}
    </Alert>
  );
}
