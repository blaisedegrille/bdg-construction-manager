import { zodResolver } from '@hookform/resolvers/zod';
import Stack from '@mui/material/Stack';
import {
  type Project,
  type ProjectForm,
  type ProjectInput,
  projectSchema,
  projectStatuses,
} from '@bdg/contracts';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormDialog } from '../components/FormDialog';
import { FormField } from '../components/FormField';
import { useCreateProjectMutation, useUpdateProjectMutation } from './projectsApi';

interface Props {
  project?: Project;
  onClose: () => void;
  onSaved?: (project: Project) => void;
}

export function ProjectDialog({ project, onClose, onSaved }: Props) {
  const { t } = useTranslation();
  const [create, creation] = useCreateProjectMutation();
  const [update, updating] = useUpdateProjectMutation();
  const { control, handleSubmit } = useForm<ProjectForm, unknown, ProjectInput>({
    resolver: zodResolver(projectSchema),
    defaultValues: project ?? { name: '', status: 'PLANNING', vatPercent: 27 },
  });

  const submit = handleSubmit(async (input) => {
    const { data } = await (project ? update({ id: project.id, input }) : create(input));
    if (!data) return;
    onClose();
    onSaved?.(data);
  });

  return (
    <FormDialog
      title={t(project ? 'projects.edit' : 'projects.new')}
      busy={creation.isLoading || updating.isLoading}
      error={creation.error ?? updating.error}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
      <FormField control={control} name="name" label={t('projects.name')} autoFocus />
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField
          control={control}
          name="type"
          label={t('projects.type')}
          hint={t('projects.typeHint')}
        />
        <FormField
          control={control}
          name="status"
          label={t('projects.status')}
          options={projectStatuses.map((value) => ({
            value,
            label: t(`projects.statuses.${value}`),
          }))}
        />
      </Stack>
      <FormField control={control} name="location" label={t('projects.location')} />
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField control={control} name="startDate" label={t('projects.startDate')} type="date" />
        <FormField control={control} name="endDate" label={t('projects.endDate')} type="date" />
      </Stack>
      <Stack direction="row" sx={{ gap: 2 }}>
        <FormField
          control={control}
          name="budget"
          label={t('projects.budget')}
          type="number"
          suffix="Ft"
        />
        <FormField
          control={control}
          name="vatPercent"
          label={t('projects.vatPercent')}
          type="number"
          suffix="%"
        />
      </Stack>
      <FormField
        control={control}
        name="description"
        label={t('projects.description')}
        type="multiline"
      />
    </FormDialog>
  );
}
