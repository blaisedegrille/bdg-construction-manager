import { zodResolver } from '@hookform/resolvers/zod';
import Stack from '@mui/material/Stack';
import {
  type Project,
  type Task,
  type TaskForm,
  type TaskInput,
  taskPriorities,
  taskSchema,
  taskStatuses,
} from '@bdg/contracts';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormDialog } from '../components/FormDialog';
import { FormField } from '../components/FormField';
import { useSaveTaskMutation, useStagesQuery } from './planningApi';
import { useAssigneeOptions } from './useAssigneeOptions';

interface Props {
  project: Project;
  task?: Task;
  defaults?: Partial<TaskForm>;
  onClose: () => void;
}

export function TaskDialog({ project, task, defaults, onClose }: Props) {
  const { t } = useTranslation();
  const { data: stages = [] } = useStagesQuery(project.id);
  const assignees = useAssigneeOptions(project.id, task?.assignee);
  const [save, { isLoading, error }] = useSaveTaskMutation();
  const { control, handleSubmit } = useForm<TaskForm, unknown, TaskInput>({
    resolver: zodResolver(taskSchema),
    defaultValues: task ?? { title: '', status: 'TODO', priority: 'NORMAL', ...defaults },
  });
  const submit = handleSubmit(async (input) => {
    const { data } = await save({ projectId: project.id, id: task?.id, input });
    if (data) onClose();
  });

  return (
    <FormDialog
      title={t(task ? 'tasks.edit' : 'tasks.new')}
      maxWidth="md"
      busy={isLoading}
      error={error}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
      <FormField control={control} name="title" label={t('tasks.title')} autoFocus />
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField
          control={control}
          name="stageId"
          label={t('tasks.stage')}
          options={[
            { value: '', label: t('tasks.noStage') },
            ...stages.map(({ id, name }) => ({ value: id, label: name })),
          ]}
        />
        <FormField
          control={control}
          name="assignee"
          label={t('tasks.assignee')}
          options={[{ value: '', label: t('tasks.unassigned') }, ...assignees]}
        />
      </Stack>
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField
          control={control}
          name="status"
          label={t('tasks.status')}
          options={taskStatuses.map((value) => ({ value, label: t(`tasks.statuses.${value}`) }))}
        />
        <FormField
          control={control}
          name="priority"
          label={t('tasks.priority')}
          options={taskPriorities.map((value) => ({ value, label: t(`tasks.priorities.${value}`) }))}
        />
      </Stack>
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField control={control} name="startDate" label={t('tasks.startDate')} type="date" />
        <FormField control={control} name="dueDate" label={t('tasks.dueDate')} type="date" />
      </Stack>
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField
          control={control}
          name="estimatedHours"
          label={t('tasks.estimatedHours')}
          type="number"
          suffix={t('tasks.hours')}
        />
        <FormField
          control={control}
          name="plannedCost"
          label={t('tasks.plannedCost')}
          type="number"
          suffix="Ft"
        />
      </Stack>
      <FormField control={control} name="description" label={t('tasks.description')} type="multiline" />
    </FormDialog>
  );
}
