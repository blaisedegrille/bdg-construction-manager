import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { errorCodes } from '@bdg/contracts';
import { useTranslation } from 'react-i18next';

/** Maps an RTK Query error to a translation key. */
function errorKey(error: unknown) {
  const { status, data } = error as { status?: unknown; data?: { code?: string } };
  const code = errorCodes.find((known) => known === data?.code);
  if (code) return `errors.${code}` as const;
  if (data?.code === 'CANNOT_OPEN') return 'errors.CANNOT_OPEN';
  // The upload limit is enforced before the API can attach its own code.
  if (status === 413) return 'errors.FILE_TOO_LARGE';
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
