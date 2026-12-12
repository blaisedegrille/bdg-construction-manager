import MoreVertIcon from '@mui/icons-material/MoreVert';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { type Project, type Task, taskStatuses, type TaskStatus } from '@bdg/contracts';
import { type DragEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { ErrorAlert } from '../components/ErrorAlert';
import { canEdit } from '../projects/useActiveProject';
import { DueDate } from './DueDate';
import { useSetTaskStatusMutation, useTasksQuery } from './planningApi';
import { dependencyWarnings } from './taskUtils';

const DRAG_TYPE = 'application/x-bdg-task';

/** Cards move by dragging, or from the card's menu with mouse or keyboard. */
export function TaskBoard({ project, tasks }: { project: Project; tasks: Task[] }) {
  const { t } = useTranslation();
  // Warnings need every task, not only the filtered ones.
  const { data: allTasks = [] } = useTasksQuery(project.id);
  const [setStatus, { error }] = useSetTaskStatusMutation();
  const [target, setTarget] = useState<TaskStatus | null>(null);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; task: Task } | null>(null);
  const editable = canEdit(project);

  const move = (id: string, status: TaskStatus) => {
    if (tasks.find((task) => task.id === id)?.status !== status) {
      void setStatus({ projectId: project.id, id, status });
    }
  };
  const drop = (event: DragEvent, status: TaskStatus) => {
    event.preventDefault();
    setTarget(null);
    move(event.dataTransfer.getData(DRAG_TYPE), status);
  };

  return (
    <>
      <ErrorAlert error={error} />
      <Box
        sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(200px, 1fr))', gap: 2, overflowX: 'auto' }}
      >
        {taskStatuses.map((status) => {
          const column = tasks.filter((task) => task.status === status);
          return (
            <Paper
              key={status}
              component="section"
              aria-label={t(`tasks.statuses.${status}`)}
              variant="outlined"
              onDragOver={(event) => {
                if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
                event.preventDefault();
                setTarget(status);
              }}
              onDragLeave={(event) =>
                !event.currentTarget.contains(event.relatedTarget as Node | null) && setTarget(null)
              }
              onDrop={(event) => drop(event, status)}
              sx={{
                p: 1.5,
                minHeight: 300,
                bgcolor: target === status ? 'action.selected' : 'action.hover',
              }}
            >
              <Typography variant="subtitle1" component="h2" sx={{ mb: 1 }}>
                {t(`tasks.statuses.${status}`)} ({column.length})
              </Typography>
              <Stack sx={{ gap: 1 }}>
                {column.map((task) => (
                  <Card
                    key={task.id}
                    variant="outlined"
                    draggable={editable}
                    onDragStart={(event) => {
                      event.dataTransfer.setData(DRAG_TYPE, task.id);
                      event.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragEnd={() => setTarget(null)}
                    sx={{ p: 1.5, cursor: editable ? 'grab' : undefined }}
                  >
                    <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 0.5 }}>
                      <Link
                        component={RouterLink}
                        to={`/tasks/${task.id}`}
                        underline="hover"
                        draggable={false}
                        sx={{ flexGrow: 1, overflowWrap: 'anywhere' }}
                      >
                        {task.title}
                      </Link>
                      {dependencyWarnings(task, allTasks).length > 0 && (
                        <WarningAmberIcon
                          color="warning"
                          fontSize="small"
                          titleAccess={t('tasks.hasWarning')}
                        />
                      )}
                      {editable && (
                        <IconButton
                          size="small"
                          aria-haspopup="menu"
                          aria-label={t('tasks.move', { title: task.title })}
                          onClick={(event) => setMenu({ anchor: event.currentTarget, task })}
                          sx={{ mt: -0.5, mr: -0.5 }}
                        >
                          <MoreVertIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {task.assigneeName ?? t('tasks.unassigned')}
                    </Typography>
                    {task.dueDate && (
                      <Typography variant="body2">
                        <DueDate task={task} />
                      </Typography>
                    )}
                    {task.priority === 'HIGH' && (
                      <Chip
                        size="small"
                        color="warning"
                        variant="outlined"
                        label={`${t('tasks.priority')}: ${t('tasks.priorities.HIGH')}`}
                        sx={{ mt: 1 }}
                      />
                    )}
                  </Card>
                ))}
              </Stack>
            </Paper>
          );
        })}
      </Box>
      <Menu open={!!menu} anchorEl={menu?.anchor} onClose={() => setMenu(null)}>
        {taskStatuses.map((status) => (
          <MenuItem
            key={status}
            selected={menu?.task.status === status}
            onClick={() => {
              if (menu) move(menu.task.id, status);
              setMenu(null);
            }}
          >
            {t(`tasks.statuses.${status}`)}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
