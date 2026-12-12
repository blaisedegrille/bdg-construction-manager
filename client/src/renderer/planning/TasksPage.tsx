import AddIcon from '@mui/icons-material/Add';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import type { Project } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { canEdit } from '../projects/useActiveProject';
import { MilestonesPanel } from './MilestonesPanel';
import { useTasksQuery } from './planningApi';
import { StagesPanel } from './StagesPanel';
import { TaskBoard } from './TaskBoard';
import { TaskDialog } from './TaskDialog';
import { TaskFilters } from './TaskFilters';
import { TaskList } from './TaskList';
import { emptyFilter, filterTasks } from './taskUtils';

const views = ['board', 'list', 'stages', 'milestones'] as const;
type View = (typeof views)[number];

export function TasksPage({ project }: { project: Project }) {
  const { t } = useTranslation();
  // In the URL, so that returning from a task restores the view.
  const [params, setParams] = useSearchParams();
  const view = views.find((candidate) => candidate === params.get('view')) ?? 'board';
  const { data: tasks, error, refetch } = useTasksQuery(project.id);
  const [filter, setFilter] = useState(emptyFilter);
  const [creating, setCreating] = useState(false);
  const visible =
    tasks && filterTasks(tasks, view === 'board' ? { ...filter, status: '' } : filter);

  return (
    <>
      <PageHeader
        title={t('nav.tasks')}
        actions={
          canEdit(project) && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>
              {t('tasks.new')}
            </Button>
          )
        }
      />
      <Tabs
        value={view}
        onChange={(_, next: View) => setParams({ view: next }, { replace: true })}
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab value="board" label={t('tasks.board')} />
        <Tab value="list" label={t('tasks.list')} />
        <Tab value="stages" label={t('stages.title')} />
        <Tab value="milestones" label={t('milestones.title')} />
      </Tabs>
      {view === 'stages' && <StagesPanel project={project} />}
      {view === 'milestones' && <MilestonesPanel project={project} />}
      {(view === 'board' || view === 'list') && (
        <>
          <TaskFilters
            projectId={project.id}
            filter={filter}
            onChange={setFilter}
            hideStatus={view === 'board'}
          />
          <ErrorAlert error={error} onRetry={() => void refetch()} />
          {!visible && !error && <Loading />}
          {visible?.length === 0 && (
            <Alert severity="info">{t(tasks?.length ? 'tasks.noMatch' : 'tasks.empty')}</Alert>
          )}
          {!!visible?.length &&
            (view === 'board' ? (
              <TaskBoard project={project} tasks={visible} />
            ) : (
              <TaskList project={project} tasks={visible} />
            ))}
        </>
      )}
      {creating && <TaskDialog project={project} onClose={() => setCreating(false)} />}
    </>
  );
}
