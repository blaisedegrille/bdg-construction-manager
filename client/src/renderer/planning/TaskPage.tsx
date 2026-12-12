import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { type Project, taskStatuses, type TaskStatus } from '@bdg/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorAlert } from '../components/ErrorAlert';
import { Facts } from '../components/Facts';
import { Loading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { Section } from '../components/Section';
import { TaskCosts } from '../costs/TaskCosts';
import { TimeEntries } from '../costs/TimeEntries';
import { TaskDocuments } from '../documents/TaskDocuments';
import { formatDate, formatDateTime, formatMoney, formatNumber } from '../format';
import { canEdit } from '../projects/useActiveProject';
import { Checklist } from './Checklist';
import { Comments } from './Comments';
import { Dependencies } from './Dependencies';
import { DueDate } from './DueDate';
import {
  useDeleteTaskMutation,
  useSetTaskStatusMutation,
  useStagesQuery,
  useTasksQuery,
} from './planningApi';
import { TaskDialog } from './TaskDialog';

export function TaskPage({ project }: { project: Project }) {
  const { t } = useTranslation();
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { data: tasks, error, refetch } = useTasksQuery(project.id);
  const { data: stages = [] } = useStagesQuery(project.id);
  const [setStatus, changing] = useSetTaskStatusMutation();
  const [remove] = useDeleteTaskMutation();
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null);

  if (error) return <ErrorAlert error={error} onRetry={() => void refetch()} />;
  if (!tasks) return <Loading />;
  const task = tasks.find(({ id }) => id === taskId);
  // Deleted, or the user switched to another project.
  if (!task) return <Navigate to="/tasks" replace />;
  const editable = canEdit(project);

  return (
    <>
      <Button size="small" onClick={() => void navigate(-1)}>
        ← {t('common.back')}
      </Button>
      <PageHeader
        title={task.title}
        actions={
          editable && (
            <>
              <TextField
                select
                size="small"
                label={t('tasks.status')}
                value={task.status}
                onChange={(event) =>
                  void setStatus({
                    projectId: project.id,
                    id: task.id,
                    status: event.target.value as TaskStatus,
                  })
                }
                sx={{ minWidth: 150 }}
              >
                {taskStatuses.map((status) => (
                  <MenuItem key={status} value={status}>
                    {t(`tasks.statuses.${status}`)}
                  </MenuItem>
                ))}
              </TextField>
              <Button variant="outlined" onClick={() => setDialog('edit')}>
                {t('common.edit')}
              </Button>
              <Button color="error" onClick={() => setDialog('delete')}>
                {t('common.delete')}
              </Button>
            </>
          )
        }
      />
      <Stack sx={{ gap: 2 }}>
        <ErrorAlert error={changing.error} />
        <Section title={t('tasks.details')}>
          <Facts
            items={[
              ...(editable
                ? []
                : ([[t('tasks.status'), t(`tasks.statuses.${task.status}`)]] as [string, string][])),
              [t('tasks.stage'), stages.find(({ id }) => id === task.stageId)?.name ?? '–'],
              [t('tasks.assignee'), task.assigneeName ?? '–'],
              [t('tasks.priority'), t(`tasks.priorities.${task.priority}`)],
              [t('tasks.startDate'), task.startDate ? formatDate(task.startDate) : '–'],
              [t('tasks.dueDate'), <DueDate key="due" task={task} />],
              [
                t('tasks.completedAt'),
                task.completedAt ? formatDateTime(task.completedAt) : '–',
              ],
              [
                t('tasks.estimatedHours'),
                task.estimatedHours === null
                  ? '–'
                  : `${formatNumber(task.estimatedHours)} ${t('tasks.hours')}`,
              ],
              [
                t('tasks.plannedCost'),
                task.plannedCost === null ? '–' : formatMoney(task.plannedCost, project.currency),
              ],
            ]}
          />
          {task.description && (
            <Typography sx={{ mt: 2, whiteSpace: 'pre-wrap' }}>{task.description}</Typography>
          )}
        </Section>
        <Checklist projectId={project.id} task={task} editable={editable} />
        <Dependencies projectId={project.id} task={task} tasks={tasks} editable={editable} />
        <TimeEntries projectId={project.id} task={task} editable={editable} />
        <TaskCosts project={project} taskId={task.id} />
        <TaskDocuments project={project} taskId={task.id} />
        <Comments key={task.id} projectId={project.id} taskId={task.id} editable={editable} />
      </Stack>
      {dialog === 'edit' && (
        <TaskDialog project={project} task={task} onClose={() => setDialog(null)} />
      )}
      {dialog === 'delete' && (
        <ConfirmDialog
          title={t('tasks.deleteTitle')}
          body={t('tasks.deleteBody', { title: task.title })}
          confirmLabel={t('common.delete')}
          onConfirm={() => remove({ projectId: project.id, id: task.id }).unwrap()}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
