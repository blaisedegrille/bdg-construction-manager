import Alert from '@mui/material/Alert';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/PageHeader';

export function ComingSoonPage({ page }: { page: 'overview' | 'projects' | 'tasks' | 'costs' | 'documents' }) {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t(`nav.${page}`)} />
      <Alert severity="info">{t('common.comingSoon')}</Alert>
    </>
  );
}
