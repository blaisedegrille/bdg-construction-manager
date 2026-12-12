import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { OverviewItem } from '@bdg/contracts';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { Section } from '../components/Section';
import { formatDate, today } from '../format';
import { useAppDispatch } from '../hooks';
import { projectOpened } from '../projects/activeProjectSlice';
import { ActivityList } from './ActivityList';
import { useOverviewQuery } from './overviewApi';

function Items({ items, empty }: { items: OverviewItem[]; empty: string }) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  if (items.length === 0) return <Typography color="text.secondary">{empty}</Typography>;
  return (
    <Stack component="ul" sx={{ gap: 1, m: 0, p: 0, listStyle: 'none' }}>
      {items.map((item) => (
        <li key={item.id}>
          <Link
            component={RouterLink}
            to={item.kind === 'TASK' ? `/tasks/${item.id}` : '/tasks?view=milestones'}
            underline="hover"
            // Task pages show the active project, which may be a different one.
            onClick={() => dispatch(projectOpened(item.projectId))}
          >
            {item.label}
          </Link>
          <Typography variant="body2" color="text.secondary">
            {formatDate(item.date)} · {item.projectName}
            {item.kind === 'MILESTONE' && ` · ${t('overview.milestone')}`}
          </Typography>
        </li>
      ))}
    </Stack>
  );
}

export function OverviewPage() {
  const { t } = useTranslation();
  const { data, error, refetch } = useOverviewQuery(today(), { refetchOnMountOrArgChange: true });

  return (
    <>
      <PageHeader title={t('nav.overview')} />
      <ErrorAlert error={error} onRetry={() => void refetch()} />
      {!data && !error && <Loading />}
      {data?.projects.length === 0 && (
        <Alert
          severity="info"
          action={
            <Button color="inherit" component={RouterLink} to="/projects">
              {t('projects.goToProjects')}
            </Button>
          }
        >
          {t('projects.empty')}
        </Alert>
      )}
      {!!data?.projects.length && (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
          <Section title={t('overview.overdue')}>
            <Items items={data.overdue} empty={t('overview.noOverdue')} />
          </Section>
          <Section title={t('overview.upcoming')}>
            <Items items={data.upcoming} empty={t('overview.noUpcoming')} />
          </Section>
          <Section title={t('overview.projects')}>
            <Stack sx={{ gap: 2 }}>
              {data.projects.map((project) => {
                const progress = t('overview.progress', {
                  done: project.doneCount,
                  total: project.taskCount,
                });
                return (
                  <div key={project.id}>
                    <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                      <Link
                        component={RouterLink}
                        to={`/projects/${project.id}`}
                        underline="hover"
                        sx={{ flexGrow: 1 }}
                      >
                        {project.name}
                      </Link>
                      {project.overdueCount > 0 && (
                        <Chip
                          size="small"
                          color="error"
                          label={t('overview.overdueCount', { count: project.overdueCount })}
                        />
                      )}
                      <Chip size="small" label={t(`projects.statuses.${project.status}`)} />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {progress}
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      aria-label={`${project.name}: ${progress}`}
                      value={project.taskCount ? (100 * project.doneCount) / project.taskCount : 0}
                    />
                  </div>
                );
              })}
            </Stack>
          </Section>
          <Section title={t('overview.activity')}>
            <ActivityList items={data.activity} showProject />
          </Section>
        </Box>
      )}
    </>
  );
}
