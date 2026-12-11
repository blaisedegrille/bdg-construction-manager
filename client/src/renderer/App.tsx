import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { ConnectionGate } from './ConnectionGate';

export function App() {
  const { t } = useTranslation();
  return (
    <ConnectionGate>
      <Typography variant="h4" component="h1" sx={{ p: 4 }}>
        {t('app.title')}
      </Typography>
    </ConnectionGate>
  );
}
