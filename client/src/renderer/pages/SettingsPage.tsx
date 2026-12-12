import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import { useColorScheme } from '@mui/material/styles';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { useMeQuery } from '../api';
import { PageHeader } from '../components/PageHeader';

export function SettingsPage() {
  const { t } = useTranslation();
  const { mode = 'system', setMode } = useColorScheme();
  const { data: user } = useMeQuery();

  return (
    <>
      <PageHeader title={t('nav.settings')} />
      <Stack sx={{ gap: 2, maxWidth: 640 }}>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6" component="h2" gutterBottom>
            {t('settings.theme')}
          </Typography>
          <ToggleButtonGroup
            exclusive
            value={mode}
            aria-label={t('settings.theme')}
            onChange={(_, next: typeof mode | null) => next && setMode(next)}
          >
            <ToggleButton value="light">{t('settings.light')}</ToggleButton>
            <ToggleButton value="dark">{t('settings.dark')}</ToggleButton>
            <ToggleButton value="system">{t('settings.system')}</ToggleButton>
          </ToggleButtonGroup>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6" component="h2" gutterBottom>
            {t('settings.profile')}
          </Typography>
          <Typography>{user?.displayName}</Typography>
          <Typography color="text.secondary">{user?.email}</Typography>
        </Paper>
      </Stack>
    </>
  );
}
