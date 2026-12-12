import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { formatMoney, formatPeriod } from '../format';
import { useAppDispatch } from '../hooks';
import { projectOpened } from './activeProjectSlice';
import { ProjectDialog } from './ProjectDialog';
import {
  useProjectMembersQuery,
  useProjectQuery,
  useSetProjectArchivedMutation,
} from './projectsApi';
import { canEdit } from './useActiveProject';

export function ProjectPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const dispatch = useAppDispatch();
  const { currentData: project, error, refetch } = useProjectQuery(id);
  const { currentData: members } = useProjectMembersQuery(id);
  const [setArchived, archiving] = useSetProjectArchivedMutation();
  const [dialog, setDialog] = useState<'edit' | 'archive' | null>(null);

  const loadedId = project?.id;
  useEffect(() => {
    if (loadedId) dispatch(projectOpened(loadedId));
  }, [dispatch, loadedId]);

  if (error) return <ErrorAlert error={error} onRetry={() => void refetch()} />;
  if (!project) return <Loading />;

  const facts = [
    [t('projects.type'), project.type ?? '–'],
    [t('projects.location'), project.location ?? '–'],
    [t('projects.period'), formatPeriod(project.startDate, project.endDate)],
    [
      t('projects.budget'),
      project.budget === null ? '–' : formatMoney(project.budget, project.currency),
    ],
    [
      t('projects.members'),
      members?.map((m) => `${m.displayName} (${t(`projects.roles.${m.role}`)})`).join(', ') ?? '…',
    ],
  ];

  return (
    <>
      <PageHeader
        title={project.name}
        actions={
          <>
            <Chip label={t(`projects.statuses.${project.status}`)} />
            {canEdit(project) && (
              <Button variant="outlined" onClick={() => setDialog('edit')}>
                {t('common.edit')}
              </Button>
            )}
            {project.role === 'OWNER' && !project.archivedAt && (
              <Button onClick={() => setDialog('archive')}>{t('projects.archive')}</Button>
            )}
          </>
        }
      />
      <Stack sx={{ gap: 2 }}>
        {project.archivedAt && (
          <Alert
            severity="info"
            action={
              project.role === 'OWNER' && (
                <Button
                  color="inherit"
                  loading={archiving.isLoading}
                  onClick={() => void setArchived({ id, archived: false })}
                >
                  {t('projects.unarchive')}
                </Button>
              )
            }
          >
            {t('projects.archivedNotice')}
          </Alert>
        )}
        <ErrorAlert error={archiving.error} />
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Box
            component="dl"
            sx={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: 1, columnGap: 3, m: 0 }}
          >
            {facts.map(([label, value]) => (
              <Box key={label} sx={{ display: 'contents' }}>
                <Typography component="dt" color="text.secondary">
                  {label}
                </Typography>
                <Typography component="dd" sx={{ m: 0 }}>
                  {value}
                </Typography>
              </Box>
            ))}
          </Box>
          {project.description && (
            <Typography sx={{ mt: 2, whiteSpace: 'pre-wrap' }}>{project.description}</Typography>
          )}
        </Paper>
      </Stack>
      {dialog === 'edit' && <ProjectDialog project={project} onClose={() => setDialog(null)} />}
      {dialog === 'archive' && (
        <ConfirmDialog
          title={t('projects.archiveTitle')}
          body={t('projects.archiveBody', { name: project.name })}
          confirmLabel={t('projects.archive')}
          onConfirm={() => setArchived({ id, archived: true }).unwrap()}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
